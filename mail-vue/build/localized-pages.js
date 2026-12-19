import {homeLocales} from '../../mail-worker/src/const/site-locales.js'

const languageNames = {zh: '简体中文', en: 'English', ru: 'Русский', ja: '日本語'}

const pages = {
    en: {
        brand: 'AiresX Mail',
        title: 'Custom-domain email and mailbox management | AiresX Mail',
        description: 'Send and receive email on your own domain with AiresX Mail. Switch between mailboxes, search messages and set up forwarding from one workspace.',
        heading: 'Email on your own domain',
        intro: 'Use email addresses on a domain you control. Switch between mailboxes, find messages and set up forwarding from one workspace.',
        signIn: 'Sign in',
        languageNav: 'Choose a language',
        guideTitle: 'Set up and troubleshoot your mail',
        guides: [
            {
                title: 'Connect your domain',
                text: 'Check the part of your email address after @, including any subdomain. Set up Cloudflare Email Routing for that exact domain and use the MX records shown in its dashboard. Point the recipient rule at the Worker running AiresX Mail. If the domain already receives mail elsewhere, plan the migration before changing MX records.',
            },
            {
                title: 'Find a missing incoming message',
                text: 'Send a test message from an outside email address with a unique subject. Look for that message in the Email Routing activity log, then search the intended mailbox. If other addresses on the same domain receive mail, inspect the affected address’s routing rule and check whether it sends messages directly to a different inbox.',
            },
            {
                title: 'Forward a message and keep a copy',
                text: 'Route incoming mail to AiresX Mail first, then configure forwarding in the workspace if your administrator has enabled it. Send a test message and check both the original inbox and the forwarding address to confirm that each received a copy.',
            },
        ],
        help: 'Help center',
        contact: 'Contact (Chinese)',
    },
    ru: {
        brand: 'Почта AiresX',
        title: 'Почта на своём домене и управление ящиками | AiresX Mail',
        description: 'Отправляйте и получайте письма на своём домене с AiresX Mail. Переключайтесь между ящиками, ищите письма и настраивайте пересылку в одном интерфейсе.',
        heading: 'Почта на своём домене',
        intro: 'Используйте почтовые адреса на своём домене. В одном интерфейсе можно переключаться между ящиками, искать письма и настраивать пересылку.',
        signIn: 'Войти в почту (интерфейс на английском)',
        languageNav: 'Выбор языка',
        guideTitle: 'Настройка почты и решение проблем',
        guides: [
            {
                title: 'Подключите свой домен',
                text: 'Посмотрите, что указано после @ в адресе, включая поддомен, если он есть. Настройте Cloudflare Email Routing для этого домена и добавьте записи MX, указанные в панели Cloudflare. В правиле для получателя выберите Worker, на котором работает AiresX Mail. Если домен уже принимает почту через другой сервис, сначала спланируйте перенос.',
            },
            {
                title: 'Проверьте, куда попало входящее письмо',
                text: 'Отправьте письмо с внешнего адреса и укажите тему, по которой его будет легко найти. Проверьте журнал Cloudflare Email Routing, затем выполните поиск в нужном ящике. Если письма не приходят только на один адрес, проверьте правило для этого получателя. Возможно, письма уходят напрямую в другой ящик.',
            },
            {
                title: 'Настройте пересылку с сохранением копии',
                text: 'Сначала направьте входящие письма в AiresX Mail. Если администратор включил пересылку, настройте её в интерфейсе почты. Отправьте тестовое письмо и убедитесь, что оно появилось и в исходном ящике, и по адресу пересылки.',
            },
        ],
        help: 'Справка',
        contact: 'Контакты (на китайском)',
    },
    ja: {
        brand: 'AiresX メール',
        title: '独自ドメインメールと複数メールボックスの管理 | AiresX メール',
        description: 'AiresX メールで独自ドメインのメールを送受信。複数のメールボックスの切り替え、メールの検索、転送設定をひとつの画面で行えます。',
        heading: '独自ドメインのメールを、ひとつの画面で',
        intro: 'お持ちのドメインでメールを送受信できます。複数のメールボックスを切り替えながら、メールの検索や転送設定をひとつの画面で行えます。',
        signIn: 'メールにログイン（英語）',
        languageNav: '言語を選択',
        guideTitle: 'メールの設定とトラブル対応',
        guides: [
            {
                title: '独自ドメインを設定する',
                text: 'メールアドレスの @ より後ろを確認します。サブドメインを使用している場合は、それも含めたドメインで Cloudflare Email Routing を設定し、管理画面に表示された MX レコードを使用してください。宛先ルールでは AiresX メールを動かしている Worker を指定します。すでに別のサービスで受信している場合は、MX レコードを変更する前に移行手順を確認してください。',
            },
            {
                title: '受信できないメールを探す',
                text: '外部のメールアドレスから、見分けやすい件名でテストメールを送ります。Cloudflare Email Routing のアクティビティログで受信状況を確認し、対象のメールボックスで件名を検索してください。同じドメインの他の宛先では受信できる場合は、問題の宛先に個別ルールがあり、別のメールボックスへ直接転送されていないか確認します。',
            },
            {
                title: 'メールを転送し、受信トレイにコピーを残す',
                text: 'まず、受信メールが AiresX メールに届くようにルーティングします。管理者が転送機能を有効にしている場合は、メール画面から転送先を設定できます。テストメールを送り、元の受信トレイと転送先の両方に届くことを確認してください。',
            },
        ],
        help: 'ヘルプセンター',
        contact: 'お問い合わせ（中国語）',
    },
}

