import http from '@/axios/index.js'

export function getSiteContent() {
    return http.get('/site-content')
}

export function saveSiteSettings(settings) {
    return http.put('/site-content/settings', settings)
}

export function uploadSiteImage(image) {
    return http.post('/site-content/image', {image})
}

export function getSiteArticle(id) {
    return http.get(`/site-content/articles/${id}`)
}

export function saveSiteArticle(article) {
    return http.post('/site-content/articles', article)
}

export function deleteSiteArticle(id) {
    return http.delete(`/site-content/articles/${id}`)
}

export function generateSiteArticle(topic) {
    return http.post('/site-content/ai', {topic}, {timeout: 90000})
}
