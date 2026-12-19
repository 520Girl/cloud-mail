export const homeLocales = [
	{ code: 'zh', path: '/', language: 'zh-CN', ogLocale: 'zh_CN', label: '简体中文' },
	{ code: 'en', path: '/en/', language: 'en', ogLocale: 'en_US', label: 'English' },
	{ code: 'ru', path: '/ru/', language: 'ru', ogLocale: 'ru_RU', label: 'Русский' },
	{ code: 'ja', path: '/ja/', language: 'ja', ogLocale: 'ja_JP', label: '日本語' },
];

export const translatedHomeLocales = homeLocales.filter(locale => locale.code !== 'zh');

export function articleLanguage(code = 'zh') {
	return homeLocales.find(locale => locale.code === code);
}

export function articleUrl(slug, language = 'zh') {
	return `${language === 'zh' ? '' : `/${language}`}/help/${encodeURIComponent(slug)}/`;
}

export function resolveHomeLocale(pathname) {
	const path = pathname.replace(/\/index\.html$/, '/');
	return homeLocales.find(locale => locale.path === (path.endsWith('/') ? path : `${path}/`));
}

export function homeAlternates(origin) {
	return [
		...homeLocales.map(locale => ({ language: locale.language, href: new URL(locale.path, origin).href })),
		{ language: 'x-default', href: new URL('/', origin).href },
	];
}
