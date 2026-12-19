import { listPublishedArticles, readPublishedArticle, readSiteSettings } from '../service/site-content-service.js';
import { siteBrand } from '../const/site-brand.js';

const helpTitle = `邮箱文章 · ${siteBrand}`;
const helpDescription = '学习如何接入自定义域名邮箱、排查收件问题和配置邮件转发。';
const scalarEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeMarkup = (value) => String(value).replace(/[&<>"']/g, (character) => scalarEscapes[character]);
const articlePath = (slug) => `/help/${encodeURIComponent(slug)}/`;

function asset(env, request, pathname) {
	return env.assets.fetch(new Request(new URL(pathname, request.url)));
}

async function siteOrigin(env, request) {
	const response = await asset(env, request, '/qixin-site.json');
	if (response.ok && response.headers.get('Content-Type')?.includes('application/json')) {
		const { origin } = await response.json();
		if (origin) return origin;
	}
	return new URL(request.url).origin;
}

function responseFor(request, body, contentType, status = 200, otherHeaders = {}) {
	return new Response(request.method === 'HEAD' ? null : body, {
		status,
		headers: { 'Content-Type': contentType, 'Cache-Control': 'no-cache', ...otherHeaders },
	});
}

function pageWithMetadata(request, template, metadata, decorate = (rewriter) => rewriter, status = 200) {
	const { title, description, canonical, image, article, websiteName } = metadata;
	const meta = [
		`<link rel="canonical" href="${escapeMarkup(canonical)}">`,
		`<meta property="og:url" content="${escapeMarkup(canonical)}">`,
		`<meta property="og:image" content="${escapeMarkup(image)}">`,
		'<meta name="twitter:card" content="summary_large_image">',
	];
	const schemas = [];
	if (websiteName) {
		schemas.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: websiteName, url: canonical });
	}
	if (article) {
		schemas.push({
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			mainEntityOfPage: canonical,
			headline: article.title,
			description: article.description,
			datePublished: article.publishedAt,
			dateModified: article.updatedAt,
			publisher: { '@type': 'Organization', name: siteBrand },
		});
	}
	for (const schema of schemas) {
		meta.push(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`);
	}

	let rewriter = new HTMLRewriter()
		.on('link[rel="canonical"], meta[property="og:url"], meta[property="og:image"], meta[name="twitter:card"]', {
			element(element) { element.remove(); },
		})
		.on('head', { element(element) { element.append(meta.join('\n'), { html: true }); } });
	if (title) {
		rewriter = rewriter
			.on('title', { element(element) { element.setInnerContent(title); } })
			.on('meta[property="og:title"]', { element(element) { element.setAttribute('content', title); } });
	}
	if (description) {
		rewriter = rewriter.on('meta[name="description"], meta[property="og:description"]', {
			element(element) { element.setAttribute('content', description); },
		});
	}
	if (websiteName) {
		rewriter = rewriter.on('meta[property="og:site_name"]', {
			element(element) { element.setAttribute('content', websiteName); },
		});
	}
	if (article) {
		rewriter = rewriter.on('meta[property="og:type"]', { element(element) { element.setAttribute('content', 'article'); } });
	}
	const page = decorate(rewriter).transform(template);
	const headers = status === 404 ? { 'X-Robots-Tag': 'noindex' } : {};
	return responseFor(request, page.body, 'text/html; charset=utf-8', status, headers);
}

function helpDetail(article) {
	const body = article.body.trim().split(/\r?\n\s*\r?\n/).map((block) => {
		const lines = block.split(/\r?\n/);
		const heading = lines[0].match(/^##\s+(.+)$/);
		if (!heading) return `<p>${lines.map(escapeMarkup).join('<br>')}</p>`;
		const paragraph = lines.length > 1 ? `<p>${lines.slice(1).map(escapeMarkup).join('<br>')}</p>` : '';
		return `<h2>${escapeMarkup(heading[1])}</h2>${paragraph}`;
	}).join('\n');
	const date = article.updatedAt.slice(0, 10);
	return `<article class="article-body"><p class="article-date">更新于 <time datetime="${escapeMarkup(date)}">${escapeMarkup(date)}</time></p>${body}</article>`;
}

function helpList(articles) {
	if (!articles.length) return '<p class="article-empty">暂无已发布的邮箱文章。</p>';
	return `<div class="article-grid">${articles.map((article) => `
		<article class="article-card">
			<h2><a href="${articlePath(article.slug)}">${escapeMarkup(article.title)}</a></h2>
			${article.description ? `<p>${escapeMarkup(article.description)}</p>` : ''}
		</article>`).join('')}</div>`;
}

async function renderHelp(request, env, origin, slug) {
	const template = await asset(env, request, '/help/');
	if (!template.ok) return template;

	const article = slug ? await readPublishedArticle(env, slug) : null;
	const missing = slug && !article;
	const heading = missing ? '文章未找到' : article?.title || '邮箱文章';
	const description = missing ? '文章可能已下线，可以返回邮箱文章列表。' : article
		? article.description || article.body.replace(/^##\s+/gm, '').replace(/\s+/g, ' ').trim().slice(0, 160)
		: helpDescription;
	const content = missing ? '' : article ? helpDetail(article) : helpList(await listPublishedArticles(env));
	const metadata = {
		title: missing ? `文章未找到 · ${siteBrand}` : article ? article.seoTitle || article.title : helpTitle,
		description,
		canonical: new URL(slug ? articlePath(slug) : '/help/', origin).href,
		image: new URL('/qixin-share.png', origin).href,
		article: article && { ...article, description },
	};

	return pageWithMetadata(request, template, metadata, (rewriter) => rewriter
		.on('[data-page-heading]', { element(element) { element.setInnerContent(heading); } })
		.on('[data-page-summary]', { element(element) { element.setInnerContent(description); } })
		.on('[data-article-content]', { element(element) { element.setInnerContent(content, { html: true }); } }),
	missing ? 404 : 200);
}

async function publicSettings(env) {
	try {
		return await readSiteSettings(env);
	} catch (error) {
		console.error('Could not read public site settings', error);
		return {};
	}
}

async function renderHome(request, env, origin) {
	const template = await asset(env, request, '/');
	if (!template.ok) return template;
	const settings = await publicSettings(env);
	const siteData = JSON.stringify(settings).replace(/</g, '\\u003c');
	return pageWithMetadata(request, template, {
		title: settings.seoTitle,
		description: settings.seoDescription,
		websiteName: settings.homeBrand || siteBrand,
		canonical: new URL('/', origin).href,
		image: new URL(settings.shareImage || '/qixin-share.png', origin).href,
	}, (rewriter) => {
		rewriter.on('body', {
			element(element) {
				element.append(`<script type="application/json" id="site-content-data">${siteData}</script>`, { html: true });
			},
		});
		if (settings.homeBrand || settings.homeHeadline || settings.homeDescription) {
			rewriter.on('noscript[data-home-fallback]', {
				element(element) {
					const brand = escapeMarkup(settings.homeBrand || siteBrand);
					const headline = escapeMarkup(settings.homeHeadline || '自定义域名，多邮箱集中收发。');
					const description = escapeMarkup(settings.homeDescription || '在一个工作台切换邮箱、搜索邮件并设置转发。');
					element.setInnerContent(`<style>#loading-first{display:none}</style><main><h1>${brand}</h1><p>${headline}</p><p>${description}</p><p><a href="/help/">帮助中心</a> · <a href="/contact/">联系我们</a> · <a href="/terms/">服务协议</a> · <a href="/privacy/">隐私政策</a></p></main>`, { html: true });
				},
			});
		}
		return rewriter;
	});
}

