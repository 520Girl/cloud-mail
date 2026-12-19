export const siteBrand = 'AiresX 邮箱';

export function replaceLegacyBrand(text) {
	return text.replace(/栖信邮箱|栖信邮(?:（Qixin Mail）)?|Qixin Mail/g, siteBrand);
}
