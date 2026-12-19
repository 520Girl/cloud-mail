import { listPublishedArticles, publishedTranslations, readPublishedArticle, readSiteSettings } from '../service/site-content-service.js';
import { siteBrand } from '../const/site-brand.js';
import { articleUrl, homeAlternates, homeLocales, resolveHomeLocale, translatedHomeLocales } from '../const/site-locales.js';

import { articleCopy } from '../const/article-locales.js';
import { renderSiteSitemap } from '../const/site-sitemap.js';
const scalarEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeMarkup = (value) => String(value).replace(/[&<>"']/g, (character) => scalarEscapes[character]);
const articlePath = articleUrl;
const languageNav = `<nav aria-label="语言版本">${homeLocales.map(({path, language, label}) =>
	`<a href="${path}" lang="${language}" hreflang="${language}" data-site-language="${language}">${label}</a>`).join(' · ')}</nav>`;

function filingFooter(settings) {
	const links = [];
	if (settings.icpFiling) links.push(`<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">${escapeMarkup(settings.icpFiling)}</a>`);
	if (settings.telecomLicense) links.push(`<a href="https://dxzhgl.miit.gov.cn/" target="_blank" rel="noopener">${escapeMarkup(settings.telecomLicense)}</a>`);
	if (settings.publicSecurityFiling) {
		const code = settings.publicSecurityFiling.match(/\b\d{14}\b/)?.[0] || '';
		links.push(`<a href="https://beian.mps.gov.cn/#/query/webSearch?code=${code}" target="_blank" rel="noopener"><img src="/public-security-filing.png" width="18" height="20" alt="">${escapeMarkup(settings.publicSecurityFiling)}</a>`);
	}
	if (settings.copyright) links.push(`<span>${escapeMarkup(settings.copyright)}</span>`);
	return links.length ? `<footer class="site-filings">${links.join('')}</footer>` : '';
}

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
	const { title, description, canonical, image, article, websiteName, language, alternates = [] } = metadata;
	const pageLocale = homeLocales.find(item => item.language === language);
	const meta = [
		`<link rel="canonical" href="${escapeMarkup(canonical)}">`,
		`<meta property="og:url" content="${escapeMarkup(canonical)}">`,
		`<meta property="og:image" content="${escapeMarkup(image)}">`,
		'<meta name="twitter:card" content="summary_large_image">',
		...(pageLocale ? [`<meta property="og:locale" content="${pageLocale.ogLocale}">`] : []),
		...alternates.map(({language: alternateLanguage, href}) =>
			`<link rel="alternate" hreflang="${escapeMarkup(alternateLanguage)}" href="${escapeMarkup(href)}">`),
	];
	const schemas = [];
	if (websiteName) {
		schemas.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: websiteName, url: canonical, inLanguage: language });
	}
	if (article) {
		schemas.push({
			'@context': 'https://schema.org',
			'@type': 'BlogPosting',
			mainEntityOfPage: canonical,
			headline: article.title,
			inLanguage: language,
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
		.on('link[rel="canonical"], link[rel="alternate"][hreflang], meta[property="og:url"], meta[property="og:image"], meta[property="og:locale"], meta[name="twitter:card"]', {
			element(element) { element.remove(); },
		})
		.on('head', { element(element) { element.append(meta.join('\n'), { html: true }); } });
	if (language) {
		rewriter = rewriter.on('html', { element(element) { element.setAttribute('lang', language); } });
	}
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
	const headers = {};
	if (status === 404) headers['X-Robots-Tag'] = 'noindex';
	if (language) headers['Content-Language'] = language;
	return responseFor(request, page.body, 'text/html; charset=utf-8', status, headers);
}

function articleInlineText(value) {
	let end = 0;
	let result = '';
	for (const match of value.matchAll(/https?:\/\/[^\s<>"'（）)\]]+/gu)) {
		const url = match[0].replace(/[.,;!?，。；！？]+$/u, '');
		result += escapeMarkup(value.slice(end, match.index));
		try {
			const parsed = new URL(url);
			result += parsed.username || parsed.password ? escapeMarkup(url)
				: `<a href="${escapeMarkup(parsed.href)}" target="_blank" rel="noopener noreferrer">${escapeMarkup(url)}</a>`;
		} catch { result += escapeMarkup(url); }
		end = match.index + url.length;
	}
	return result + escapeMarkup(value.slice(end));
}

function helpDetail(article, copy) {
	const body = article.body.trim().split(/\r?\n\s*\r?\n/).map((block) => {
		const lines = block.split(/\r?\n/);
		const heading = lines[0].match(/^##\s+(.+)$/);
		if (!heading) return `<p>${lines.map(articleInlineText).join('<br>')}</p>`;
		const paragraph = lines.length > 1 ? `<p>${lines.slice(1).map(articleInlineText).join('<br>')}</p>` : '';
		return `<h2>${escapeMarkup(heading[1])}</h2>${paragraph}`;
	}).join('\n');
	const date = article.updatedAt.slice(0, 10);
	return `<article class="article-body"><p class="article-date">${copy.updated} <time datetime="${escapeMarkup(date)}">${escapeMarkup(date)}</time></p>${body}</article>`;
}

function helpList(articles, copy) {
	if (!articles.length) return `<p class="article-empty">${copy.empty}</p>`;
	return `<div class="article-grid">${articles.map((article) => `
		<article class="article-card">
			<h2><a href="${articlePath(article.slug, article.language)}">${escapeMarkup(article.title)}</a></h2>
			${article.description ? `<p>${escapeMarkup(article.description)}</p>` : ''}
		</article>`).join('')}</div>`;
}

async function renderHelp(request, env, origin, slug, locale) {
	const template = await asset(env, request, '/help/');
	if (!template.ok) return template;
	const settings = await publicSettings(env);
	const copy = articleCopy[locale.code];
	const brand = locale.code === 'zh' ? siteBrand : locale.code === 'ja' ? 'AiresX メール' : 'AiresX Mail';
	const indexPath = locale.path + 'help/';
	const article = slug ? await readPublishedArticle(env, slug, locale.code) : null;
	const missing = Boolean(slug && !article);
	const heading = missing ? copy.missing : article?.title || copy.title;
	const description = missing ? copy.missingSummary : article
		? article.description || article.body.replace(/^##\s+/gm, '').replace(/\s+/g, ' ').trim().slice(0, 160)
		: copy.summary;
	const translations = article ? await publishedTranslations(env, article) : [];
	const variants = slug ? translations.map(item => ({
		language: homeLocales.find(locale => locale.code === item.language).language,
		href: new URL(articlePath(item.slug, item.language), origin).href
	})) : homeLocales.map(item => ({
		language: item.language, href: new URL(item.path + 'help/', origin).href
	}));
	const choices = slug ? translations.map(item => ({
		...homeLocales.find(locale => locale.code === item.language),
		href: articlePath(item.slug, item.language)
	})) : homeLocales.map(item => ({...item, href: item.path + 'help/'}));
	const navigation = `<nav class="article-languages" aria-label="${copy.languages}">${choices.map(item =>
		`<a href="${escapeMarkup(item.href)}" lang="${item.language}" hreflang="${item.language}" data-site-language="${item.code}"${item.code === locale.code ? ' aria-current="page"' : ''}>${item.label}</a>`
	).join(' · ')}</nav>`;
	const content = missing ? '' : article ? helpDetail(article, copy) : helpList(await listPublishedArticles(env, locale.code), copy);
	return pageWithMetadata(request, template, {
		title: article ? article.seoTitle || article.title : `${heading} · ${brand}`,
		description, language: locale.language, alternates: variants,
		canonical: new URL(slug ? articlePath(slug, locale.code) : indexPath, origin).href,
		image: new URL('/qixin-share.png', origin).href,
		article: article && {...article, description},
	}, rewriter => rewriter
		.on('body', { element(element) { element.append(filingFooter(settings), {html: true}); } })
		.on('.wordmark', { element(element) { element.setAttribute('href', locale.path); } })
		.on('.wordmark span', { element(element) { element.setInnerContent(brand); } })
		.on('meta[property="og:site_name"]', { element(element) { element.setAttribute('content', brand); } })
		.on('[data-page-heading]', { element(element) { element.setInnerContent(heading); } })
		.on('[data-page-summary]', { element(element) { element.setInnerContent(description); element.after(navigation, {html: true}); } })
		.on('[data-article-content]', { element(element) { element.setInnerContent(content, {html: true}); } })
		.on('.site-actions', { element(element) {
			element.setInnerContent(`<a href="${indexPath}">${copy.all}</a> <a href="/contact/">${copy.contact}</a> <a class="button" href="/login?lang=${locale.code === 'zh' ? 'zh' : 'en'}">${copy.login}</a>`, {html: true});
		} }), missing ? 404 : 200);
}

async function publicSettings(env) {
	try {
		return await readSiteSettings(env);
	} catch (error) {
		console.error('Could not read public site settings', error);
		return {};
	}
}

async function renderHome(request, env, origin, locale) {
	const template = await asset(env, request, '/');
	if (!template.ok) return template;
	const settings = await publicSettings(env);
	const siteData = JSON.stringify(settings).replace(/</g, '\\u003c');
	return pageWithMetadata(request, template, {
		title: settings.seoTitle,
		description: settings.seoDescription,
		websiteName: settings.homeBrand || siteBrand,
		language: locale.language,
		alternates: homeAlternates(origin),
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
					element.setInnerContent(`<style>#loading-first{display:none}</style><main><h1>${brand}</h1><p>${headline}</p><p>${description}</p><p><a href="/help/">帮助中心</a> · <a href="/contact/">联系我们</a> · <a href="/terms/">服务协议</a> · <a href="/privacy/">隐私政策</a></p>${languageNav}</main>`, { html: true });
				},
			});
		}
		return rewriter;
	});
}

async function renderLocalizedHome(request, env, origin, locale) {
	const template = await asset(env, request, locale.path);
	if (!template.ok) return template;
	const settings = await publicSettings(env);
	const seo = settings.seoLocales?.[locale.code];
	return pageWithMetadata(request, template, {
		title: seo?.title,
		description: seo?.description,
		language: locale.language,
		alternates: homeAlternates(origin),
		canonical: new URL(locale.path, origin).href,
		image: new URL(settings.shareImage || '/qixin-share.png', origin).href,
	}, rewriter => rewriter.on('body', {
		element(element) { element.append(filingFooter(settings), {html: true}); }
	}));
}

async function renderInfoPage(request, env, origin, pathname) {
	const template = await asset(env, request, pathname);
	if (!template.ok) return template;
	const settings = await publicSettings(env);
	const { operatorName, contactEmail, privacyEmail, privacyRetention } = settings;
	const legalEmail = privacyEmail || contactEmail;
	const brand = settings.homeBrand || siteBrand;
	const infoTitle = { '/terms/': '服务协议', '/privacy/': '隐私政策', '/contact/': '联系我们' }[pathname];
	return pageWithMetadata(request, template, {
		title: infoTitle ? `${infoTitle} · ${brand}` : undefined,
		canonical: new URL(pathname, origin).href,
		image: new URL('/qixin-share.png', origin).href,
	}, (rewriter) => {
		rewriter.on('[data-site-brand]', { element(element) { element.setInnerContent(brand); } });
		rewriter.on('[data-site-url]', { element(element) {
			element.setAttribute('href', new URL('/', origin).href);
			element.setInnerContent(new URL('/', origin).href);
		} });
		rewriter.on('body', { element(element) { element.append(filingFooter(settings), {html: true}); } });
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
		if (legalEmail) {
			rewriter.on('[data-privacy-contact]', { element(element) { element.removeAttribute('hidden'); } })
				.on('[data-privacy-email]', { element(element) {
					element.setAttribute('href', `mailto:${encodeURIComponent(legalEmail).replace('%40', '@')}`);
					element.setInnerContent(legalEmail);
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
	const localizedHelpIndex = pathname.match(/^\/(en|ru|ja)\/help\/index\.html$/);
	const homeLocale = resolveHomeLocale(pathname);
	const localizedHelp = pathname.match(/^\/(en|ru|ja)\/help(?:\/(?:([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/)?)?)?$/);
	const helpLocale = homeLocales.find(locale => locale.code === (localizedHelp?.[1] || 'zh'));
	const translatedPath = translatedHomeLocales.some(locale => pathname.startsWith(locale.path));
	const infoMatch = pathname.match(/^\/(contact|terms|privacy)(?:\/(?:index\.html)?)?$/);
	if (!homeLocale && !translatedPath && pathname !== '/robots.txt' &&
		pathname !== '/sitemap.xml' && pathname !== '/help' && !pathname.startsWith('/help/') && !infoMatch) {
		return null;
	}
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return responseFor(request, 'Method Not Allowed', 'text/plain; charset=utf-8', 405, { Allow: 'GET, HEAD' });
	}
	if (localizedHelpIndex) {
		const redirect = new URL(url);
		redirect.pathname = `/${localizedHelpIndex[1]}/help/`;
		return Response.redirect(redirect, 308);
	}
	const helpMatch = pathname.match(/^\/help\/([a-z0-9]+(?:-[a-z0-9]+)*)(\/)?$/);
	if (localizedHelp && !pathname.endsWith('/')) {
		const redirect = new URL(url);
		redirect.pathname += '/';
		return Response.redirect(redirect, 308);
	}
	if (homeLocale && pathname !== homeLocale.path) {
		const redirect = new URL(url);
		redirect.pathname = homeLocale.path;
		return Response.redirect(redirect, 308);
	}
	if (infoMatch && !pathname.endsWith('/')) {
		const redirect = new URL(url);
		redirect.pathname = `/${infoMatch[1]}/`;
		return Response.redirect(redirect, 308);
	}
	if (pathname === '/help' || pathname === '/help/index.html' || (helpMatch && !helpMatch[2])) {
		const redirect = new URL(url);
		redirect.pathname = helpMatch ? articlePath(helpMatch[1]) : '/help/';
		return Response.redirect(redirect, 308);
	}

	try {
		const origin = await siteOrigin(env, request);
		if (homeLocale) {
			return homeLocale.code === 'zh'
				? await renderHome(request, env, origin, homeLocale)
				: await renderLocalizedHome(request, env, origin, homeLocale);
		}
		if (infoMatch) return await renderInfoPage(request, env, origin, pathname);
		if (pathname === '/robots.txt') {
			return responseFor(request, `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`, 'text/plain; charset=utf-8');
		}
		if (pathname === '/sitemap.xml') {
			const articles = await listPublishedArticles(env);
			return responseFor(request,
				renderSiteSitemap(origin, articles),
				'application/xml; charset=utf-8');
		}
		if (pathname === '/help/' || helpMatch || localizedHelp) return await renderHelp(request, env, origin, localizedHelp?.[2] || helpMatch?.[1], helpLocale);
		return responseFor(request, 'Not Found', 'text/plain; charset=utf-8', 404, { 'X-Robots-Tag': 'noindex' });
	} catch (error) {
		console.error('Could not serve public site page', error);
		return responseFor(request, '页面暂时不可用', 'text/plain; charset=utf-8', 503, { 'Retry-After': '60' });
	}
}
