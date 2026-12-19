export const dailyTopics = [
	['mx-priority-and-backup', 'MX 优先级与多个 MX 记录：怎样读懂域名现有的邮件路由'],
	['mail-subdomain-dns', '用子域名接收邮件时，怎样确认正确的 DNS 区域和 MX 记录'],
	['separate-web-and-mail-dns', '网站正常而邮箱异常时，怎样区分网页访问和邮件 DNS 解析'],
	['mail-routing-before-dns-migration', '迁移域名 DNS 前，怎样清点旧邮箱地址和邮件路由'],
	['find-inbound-delivery-log', '如何用时间、主题和投递状态找到某一封来信的处理记录'],
	['read-mail-bounce', '怎样读懂退信并判断是地址、收件服务器还是暂时投递故障'],
	['build-mail-delivery-test-plan', '迁移自定义域名邮箱后，怎样做一份双向收发验收表'],
	['separate-mailboxes-and-aliases', '邮箱账号、别名和全收地址各适合什么场景'],
	['department-mailbox-naming', '小团队如何规划部门地址、个人地址和交接流程'],
	['temporary-and-long-term-addresses', '临时收件地址和长期工作地址怎样分开管理'],
	['find-mail-with-keywords', '多邮箱找信时，怎样用发件人、主题和时间缩小范围'],
	['mail-account-organizing', '有多个域名邮箱时，怎样整理常用地址和收件分工'],
	['prevent-mail-forwarding-loops', '配置邮件转发时，怎样识别并避免同一封邮件反复转发'],
	['mail-attachment-troubleshooting', '能看到邮件但打不开附件时，怎样区分原件和存储故障'],
	['d1-kv-r2-mail-storage', '邮箱站点的邮件记录、缓存与附件为什么要分开存放'],
	['preserve-worker-storage-bindings', '更新邮箱 Worker 时怎样核对原数据库和附件存储绑定'],
	['mail-service-migration-checklist', '换邮箱服务之前怎样清点数据、路由和业务收件地址'],
	['spf-dkim-dmarc-roles', 'SPF、DKIM 和 DMARC 分别在验证什么，如何读邮件验证结果'],
	['email-authentication-forwarding', '为什么转发邮件的验证结果可能变化，应该怎样查看原始邮件头'],
	['sender-name-versus-address', '发件人显示名称和实际邮件地址的区别'],
	['spot-suspicious-email', '收到可疑域名邮件时，怎样安全核对发件信息'],
	['safe-verification-code-mail', '如何安全管理包含登录验证码的邮件'],
	['shared-mailbox-access-review', '小团队怎样定期检查共享邮箱权限和离职交接'],
	['mailbox-retention-planning', '怎样按邮箱用途制定邮件保留和归档策略'],
	['plan-mail-attachments-archive', '如何整理需要长期保存的邮件附件及相关记录'],
	['mail-delivery-status-distinction', '已进入发件队列、已投递、已阅读有什么区别'],
	['reply-to-and-envelope-sender', '回复地址、发件地址和退信地址分别影响什么'],
	['mail-notification-checks', '多邮箱通知没有弹出时，怎样区分收件和客户端设置问题'],
	['new-mail-domain-observation', '新邮箱域名接入后应观察哪些正常收发指标'],
	['mail-admin-handover-notes', '交接域名邮箱管理权限时，应记录哪些配置和测试结果']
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
		issues.push({ level: 'info', message: '加入可执行的配置步骤或具体示例，并告诉读者如何确认成功。' });
	}
	if (/保证|100\s*%|官方要求|(?:上限|限制|最长|最短|最多|最少)\W{0,2}\d|\b(?:guarantee|conclusive)\b/iu.test(body)) {
		issues.push({ level: 'warning', message: '文中可能含有保证或具体限制。发布前请对照官方资料，注明适用条件和来源。' });
	}
	return issues;
}
