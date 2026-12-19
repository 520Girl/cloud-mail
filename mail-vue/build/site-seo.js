import {homeAlternates, homeLocales, resolveHomeLocale, translatedHomeLocales} from '../../mail-worker/src/const/site-locales.js'
import {renderLocalizedHome} from './localized-pages.js'

const publicPages = [...homeLocales.flatMap(locale => [locale.path, locale.path + 'help/']), '/contact/']
const verificationVariables = {
    VITE_GOOGLE_SITE_VERIFICATION: 'google-site-verification',
    VITE_BING_SITE_VERIFICATION: 'msvalidate.01',
    VITE_BAIDU_SITE_VERIFICATION: 'baidu-site-verification',
    VITE_YANDEX_SITE_VERIFICATION: 'yandex-verification',
}

const escapeAttribute = value => value.replace(/[&"<>]/g, character => ({'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'}[character]))

function renderHead(tags) {
    return tags.map(({tag, attrs}) => {
        const attributes = Object.entries(attrs).map(([key, value]) => `${key}="${escapeAttribute(value)}"`)
        return `<${tag} ${attributes.join(' ')}>`
    }).join('\n')
}

export function siteSeo(siteUrl, env = {}) {
    const site = siteUrl ? new URL(siteUrl) : null
    if (site && (!['https:', 'http:'].includes(site.protocol) ||
        site.pathname !== '/' || site.search || site.hash || site.username || site.password)) {
        throw new Error('VITE_SITE_URL must be the public website origin, e.g. https://mail.example.com')
    }

    const verification = Object.entries(verificationVariables).flatMap(([variable, name]) => {
        const content = env[variable]?.trim()
        if (content && !/^[A-Za-z0-9._~+/=-]+$/.test(content)) {
            throw new Error(`${variable} must contain only the verification tag's content value`)
        }
        return content ? [{ tag: 'meta', attrs: { name, content } }] : []
    })

    function metadata(page, locale) {
        if (!site) return []
        const canonical = new URL(page, site).href
        const image = new URL('/qixin-share.png', site).href
        return [
            { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
            { tag: 'meta', attrs: { property: 'og:url', content: canonical } },
            { tag: 'meta', attrs: { property: 'og:image', content: image } },
            { tag: 'meta', attrs: { property: 'og:image:alt', content: locale && locale.code !== 'zh' ? 'AiresX Mail' : 'AiresX 邮箱' } },
            { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
            ...(locale ? homeAlternates(site).map(({language, href}) => ({
                tag: 'link', attrs: { rel: 'alternate', hreflang: language, href },
            })) : []),
        ]
    }

    return {
        name: 'qixin-site-seo',
        configureServer(server) {
            server.middlewares.use((request, response, next) => {
                const url = new URL(request.url, 'http://localhost')
                const locale = resolveHomeLocale(url.pathname)
                if (!locale || locale.code === 'zh' || !['GET', 'HEAD'].includes(request.method)) return next()
                if (url.pathname !== locale.path) {
                    response.writeHead(308, { Location: locale.path + url.search }).end()
                    return
                }
                response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Language': locale.language })
                response.end(request.method === 'HEAD' ? undefined : renderLocalizedHome(locale, renderHead(metadata(locale.path, locale))))
            })
        },
        transformIndexHtml(_html, context) {
            const page = context.path.match(/^\/(help|contact|terms|privacy)\//)?.[0] || '/'
            return [
                ...metadata(page, resolveHomeLocale(page)),
                ...(page === '/' ? verification : []),
            ]
        },
        generateBundle() {
            for (const locale of translatedHomeLocales) {
                this.emitFile({
                    type: 'asset', fileName: `${locale.code}/index.html`,
                    source: renderLocalizedHome(locale, renderHead(metadata(locale.path, locale))),
                })
            }
            this.emitFile({ type: 'asset', fileName: 'qixin-site.json', source: JSON.stringify({ origin: site?.origin || null }) })
            const rules = 'User-agent: *\nAllow: /\n'
            const sitemap = site ? new URL('/sitemap.xml', site).href : ''
            this.emitFile({ type: 'asset', fileName: 'robots.txt', source: sitemap ? `${rules}Sitemap: ${sitemap}\n` : rules })
            if (!site) return

            const urls = publicPages.map(page => `  <url><loc>${new URL(page, site).href}</loc></url>`).join('\n')
            this.emitFile({
                type: 'asset',
                fileName: 'sitemap.xml',
                source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
            })
        },
    }
}
