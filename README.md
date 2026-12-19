<p align="center">
    <img src="doc/demo/logo.png" width="80px" />
    <h1 align="center">Cloud Mail</h1>
    <p align="center"><strong>基于 Cloudflare 的一站式邮箱服务平台</strong></p>
    <p align="center">
        <a href="https://www.cloudflare.com/" target="_blank">
            <img src="https://img.shields.io/badge/Cloudflare-F38020?labelColor=F38020&amp;color=F38020&amp;logo=cloudflare&amp;logoColor=white" alt="Cloudflare" />
        </a>
        <a href="https://github.com/maillab/cloud-mail/releases" target="_blank" >
            <img src="https://img.shields.io/github/v/release/maillab/cloud-mail?logo=github&amp;logoColor=white" alt="releases" />
        </a>
        <a href="https://github.com/maillab/cloud-mail/tree/main?tab=MIT-1-ov-file" target="_blank" >
            <img src="https://img.shields.io/badge/license-MIT-green" />
        </a>  
    </p>
    <p align="center" >
        <a href="https://aliyun.edu.kg/">在线演示</a> ·
        <a align="center"><a href="README-en.md">English</a> | 简体中文 | <a href="README-ja.md">日本語</a></a>
    </p>
    <p align="center">
        <a href="https://trendshift.io/repositories/20459" target="_blank" >
            <img src="https://trendshift.io/api/badge/repositories/20459" alt="trendshift" >
        </a>
        <a href="https://hellogithub.com/repository/1b1da1f9ae4c4175baa3d762b4e0ba41" target="_blank">
            <img src="https://api.hellogithub.com/v1/widgets/recommend.svg?rid=1b1da1f9ae4c4175baa3d762b4e0ba41" alt="HelloGitHub" />
        </a>
    </p>
</p>


## 项目简介

只需要一个域名，就可以创建多个不同的邮箱，类似各大邮箱平台，本项目支持部署到 Cloudflare Workers ，降低服务器成本，搭建自己的邮箱服务

## AiresX 邮箱部署说明

