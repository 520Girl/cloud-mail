import BizError from '../error/biz-error';
import fileUtils from '../utils/file-utils';
import { replaceLegacyBrand } from '../const/site-brand.js';
import { runJsonModel } from './ai-service.js';
import r2Service from './r2-service';
import { starterArticles } from './site-content-seed.js';
import { articleQuality, dailyTopics, similarArticleTitle } from './article-editorial.js';

const siteTextFields = {
	seoTitle: ['SEO 标题', 120],
	seoDescription: ['SEO 描述', 320],
	homeBrand: ['首页品牌文字', 60],
	homeHeadline: ['首页主标题', 100],
	homeDescription: ['首页介绍', 240],
	loginHint: ['登录提示', 160],
	icpFiling: ['ICP备案号', 80],
	telecomLicense: ['电信业务许可号', 80],
	publicSecurityFiling: ['公安备案号', 80],
	copyright: ['版权文字', 120],
	operatorName: ['运营主体', 120],
	contactEmail: ['公开联系邮箱', 254],
	privacyEmail: ['隐私联系邮箱', 254],
	privacyRetention: ['保存期限', 500],
};
const emptySettings = {
	...Object.fromEntries(Object.keys(siteTextFields).map(key => [key, ''])),
	shareImage: '',
	slides: [],
};
const brandedSettings = ['seoTitle', 'seoDescription', 'homeBrand', 'homeHeadline', 'homeDescription', 'loginHint'];
const starterArticleSlugs = new Set(starterArticles.map(article => article.slug));
const imagePath = /^\/static\/site-content\/[a-f0-9]{32}\.(?:jpe?g|png|webp)$/;
const articleSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const articleSummaryFields = `id, slug, title, seo_title AS seoTitle, description,
	published, published_at AS publishedAt, updated_at AS updatedAt`;
export const maxSiteImageBytes = 4 * 1024 * 1024;

async function initialize(db) {
	const startedAt = new Date().toISOString();
	// D1 batch runs as one transaction. The seeded flag survives article edits and deletion.
	await db.batch([
		db.prepare(`CREATE TABLE IF NOT EXISTS site_content_settings (
			id INTEGER PRIMARY KEY CHECK (id = 1), settings TEXT NOT NULL DEFAULT '{}',
			seeded INTEGER NOT NULL DEFAULT 0
		)`),
		db.prepare(`CREATE TABLE IF NOT EXISTS site_content_articles (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, seo_title TEXT NOT NULL,
			description TEXT NOT NULL, body TEXT NOT NULL, published INTEGER NOT NULL,
			published_at TEXT, updated_at TEXT NOT NULL
		)`),
		db.prepare(`CREATE INDEX IF NOT EXISTS idx_site_content_published
			ON site_content_articles (published, published_at DESC, id DESC)`),
		db.prepare(`CREATE TABLE IF NOT EXISTS site_content_automation (
			id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL DEFAULT 0
		)`),
		db.prepare(`CREATE TABLE IF NOT EXISTS site_content_automation_runs (
			day TEXT PRIMARY KEY, started_at TEXT NOT NULL, status TEXT NOT NULL,
			topic_slug TEXT, draft_id INTEGER
		)`),
		db.prepare('INSERT OR IGNORE INTO site_content_automation (id) VALUES (1)'),
		db.prepare('INSERT OR IGNORE INTO site_content_settings (id) VALUES (1)'),
		...starterArticles.map(({ slug, title, seoTitle, description, body }) => db.prepare(`
			INSERT OR IGNORE INTO site_content_articles
				(slug, title, seo_title, description, body, published, published_at, updated_at)
			SELECT ?, ?, ?, ?, ?, 1, ?, ?
			WHERE (SELECT seeded FROM site_content_settings WHERE id = 1) = 0
		`).bind(slug, title, seoTitle, description, body, startedAt, startedAt)),
		db.prepare('UPDATE site_content_settings SET seeded = 1 WHERE id = 1 AND seeded = 0')
	]);
}

