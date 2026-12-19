<template>
  <main class="login-page" :class="{ 'custom-background': background }" :style="background">
    <div class="oauth-loading" :class="oauthLoading ? 'loading-show' : 'loading-hide'">
      <loading/>
    </div>
    <section v-if="!background" class="login-art" :class="{ 'has-slides': slides.length }" :aria-label="homeHeadline">
      <home-carousel v-if="slides.length" :slides="slides" />
      <div v-else class="art-copy">
        <div class="art-brand"><img :src="brandMark" alt="" width="33" height="33"> {{ siteContent.homeBrand || brandName }}</div>
        <h2><span v-for="(part, index) in headlineParts" :key="index">{{ part }}</span></h2>
        <p>{{ siteContent.homeDescription || $t('brandDescription') }}</p>
      </div>
      <div v-if="!slides.length" class="art-illustration" aria-hidden="true">
        <svg class="envelope" viewBox="0 0 244 156" fill="none">
          <rect x="1" y="1" width="242" height="154" rx="12" stroke="currentColor" />
          <path d="M5 7 239 149 M239 7 5 149" stroke="currentColor" />
        </svg>
      </div>
    </section>
    <div class="form-wrapper">
      <div class="container">
        <div class="login-brand">
          <img :src="brandMark" alt="" width="44" height="44">
          <span v-if="slides.length && siteContent.homeBrand && siteContent.homeBrand !== settingStore.siteTitle">{{ siteContent.homeBrand }}</span>
        </div>
        <h1 class="form-title">{{ settingStore.siteTitle }}</h1>
        <div v-if="slides.length" class="login-home-copy">
          <p class="login-home-headline">{{ homeHeadline }}</p>
          <p>{{ siteContent.homeDescription || $t('brandDescription') }}</p>
        </div>
        <p class="form-desc">{{ show === 'login' ? siteContent.loginHint || $t('loginTitle') : $t('regTitle') }}</p>
        <div v-show="show === 'login'">
          <el-input :class="!hideLoginDomain ? 'email-input' : ''" v-model="form.email"
                    type="text" :placeholder="$t('emailAccount')" :aria-label="$t('emailAccount')" autocomplete="off" @keyup.enter="submit">
            <template #append v-if="!hideLoginDomain">
              <div @click.stop="openSelect">
                <el-select
                    v-if="show === 'login'"
                    ref="mySelect"
                    v-model="suffix"
                    :placeholder="$t('select')"
                    class="select"
                >
                  <el-option
                      v-for="item in domainList"
                      :key="item"
                      :label="item"
                      :value="item"
                  />
                </el-select>
                <div style="color: var(--el-text-color-primary)">
                  <span>{{ suffix }}</span>
                  <Icon class="setting-icon" icon="mingcute:down-small-fill" width="20" height="20"/>
                </div>
              </div>
            </template>
          </el-input>
          <el-input v-model="form.password" :placeholder="$t('password')" :aria-label="$t('password')" type="password" autocomplete="off" @keyup.enter="submit">
          </el-input>
          <div id="login-turnstile">
            <div v-if="show === 'login' && verifyShow" class="auth-turnstile">
              <div ref="loginTurnstileContainer" :key="turnstileContainerKey"></div>
              <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', {action: $t('loginBtn')}) }}</span>
            </div>
          </div>
          <auth-consent id="login-consent" ref="loginConsent" v-model="loginAgreed" />
          <el-button class="btn" type="primary" @click="submit" :loading="loginLoading"
          >{{ $t('loginBtn') }}
          </el-button>
          <el-button v-for="p in oauthProviders" :key="p.key" class="btn" style="margin-top: 10px" @click="oauthLogin(p.key)">
            <el-avatar v-if="p.iconType === 'image'" :src="p.icon" :size="18" style="margin-right: 10px" />
            <Icon v-else :icon="p.icon" width="18" height="18" style="margin-right: 10px" />
            {{ p.label }}
          </el-button>
        </div>
        <div v-show="show !== 'login'">
          <el-input :class="!hideLoginDomain ? 'email-input' : ''" v-model="registerForm.email" type="text" :placeholder="$t('emailAccount')"
                    autocomplete="off" @keyup.enter="submitRegister">
            <template #append v-if="!hideLoginDomain">
              <div @click.stop="openSelect">
                <el-select
                    v-if="show !== 'login'"
                    ref="mySelect"
                    v-model="suffix"
                    :placeholder="$t('select')"
                    class="select"
                >
                  <el-option
                      v-for="item in domainList"
                      :key="item"
                      :label="item"
                      :value="item"
                  />
                </el-select>
                <div>
                  <span>{{ suffix }}</span>
                  <Icon class="setting-icon" icon="mingcute:down-small-fill" width="20" height="20"/>
                </div>
              </div>
            </template>
          </el-input>
          <el-input v-model="registerForm.password" :placeholder="$t('password')" type="password" autocomplete="off" @keyup.enter="submitRegister"/>
          <el-input v-model="registerForm.confirmPassword" :placeholder="$t('confirmPwd')" type="password"
                    autocomplete="off" @keyup.enter="submitRegister"/>
          <el-input v-if="settingStore.settings.regKey === 0" v-model="registerForm.code" :placeholder="$t('regKey')"
                    type="text" autocomplete="off" @keyup.enter="submitRegister"/>
          <el-input v-if="settingStore.settings.regKey === 2" v-model="registerForm.code"
                    :placeholder="$t('regKeyOptional')" type="text" autocomplete="off" @keyup.enter="submitRegister"/>
          <div id="register-turnstile">
            <div v-if="show === 'register' && verifyShow" class="auth-turnstile">
              <div ref="registerTurnstileContainer" :key="turnstileContainerKey"></div>
              <span class="turnstile-error" v-if="botJsError">{{ $t('verifyModuleFailed', {action: $t('regBtn')}) }}</span>
            </div>
          </div>
          <auth-consent id="register-consent" ref="registerConsent" v-model="registerAgreed" />
          <el-button class="btn" style="margin: 0" type="primary" @click="submitRegister" :loading="registerLoading"
          >{{ $t('regBtn') }}
          </el-button>
          <el-button v-for="p in oauthProviders" :key="p.key" class="btn" style="margin-top: 10px" @click="oauthLogin(p.key)">
            <el-avatar v-if="p.iconType === 'image'" :src="p.icon" :size="18" style="margin-right: 10px" />
            <Icon v-else :icon="p.icon" width="18" height="18" style="margin-right: 10px" />
            {{ p.label }}
          </el-button>
        </div>
        <template v-if="settingStore.settings.register === 0">
          <p class="switch" v-if="show === 'login'">{{ $t('noAccount') }}
            <button type="button" @click="show = 'register'">{{ $t('regSwitch') }}</button>
          </p>
          <p class="switch" v-else>{{ $t('hasAccount') }}
            <button type="button" @click="show = 'login'">{{ $t('loginSwitch') }}</button>
          </p>
        </template>
        <div class="login-links">
          <a :href="helpPath">
            <Icon icon="mingcute:question-line" width="17" height="17" /> {{ $t('helpCenter') }}
          </a>
          <a v-if="settingStore.settings.projectLink" href="https://github.com/520Girl/cloud-mail">
            <Icon icon="mingcute:github-line" width="17" height="17" /> GitHub
          </a>
        </div>
      </div>
    </div>
    <footer class="site-footer">
      <nav :aria-label="$t('siteFooter')">
        <a href="/contact/">{{ $t('contactUs') }}</a>
        <a href="/terms/">{{ $t('serviceTerms') }}</a>
        <a href="/privacy/">{{ $t('privacyPolicy') }}</a>
        <a v-if="siteContent.icpFiling" href="https://beian.miit.gov.cn/#/Integrated/index" target="_blank" rel="noopener">{{ siteContent.icpFiling }}</a>
        <a v-if="siteContent.telecomLicense" href="https://dxzhgl.miit.gov.cn/#/home" target="_blank" rel="noopener">{{ siteContent.telecomLicense }}</a>
        <a v-if="siteContent.publicSecurityFiling" :href="publicSecurityUrl" target="_blank" rel="noopener">
          <img class="filing-icon" :src="publicSecurityIcon" width="18" height="20" alt="" aria-hidden="true">
          {{ siteContent.publicSecurityFiling }}
        </a>
      </nav>
      <nav class="site-languages" :aria-label="$t('siteLanguages')">
        <a href="/" lang="zh-CN" hreflang="zh-CN" data-site-language="zh">简体中文</a>
        <a href="/en/" lang="en" hreflang="en" data-site-language="en">English</a>
        <a href="/ru/" lang="ru" hreflang="ru" data-site-language="ru">Русский</a>
        <a href="/ja/" lang="ja" hreflang="ja" data-site-language="ja">日本語</a>
      </nav>
      <p v-if="siteContent.copyright">{{ siteContent.copyright }}</p>
    </footer>
    <el-dialog class="bind-dialog" v-model="showBindForm"  title="注册邮箱" >
      <div class="bind-container">
        <el-input :class="!hideLoginDomain ? 'email-input' : ''" v-model="bindForm.email" type="text" :placeholder="$t('emailAccount')" autocomplete="off" @keyup.enter="bind">
          <template #append v-if="!hideLoginDomain">
            <div @click.stop="openSelect">
              <el-select
                  ref="mySelect"
                  v-model="suffix"
                  :placeholder="$t('select')"
                  class="select"
              >
                <el-option
                    v-for="item in domainList"
                    :key="item"
                    :label="item"
                    :value="item"
                />
              </el-select>
              <div>
                <span>{{ suffix }}</span>
                <Icon class="setting-icon" icon="mingcute:down-small-fill" width="20" height="20"/>
              </div>
            </div>
          </template>
        </el-input>
        <el-input v-if="settingStore.settings.regKey === 0" v-model="bindForm.code" :placeholder="$t('regKey')"
                  type="text" autocomplete="off" @keyup.enter="bind"/>
        <el-input v-if="settingStore.settings.regKey === 2" v-model="bindForm.code"
                  :placeholder="$t('regKeyOptional')" type="text" autocomplete="off" @keyup.enter="bind"/>
        <auth-consent id="bind-consent" ref="bindConsent" v-model="bindAgreed" />
        <el-button class="btn" type="primary" @click="bind" :loading="bindLoading"
        >绑定
        </el-button>
      </div>
    </el-dialog>
  </main>