async function renderInfoPage(request, env, origin, pathname) {
	const template = await asset(env, request, pathname);
	if (!template.ok) return template;
	const { operatorName, contactEmail, privacyEmail, privacyRetention } = await publicSettings(env);
	return pageWithMetadata(request, template, {
		canonical: new URL(pathname, origin).href,
		image: new URL('/qixin-share.png', origin).href,
	}, (rewriter) => {
		if (operatorName) {
			rewriter.on('[data-operator-info]', { element(element) { element.removeAttribute('hidden'); } })
				.on('[data-operator-name]', { element(element) { element.setInnerContent(operatorName); } });
		}
		if (contactEmail) {
			rewriter.on('[data-support-fallback]', { element(element) { element.remove(); } })
				.on('[data-support-contact]', { element(element) { element.removeAttribute('hidden'); } })
				.on('[data-support-email]', { element(element) {
					element.setAttribute('href', `mailto:${encodeURIComponent(contactEmail).replace('%40', '@')}`);
					element.setInnerContent(contactEmail);
				} });
		}
		if (privacyEmail) {
			rewriter.on('[data-privacy-contact]', { element(element) { element.removeAttribute('hidden'); } })
				.on('[data-privacy-email]', { element(element) {
					element.setAttribute('href', `mailto:${encodeURIComponent(privacyEmail).replace('%40', '@')}`);
					element.setInnerContent(privacyEmail);
				} });
		}
		if (privacyRetention) {
			rewriter.on('[data-retention-info]', { element(element) { element.removeAttribute('hidden'); } })
				.on('[data-privacy-retention]', { element(element) { element.setInnerContent(privacyRetention); } });
		}
		return rewriter;
	});
}

