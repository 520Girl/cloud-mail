(function () {
    'use strict';

    const preferenceKey = 'airesx.siteLanguage';
    const supported = ['zh', 'en', 'ru', 'ja'];
    const homePaths = {zh: '/', en: '/en/', ru: '/ru/', ja: '/ja/'};

    function languageCode(value) {
        const code = String(value || '').toLowerCase().split(/[-_]/)[0];
        return supported.includes(code) ? code : '';
    }

    function remember(code) {
        try {
            localStorage.setItem(preferenceKey, code);
            return true;
        } catch {
            return false;
        }
    }

    document.addEventListener('click', function (event) {
        const anchor = event.target.closest?.('a[data-site-language]');
        if (!anchor) return;
        const code = languageCode(anchor.dataset.siteLanguage);
        if (!code) return;
        const target = new URL(anchor.href, location.href);
        if (target.origin !== location.origin) return;
        if (!remember(code)) target.searchParams.set('lang', code);
        anchor.href = target.href;
    });

    if (!['/', '/index.html'].includes(location.pathname)) return;

    let saved = '';
    try {
        if (localStorage.getItem('token')) return;
        saved = languageCode(localStorage.getItem(preferenceKey));
    } catch {
        // Language links remain usable when browser storage is unavailable.
    }
    const requested = languageCode(new URLSearchParams(location.search).get('lang'));
    const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
    const browserLanguage = browserLanguages.map(languageCode).find(Boolean);
    const preferred = requested || saved || browserLanguage || 'en';
    remember(preferred);
    if (preferred === 'zh') return;
    const destination = new URL(location.href);
    destination.pathname = homePaths[preferred];
    destination.searchParams.delete('lang');
    location.replace(destination.href);
})();
