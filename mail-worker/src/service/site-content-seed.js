export const starterArticles = [
	{
		slug: 'custom-domain-email-setup',
		title: '用自己的域名收邮件，应该从哪里开始？',
		seoTitle: '自定义域名邮箱接入指南 · AiresX 邮箱',
		description: '从域名、MX 记录到 Cloudflare Email Routing，了解如何让自定义邮箱地址在 AiresX 邮箱里收到第一封邮件。',
		body: `域名邮箱的地址使用你自己的后缀，例如 support@example.com。外部发件服务会先查询这个后缀的 MX 记录，再把邮件交给指定的收件服务。

## 配置收件路由

在 Cloudflare 为实际收件的域名启用 Email Routing，按照控制台提示配置 MX 记录。如果域名已经在使用其他邮件服务，先确认迁移方案，避免更换 MX 后原有地址突然收不到信。

到 Routing Rules 为要使用的地址添加规则，目标选择运行 AiresX 邮箱的 Worker。需要给多个地址统一收件时，可以按需启用全收，但要留意已启用的专用规则优先。

## 用一封外部邮件确认

在 AiresX 邮箱添加实际要接收的地址，从另一个邮箱发送一封有独特主题的测试邮件。在 Cloudflare 活动日志确认它被交给了正确的 Worker，再到 AiresX 邮箱切换到目标邮箱搜索主题。

发件和收件分别配置。能发出邮件时，仍然值得做一次上述外部收件测试。`,
	},
	{
		slug: 'can-send-but-cannot-receive-email',
		title: '邮箱能发不能收，怎么排查？',
		seoTitle: '邮箱能发不能收怎么办？MX 与收件路由排查 · AiresX 邮箱',
		description: '先查是否到达 Cloudflare，再查专用规则、全收和 Worker 日志，快速定位自定义域名邮箱的收件故障。',
		body: `发信和收信走不同的链路。排查时，先从外部邮箱发一封新邮件，记录收件地址、主题和发送时间，再到 Cloudflare Email Routing 的活动日志查这一封。

## 活动日志没有记录

核对的是邮箱 @ 后面的完整后缀。如果用了子域名，查询子域名的 MX 记录。同时确认域名已经启用 Email Routing，并查看发件邮箱是否收到退信。

## 同一域名有的地址能收到

先检查故障地址是否配置了单独的路由。启用的专用规则优先于全收。如果它把邮件直接转发到其他邮箱，运行 AiresX 邮箱的 Worker 不会处理这封邮件。

## Worker 已处理，收件箱仍然为空

检查专用规则或全收的目标是否为当前站点的 Worker，随后确认目标邮箱已添加、系统收件已开启，并查看 Worker 日志。还可以尝试清空收件箱搜索条件，再按主题检查。`,
	},
	{
		slug: 'keep-a-copy-and-forward-email',
		title: '怎样保留收件箱副本，同时把邮件转发出去？',
		seoTitle: '域名邮箱转发与保留收件箱副本 · AiresX 邮箱',
		description: '区分 Cloudflare 直接转发和站内转发，为多个域名邮箱配置可验证的转发流程。',
		body: `如果希望邮件能在 AiresX 邮箱里查看，同时把副本送到另一个邮箱，先让来信进入 AiresX 邮箱，再由站内转发功能处理。

## 选对 Cloudflare 路由目标

在 Email Routing 中，将该地址的目标设为运行 AiresX 邮箱的 Worker。若专用规则直接指向外部邮箱，来信会按这条规则走，AiresX 邮箱不会自动保存副本。

## 在站内设置并验证

根据管理员开放的选项配置外部转发地址，并完成 Cloudflare 所需的目标地址验证。从第三个外部地址发一封测试邮件，分别在 AiresX 邮箱收件箱和目标邮箱确认送达。

如果站内能看到邮件、转发目标没有收到，检查目标地址验证状态、垃圾邮件文件夹及 Worker 日志，再确认转发规则涵盖测试地址。`,
	},
]
