import {articleQuality} from './article-editorial.js';

const normalize = text => String(text || '').normalize('NFKC').toLowerCase()
    .replace(/https?:\/\/\S+/gu, '').replace(/[^\p{L}\p{N}]/gu, '');

function shingles(text) {
    const normalized = normalize(text);
    return new Set(Array.from({length: Math.max(0, normalized.length - 3)}, (_, i) => normalized.slice(i, i + 4)));
}

export function overlappingArticleBody(body, previous) {
    const current = shingles(body);
    if (current.size < 100) return false;
    return previous.some(article => {
        const earlier = shingles(article.body);
        if (earlier.size < 100) return false;
        const shared = [...current].filter(part => earlier.has(part)).length;
        return shared / Math.min(current.size, earlier.size) >= 0.65;
    });
}

// Context is rebuilt from public articles, not private mail or an external memory service.
export function articleMemoryContext(articles) {
    return articles.slice(0, 12).map(({title, description, body}) => ({
        title: String(title || '').slice(0, 120),
        description: String(description || '').slice(0, 200),
        excerpt: String(body || '').slice(0, 480)
    }));
}

export function autoPublicationIssues(article, history) {
    const issues = articleQuality(article, history).filter(issue => issue.level === 'warning').map(issue => issue.message);
    if (!article.seoTitle || !article.description || article.description.length < 18) issues.push('SEO 标题或摘要不完整。');
    if (normalize(article.body).length < 220 || article.body.split(/\n\s*\n/u).filter(p => p.trim()).length < 3) {
        issues.push('正文信息不足，请补充适用条件、操作和确认结果的方法。');
    }
    if (/待核实|待补充|待填写|\b(?:TODO|TBD|fact.?check needed)\b/iu.test(article.body)) issues.push('正文仍包含待核实内容或占位文字。');
    if (overlappingArticleBody(article.body, history)) issues.push('正文与近期已发布文章重合较多，需要调整选题与内容。');
    return issues;
}

/** No human approval records are created. Publication is a separate, guarded operation. */
export async function runAutomaticPublication({id, read, translate, polish, save, history, assess, publish}) {
    const versions = [];
    let source = await read(id);
    for (const language of ['zh', 'en', 'ru', 'ja']) {
        const draft = language === 'zh' ? source : await translate(source.id, language);
        const prior = await history(language);
        const edited = await polish(draft, source, articleMemoryContext(prior));
        const article = await save({...draft, ...edited, expectedVersion: draft.version, published: false});
        if (language === 'zh') source = article;
        const reasons = autoPublicationIssues(article, prior);
        if (!reasons.length) {
            const result = await assess(article, source, articleMemoryContext(prior));
            if (result.approved !== true || !Array.isArray(result.reasons) || result.reasons.length) {
                reasons.push(...(Array.isArray(result.reasons) ? result.reasons.filter(reason => typeof reason === 'string').slice(0, 5) : []));
                if (!reasons.length) reasons.push('自动内容检查未通过，请人工核对。');
            }
        }
        if (reasons.length) return {status: 'needs-review', reasons: reasons.slice(0, 6).map(reason => `${language}: ${reason.slice(0, 200)}`)};
        versions.push(article);
    }
    const published = await publish(versions);
    return published ? {status: 'auto-published', reasons: []}
        : {status: 'needs-review', reasons: ['自动发布已关闭，或生成期间稿件发生变化；全部版本保留为草稿。']};
}