</template>

<script setup>
import router from "@/router";
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from "vue";
import {login} from "@/request/login.js";
import {register} from "@/request/login.js";
import {websiteConfig} from "@/request/setting.js";
import {isEmail} from "@/utils/verify-utils.js";
import {useSettingStore} from "@/store/setting.js";
import {useAccountStore} from "@/store/account.js";
import {useUserStore} from "@/store/user.js";
import {useUiStore} from "@/store/ui.js";
import {Icon} from "@iconify/vue";
import {cvtR2Url} from "@/utils/convert.js";
import {loginUserInfo} from "@/request/my.js";
import {permsToRouter} from "@/perm/perm.js";
import {useI18n} from "vue-i18n";
import {oauthBindUser, oauthLinuxDoLogin, oauthGithubLogin, oauthGoogleLogin} from "@/request/ouath.js";
import {reloadTurnstileScript} from "@/utils/turnstile-script.js";
import loading from "@/components/loading/index.vue";
import AuthConsent from "@/components/auth-consent/index.vue";
import {brandMark, brandName, helpPath} from "@/brand.js";
import http from "@/axios/index.js";
import homeCarousel from "@/components/home-carousel/index.vue";

const {t} = useI18n();
const accountStore = useAccountStore();
const userStore = useUserStore();
const uiStore = useUiStore();
const settingStore = useSettingStore();
const publicSecurityIcon = `${import.meta.env.BASE_URL}public-security-filing.png`;
const loginLoading = ref(false)
const bindLoading = ref(false)
const oauthLoading = ref(false);
const showBindForm = ref(false);
const show = ref('login')
const loginConsent = ref(null)
const registerConsent = ref(null)
const bindConsent = ref(null)
const loginAgreed = ref(false)
const registerAgreed = ref(false)
const bindAgreed = ref(false)
const siteContent = ref(JSON.parse(document.getElementById('site-content-data')?.textContent || '{}'))
const slides = computed(() => siteContent.value.slides || [])
const homeHeadline = computed(() => siteContent.value.homeHeadline || t('brandHeadline'))
const headlineParts = computed(() => {
  const headline = homeHeadline.value
  const comma = headline.indexOf('，')
  if (comma < 0 || comma === headline.length - 1) return [headline]
  return [headline.slice(0, comma + 1), headline.slice(comma + 1)]
})
const publicSecurityUrl = computed(() => {
  const code = siteContent.value.publicSecurityFiling?.match(/\b\d{14}\b/)?.[0]
  return code ? `https://beian.mps.gov.cn/#/query/webSearch?code=${code}` : 'https://beian.mps.gov.cn/'
})

