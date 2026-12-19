import BizError from '../error/biz-error';
import fileUtils from '../utils/file-utils';
import r2Service from './r2-service';
import { starterArticles } from './site-content-seed.js';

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
		if (!/no such table: (?:main\.)?site_content_(settings|articles)/i.test(message)) throw error;
		await initialize(env.db);
		return operation(env.db);
	}
}

async function getSettings(env) {
	const row = await withContentTables(env, db => db.prepare('SELECT settings FROM site_content_settings WHERE id = 1').first());
	const stored = JSON.parse(row?.settings ?? '{}') ?? {};
	return Object.fromEntries(Object.entries(emptySettings).map(([key, fallback]) => [key, stored[key] ?? fallback]));
}

export async function readSiteSettings(env) {
	const settings = await getSettings(env);
	return { ...settings, slides: settings.slides.filter(slide => slide.enabled) };
}

export async function listPublishedArticles(env) {
	const { results } = await withContentTables(env, db => db.prepare(`
		SELECT slug, title, seo_title AS seoTitle, description, published_at AS publishedAt, updated_at AS updatedAt
		FROM site_content_articles WHERE published = 1 ORDER BY published_at DESC, id DESC
	`).all());
	return results;
}

export function readPublishedArticle(env, slug) {
	if (typeof slug !== 'string' || slug.length > 96 || !articleSlug.test(slug)) return null;
	return withContentTables(env, db => db.prepare(`
		SELECT slug, title, seo_title AS seoTitle, description, body, published_at AS publishedAt, updated_at AS updatedAt
		FROM site_content_articles WHERE slug = ? AND published = 1
	`).bind(slug).first());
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

function readArticle(input) {
	const slug = readText(input?.slug, '文章链接', 96, true);
	if (!articleSlug.test(slug)) throw new BizError('文章链接只支持小写英文字母、数字和连接号。');
	return {
		slug,
		title: readText(input.title, '文章标题', 120, true),
		seoTitle: readText(input.seoTitle, 'SEO 标题', 120),
		description: readText(input.description, '文章摘要', 320),
		body: readText(input.body, '文章正文', 30000, true)
	};
}

function readArticleId(value) {
	if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
		throw new BizError('文章编号无效。');
	}
	return Number(value);
}

function adminArticle(row) {
	return { ...row, published: row.published === 1 };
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

	async draftArticle(env, input) {
		const topic = readText(input?.topic, '文章主题', 300, true);
		if (typeof env.ai?.run !== 'function') throw new BizError('当前 Worker 未启用 Workers AI，可以手动撰写文章。');
		let draft;
		try {
			const result = await env.ai.run(env.ai_model || '@cf/meta/llama-3.1-8b-instruct-fast', {
				messages: [
					{ role: 'system', content: '你是邮箱帮助中心的编辑。只接受域名邮箱的正常设置、使用、管理和收发排查主题，不生成滥用邮件或规避防护的指南。拒绝其他主题时只返回 {"error":true}。输出有效 JSON 对象，字段为 slug（小写英文短链接，用连字符分隔）、title（中文标题）、seoTitle（中文 SEO 标题）、description（简短摘要）、body（简体中文纯文本正文，用空行分段，可用纯文本小标题，不写 HTML 或 Markdown 标签）。写一篇实用草稿，不虚构产品功能或保证索引和排名。' },
					{ role: 'user', content: topic }
				],
				temperature: 0.4,
				max_tokens: 1800
			});
			const content = typeof result === 'string' ? result : result?.response;
			draft = typeof content === 'string' ? JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')) : content;
		} catch {
			throw new BizError('AI 未返回有效草稿，请重试或手动撰写。');
		}
		if (draft?.error) throw new BizError('请填写域名邮箱使用、管理或排查相关的主题。');
		if (!draft || typeof draft !== 'object') throw new BizError('AI 未返回有效草稿，请重试或手动撰写。');
		return readArticle(draft);
	}
};

export default siteContentService;
