import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';

export async function readAgreedAuthRequest(c) {
	const params = await c.req.json();
	if (params?.agreed !== true) {
		throw new BizError(t('authConsentRequired'), 422);
	}
	return params;
}