onMounted(async () => {
  try {
    siteContent.value = await http.get('/site-content/public', { noMsg: true })
  } catch {
    // Keep the content rendered by the Worker, or the built-in defaults.
  }
})

const oauthConsentKey = 'qixin.oauthConsent'
const oauthConsentLifetime = 15 * 60 * 1000

const oauthProviders = computed(() => {
  const allProviders = [
    { key: 'google', label: 'Google', icon: 'devicon:google', iconType: 'iconify' },
    { key: 'github', label: 'GitHub', icon: 'codicon:github-inverted', iconType: 'iconify' },
    { key: 'linuxdo', label: 'LinuxDo', icon: '/image/linuxdo.webp', iconType: 'image' },
  ]
  return allProviders.filter(p => settingStore.settings[p.key + 'Switch'] === 0)
})

const bindForm = reactive({
  email: '',
  oauthUserId: '',
  code: ''
})

const form = reactive({
  email: '',
  password: '',

});
const mySelect = ref()
const suffix = ref('')
const registerForm = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  code: null
})
const domainList = settingStore.domainList;
const registerLoading = ref(false)
suffix.value = domainList[0]
const verifyShow = ref(false)
let verifyToken = ''
let turnstileId = null
const botJsError = ref(false)
let turnstileLoading = false
const loginTurnstileContainer = ref(null)
const registerTurnstileContainer = ref(null)
const turnstileContainer = computed(() => show.value === 'login' ? loginTurnstileContainer.value : registerTurnstileContainer.value)
const turnstileContainerKey = ref(0)