export async function serveSitePage(request, env, url) {
	const pathname = url.pathname;
	const infoMatch = pathname.match(/^\/(contact|terms|privacy)(?:\/(?:index\.html)?)?$/);
	if (pathname !== '/' && pathname !== '/index.html' && pathname !== '/robots.txt' &&
		pathname !== '/sitemap.xml' && pathname !== '/help' && !pathname.startsWith('/help/') && !infoMatch) {
		return null;
	}
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return responseFor(request, 'Method Not Allowed', 'text/plain; charset=utf-8', 405, { Allow: 'GET, HEAD' });
	}
	const helpMatch = pathname.match(/^\/help\/([a-z0-9]+(?:-[a-z0-9]+)*)(\/)?$/);
	if (infoMatch && !pathname.endsWith('/')) {
		const redirect = new URL(url);
		redirect.pathname = `/${infoMatch[1]}/`;
		return Response.redirect(redirect, 308);
	}
	if (pathname === '/index.html' || pathname === '/help' || pathname === '/help/index.html' || (helpMatch && !helpMatch[2])) {
		const redirect = new URL(url);
		redirect.pathname = pathname === '/index.html' ? '/' : helpMatch ? articlePath(helpMatch[1]) : '/help/';
		return Response.redirect(redirect, 308);
	}

	try {
		const origin = await siteOrigin(env, request);
		if (pathname === '/') return await renderHome(request, env, origin);
		if (infoMatch) return await renderInfoPage(request, env, origin, pathname);
		if (pathname === '/robots.txt') {
			return responseFor(request, `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`, 'text/plain; charset=utf-8');
		}
		if (pathname === '/sitemap.xml') {
			const articles = await listPublishedArticles(env);
			const pages = [{ path: '/' }, { path: '/help/' }, { path: '/contact/' }, ...articles.map((article) => ({
				path: articlePath(article.slug),
				modified: article.updatedAt,
			}))];
			const urls = pages.map(({ path, modified }) => `<url><loc>${escapeMarkup(new URL(path, origin).href)}</loc>` +
				(modified ? `<lastmod>${escapeMarkup(modified)}</lastmod>` : '') + '</url>').join('\n');
			return responseFor(request,
				`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
				'application/xml; charset=utf-8');
		}
		if (pathname === '/help/' || helpMatch) return await renderHelp(request, env, origin, helpMatch?.[1]);
		return responseFor(request, 'Not Found', 'text/plain; charset=utf-8', 404, { 'X-Robots-Tag': 'noindex' });
	} catch (error) {
		console.error('Could not serve public site page', error);
		return responseFor(request, '页面暂时不可用', 'text/plain; charset=utf-8', 503, { 'Retry-After': '60' });
	}
}
