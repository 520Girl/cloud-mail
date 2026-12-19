export const dailyTopics = [
    ['organize-mailboxes-by-purpose', '工作联系、网站注册和订阅通知，怎样分配到不同子邮箱'],
    ['check-current-sender', '管理多个邮箱时，发信前怎样确认使用了正确的发件地址'],
    ['find-mail-with-keywords', '找不到旧邮件时，怎样用发件人和主题逐步缩小搜索范围'],
    ['copy-complete-mail-address', '怎样复制并核对完整邮箱地址，减少少字、错后缀和空格问题'],
    ['first-email-test', '第一次使用新邮箱，怎样确认能收到来信并正常回复'],
    ['long-term-account-address', '绑定重要网站账号之前，怎样选择准备长期保留的邮箱地址'],
    ['verification-mail-not-arriving', '收不到验证码邮件时，怎样核对绑定地址并避免重复申请'],
    ['read-mail-bounce', '发送失败或收到退信时，普通用户应该检查哪些信息'],
    ['reply-versus-forward', '回复和转发有什么区别，怎样避免把原邮件发给错误的人'],
    ['check-attachments-before-sending', '发送附件前，怎样检查文件、收件人和敏感内容'],
    ['open-mail-attachment-safely', '打不开邮件附件时，普通用户可以先检查什么'],
    ['spot-suspicious-email', '收到可疑邮件时，怎样核对真实发件地址和链接'],
    ['safe-verification-code-mail', '含有验证码和找回密码链接的邮件应该怎样保管'],
    ['sender-name-versus-address', '为什么发件人名称相同，实际邮箱地址却可能不同'],
    ['subscription-mailbox', '怎样使用独立子邮箱整理订阅通知，减少常用邮箱干扰'],
    ['shopping-and-receipts-mail', '购物订单和电子凭证，怎样按用途整理到专用邮箱'],
    ['select-right-mailbox', '多个邮箱来回切换时，怎样确认当前正在查看哪一个收件箱'],
    ['clear-mail-search-filters', '收件箱看起来没有邮件时，怎样检查搜索和筛选条件'],
    ['use-stars-for-follow-up', '怎样用星标标记需要跟进的邮件，并在处理后整理'],
    ['write-clear-mail-subject', '怎样写清楚邮件主题，让自己和收件人更容易找到邮件'],
    ['reply-with-needed-context', '回复长邮件时，怎样保留必要上下文并减少无关内容'],
    ['protect-private-forwarded-content', '转发邮件前，怎样检查引用内容里的私人信息'],
    ['manual-versus-auto-forwarding', '单封转发和自动转发有什么区别，什么时候需要管理员协助'],
    ['avoid-forwarding-loops', '申请自动转发时，怎样说明需求并避免两个邮箱相互转发'],
    ['shared-device-mail-safety', '在共用电脑上使用邮箱后，怎样退出并保护下载的附件'],
    ['mailbox-password-safety', '管理多个邮箱地址时，怎样保护登录密码和找回信息'],
    ['before-removing-mailbox', '停用或删除子邮箱之前，需要检查哪些网站绑定和重要来信'],
    ['save-important-mail-attachments', '怎样另外保存重要邮件附件，并记录来源和日期'],
    ['ask-support-with-useful-details', '联系邮箱支持时，提供哪些信息有助于排查收发问题'],
    ['sent-versus-read', '邮件已发送是否代表对方已阅读，重要事项怎样确认']
];

function normalized(value) {
	return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function pairs(text) {
	return new Set(Array.from({ length: text.length - 1 }, (_, index) => text.slice(index, index + 2)));
}

export function similarArticleTitle(first, second) {
	const left = normalized(first);
	const right = normalized(second);
	if (!left || !right) return false;
	if (left === right) return true;
	if (Math.min(left.length, right.length) < 6) return false;
	const leftPairs = pairs(left);
	const rightPairs = pairs(right);
	const overlap = [...leftPairs].filter(pair => rightPairs.has(pair)).length;
	return 2 * overlap / (leftPairs.size + rightPairs.size) >= 0.8;
}

export function articleQuality(article, existing) {
	const issues = [];
	const { title, seoTitle, description, body, slug } = article;
	if (!title) issues.push({ level: 'warning', message: '补上能说明读者问题或任务的文章标题。' });
	if (!seoTitle) issues.push({ level: 'info', message: '可以填写独立的 SEO 标题，明确文章解答的问题。' });
	if (!description || description.length < 18) {
		issues.push({ level: 'info', message: '补一两句摘要，让读者在点开前知道能解决什么问题。' });
	}
	if (existing.some(row => (slug && row.slug === slug) || similarArticleTitle(title, row.title)
		|| similarArticleTitle(seoTitle, row.seoTitle ?? ''))) {
		issues.push({ level: 'warning', message: '链接或标题与已有文章接近。对照旧文，明确新文的对象、条件或步骤。' });
	}
	if (!body) {
		issues.push({ level: 'warning', message: '补齐正文，写明适用条件、处理步骤和验证方法。' });
		return issues;
	}

	const length = body.match(/\p{Script=Han}|[\p{L}\p{N}]+/gu)?.length ?? 0;
	const paragraphs = body.split(/\n\s*\n/u).map(normalized).filter(part => part.length >= 24);
	if (length < 140) issues.push({ level: 'info', message: '正文较短。检查是否已覆盖实际步骤、示例及如何确认结果。' });
	if (length >= 260 && !/^##\s+\S/m.test(body)) {
		issues.push({ level: 'info', message: '较长正文可以用小标题分开讲适用场景、步骤和常见问题。' });
	}
	if (new Set(paragraphs).size < paragraphs.length) {
		issues.push({ level: 'warning', message: '正文有重复段落，建议合并并把篇幅留给不同情形。' });
	}
	if (!/检查|确认|验证|例如|示例|设置|选择|步骤|首先|然后|\b(?:check|verify|example|step|select)\b/iu.test(body)) {
		issues.push({ level: 'info', message: '加入普通用户可执行的操作步骤或具体示例，并告诉读者如何确认成功。' });
	}
	if (/保证|100\s*%|官方要求|(?:上限|限制|最长|最短|最多|最少)\W{0,2}\d|\b(?:guarantee|conclusive)\b/iu.test(body)) {
		issues.push({ level: 'warning', message: '文中可能含有保证或具体限制。发布前请对照官方资料，注明适用条件和来源。' });
	}
	if (/近日|最近发布|最新政策|最新公告|官方宣布|研究显示|调查显示|据统计|\b(?:recently announced|latest policy|research shows|according to a survey)\b/iu.test(body)
		&& !/https?:\/\/\S+/iu.test(body)) {
		issues.push({ level: 'warning', message: '涉及近期消息、政策或统计，但未列出来源链接。请核对原始资料、日期和适用范围；无法确认的内容应删除。' });
	}
	if (/随着(?:科技|互联网|信息技术)的|在当今(?:数字化|信息化|快节奏)|\b(?:in today.s digital age|in conclusion)\b/iu.test(body)) {
		issues.push({ level: 'info', message: '可以删减泛泛的背景或总结，直接说明读者遇到的问题，补充本站适用条件和具体例子。这是表达建议，不是 AI 检测。' });
	}
	return issues;
}