- 发布后在「系统设置 → 站点内容」配置首页轮播、SEO 标题、描述和分享图。首次打开公开区时，Worker 会用原 D1 新增内容表并放入三篇可编辑的邮箱文章。图片使用已有的文件存储。
- 「首页轮播」中的跳转链接可以填写站内路径或 HTTP/HTTPS 地址。访客可点击整张图片，外部链接在新标签页打开。
- 「首页文案与页脚」可以改品牌文字、主标题、介绍和登录提示。服务协议和隐私政策分别位于 `/terms/` 和 `/privacy/`。这两个页面提供本站草案，正式使用前请按实际运营主体、联系邮箱和数据保存期限确认内容。备案、许可和版权字段留空时不会出现在页脚，只填写本站已核实的信息。
- 「首页文案与页脚」里的公开联系邮箱会显示在 `/contact/`，可从登录页和邮箱文章区打开。隐私联系邮箱单独配置。
- 登录、注册和第三方登录前，需要主动勾选同意本站服务协议与隐私政策。直接对接登录和注册接口的客户端需在用户确认后提交 JSON 布尔值 `agreed: true`。
- `/help/` 是公开文章区。已发布文章通过 `/help/<链接短名>/` 单独访问，并自动加入 `/sitemap.xml`。管理员可以检查文章质量，或使用 Workers AI 生成草稿和修订稿。
- 默认三篇文章面向普通用户，保留原有链接，介绍添加与切换邮箱、收件问题检查及单封转发。AI 选题围绕日常邮箱使用、多邮箱整理和账号安全；自动转发说明由管理员协助，不指导普通用户部署或修改域名设置。
- 已有实例的文章保存在 D1，更新代码不会覆盖编辑过的内容。需要更新原先三篇默认文章时，先备份 D1，再在对应数据库执行 [`mail-worker/sql/refresh-starter-articles.sql`](mail-worker/sql/refresh-starter-articles.sql)。脚本逐字段核对旧默认内容（兼容旧品牌），仅更新未改动的文章，保留 ID、链接、发布状态、首次发布时间和翻译关联；已编辑或已删除的文章不会被替换或重建，可在后台手动修改。重复执行不会再次更新已替换的文章。
- 在「系统设置 → 站点内容 → 公开文章」可以开启每日草稿。绑定 Workers AI 后，Worker 在北京时间每天 09:00 尝试生成一篇面向普通用户的邮箱使用或多邮箱管理文章。草稿由管理员核对后发布。
- 每日草稿支持两个独立的可选项，默认关闭：「参考近期官方公开资料」使用 Google Workspace 的 Gmail RSS 与 Microsoft Outlook Blog RSS，筛选近 120 天与邮箱有关的标题和摘要，保留来源与发布日期，按来源链接去重，缓存 6 小时。获取不到相关资料时回到常规选题。它提供近期选题线索，不代表全网热度或完整报道，不抓取搜索结果页，也不需要搜索 API 密钥。
- 「预览近期选题来源」只读取公开资料，不调用 AI。「自动整理每日初稿」会在起草后额外调用一次 AI 编辑，仍然每天最多保存一篇待审核中文草稿；会额外消耗模型额度。人工的「检查文章」是规则提示，「预览 AI 润色」是可预览并选择应用的编辑稿，两者均不是 AI 文本检测，也不能保证收录、排名或规避内容滥用判断。来源与事实仍需人工核实，不能通过替换第三方文章用词冒充原创。
- Workers AI 默认使用 `@cf/zai-org/glm-4.7-flash`，可使用 [Workers AI 每日免费额度](https://developers.cloudflare.com/workers-ai/platform/pricing/)。通过 GitHub Actions 部署时，留空 `AI_MODEL` 即可使用默认值。
- 请将 GitHub Actions 仓库变量 `VITE_SITE_URL` 设为实际访问邮箱网站的地址（例如 `https://mail.example.com`），让 sitemap 和网页规范链接统一使用它。本地构建也可以在 `mail-vue/.env.release.local` 中设置同名变量。未设置时 Worker 使用访问的域名。
- 样式、代码和帮助内容随 Worker 的新版静态资源一起发布。通过 GitHub Actions 更新已有站点时，沿用原来的 Worker 名称、`D1_DATABASE_ID`、`KV_NAMESPACE_ID`，以及已有的 `R2_BUCKET_NAME`，以继续使用现有数据。网页内保存的系统设置无需重新发布。

### 多语言首页与搜索引擎

- `/`、`/en/`、`/ru/`、`/ja/` 分别是中文、英文、俄文、日文公开首页。每页都有该语言的正文、独立规范网址和双向 `hreflang`，都列在 `/sitemap.xml`。
- sitemap 同时声明 `xmlns:xhtml` 并输出 `xhtml:link rel="alternate"`：首页四语互指（包含自身及首页 `x-default`），帮助目录四语互指，文章仅关联同一翻译组内已发布的版本。草稿、下线和删除的版本不会出现在 sitemap 或其他版本的 alternate 中；原有 HTML `hreflang` 与各页面自身 canonical 继续保留。静态构建与 Worker 动态 sitemap 共用同一生成器。
- 文章管理按翻译组显示，每页 10/20/50 组，支持按标题、SEO 标题或链接搜索，以及语言、含草稿、含已发布、未齐四语筛选。搜索与分页在数据库中完成；翻译关联下拉框支持远程搜索。
- 新流程：保存中文稿 → 点击「确认中文并生成三语草稿」→ 打开英、俄、日版本，修改后保存并点击「审核通过当前语言」→「一键发布四语」。中文确认会自动提交三次翻译请求，成功的版本保留，失败可重试；关闭页面后可再次操作补齐。已发布译文不会自动覆盖，需要先改为草稿并保存，或人工对照新中文修改、保存和重新审核。
- 审核与具体正文版本绑定；修改标题、摘要、正文、链接、语言或翻译分组后需要重新审核。发布接口核对四语齐全、各自已审核且对应当前中文稿，再用一条数据库更新同时发布，避免只发布部分版本。审核状态使用原 D1 内自动创建的新表保存，无需重新绑定存储。
- 公开文章支持中文、英文、俄文和日文。文章列表分别位于 `/help/`、`/en/help/`、`/ru/help/`、`/ja/help/`。既有文章按中文处理，原链接继续可用。
- 在文章编辑器选择语言，通过「关联原文或同组文章」关联翻译，或从已保存文章点击「手动新建翻译」「AI 生成翻译草稿」。同一组每种语言只保留一个版本。AI 翻译会保存为未发布草稿，逐篇审核并开启发布后才公开。链接与语言在首次发布后固定，翻译关联可继续调整。
- 每个公开版本都有自己的标题、描述、规范网址、页面语言和结构化数据。页面语言切换和 HTML `hreflang` 仅列出本组已发布版本，发布、下线、删除会同步反映到公开页和 `/sitemap.xml`。每日自动起草仍每天最多一篇中文草稿；确认中文后自动生成英、俄、日翻译草稿，逐篇审核后可一键发布四语。
- 「系统设置 → 站点内容 → 首页 SEO」可以分别编辑四种语言的标题和描述。留空时使用对应语言的默认值。俄文和日文入口提供本地化说明，登录后可选择中文或英文邮箱界面。
- 未登录访客首次打开首页时，按浏览器首选语言选择中、英、俄、日版本，其他语言使用英文。语言切换会在当前浏览器中保存，之后优先使用已选语言。独立语言链接和文章链接按网址展示，已登录用户可以正常进入邮箱。
- 需要 HTML 标签验证时，在 GitHub Actions 仓库变量中填入对应平台验证标签的 `content` 值。页面验证值是公开信息，只填该值。也可按各平台提供的其他所有权验证方式操作。

  | 站长平台 | GitHub Actions 仓库变量 |
  | --- | --- |
  | [Google Search Console](https://search.google.com/search-console/) | `VITE_GOOGLE_SITE_VERIFICATION` |
  | [Bing Webmaster Tools](https://www.bing.com/webmasters/) | `VITE_BING_SITE_VERIFICATION` |
  | [百度搜索资源平台](https://ziyuan.baidu.com/linksubmit/index) | `VITE_BAIDU_SITE_VERIFICATION` |
  | [Yandex Webmaster](https://webmaster.yandex.com/) | `VITE_YANDEX_SITE_VERIFICATION` |

- 在实际部署域名上完成所有权验证后，可在上面的站长平台提交同一个 `/sitemap.xml`。Yahoo! JAPAN 使用 Google 的搜索引擎。[LINE Yahoo 官方说明](https://privacy.lycorp.co.jp/ja/utilization/)

## 项目展示

| ![](/doc/demo/demo.jpg)  | ![](/doc/demo/demo1.jpg) |
|--------------------------|--------------------------|
| ![](/doc/demo/demo2.jpg) | ![](/doc/demo/demo3.jpg) |

## 功能介绍

- **💰 低成本使用**： 可部署到 Cloudflare Workers 降低服务器成本

- **💻 响应式设计**：响应式布局自动适配PC和大部分手机端浏览器

- **📧 邮件发送**：集成 Cloudflare Email 和 Resend 发送邮件，支持群发

- **🛡️ 管理员功能**：可以对用户，邮件进行管理，RABC权限控制对功能及使用资源限制

- **📦 附件收发**：支持收发附件，使用R2对象存储保存和下载文件

- **🔔 邮件推送**：接收邮件后可以转发到TG机器人或其他服务商邮箱

- **📡 开放API**：支持使用API批量生成用户，多条件查询邮件 

- **🔢 验证码识别**：使用Workers AI，自动识别邮件验证码 

- **📈 数据可视化**：使用ECharts对系统数据详情，用户邮件增长可视化显示

- **🎨 个性化设置**：可以自定义网站标题，登录背景，透明度

- **🤖 人机验证**：集成Turnstile人机验证，防止人机批量注册

- **📜 更多功能**：正在开发中...



## 技术栈

- **平台**：[Cloudflare Workers](https://developers.cloudflare.com/workers/)

- **Web框架**：[Hono](https://hono.dev/)

- **ORM：**[Drizzle](https://orm.drizzle.team/)

- **前端框架**：[Vue3](https://vuejs.org/) 

- **UI框架**：[Element Plus](https://element-plus.org/) 

- **邮件发送：** [Cloudflare Email](https://developers.cloudflare.com/email-service/) / [Resend](https://resend.com/)

- **缓存**：[Cloudflare KV](https://developers.cloudflare.com/kv/)

- **数据库**：[Cloudflare D1](https://developers.cloudflare.com/d1/)

- **文件存储**：[Cloudflare R2](https://developers.cloudflare.com/r2/)

## 目录结构

```
cloud-mail
├── mail-worker                    # worker后端项目
│   ├── src
│   │   ├── api                    # api接口层
│   │   ├── const                  # 项目常量
│   │   ├── dao                    # 数据访问层
│   │   ├── email                  # 邮件处理接收
│   │   ├── entity                 # 数据库实体
│   │   ├── error                  # 自定义异常
│   │   ├── hono                   # web框架配置、拦截器、全局异常等
│   │   ├── i18n                   # 语言国际化
│   │   ├── init                   # 数据库缓存初始化
│   │   ├── model                  # 响应体数据封装
│   │   ├── security               # 身份权限认证
│   │   ├── service                # 业务服务层
│   │   ├── template               # 消息模板
│   │   ├── utils                  # 工具类
│   │   └── index.js               # 入口文件
│   ├── pageckge.json              # 项目依赖
│   └── wrangler.toml              # 项目配置
│
├── mail-vue                       # vue前端项目
│   ├── src
│   │   ├── axios                  # axios配置
│   │   ├── components             # 自定义组件
│   │   ├── echarts                # echarts组件导入
│   │   ├── i18n                   # 语言国际化
│   │   ├── init                   # 入站初始化
│   │   ├── layout                 # 主体布局组件
│   │   ├── perm                   # 权限认证
│   │   ├── request                # api接口
│   │   ├── router                 # 路由配置
│   │   ├── store                  # 全局状态管理
│   │   ├── utils                  # 工具类
│   │   ├── views                  # 页面组件
│   │   ├── app.vue                # 入口组件
│   │   ├── main.js                # 入口js
│   │   └── style.css              # 全局css
│   ├── package.json               # 项目依赖
└── └── env.release                # 项目配置
```

## 许可证

本项目采用 [MIT](LICENSE) 许可证

### 本地文章工作流检查

测试使用模拟 AI 与独立的本地 D1/KV/R2，不调用真实模型。先完成前端构建，使用一个尚未使用过的本地状态目录，在 `mail-worker` 中运行：

```powershell
pnpm exec wrangler dev --config tests/article-workflow/wrangler.json --local --port 8805 --persist-to .wrangler/workflow-test-fresh
```

另一个终端在 `mail-worker` 中运行 `python tests/article-workflow/test.py`。覆盖确认中文、三语生成失败重试、未审核拒绝发布、四语同时发布、sitemap/hreflang、修改后审核失效、分组搜索与数据库分页。再次完整运行时请使用新的本地状态目录。

同一个模拟 Worker 中还可运行 `python tests/article-workflow/references.py`，检查公开资料选题、来源保留、可选编辑和失败回退，不调用真实模型。RSS 解析、来源限制和 sitemap 互译标记可在 `mail-worker` 中用 `node --test tests/site-sitemap.test.mjs tests/article-references.test.mjs` 检查。
