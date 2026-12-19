const publicPages = ['/', '/help/', '/contact/']

export function siteSeo(siteUrl) {
    const site = siteUrl ? new URL(siteUrl) : null
    if (site && (!['https:', 'http:'].includes(site.protocol) ||
        site.pathname !== '/' || site.search || site.hash || site.username || site.password)) {
        throw new Error('VITE_SITE_URL must be the public website origin, e.g. https://mail.example.com')
    }

    return {
        name: 'qixin-site-seo',
        transformIndexHtml(_html, context) {
            if (!site) return []

            const page = context.path.match(/^\/(help|contact|terms|privacy)\//)?.[0] || '/'
            const canonical = new URL(page, site).href
            const image = new URL('/qixin-share.png', site).href
            return [
                { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
                { tag: 'meta', attrs: { property: 'og:url', content: canonical } },
                { tag: 'meta', attrs: { property: 'og:image', content: image } },
                { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Qixin Mail' } },
                { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
            ]
        },
        generateBundle() {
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