const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
const escapeHtml = value => value.replace(/[&<>"']/g, character => entities[character])

export function renderLocalizedHome(locale, head = '') {
    const page = pages[locale.code]
    if (!page) throw new RangeError(`Unsupported landing page language: ${locale.code}`)

    const languageLinks = homeLocales.map(({path, code, language}) => {
        const current = code === locale.code ? ' aria-current="page"' : ''
        return `<a href="${path}" lang="${language}" hreflang="${language}" data-site-language="${code}"${current}>${escapeHtml(languageNames[code])}</a>`
    }).join('\n      ')
    const guides = page.guides.map(({title, text}) => `      <article>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text)}</p>
      </article>`).join('\n')

    return `<!doctype html>
<html lang="${escapeHtml(locale.language)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="/site-language.js"></script>
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(page.title)}">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:site_name" content="${escapeHtml(page.brand)}">
  <meta property="og:locale" content="${escapeHtml(locale.ogLocale)}">
  <link rel="icon" href="/qixin-mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/localized-site.css">
${head}
</head>
<body>
  <header class="site-header">
    <a class="wordmark" href="${escapeHtml(locale.path)}">
      <img src="/qixin-mark.svg" width="36" height="36" alt="">
      <span>${escapeHtml(page.brand)}</span>
    </a>
    <nav class="language-nav" aria-label="${escapeHtml(page.languageNav)}">
      ${languageLinks}
    </nav>
  </header>
  <main>
    <section class="intro">
      <h1>${escapeHtml(page.heading)}</h1>
      <p>${escapeHtml(page.intro)}</p>
      <a class="sign-in-link" href="/login?lang=en">${escapeHtml(page.signIn)}</a>
    </section>
    <section class="guides" aria-labelledby="guide-title">
      <h2 id="guide-title">${escapeHtml(page.guideTitle)}</h2>
${guides}
    </section>
  </main>
  <footer class="site-footer">
    <a href="${escapeHtml(locale.path)}help/" hreflang="${escapeHtml(locale.language)}">${escapeHtml(page.help)}</a>
    <a href="/contact/" hreflang="zh-CN">${escapeHtml(page.contact)}</a>
  </footer>
</body>
</html>
`
}