async function withContentTables(env, operation) {
	try {
		return await operation(env.db);
	} catch (error) {
		const message = `${error.message} ${error.cause?.message ?? ''}`;
		if (!/no such table: (?:main\.)?site_content_(settings|articles|automation(?:_runs)?)/i.test(message)) throw error;
		await initialize(env.db);
		return operation(env.db);
	}
}

async function getSettings(env) {
	const row = await withContentTables(env, db => db.prepare('SELECT settings FROM site_content_settings WHERE id = 1').first());
	const stored = JSON.parse(row?.settings ?? '{}') ?? {};
	const settings = Object.fromEntries(Object.entries(emptySettings).map(([key, fallback]) => [key, stored[key] ?? fallback]));
	for (const key of brandedSettings) settings[key] = replaceLegacyBrand(settings[key]);
	return settings;
}

export async function readSiteSettings(env) {
	const settings = await getSettings(env);
	return { ...settings, slides: settings.slides.filter(slide => slide.enabled) };
}

function refreshStarterBrand(article) {
	if (!article || !starterArticleSlugs.has(article.slug)) return article;
	const updated = { ...article };
	for (const key of ['title', 'seoTitle', 'description', 'body']) {
		if (typeof updated[key] === 'string') updated[key] = replaceLegacyBrand(updated[key]);
	}
	return updated;
}

export async function listPublishedArticles(env) {
	const { results } = await withContentTables(env, db => db.prepare(`
		SELECT slug, title, seo_title AS seoTitle, description, published_at AS publishedAt, updated_at AS updatedAt
		FROM site_content_articles WHERE published = 1 ORDER BY published_at DESC, id DESC
	`).all());
	return results.map(refreshStarterBrand);
}

export async function readPublishedArticle(env, slug) {
	if (typeof slug !== 'string' || slug.length > 96 || !articleSlug.test(slug)) return null;
	const article = await withContentTables(env, db => db.prepare(`
		SELECT slug, title, seo_title AS seoTitle, description, body, published_at AS publishedAt, updated_at AS updatedAt
		FROM site_content_articles WHERE slug = ? AND published = 1
	`).bind(slug).first());
	return refreshStarterBrand(article);
}

function readText(value, label, limit, required = false) {
	if (value == null) value = '';
	if (typeof value !== 'string') throw new BizError(`${label}必须是文本。`);
	const text = value.trim();
	if (required && !text) throw new BizError(`${label}不能为空。`);
	if (text.length > limit) throw new BizError(`${label}最多 ${limit} 字符。`);
	return text;
}

function readImage(value, required = false) {
	const path = readText(value, '图片地址', 128, required);
	if (path && !imagePath.test(path)) throw new BizError('请先上传图片。');
	return path;
}

function readSlideLink(value) {
	const invalid = () => new BizError('轮播链接必须是 HTTP、HTTPS 地址或本站路径，且不能包含账号凭据。');
	if (typeof value === 'string' && /[\\\p{Cc}]/u.test(value)) throw invalid();
	const href = readText(value, '轮播链接', 2048);
	if (!href) return '';
	if (/\s/u.test(href)) throw invalid();
	if (href.startsWith('/') && !href.startsWith('//')) return href;

	const authority = /^https?:\/\/([^/?#]+)/i.exec(href)?.[1];
	if (!authority || authority.includes('@')) throw invalid();
	try {
		return new URL(href).href;
	} catch {
		throw invalid();
	}
}

function readArticleText(input, required = false) {
	return {
		title: readText(input?.title, '文章标题', 120, required),
		seoTitle: readText(input?.seoTitle, 'SEO 标题', 120),
		description: readText(input?.description, '文章摘要', 320),
		body: readText(input?.body, '文章正文', 30000, required)
	};
}

function readArticle(input) {
	const slug = readText(input?.slug, '文章链接', 96, true);
	if (!articleSlug.test(slug)) throw new BizError('文章链接只支持小写英文字母、数字和连接号。');
	return { slug, ...readArticleText(input, true) };
}

function readArticleId(value) {
	if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
		throw new BizError('文章编号无效。');
	}
	return Number(value);
}

function adminArticle(row) {
	return { ...refreshStarterBrand(row), published: row.published === 1 };
}

async function requestArticleAI(env, system, user, maxTokens) {
	if (typeof env.ai?.run !== 'function') throw new BizError('当前 Worker 未启用 Workers AI，可以手动撰写文章。');
	let draft;
	try {
		draft = await runJsonModel(env, [
			{ role: 'system', content: system },
			{ role: 'user', content: user }
		], 0.4, maxTokens);
	} catch {
		throw new BizError('AI 未返回有效草稿，请重试或手动撰写。');
	}
	if (draft?.error) throw new BizError('请填写域名邮箱使用、管理或排查相关的内容。');
	if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
		throw new BizError('AI 未返回有效草稿，请重试或手动撰写。');
	}
	return draft;
}

