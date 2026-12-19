import emailUtils from '../utils/email-utils';
import { settingConst } from '../const/entity-const';

const defaultModel = '@cf/zai-org/glm-4.7-flash';

export async function runJsonModel(env, messages, temperature, maxTokens) {
	const model = env.ai_model || defaultModel;
	const options = model === defaultModel ? {
		max_completion_tokens: maxTokens,
		chat_template_kwargs: { enable_thinking: false },
		response_format: { type: 'json_object' }
	} : { max_tokens: maxTokens };
	const result = await env.ai.run(model, { messages, temperature, ...options });
	if (result?.choices?.[0]?.finish_reason === 'length') {
		throw new Error('AI response exceeded its output limit');
	}
	const content = typeof result === 'string' ? result : result?.choices?.[0]?.message?.content ?? result?.response;
	return typeof content === 'string' ? JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')) : content;
}

const aiService = {
	async extractCode(c, email, options = {}) {
		if (!this.shouldExtractCode(options.aiCode, options.aiCodeFilter, email)) {
			return '';
		}

		try {
			const subject = email.subject || '';
			const text = emailUtils.formatText(email.text || '');
			const htmlText = emailUtils.htmlToText(email.html || '');
			const body = (htmlText || text).slice(0, 6000);

			if (!subject && !body) {
				return '';
			}

			const json = await runJsonModel(c.env, [
				{
					role: 'system',
					content: 'You extract verification codes from emails. Return only JSON like {"code":"12345678"} or {"code":""}. The code must be 8 characters or fewer and must not contain spaces. If the code is longer than 8 characters or contains spaces, return {"code":""}. Do not explain.'
				},
				{
					role: 'user',
					content: `Subject: ${subject}\n\n${body}`
				}
			], 0, 32);
			if (typeof json?.code !== 'string') {
				return '';
			}

			if (json.code.length > 8 || /\s/.test(json.code)) {
				return '';
			}

			return json.code;
		} catch (e) {
			console.error('验证码提取失败: ', e);
			return '';
		}
	},

	shouldExtractCode(aiCode, aiCodeFilterStr, email) {
		if (aiCode !== settingConst.aiCode.OPEN) {
			return false;
		}

		const filterList = aiCodeFilterStr ? aiCodeFilterStr.split(',').map(item => item.trim().toLowerCase()).filter(Boolean) : [];

		if (filterList.length === 0) {
			return true;
		}

		const fromEmail = (email.from?.address || '').trim().toLowerCase();
		const fromDomain = emailUtils.getDomain(fromEmail).toLowerCase();

		return filterList.some(item => item === fromEmail || item === fromDomain);
	}
};

export default aiService;
