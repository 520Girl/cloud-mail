import http from '@/axios/index.js';

export function oauthLinuxDoLogin(code, redirectUri, agreed) {
    return http.post('/oauth/linuxDo/login', {code, redirectUri, agreed})
}

export function oauthGithubLogin(code, redirectUri, agreed) {
    return http.post('/oauth/github/login', {code, redirectUri, agreed})
}

export function oauthGoogleLogin(code, redirectUri, agreed) {
    return http.post('/oauth/google/login', {code, redirectUri, agreed})
}

export function oauthBindUser(form) {
    return http.put('/oauth/bindUser', form)
}