const draftingPolicy = '你是邮箱帮助中心的编辑。只接受域名邮箱的正常设置、使用、管理和收发排查主题，不生成滥用邮件或规避防护的指南。拒绝其他主题时只返回 {"error":true}。输出有效 JSON 对象。正文为简体中文，以空行分段，可以用 ## 标注小标题，不写 HTML。提供适用条件、实际步骤和验证方法，避免重复和虚构功能，不承诺搜索排名。';

async function articleTitles(env, id = null) {
	const { results } = await withContentTables(env, db => db.prepare(`
		SELECT slug, title, seo_title AS seoTitle FROM site_content_articles WHERE (? IS NULL OR id <> ?)
			ORDER BY updated_at DESC, id DESC
	`).bind(id, id).all());
	return results;
}

async function getAutomation(env) {
	const row = await withContentTables(env, db => db.prepare(`
		SELECT automation.enabled, latest.started_at AS lastRunAt, latest.status AS lastStatus,
			draft.title AS lastDraftTitle, draft.id AS lastDraftId
		FROM site_content_automation AS automation
		LEFT JOIN (SELECT started_at, status FROM site_content_automation_runs ORDER BY day DESC LIMIT 1) AS latest
		LEFT JOIN site_content_articles AS draft ON draft.id = (
			SELECT runs.draft_id FROM site_content_automation_runs AS runs
			JOIN site_content_articles AS retained ON retained.id = runs.draft_id
			WHERE runs.status = 'succeeded' ORDER BY runs.day DESC LIMIT 1
		)
		WHERE automation.id = 1
	`).first());
	return {
		enabled: row?.enabled === 1,
		lastRunAt: row?.lastRunAt ?? null,
		lastStatus: row?.lastStatus ?? null,
		lastDraftTitle: row?.lastDraftTitle ?? null,
		lastDraftId: row?.lastDraftId ?? null
	};
}

