import BizError from '../error/biz-error';

const languages = ['zh', 'en', 'ru', 'ja'];
const groupColumn = `COALESCE((SELECT translation_group FROM site_content_article_locales WHERE article_id = a.id), 'article-' || a.id)`;

export async function versionOf(article) {
	const input = JSON.stringify(['slug', 'title', 'seoTitle', 'description', 'body', 'language', 'translationGroup'].map(key => article[key] ?? ''));
	const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
	return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function createArticleWorkflow({withContentTables, articleSummaryFields, adminArticle, readArticleId, service}) {
	async function detail(env, article) {
		const version = await versionOf(article);
		const record = await withContentTables(env, db => db.prepare('SELECT * FROM site_content_article_workflow WHERE article_id = ?').bind(article.id).first());
		return {...article, version, reviewed: record?.reviewed_version === version,
			sourceId: record?.source_id ?? null, sourceVersion: record?.source_version ?? null};
	}

	async function group(env, value) {
		const original = await service.adminReadArticle(env, value);
		const {results} = await withContentTables(env, db => db.prepare(`
			SELECT ${articleSummaryFields}, body FROM site_content_articles
			WHERE COALESCE((SELECT translation_group FROM site_content_article_locales WHERE article_id = site_content_articles.id), 'article-' || id) = ?
			ORDER BY id`).bind(original.translationGroup).all());
		const detailed = await Promise.all(results.map(row => detail(env, adminArticle(row))));
		const chinese = detailed.find(article => article.language === 'zh');
		const versions = detailed.map(({body, ...article}) => ({...article,
			sourceCurrent: article.language === 'zh' || Boolean(chinese && article.sourceId === chinese.id && article.sourceVersion === chinese.version)}));
		return {translationGroup: original.translationGroup, versions,
			canPublish: languages.every(code => versions.some(article => article.language === code && article.reviewed && article.sourceCurrent))};
	}

	async function list(env, query = {}) {
		const number = (value, fallback, max) => {
			if (value == null || value === '') return fallback;
			if (!/^\d+$/.test(String(value)) || Number(value) < 1 || Number(value) > max) throw new BizError('分页参数无效。');
			return Number(value);
		};
		const page = number(query.page, 1, 1000000);
		const pageSize = number(query.pageSize, 20, 50);
		const q = String(query.q || '').trim().slice(0, 120);
		const language = query.language || '';
		const state = query.state || '';
		if (language && !languages.includes(language)) throw new BizError('语言筛选无效。');
		if (!['', 'draft', 'published', 'incomplete'].includes(state)) throw new BizError('文章状态筛选无效。');
		const cte = `WITH variants AS (SELECT a.id, a.slug, a.title, a.seo_title AS seoTitle,
			a.published, a.updated_at AS updatedAt, ${groupColumn} AS translationGroup,
			COALESCE(l.language, 'zh') AS language FROM site_content_articles a
			LEFT JOIN site_content_article_locales l ON l.article_id = a.id),
			groups AS (SELECT translationGroup, MAX(updatedAt) AS updatedAt,
			MAX(CASE WHEN instr(lower(title || ' ' || slug || ' ' || seoTitle), lower(?)) > 0 THEN 1 ELSE 0 END) AS matches,
			MAX(CASE WHEN language = ? THEN 1 ELSE 0 END) AS hasLanguage,
			SUM(CASE WHEN published = 0 THEN 1 ELSE 0 END) AS drafts,
			SUM(CASE WHEN published = 1 THEN 1 ELSE 0 END) AS publishedCount,
			COUNT(DISTINCT language) AS languageCount FROM variants GROUP BY translationGroup),
			filtered AS (SELECT * FROM groups WHERE matches = 1 AND (? = '' OR hasLanguage = 1)
			AND (? = '' OR (? = 'draft' AND drafts > 0) OR (? = 'published' AND publishedCount > 0) OR (? = 'incomplete' AND languageCount < 4)))`;
		const bindings = [q, language, language, state, state, state, state];
		const [countResult, itemsResult] = await withContentTables(env, db => db.batch([
			db.prepare(`${cte} SELECT COUNT(*) AS total FROM filtered`).bind(...bindings),
			db.prepare(`${cte}, selected AS (SELECT * FROM filtered ORDER BY updatedAt DESC, translationGroup LIMIT ? OFFSET ?)
				SELECT v.* FROM variants v JOIN selected s ON s.translationGroup = v.translationGroup
				ORDER BY s.updatedAt DESC, v.translationGroup, CASE v.language WHEN 'zh' THEN 0 ELSE 1 END, v.id`)
				.bind(...bindings, pageSize, (page - 1) * pageSize)
		]));
		const groups = new Map();
		for (const raw of itemsResult.results) {
			const article = adminArticle(raw);
			if (!groups.has(article.translationGroup)) groups.set(article.translationGroup, {id: article.id, title: article.title,
				translationGroup: article.translationGroup, versions: []});
			groups.get(article.translationGroup).versions.push(article);
		}
		return {items: [...groups.values()], total: countResult.results[0].total, page, pageSize};
	}

	async function review(env, input) {
		const article = await service.adminReadArticle(env, input?.id);
		if (!article.title.trim() || !article.body.trim()) throw new BizError('请先补齐标题与正文，再审核文章。');
		if (!input?.version || input.version !== article.version) throw new BizError('文章已变更，请重新打开并审核。', 409);
		const related = await group(env, article.id);
		const source = related.versions.find(item => item.language === 'zh');
		if (article.language !== 'zh' && (!source?.reviewed || input.sourceVersion !== source.version)) {
			throw new BizError('请先确认最新中文原稿，再对照原稿审核翻译。', 409);
		}
		// The reviewer explicitly confirms comparison against the current Chinese revision.
		// Recheck the content hash after the conditional write, including legacy-brand normalization.
		await env.db.prepare(`INSERT INTO site_content_article_workflow (article_id, reviewed_version, source_id, source_version)
			SELECT id, ?, ?, ? FROM site_content_articles WHERE id = ? AND updated_at = ?
			AND slug = ?
			ON CONFLICT(article_id) DO UPDATE SET reviewed_version = excluded.reviewed_version,
			source_id = excluded.source_id, source_version = excluded.source_version`)
			.bind(article.version, source?.id ?? article.id, source?.version ?? article.version, article.id, article.updatedAt,
				article.slug).run();
		const saved = await service.adminReadArticle(env, article.id);
		if (!saved.reviewed || saved.version !== article.version) throw new BizError('审核期间文章已变更，请重新打开。', 409);
		return saved;
	}

	async function publish(env, input) {
		const current = await group(env, readArticleId(input?.id));
		if (!current.canPublish || current.versions.length !== 4) throw new BizError('请补齐中英俄日四个版本，并逐一审核最新内容后发布。', 409);
		if (!Array.isArray(input?.versions) || input.versions.length !== 4 || current.versions.some(item =>
			!input.versions.some(expected => expected.id === item.id && expected.version === item.version))) {
			throw new BizError('文章组已变更，请刷新并重新确认发布。', 409);
		}
		const chinese = current.versions.find(item => item.language === 'zh');
		const clauses = current.versions.map(() => `(w.article_id = ? AND w.reviewed_version = ? AND
			(w.article_id = ? OR (w.source_id = ? AND w.source_version = ?)))`).join(' OR ');
		const bindings = current.versions.flatMap(item => [item.id, item.version, chinese.id, chinese.id, chinese.version]);
		const now = new Date().toISOString();
		const {results} = await env.db.prepare(`UPDATE site_content_articles SET published = 1,
			published_at = COALESCE(published_at, ?)
			WHERE id IN (${current.versions.map(() => '?').join(',')})
			AND (SELECT COUNT(*) FROM site_content_articles a JOIN site_content_article_workflow w ON w.article_id = a.id
				WHERE ${groupColumn} = ? AND (${clauses})) = 4
			AND (SELECT COUNT(*) FROM site_content_articles a WHERE ${groupColumn} = ?) = 4
			RETURNING id`).bind(now, ...current.versions.map(item => item.id), current.translationGroup, ...bindings, current.translationGroup).all();
		if (results.length !== 4) throw new BizError('发布期间文章已变更，未发布任何版本，请重新审核。', 409);
		return group(env, chinese.id);
	}
	return {detail, group, list, review, publish};
}