function clearTurnstile() {
  if (turnstileId !== null) window.turnstile?.remove(turnstileId)
  turnstileId = null
  verifyShow.value = false
  botJsError.value = false
  verifyToken = ''
}

watch(show, clearTurnstile)
onBeforeUnmount(clearTurnstile)

function renderTurnstile(api, container) {
  turnstileId = api.render(container, {
    sitekey: settingStore.settings.siteKey,
    size: 'flexible',
    callback: (token) => {
      if (turnstileContainer.value !== container) return
      verifyToken = token
      botJsError.value = false
    },
    'expired-callback': () => {
      if (turnstileContainer.value === container) verifyToken = ''
    },
    'error-callback': () => {
      if (turnstileContainer.value !== container) return true
      verifyToken = ''
      botJsError.value = true
      return true
    }
  })
}

async function showTurnstile() {
  if (turnstileLoading) return
  verifyToken = ''
  botJsError.value = false
  verifyShow.value = true
  turnstileLoading = true
  await nextTick()
  let container = turnstileContainer.value
  try {
    if (!container) return
    if (turnstileId !== null) {
      window.turnstile.reset(turnstileId)
    } else {
      renderTurnstile(window.turnstile, container)
    }
  } catch (error) {
    if (turnstileContainer.value !== container) return
    turnstileId = null
    turnstileContainerKey.value++
    await nextTick()
    container = turnstileContainer.value
    try {
      if (!container) return
      const api = await reloadTurnstileScript()
      if (turnstileContainer.value === container) renderTurnstile(api, container)
    } catch (error) {
      if (turnstileContainer.value === container) botJsError.value = true
      console.warn('Turnstile recovery failed', error)
    }
  } finally {
    turnstileLoading = false
  }
}

function needsTurnstile(mode, open) {
  if (verifyToken || (mode !== 0 && !(mode === 2 && open))) return false
  if (!verifyShow.value || botJsError.value) showTurnstile()
  else if (!turnstileLoading) ElMessage({message: t('botVerifyMsg'), type: 'error', plain: true})
  return true
}

