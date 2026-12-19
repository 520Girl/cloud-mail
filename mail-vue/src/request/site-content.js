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

export function generateSiteArticle(topic, language = 'zh') {
    return http.post('/site-content/ai', {topic, language}, {timeout: 90000})
}

export function translateSiteArticle(id, language, options = {}) {
    return http.post('/site-content/articles/translate', {id, language, ...options}, {timeout: 180000, noMsg: Boolean(options.sourceVersion)})
}

export function listSiteArticleGroups(params) {
    return http.get('/site-content/articles', {params})
}

export function getSiteArticleGroup(id) {
    return http.get(`/site-content/articles/${id}/group`)
}

export function reviewSiteArticle(id, version, sourceVersion) {
    return http.post('/site-content/articles/review', {id, version, sourceVersion})
}

export function publishSiteArticleGroup(id, versions) {
    return http.post('/site-content/articles/publish-group', {id, versions})
}

export function getSiteArticleAutomation() {
    return http.get('/site-content/automation')
}

export function saveSiteArticleAutomation(options) {
    return http.put('/site-content/automation', typeof options === 'boolean' ? {enabled:options} : options)
}

export function getSiteArticleReferences() {
    return http.get('/site-content/automation/sources', {timeout:30000})
}

export function checkSiteArticle(article) {
    return http.post('/site-content/articles/check', article)
}

export function optimizeSiteArticle(article) {
    return http.post('/site-content/articles/optimize', article, {timeout: 90000})
}
