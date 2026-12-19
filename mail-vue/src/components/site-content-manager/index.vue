<template>
  <section class="content-entry">
    <div>
      <h2>{{ t('heading') }}</h2>
      <p>{{ t('summary') }}</p>
    </div>
    <el-button type="primary" @click="open = true">{{ t('manage') }}</el-button>
  </section>

  <el-dialog
    v-model="open"
    :title="t('heading')"
    width="min(940px, calc(100% - 24px))"
    top="5vh"
    :close-on-click-modal="false"
    @open="load"
  >
    <div class="dialog-content" v-loading="busy === 'load'">
      <div v-if="loadFailed" class="load-error" role="alert">
        <p>{{ t('loadFailed') }}</p>
        <el-button @click="load">{{ t('retry') }}</el-button>
      </div>
      <template v-if="ready">
        <input ref="imageInput" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="uploadImage">

        <el-tabs v-model="tab">
          <el-tab-pane :label="t('homeImages')" name="slides">
            <div class="section-actions">
              <div class="details">
                <p>{{ t('imagesHint') }}</p>
                <p>{{ t('imageLimits') }}</p>
              </div>
              <el-button
                type="primary" plain
                :disabled="!!busy || settings.slides.length >= maxSlides"
                :loading="busy === 'slide'"
                @click="chooseImage('slide')"
              >{{ t('uploadSlide') }}</el-button>
            </div>

            <el-empty v-if="settings.slides.length === 0" :description="t('noSlides')" :image-size="78" />
            <ol v-else class="slide-list">
              <li v-for="(slide, index) in settings.slides" :key="slide.key" class="slide">
                <img :src="slide.image" alt="" width="144" height="86" loading="lazy">
                <div class="slide-fields">
                  <div class="slide-top">
                    <strong>{{ t('slideLabel', {number: index + 1}) }}</strong>
                    <el-switch
                      v-model="slide.enabled"
                      :aria-label="t('slideEnabled', {number: index + 1})"
                      :disabled="!!busy"
                    />
                  </div>
                  <label>
                    <span>{{ t('slideAlt') }}</span>
                    <el-input v-model="slide.alt" :maxlength="160" :placeholder="t('slideAltHint')" :disabled="!!busy" />
                  </label>
                  <label>
                    <span>{{ t('slideLink') }}</span>
                    <el-input v-model="slide.link" :maxlength="2048" :placeholder="t('slideLinkHint')" :disabled="!!busy" />
                  </label>
                </div>

                <div class="slide-actions">
                  <el-button
                    :disabled="!!busy || index === 0"
                    :aria-label="t('moveEarlier', {number: index + 1})"
                    :title="t('moveEarlier', {number: index + 1})"
                    @click="moveSlide(index, -1)"
                  ><span aria-hidden="true">↑</span></el-button>
                  <el-button
                    :disabled="!!busy || index === settings.slides.length - 1"
                    :aria-label="t('moveLater', {number: index + 1})"
                    :title="t('moveLater', {number: index + 1})"
                    @click="moveSlide(index, 1)"
                  ><span aria-hidden="true">↓</span></el-button>
                  <el-button
                    :disabled="!!busy"
                    :aria-label="t('removeSlide', {number: index + 1})"
                    :title="t('removeSlide', {number: index + 1})"
                    @click="settings.slides.splice(index, 1)"
                  ><Icon icon="mingcute:delete-2-line" width="18" height="18" aria-hidden="true" /></el-button>
                </div>
              </li>
            </ol>
          </el-tab-pane>

          <el-tab-pane :label="t('homeSeo')" name="seo">
            <el-form label-position="top" :disabled="!!busy">
              <el-form-item :label="t('seoTitle')">
                <el-input v-model="settings.seoTitle" :maxlength="120" :placeholder="t('defaultSeo')" show-word-limit />
              </el-form-item>
              <el-form-item :label="t('seoDescription')">
                <el-input
                  v-model="settings.seoDescription"
                  type="textarea" :rows="3" :maxlength="320"
                  :placeholder="t('defaultSeo')" show-word-limit
                />
              </el-form-item>
            </el-form>
            <div class="share-panel">
              <img v-if="settings.shareImage" :src="settings.shareImage" alt="" width="280" height="146">
              <div>
                <strong>{{ t('shareImage') }}</strong>
                <p>{{ t('shareImageHint') }}</p>
                <div class="button-row">
                  <el-button
                    :disabled="!!busy"
                    :loading="busy === 'share'"
                    @click="chooseImage('share')"
                  >{{ t('uploadShare') }}</el-button>
                  <el-button
                    v-if="settings.shareImage"
                    :disabled="!!busy"
                    @click="settings.shareImage = ''"
                  >{{ t('removeShare') }}</el-button>
                </div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane :label="t('homeCopy')" name="homeCopy">
            <el-form label-position="top" :disabled="!!busy">
              <section class="text-settings">
                <h3>{{ t('homeText') }}</h3>
                <p class="details">{{ t('homeTextHint') }}</p>
                <div class="text-settings-grid">
                  <el-form-item
                    v-for="field in homeFields" :key="field.key" :label="t(field.key)"
                    :class="{'wide-field': field.rows}"
                  >
                    <el-input
                      v-model="settings[field.key]"
                      :type="field.rows ? 'textarea' : 'text'" :rows="field.rows"
                      :maxlength="field.limit" show-word-limit
                    />
                  </el-form-item>
                </div>
              </section>
              <section class="text-settings">
                <h3>{{ t('footerAndPrivacy') }}</h3>
                <p class="details">{{ t('footerAndPrivacyHint') }}</p>
                <div class="text-settings-grid">
                  <el-form-item
                    v-for="field in footerFields" :key="field.key" :label="t(field.key)"
                    :class="{'wide-field': field.rows}"
                  >
                    <el-input
                      v-model="settings[field.key]"
                      :type="field.rows ? 'textarea' : field.type || 'text'" :rows="field.rows"
                      :maxlength="field.limit" show-word-limit
                      :placeholder="field.key === 'privacyRetention' ? t('retentionHint') : undefined"
                    />
                    <p v-if="field.key === 'contactEmail'" class="details">{{ t('contactEmailHint') }}</p>
                  </el-form-item>
                </div>
              </section>
            </el-form>
          </el-tab-pane>

          <el-tab-pane :label="t('articles')" name="articles">
            <div class="section-actions article-toolbar">
              <a href="/help/" target="_blank" rel="noopener">{{ t('viewArticles') }}</a>
              <el-button type="primary" plain :disabled="!!busy" @click="newArticle()">{{ t('newArticle') }}</el-button>
            </div>

            <div class="article-layout">
              <div class="articles">
                <p class="empty-list" v-if="articles.length === 0">{{ t('noArticles') }}</p>
                <button
                  v-for="item in articles" :key="item.id" type="button" class="article-option"
                  :disabled="!!busy" :aria-pressed="article.id === item.id"
                  @click="editArticle(item.id)"
                >
                  <span>{{ item.title }}</span>
                  <small :class="{published: item.published}">{{ t(item.published ? 'published' : 'draft') }}</small>
                </button>
              </div>

              <div class="article-editor" v-loading="busy === 'article'">
                <div v-if="!article.id" class="ai-panel">
                  <el-form label-position="top" :disabled="!!busy || !aiAvailable" @submit.prevent="generateDraft">
                    <el-form-item :label="t('aiTopic')">
                      <el-input v-model="topic" :maxlength="300" :placeholder="t('aiTopicHint')" />
                    </el-form-item>
                    <el-button
                      native-type="submit" type="primary" plain
                      :disabled="!!busy || !aiAvailable || !topic.trim()"
                      :loading="busy === 'ai'"
                    >{{ t('aiDraft') }}</el-button>
                    <p v-if="!aiAvailable" class="details">{{ t('aiUnavailable') }}</p>
                  </el-form>
                </div>

                <el-form label-position="top" :disabled="!!busy" @submit.prevent="persistArticle">
                  <el-form-item :label="t('title')">
                    <el-input v-model="article.title" :maxlength="120" />
                  </el-form-item>
                  <el-form-item :label="t('slug')">
                    <el-input
                      v-model.trim="article.slug"
                      :maxlength="96" :disabled="!!article.publishedAt" placeholder="custom-domain-email"
                    />
                    <p class="details">{{ t('slugHint') }}</p>
                  </el-form-item>
                  <el-form-item :label="t('seoTitle')">
                    <el-input v-model="article.seoTitle" :maxlength="120" />
                  </el-form-item>
                  <el-form-item :label="t('articleDescription')">
                    <el-input v-model="article.description" type="textarea" :rows="2" :maxlength="320" />
                  </el-form-item>
                  <el-form-item :label="t('body')">
                    <el-input
                      v-model="article.body" type="textarea"
                      :rows="9" :maxlength="30000" :placeholder="t('bodyHint')"
                    />
                  </el-form-item>
                  <div class="publish-panel">
                    <el-switch v-model="article.published" :active-text="t('publish')" :aria-label="t('publish')" />
                    <p class="details">{{ t('publishHint') }}</p>
                  </div>
                  <div class="button-row">
                    <el-button native-type="submit" type="primary" :loading="busy === 'saveArticle'">
                      {{ t('saveArticle') }}
                    </el-button>
                    <el-button
                      v-if="article.id" type="danger" plain :loading="busy === 'deleteArticle'"
                      @click="removeArticle"
                    >{{ t('deleteArticle') }}</el-button>
                    <a
                      v-if="publishedSelection"
                      :href="`/help/${publishedSelection.slug}/`"
                      target="_blank" rel="noopener"
                    >{{ t('viewArticle') }}</a>
                  </div>
                </el-form>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </template>
    </div>

    <template #footer>
      <el-button @click="open = false">{{ t('close') }}</el-button>
      <el-button
        v-if="ready && tab !== 'articles'" type="primary"
        :disabled="!!busy" :loading="busy === 'settings'" @click="persistSettings"
      >{{ t('saveSettings') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {Icon} from '@iconify/vue'
import {
  deleteSiteArticle,
  generateSiteArticle,
  getSiteArticle,
  getSiteContent,
  saveSiteArticle,
  saveSiteSettings,
  uploadSiteImage,
} from '@/request/site-content.js'
import {fileToBase64} from '@/utils/file-utils.js'
import messages from './messages.js'

const {t} = useI18n({useScope: 'local', messages})
const maxSlides = 12
const maxImageSize = 4 * 1024 * 1024
const slideMimeTypes = ['image/jpeg', 'image/png', 'image/webp']
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const homeFields = [
  {key: 'homeBrand', limit: 60},
  {key: 'homeHeadline', limit: 100},
  {key: 'homeDescription', limit: 240, rows: 3},
  {key: 'loginHint', limit: 160},
]
const footerFields = [
  {key: 'icpFiling', limit: 80},
  {key: 'telecomLicense', limit: 80},
  {key: 'publicSecurityFiling', limit: 80},
  {key: 'copyright', limit: 120},
  {key: 'operatorName', limit: 120},
  {key: 'contactEmail', limit: 254, type: 'email'},
  {key: 'privacyEmail', limit: 254, type: 'email'},
  {key: 'privacyRetention', limit: 500, rows: 3},
]
const textFields = [...homeFields, ...footerFields]
const defaultText = Object.fromEntries(textFields.map(({key}) => [key, '']))
let slideKey = 0

const open = ref(false)
const ready = ref(false)
const loadFailed = ref(false)
const busy = ref('')
const tab = ref('slides')
const imageInput = ref(null)
const imageKind = ref('slide')
const settings = ref({seoTitle: '', seoDescription: '', shareImage: '', slides: [], ...defaultText})
const articles = ref([])
const article = ref(emptyArticle())
const savedArticle = ref(emptyArticle())
const topic = ref('')
const aiAvailable = ref(false)
const publishedSelection = computed(() => articles.value.find(item => item.id === article.value.id && item.published))
const articleChanged = computed(() =>
  ['slug', 'title', 'seoTitle', 'description', 'body', 'published'].some(key => article.value[key] !== savedArticle.value[key])
)

function emptyArticle() {
  return {slug: '', title: '', seoTitle: '', description: '', body: '', published: false}
}

function installSettings(data) {
  settings.value = {
    ...defaultText,
    ...data,
    slides: data.slides.map(slide => ({...slide, link: slide.link ?? '', key: ++slideKey})),
  }
}

async function load() {
  if (ready.value || busy.value) return

  loadFailed.value = false
  busy.value = 'load'
  try {
    const data = await getSiteContent()
    installSettings(data.settings)
    articles.value = data.articles
    aiAvailable.value = data.aiAvailable
    ready.value = true
  } catch {
    loadFailed.value = true
  } finally {
    busy.value = ''
  }
}

async function runAction(operation, action) {
  if (busy.value) return

  busy.value = operation
  try {
    await action()
  } catch {
    // The shared HTTP client displays errors to the user.
  } finally {
    busy.value = ''
  }
}

async function confirmAction(message) {
  try {
    await ElMessageBox.confirm(message, {
      type: 'warning',
      confirmButtonText: t('confirm'),
      cancelButtonText: t('cancel'),
    })
    return true
  } catch {
    return false
  }
}

function chooseImage(kind) {
  imageKind.value = kind
  imageInput.value.click()
}

function uploadImage(event) {
  const input = event.target
  const [file] = input.files
  input.value = ''
  if (!file) return
  if (!slideMimeTypes.includes(file.type) || file.size > maxImageSize) {
    ElMessage.warning(t('imageInvalid'))
    return
  }

  const kind = imageKind.value
  runAction(kind, async () => {
    let image
    try {
      image = await fileToBase64(file, true)
    } catch {
      ElMessage.error(t('imageReadFailed'))
      return
    }

    const {url} = await uploadSiteImage(image)
    if (kind === 'share') {
      settings.value.shareImage = url
    } else {
      settings.value.slides.push({image: url, alt: '', link: '', enabled: true, key: ++slideKey})
    }
  })
}

function moveSlide(index, direction) {
  const slides = settings.value.slides
  const [slide] = slides.splice(index, 1)
  slides.splice(index + direction, 0, slide)
}

function persistSettings() {
  runAction('settings', async () => {
    const {seoTitle, seoDescription, shareImage, slides} = settings.value
    const saved = await saveSiteSettings({
      seoTitle,
      seoDescription,
      shareImage,
      slides: slides.map(({image, alt, link, enabled}) => ({image, alt, link: link.trim(), enabled})),
      ...Object.fromEntries(textFields.map(({key}) => [key, settings.value[key]])),
    })
    installSettings(saved)
    ElMessage.success(t('settingsSaved'))
  })
}

function setArticle(data) {
  article.value = {...data}
  savedArticle.value = data
}

async function newArticle() {
  if (articleChanged.value && !await confirmAction(t('discardEdits'))) return
  setArticle(emptyArticle())
  topic.value = ''
}

async function editArticle(id) {
  if (id === article.value.id) return
  if (articleChanged.value && !await confirmAction(t('discardEdits'))) return
  runAction('article', async () => {
    setArticle(await getSiteArticle(id))
  })
}

function persistArticle() {
  const current = article.value
  const slug = current.slug.trim()
  if (!slugPattern.test(slug) || !current.title.trim() || !current.body.trim()) {
    ElMessage.warning(t('invalidArticle'))
    return
  }

  runAction('saveArticle', async () => {
    const {id, title, seoTitle, description, body, published} = current
    const saved = await saveSiteArticle({id, slug, title, seoTitle, description, body, published})
    setArticle(saved)
    articles.value = [saved, ...articles.value.filter(item => item.id !== saved.id)]
    ElMessage.success(t(saved.published ? 'articlePublished' : 'articleSaved'))
  })
}

async function removeArticle() {
  const {id, title} = article.value
  if (!await confirmAction(t('deleteConfirm', {title}))) return

  runAction('deleteArticle', async () => {
    await deleteSiteArticle(id)
    articles.value = articles.value.filter(item => item.id !== id)
    setArticle(emptyArticle())
    topic.value = ''
    ElMessage.success(t('articleDeleted'))
  })
}

async function generateDraft() {
  if (!aiAvailable.value || !topic.value.trim() || article.value.id) return
  if (articleChanged.value && !await confirmAction(t('aiOverwrite'))) return

  runAction('ai', async () => {
    const draft = await generateSiteArticle(topic.value.trim())
    article.value = {...emptyArticle(), ...draft, published: false}
    ElMessage.success(t('aiDraftReady'))
  })
}
</script>

<style scoped>
.content-entry {
  width: min(100%, 900px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  background: var(--el-bg-color);
}

.content-entry h2 {
  margin: 0 0 5px;
  font-size: 16px;
}

.content-entry p, .details {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.55;
}

.dialog-content {
  min-height: 180px;
  max-height: min(66vh, 720px);
  overflow: auto;
  padding: 0 2px 2px;
}

.load-error, .section-actions, .slide-top, .button-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  flex-wrap: wrap;
}

.button-row {
  justify-content: flex-start;
  margin-top: 12px;
}

.button-row :deep(.el-button + .el-button), .slide-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.slide-list {
  display: grid;
  gap: 10px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.slide {
  display: grid;
  grid-template-columns: 144px minmax(120px, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 12px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
}

.slide img, .share-panel img {
  object-fit: cover;
  border-radius: 6px;
  background: var(--el-fill-color-light);
  max-width: 100%;
}

.slide-fields label {
  display: grid;
  gap: 4px;
  font-size: 12px;
}

.slide-fields label + label {
  margin-top: 8px;
}

.slide-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.slide-actions :deep(.el-button) {
  width: 34px;
  padding: 0;
}

.share-panel {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}

.share-panel p {
  margin: 4px 0 0;
  color: var(--el-text-color-secondary);
}

.text-settings + .text-settings {
  padding-top: 14px;
  border-top: 1px solid var(--el-border-color-light);
}

.text-settings h3 {
  margin: 0 0 4px;
  color: var(--el-text-color-primary);
  font-size: 15px;
}

.text-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
  margin-top: 14px;
}

.wide-field {
  grid-column: 1 / -1;
}

.article-toolbar {
  margin: 2px 0 14px;
}

.article-toolbar a, .button-row a {
  color: var(--el-color-primary);
}

.article-layout {
  display: grid;
  grid-template-columns: minmax(150px, 210px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.articles {
  display: grid;
  max-height: 370px;
  overflow: auto;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
}

.empty-list, .article-option {
  margin: 0;
  padding: 12px;
}

.article-option {
  display: grid;
  gap: 3px;
  text-align: left;
  overflow-wrap: anywhere;
  color: var(--el-text-color-primary);
  border-bottom: 1px solid var(--el-border-color-light);
  cursor: pointer;
}

.article-option:last-child {
  border-bottom: 0;
}

.article-option:hover, .article-option[aria-pressed="true"] {
  background: var(--mail-accent-surface);
}

.article-option:disabled {
  cursor: wait;
}

.article-option small, .empty-list {
  color: var(--el-text-color-secondary);
}

.article-option .published {
  color: var(--el-color-success-dark-2);
}

.ai-panel, .publish-panel {
  padding: 12px 14px;
  margin-bottom: 14px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}

.ai-panel .details {
  margin-top: 8px;
}

@media (max-width: 640px) {
  .content-entry {
    padding: 14px;
    flex-wrap: wrap;
  }

  .slide {
    grid-template-columns: 90px minmax(0, 1fr);
    gap: 10px;
  }

  .slide img {
    width: 90px;
    height: 64px;
  }

  .slide-actions {
    grid-column: 2;
  }

  .article-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .text-settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .articles {
    max-height: 150px;
  }
}
</style>