const loginOpacity = computed(() => {
  const opacity = settingStore.settings.loginOpacity ?? 1
  return uiStore.dark ? `rgba(0, 0, 0, ${opacity})` : `rgba(255, 255, 255, ${opacity})`
})

const hideLoginDomain = computed(() => settingStore.settings.loginDomain === 1)

const background = computed(() => {

  return !slides.value.length && settingStore.settings.background ? {
    'background-image': `url(${cvtR2Url(settingStore.settings.background)})`,
    'background-repeat': 'no-repeat',
    'background-size': 'cover',
    'background-position': 'center'
  } : ''
})

const openSelect = () => {
  mySelect.value.toggleMenu()
}

const getFullEmail = (email) => {
  return hideLoginDomain.value ? email : email + suffix.value
}

const getEmailName = (email) => {
  return email.split('@')[0]
}

function oauthLogin(provider) {
  const consent = show.value === 'login' ? loginConsent.value : registerConsent.value
  if (!consent?.validate()) return

  const clientId = settingStore.settings[provider + 'ClientId']
  const redirectUri = encodeURIComponent(window.location.origin + '/login')
  let state
  try {
    state = window.crypto.randomUUID()
    sessionStorage.setItem(oauthConsentKey, JSON.stringify({
      agreed: true,
      provider,
      state,
      form: show.value,
      createdAt: Date.now()
    }))
  } catch {
    ElMessage.warning(t('oauthConsentRestart'))
    return
  }

  const authorizeUrls = {
    linuxdo: `https://connect.linux.do/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${state}`,
    github: `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email&state=${state}`,
    google: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=openid+profile+email&state=${state}`,
  }
  window.location.href = authorizeUrls[provider]
}

const loginFns = {
  linuxdo: oauthLinuxDoLogin,
  github: oauthGithubLogin,
  google: oauthGoogleLogin,
}

oauthGetUser();

async function oauthGetUser() {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (!code && !params.has('error')) return

  let pending
  try {
    const saved = sessionStorage.getItem(oauthConsentKey)
    sessionStorage.removeItem(oauthConsentKey)
    pending = saved ? JSON.parse(saved) : null
  } catch {
    pending = null
  }
  window.history.replaceState(window.history.state, '', window.location.pathname)
  const age = Date.now() - pending?.createdAt
  if (!code || pending?.agreed !== true || pending.state !== params.get('state')
      || !Object.hasOwn(loginFns, pending.provider) || !Number.isFinite(age)
      || age < 0 || age > oauthConsentLifetime) {
    ElMessage.warning(t('oauthConsentRestart'))
    return
  }

  show.value = pending.form === 'register' ? 'register' : 'login'
  loginAgreed.value = show.value === 'login'
  registerAgreed.value = show.value === 'register'
  oauthLoading.value = true

  loginFns[pending.provider](code, window.location.origin + '/login', pending.agreed).then(data => {

    bindForm.oauthUserId = data.userInfo.oauthUserId;

    if (!data.token) {
      bindAgreed.value = false
      showBindForm.value = true
      oauthLoading.value = false
      ElMessage({
        message: '请注册绑定一个邮箱',
        type: 'warning',
        duration: 4000,
        plain: true,
      })
      return;
    }

    saveToken(data.token);
  }).catch(() => {
    oauthLoading.value = false
  })
}

function bind() {

  if (bindLoading.value || !bindConsent.value?.validate()) return

  if (!bindForm.email) {
    ElMessage({
      message: t('emptyEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }


  if (getEmailName(bindForm.email).length < settingStore.settings.minEmailPrefix) {
    ElMessage({
      message: t('minEmailPrefix', {msg: settingStore.settings.minEmailPrefix}),
      type: 'error',
      plain: true,
    })
    return
  }

  let email = getFullEmail(bindForm.email);


  if (!isEmail(email)) {
    ElMessage({
      message: t('notEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (settingStore.settings.regKey === 0) {

    if (!bindForm.code) {

      ElMessage({
        message: t('emptyRegKeyMsg'),
        type: 'error',
        plain: true,
      })
      return
    }

  }

  const form = {email, oauthUserId: bindForm.oauthUserId, code: bindForm.code, agreed: bindAgreed.value}

  bindLoading.value = true
  oauthBindUser(form).then(data => {
    saveToken(data.token)
  }).catch(() => {
    bindLoading.value = false
  })
}

const submit = () => {

  if (loginLoading.value || !loginConsent.value?.validate()) return

  if (!form.email) {
    ElMessage({
      message: t('emptyEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  let email = getFullEmail(form.email);

  if (!isEmail(email)) {
    ElMessage({
      message: t('notEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (!form.password) {
    ElMessage({
      message: t('emptyPwdMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  const {loginVerify, loginVerifyOpen} = settingStore.settings
  if (needsTurnstile(loginVerify, loginVerifyOpen)) return

  const token = verifyToken
  loginLoading.value = true
  login(email, form.password, token, loginAgreed.value).then(data => saveToken(data.token)).catch(res => {
    if (res.code === 400) settingStore.settings.loginVerifyOpen = true
    if (show.value === 'login' && (token || res.code === 400)) showTurnstile()
  }).finally(() => {
    loginLoading.value = false
  })
}

async function saveToken(token) {
  localStorage.setItem('token', token)
  refreshWebsiteConfig()
  const user = await loginUserInfo();
  accountStore.currentAccountId = user.account.accountId;
  accountStore.currentAccount = user.account;
  userStore.user = user;
  const routers = permsToRouter(user.permKeys);
  routers.forEach(routerData => {
    router.addRoute('layout', routerData);
  });
  await router.replace({name: 'layout'})
  uiStore.showNotice()
  oauthLoading.value = false;
  bindLoading.value = false;
}

function refreshWebsiteConfig() {
  websiteConfig().then(setting => {
    settingStore.settings = setting
    settingStore.domainList = setting.domainList
    if (!suffix.value && setting.domainList.length > 0) {
      suffix.value = setting.domainList[0]
    }
  }).catch(e => {
    console.error(e)
  })
}


function submitRegister() {

  if (registerLoading.value || !registerConsent.value?.validate()) return

  if (!registerForm.email) {
    ElMessage({
      message: t('emptyEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  console.log(registerForm.email)

  if (getEmailName(registerForm.email).length < settingStore.settings.minEmailPrefix) {
    ElMessage({
      message: t('minEmailPrefix', {msg: settingStore.settings.minEmailPrefix}),
      type: 'error',
      plain: true,
    })
    return
  }

  const email = getFullEmail(registerForm.email);

  if (!isEmail(email)) {
    ElMessage({
      message: t('notEmailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (!registerForm.password) {
    ElMessage({
      message: t('emptyPwdMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (registerForm.password.length < 6) {
    ElMessage({
      message: t('pwdLengthMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (registerForm.password !== registerForm.confirmPassword) {

    ElMessage({
      message: t('confirmPwdFailMsg'),
      type: 'error',
      plain: true,
    })
    return
  }

  if (settingStore.settings.regKey === 0) {

    if (!registerForm.code) {

      ElMessage({
        message: t('emptyRegKeyMsg'),
        type: 'error',
        plain: true,
      })
      return
    }

  }

  const {registerVerify, regVerifyOpen} = settingStore.settings
  if (needsTurnstile(registerVerify, regVerifyOpen)) return

  registerLoading.value = true

  const form = {
    email,
    password: registerForm.password,
    token: verifyToken,
    code: registerForm.code,
    agreed: registerAgreed.value
  }

  register(form).then(({regVerifyOpen}) => {
    show.value = 'login'
    registerForm.email = ''
    registerForm.password = ''
    registerForm.confirmPassword = ''
    registerForm.code = ''
    registerAgreed.value = false
    registerLoading.value = false
    settingStore.settings.regVerifyOpen = regVerifyOpen
    ElMessage({
      message: t('regSuccessMsg'),
      type: 'success',
      plain: true,
    })
  }).catch(res => {

    registerLoading.value = false

    if (res.code === 400) settingStore.settings.regVerifyOpen = true
    if (show.value === 'register' && (form.token || res.code === 400)) showTurnstile()
  });
}

</script>


<style>
.el-select-dropdown__item {
  padding: 0 15px;
}

.no-autofill-pwd {
  .el-input__inner {
    -webkit-text-security: disc !important;
  }
}
</style>

<style lang="scss" scoped>

.login-page {
  --mail-canvas: #f7f8f5;
  --mail-muted: #53615c;
  --mail-border: #d7dfd9;
  --mail-accent-ink: #205a4e;
  --mail-accent-surface: #e6eee8;
  --mail-focus: #296d5a;
  --el-color-primary: #23574e;
  --hero-surface: #e9efe9;
  --hero-ink: #18332d;
  --hero-line: #b0c3b7;
  --submit-hover: #31695d;
  --submit-active: #19483f;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(400px, 44%);
  grid-template-rows: 1fr auto;
  column-gap: clamp(20px, 3vw, 48px);
  row-gap: 14px;
  align-items: stretch;
  min-height: 100%;
  padding: clamp(16px, 2vw, 32px);
  background: var(--mail-canvas);

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;
    gap: 10px;
    padding: 12px;
  }
}

:global(.dark) .login-page {
  --mail-canvas: #171e1c;
  --mail-muted: #b5c3bc;
  --mail-border: #3a4b45;
  --mail-accent-ink: #a6d9c1;
  --mail-accent-surface: #293c35;
  --mail-focus: #9bd9bf;
  --el-color-primary: #286354;
  --hero-surface: #20352e;
  --hero-ink: #eef5ef;
  --hero-line: #637e71;
  --submit-hover: #347765;
  --submit-active: #1e4e41;
}

.login-page.custom-background {
  grid-template-rows: 1fr auto;
}

.site-footer {
  grid-column: 1 / -1;
  grid-row: -2 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 18px;
  color: var(--mail-muted);
  font-size: 12px;
  text-align: center;
  overflow-wrap: anywhere;

  nav {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 2px 16px;
  }

  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 28px;
    color: inherit;
    text-decoration: none;

    &:hover { text-decoration: underline; }
  }

  .site-languages a { color: var(--mail-accent-ink); }
  .filing-icon { width: 18px; height: 20px; object-fit: contain; flex: none; }
}

.custom-background .site-footer {
  justify-self: center;
  border-radius: 8px;
  padding-inline: 10px;
  background: var(--mail-canvas);
}

.login-art {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
  isolation: isolate;
  overflow: hidden;
  min-height: min(640px, calc(100svh - 64px));
  padding: clamp(28px, 4.5vw, 76px);
  color: var(--hero-ink);
  border: 1px solid var(--mail-border);
  border-radius: 14px;
  background: var(--hero-surface);

  @media (max-width: 767px) {
    min-height: 0;
    padding: 22px;
    border-radius: 12px;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
  }
}

.art-copy {
  z-index: 1;
  min-width: 0;
  overflow-wrap: anywhere;

  h2 {
    max-width: 14ch;
    margin: clamp(28px, 5vw, 72px) 0 14px;
    font-size: clamp(30px, 4.25vw, 62px);
    font-weight: 700;
    letter-spacing: -.04em;
    line-height: 1.16;
  }

  h2 span {
    display: inline-block;
    max-width: 100%;
  }

  p {
    max-width: 29rem;
    color: var(--mail-muted);
    font-size: clamp(14px, 1.4vw, 17px);
    line-height: 1.6;
    text-wrap: pretty;
  }

  @media (max-width: 767px) {
    h2 {
      margin: 0 0 8px;
      font-size: clamp(22px, 4vw, 30px);
    }
  }
}

.login-art.has-slides {
  display: block;
  padding: 0;

  @media (max-width: 767px) {
    min-height: clamp(215px, 58vw, 310px);
  }
}

.art-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 15px;
  font-weight: 650;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--hero-line);

  @media (max-width: 767px) {
    margin-bottom: 16px;
    padding-bottom: 12px;
  }
}

.art-illustration {
  display: grid;
  align-items: end;
  justify-items: end;
  padding-top: 28px;
  color: var(--hero-line);

  @media (max-width: 767px) {
    display: none;
  }
}

.envelope {
  width: clamp(136px, 21vw, 278px);
  max-width: 80%;
  height: auto;
}

.custom-background .form-wrapper {
  grid-column: -2 / -1;
}

.form-wrapper {
  display: grid;
  align-content: center;
  justify-items: center;
  min-width: 0;
  padding: clamp(22px, 4vw, 64px);
}

.container {
  width: min(100%, 384px);

  .btn {
    width: 100%;
    height: 44px;
    border-radius: 8px;
    font-weight: 600;
  }

  .btn.el-button--primary {
    --el-button-text-color: #fff;
    --el-button-hover-text-color: #fff;
    --el-button-active-text-color: #fff;
    --el-button-bg-color: var(--el-color-primary);
    --el-button-border-color: var(--el-color-primary);
    --el-button-hover-bg-color: var(--submit-hover);
    --el-button-hover-border-color: var(--submit-hover);
    --el-button-active-bg-color: var(--submit-active);
    --el-button-active-border-color: var(--submit-active);
  }

  .form-title {
    color: var(--el-text-color-primary);
    font-size: clamp(27px, 3.6vw, 40px);
    font-weight: 700;
    line-height: 1.16;
    letter-spacing: -.035em;
    overflow-wrap: anywhere;
  }

  .form-desc {
    margin: 10px 0 26px;
    color: var(--mail-muted);
    line-height: 1.6;
    overflow-wrap: anywhere;
  }

  .login-home-copy {
    margin-top: 10px;
    color: var(--mail-muted);
    line-height: 1.55;
    overflow-wrap: anywhere;
  }

  .login-home-headline {
    margin-bottom: 5px;
    color: var(--el-text-color-primary);
    font-size: 17px;
    font-weight: 650;
  }

  .login-home-copy + .form-desc {
    margin: 14px 0;
  }

  .switch {
    margin-top: 22px;
    color: var(--mail-muted);
    text-align: center;

    button {
      margin-left: 3px;
      color: var(--mail-accent-ink);
      font-weight: 600;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  :deep(.el-input__wrapper) {
    padding-inline: 13px;
    border-radius: 10px;
    background: var(--el-bg-color);
    box-shadow: 0 0 0 1px var(--mail-border) inset;

    &.is-focus {
      box-shadow: 0 0 0 2px var(--mail-focus) inset;
    }
  }

  .email-input :deep(.el-input__wrapper) {
    border-radius: 10px 0 0 10px;
  }

  .el-input {
    height: 46px;
    width: 100%;
    margin-bottom: 13px;
  }
}

.custom-background .form-wrapper {
  background: v-bind(loginOpacity);
  border-radius: 20px;

  @media (max-width: 767px) {
    align-self: start;
  }
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  color: var(--mail-accent-ink);
  font-weight: 650;

  img { flex: 0 0 auto; }
}

:deep(.el-select-dropdown__item) {
  padding: 0 10px;
}

:deep(.bind-dialog) {
  width: 400px !important;
  @media (max-width: 440px) {
    width: calc(100% - 40px) !important;
    margin-right: 20px !important;
    margin-left: 20px !important;
  }
}

.bind-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 15px;
}

.setting-icon {
  position: relative;
  top: 6px;
}

.login-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 22px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--mail-border);

  a {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--mail-accent-ink);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

:deep(.el-input-group__append) {
  padding: 0 !important;
  padding-left: 8px !important;
  padding-right: 4px !important;
  background: var(--el-bg-color);
  border-radius: 0 10px 10px 0;
}

:deep(.el-button+.el-button) {
  margin: 0;
}

.auth-turnstile {
  margin-bottom: 18px;
}

.turnstile-error {
  font-size: 12px;
  color: var(--el-color-danger);
}

.select {
  position: absolute;
  right: 30px;
  width: 100px;
  opacity: 0;
  pointer-events: none;
  visibility: hidden;
}

.custom-style {
  margin-bottom: 10px;
}

.custom-style .el-segmented {
  --el-border-radius-base: 6px;
  width: 180px;
}


.oauth-loading {
  position: fixed;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--loadding-background);
  left: 0;
  z-index: 20;
  top: 0;
  width: 100%;
  height: 100%;
}

.loading-show {
  transition: all 200ms ease 200ms;
  opacity: 1;
}

.loading-hide {
  pointer-events: none;
  transition: var(--loading-hide-transition);
  opacity: 0;
}

</style>
