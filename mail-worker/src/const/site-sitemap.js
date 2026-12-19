import {articleUrl, homeAlternates, homeLocales} from './site-locales.js';

const escapeXml = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[character]));

export function renderSiteSitemap(origin, articles = []) {
    const absolute = path => new URL(path, origin).href;
    const homeVersions = homeAlternates(origin);
    const helpVersions = homeLocales.map(locale => ({language:locale.language, href:absolute(locale.path + 'help/')}));
    const pages = [
        ...homeLocales.map(locale => ({href:absolute(locale.path), alternates:homeVersions})),
        ...helpVersions.map(item => ({href:item.href, alternates:helpVersions})),
        {href:absolute('/contact/')},
    ];
    const published = articles.filter(article => (article.published === true || article.published === 1) &&
        homeLocales.some(locale => locale.code === article.language));
    const groups = new Map();
    const key = article => article.translationGroup || `article-${article.id ?? article.slug}`;
    for (const article of published) {
        if (!groups.has(key(article))) groups.set(key(article), []);
        groups.get(key(article)).push(article);
    }
    const alternates = new Map([...groups].map(([group, variants]) => [group,
        homeLocales.flatMap(locale => {
            const article = variants.find(item => item.language === locale.code);
            return article ? [{language:locale.language, href:absolute(articleUrl(article.slug, article.language))}] : [];
        })
    ]));
    for (const article of published) pages.push({href:absolute(articleUrl(article.slug, article.language)),
        modified:article.updatedAt, alternates:alternates.get(key(article))});
    const urls = pages.map(page => '<url><loc>' + escapeXml(page.href) + '</loc>' +
        (page.modified && Number.isFinite(Date.parse(page.modified)) ? `<lastmod>${escapeXml(page.modified)}</lastmod>` : '') +
        (page.alternates || []).map(item => `<xhtml:link rel="alternate" hreflang="${escapeXml(item.language)}" href="${escapeXml(item.href)}"/>`).join('') +
        '</url>').join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}