export async function runDailyArticle(env, scheduledTime) {
	const day = new Date(scheduledTime + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
	const claimed = await withContentTables(env, db => db.prepare(`
		INSERT INTO site_content_automation_runs (day, started_at, status)
		SELECT ?, ?, 'running' WHERE (SELECT enabled FROM site_content_automation WHERE id = 1) = 1
		ON CONFLICT(day) DO NOTHING RETURNING day
	`).bind(day, new Date().toISOString()).first());
	if (!claimed) return;

	try {
		const existing = await articleTitles(env);
		const { results: usedTopics } = await env.db.prepare(`
			SELECT topic_slug AS slug FROM site_content_automation_runs
			WHERE topic_slug IS NOT NULL AND status IN ('succeeded', 'topics-exhausted')
		`).all();
		const usedSlugs = new Set([...existing, ...usedTopics].map(row => row.slug));
		const curated = dailyTopics.find(([slug, title]) => !usedSlugs.has(slug)
			&& !existing.some(article => similarArticleTitle(title, article.title)));
		const direction = dailyTopics[Math.floor(Date.parse(day) / 86_400_000) % dailyTopics.length][1];
		const slug = curated?.[0] ?? `mail-guide-${day}`;
		const topic = curated?.[1] ?? `围绕「${direction}」选择一个尚未写过的更具体问题。已用标题（仅供查重）：${JSON.stringify(existing.slice(0, 40).map(row => row.title))}`;
		const draft = readArticleText(await requestArticleAI(env,
			draftingPolicy + ' 字段仅为 title、seoTitle、description、body。',
			topic, 2400), true);

		if (existing.some(article => similarArticleTitle(draft.title, article.title))) {
			await env.db.prepare("UPDATE site_content_automation_runs SET status = 'topics-exhausted', topic_slug = ? WHERE day = ?")
				.bind(slug, day).run();
			return;
		}

		const updatedAt = new Date().toISOString();
		await env.db.batch([
			env.db.prepare(`
				INSERT INTO site_content_articles (slug, title, seo_title, description, body, published, published_at, updated_at)
				SELECT ?, ?, ?, ?, ?, 0, NULL, ? WHERE NOT EXISTS (
					SELECT 1 FROM site_content_articles WHERE title = ? COLLATE NOCASE
				)
			`).bind(slug, draft.title, draft.seoTitle, draft.description, draft.body, updatedAt, draft.title),
			env.db.prepare(`
				UPDATE site_content_automation_runs
				SET status = CASE WHEN changes() = 1 THEN 'succeeded' ELSE 'topics-exhausted' END,
					topic_slug = ?,
					draft_id = CASE WHEN changes() = 1 THEN (SELECT id FROM site_content_articles WHERE slug = ?) ELSE NULL END
				WHERE day = ?
			`).bind(slug, slug, day)
		]);
	} catch (error) {
		await env.db.prepare("UPDATE site_content_automation_runs SET status = 'failed' WHERE day = ?").bind(day).run();
		console.error('Daily article draft generation failed', error.name);
	}
}

const imageTypes = {
	jpeg: { extension: 'jpg', signature: bytes => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
	png: { extension: 'png', signature: bytes => [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value) },
	webp: { extension: 'webp', signature: bytes => String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP' }
};

const siteContentService = {
	async adminData(env) {
		const settings = await getSettings(env);
		const { results } = await withContentTables(env, db => db.prepare(`
			SELECT ${articleSummaryFields} FROM site_content_articles ORDER BY updated_at DESC, id DESC
		`).all());
		return { settings, articles: results.map(adminArticle), aiAvailable: typeof env.ai?.run === 'function' };
	},

	async saveSettings(env, input) {
		if (!input || Array.isArray(input) || typeof input !== 'object') throw new BizError('站点设置无效。');
		const patch = {};
		for (const [key, [label, limit]] of Object.entries(siteTextFields)) {
			if (Object.hasOwn(input, key)) patch[key] = readText(input[key], label, limit);
		}
		for (const key of ['contactEmail', 'privacyEmail']) {
			if (patch[key] && !/^[a-z0-9.!#$%&'*+/=^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(patch[key])) {
				throw new BizError(`请输入有效的${siteTextFields[key][0]}。`);
			}
		}
		if (Object.hasOwn(input, 'shareImage')) patch.shareImage = readImage(input.shareImage);
		if (Object.hasOwn(input, 'slides')) {
			if (!Array.isArray(input.slides) || input.slides.length > 12) throw new BizError('最多可保存 12 张轮播图片。');
			patch.slides = input.slides.map(slide => ({
				image: readImage(slide?.image, true),
				alt: readText(slide?.alt, '图片说明', 160),
				link: readSlideLink(slide?.link),
				enabled: slide?.enabled === true
			}));
		}
		await withContentTables(env, db => db.prepare('UPDATE site_content_settings SET settings = json_patch(settings, ?) WHERE id = 1')
			.bind(JSON.stringify(patch)).run());
		return getSettings(env);
	},

	async uploadImage(c, input) {
		const image = input?.image;
		if (typeof image !== 'string' || image.length > Math.ceil(maxSiteImageBytes / 3) * 4 + 64) {
			throw new BizError('请选择不超过 4 MB 的 JPEG、PNG 或 WebP 图片。');
		}
		const prefix = /^data:image\/(jpeg|png|webp);base64,/.exec(image);
		if (!prefix) throw new BizError('请选择 JPEG、PNG 或 WebP 图片。');
		const format = imageTypes[prefix[1]];
		let bytes;
		try {
			bytes = fileUtils.base64ToUint8Array(image.slice(prefix[0].length));
		} catch {
			throw new BizError('图片内容无法读取。');
		}
		if (bytes.byteLength > maxSiteImageBytes || !format.signature(bytes)) {
			throw new BizError('图片格式有误，或文件超过 4 MB。');
		}
		const key = `static/site-content/${await fileUtils.getBuffHash(bytes)}.${format.extension}`;
		await r2Service.putObj(c, key, bytes.buffer, { contentType: `image/${prefix[1]}` });
		return { url: `/${key}` };
	},

	async adminReadArticle(env, value) {
		const id = readArticleId(value);
		const row = await withContentTables(env, db => db.prepare(`
			SELECT ${articleSummaryFields}, body FROM site_content_articles WHERE id = ?
		`).bind(id).first());
		if (!row) throw new BizError('文章不存在。', 404);
		return adminArticle(row);
	},

	async saveArticle(env, input) {
		const { slug, title, seoTitle, description, body } = readArticle(input);
		const published = input.published === true ? 1 : 0;
		const now = new Date().toISOString();
		const firstPublished = published ? now : null;
		let row;
		try {
			if (input.id == null) {
				row = await withContentTables(env, db => db.prepare(`
					INSERT INTO site_content_articles (slug, title, seo_title, description, body, published, published_at, updated_at)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${articleSummaryFields}, body
				`).bind(slug, title, seoTitle, description, body, published, firstPublished, now).first());
			} else {
				const id = readArticleId(input.id);
				row = await withContentTables(env, db => db.prepare(`
					UPDATE site_content_articles SET slug = ?, title = ?, seo_title = ?, description = ?, body = ?, published = ?,
						published_at = COALESCE(published_at, ?), updated_at = ?
					WHERE id = ? AND (published_at IS NULL OR slug = ?)
					RETURNING ${articleSummaryFields}, body
				`).bind(slug, title, seoTitle, description, body, published, firstPublished, now, id, slug).first());
				if (!row) {
					await this.adminReadArticle(env, id);
					throw new BizError('已发布过的文章不能修改链接。');
				}
			}
		} catch (error) {
			if (/UNIQUE constraint failed: site_content_articles\.slug/i.test(`${error.message} ${error.cause?.message ?? ''}`)) {
				throw new BizError('文章链接已被使用。', 409);
			}
			throw error;
		}
		return adminArticle(row);
	},

	async deleteArticle(env, value) {
		const id = readArticleId(value);
		await withContentTables(env, db => db.prepare('DELETE FROM site_content_articles WHERE id = ?').bind(id).run());
	},

	getAutomation,

	async setAutomation(env, input) {
		if (typeof input?.enabled !== 'boolean') throw new BizError('请选择是否启用每日草稿。');
		await withContentTables(env, db => db.prepare('UPDATE site_content_automation SET enabled = ? WHERE id = 1')
			.bind(input.enabled ? 1 : 0).run());
		return getAutomation(env);
	},

	async checkArticle(env, input) {
		const id = input?.id == null ? null : readArticleId(input.id);
		const slug = readText(input?.slug, '文章链接', 96);
		const article = { slug, ...readArticleText(input) };
		return { issues: articleQuality(article, await articleTitles(env, id)) };
	},

	async optimizeArticle(env, input) {
		const article = readArticleText(input, true);
		const instructions = draftingPolicy + ' 优化提供的草稿，保留可辨认的事实、原有来源和实操步骤。把无依据的保证改为有条件的表述。字段仅为 title、seoTitle、description、body。';
		const optimized = await requestArticleAI(env, instructions, JSON.stringify(article), 4000);
		return readArticleText(optimized, true);
	},

	async draftArticle(env, input) {
		const topic = readText(input?.topic, '文章主题', 300, true);
		const draft = await requestArticleAI(env, draftingPolicy
			+ ' 字段为 slug（小写英文短链接，用连字符分隔）、title、seoTitle、description、body。', topic, 1800);
		return readArticle(draft);
	}
};

export default siteContentService;
