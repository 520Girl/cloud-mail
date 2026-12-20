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
    class="site-content-workspace"
    :title="t('heading')"
    width="min(1320px, calc(100% - 48px))"
    append-to-body
    align-center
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
            <section class="localized-seo" aria-labelledby="localized-seo-heading">
              <h3 id="localized-seo-heading">{{ t('localizedSeo') }}</h3>
              <p class="details">{{ t('localizedSeoHint') }}</p>
              <el-form label-position="top" :disabled="!!busy">
                <el-form-item :label="t('seoLanguage')">
                  <el-select v-model="seoLocale" class="seo-language-select">
                    <el-option
                      v-for="language in seoLanguages" :key="language.code" :value="language.code"
                      :label="`${t(language.label)} · /${language.code}/`"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item :label="t('seoTitle')">
                  <el-input v-model="settings.seoLocales[seoLocale].title" :maxlength="120"
                            :placeholder="t('defaultSeo')" :lang="seoLocale" show-word-limit />
                </el-form-item>
                <el-form-item :label="t('seoDescription')">
                  <el-input v-model="settings.seoLocales[seoLocale].description" type="textarea" :rows="3"
                            :maxlength="320" :placeholder="t('defaultSeo')" :lang="seoLocale" show-word-limit />
                </el-form-item>
              </el-form>
            </section>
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

            <details :open="libraryOpen" class="article-library-panel" @toggle="libraryOpen = $event.target.open">
              <summary>{{ t('articleLibrary') }}</summary>
              <ArticleLibrary ref="articleLibrary" :disabled="!!busy" @select="editArticle" @loaded="cacheArticleRows" />
            </details>
            <div class="article-layout">
              <aside class="article-sidebar" :aria-label="t('articleTools')">
                <section class="automation-panel">
                  <div class="automation-title">
                    <h3>{{ t('automationTitle') }}</h3>
                    <el-switch
                      :model-value="automation?.enabled ?? false"
                      :disabled="!automation || automationBusy || (!aiAvailable && !automation.enabled)"
                      :aria-label="t('automationTitle')"
                      @change="toggleAutomation"
                    />
                  </div>
                  <p class="details">{{ t('automationSchedule') }}</p>
                  <el-checkbox :model-value="automation?.useRecentSources ?? false" :disabled="!automation || automationBusy"
                    @change="value => updateAutomationOptions({useRecentSources:value})">{{ t('useRecentSources') }}</el-checkbox>
                  <p class="details">{{ t('recentSourcesHint') }}</p>
                  <el-checkbox :model-value="automation?.polishDrafts ?? false" :disabled="!automation || automationBusy || !aiAvailable || automation.autoPublish"
                    @change="value => updateAutomationOptions({polishDrafts:value})">{{ t('polishDailyDraft') }}</el-checkbox>
                  <p class="details">{{ t('polishDailyHint') }}</p>
                  <div class="automation-title">
                    <h3>{{ t('autoPublish') }}</h3>
                    <el-switch :model-value="automation?.autoPublish ?? false"
                      :disabled="!automation || automationBusy || (!aiAvailable && !automation.autoPublish)"
                      :aria-label="t('autoPublish')" @change="value => updateAutomationOptions({autoPublish:value})" />
                  </div>
                  <p class="details">{{ t('autoPublishHint') }}</p>
                  <el-button size="small" :loading="busy === 'sources'" :disabled="!!busy" @click="previewRecentSources">{{ t('previewRecentSources') }}</el-button>
                  <div v-if="sourcePreview" class="reference-preview">
                    <p v-if="!sourcePreview.length" class="details">{{ t('noRecentSources') }}</p>
                    <p v-for="item in sourcePreview" :key="item.url" class="details">
                      <a :href="item.url" target="_blank" rel="noopener noreferrer">{{ item.title }}</a>
                      <br>{{ item.provider }} · {{ item.publishedAt.slice(0,10) }}
                    </p>
                  </div>
                  <p v-if="automationFailed" class="details" role="status">{{ t('automationLoadFailed') }}</p>
                  <div v-if="automation && !automationFailed" class="automation-status" role="status">
                    <p>{{ t(automationStatus) }}</p>
                    <time v-if="lastRunTime" :datetime="automation.lastRunAt">{{ lastRunTime }}</time>
                    <p v-if="automation.lastDraftTitle">{{ automation.lastDraftTitle }}</p>
                    <p v-for="reason in automation.lastReasons || []" :key="reason" class="details">{{ reason }}</p>
                  </div>
                  <div class="button-row">
                    <el-button
                      v-if="automation?.lastDraftId"
                      size="small"
                      :disabled="!!busy || automationBusy"
                      @click="editArticle(automation.lastDraftId)"
                    >{{ t('latestDraft') }}</el-button>
                    <el-button
                      size="small" text :loading="automationBusy"
                      @click="refreshAutomation"
                    >{{ t('refreshStatus') }}</el-button>
                  </div>
                </section>
                <section class="ai-panel">
                  <h3>{{ t('generateArticle') }}</h3>
                  <el-form label-position="top" :disabled="!!busy || !aiAvailable" @submit.prevent="generateDraft">
                    <el-form-item :label="t('aiTopic')">
                      <el-input
                        v-model="topic" :maxlength="300" :placeholder="t('aiTopicHint')"
                        aria-describedby="site-article-topic-guidance site-article-topic-examples"
                      />
                      <p id="site-article-topic-guidance" class="details">{{ t('aiTopicGuidance') }}</p>
                      <p id="site-article-topic-examples" class="details">{{ t('aiTopicExamples') }}</p>
                    </el-form-item>
                    <el-button
                      native-type="submit" type="primary" plain
                      :disabled="!!busy || !aiAvailable || !topic.trim()"
                      :loading="busy === 'ai'"
                    >{{ t('aiDraft') }}</el-button>
                    <p v-if="!aiAvailable" class="details">{{ t('aiUnavailable') }}</p>
                  </el-form>
                </section>
              </aside>

              <div class="article-editor" v-loading="busy === 'article'">
                <el-form id="site-content-article-form" label-position="top" :disabled="!!busy" @submit.prevent="persistArticle">
                  <div class="article-fields">
                    <el-form-item :label="t('articleLanguage')">
                      <el-select v-model="article.language" :disabled="!!article.publishedAt" :aria-label="t('articleLanguage')">
                        <el-option v-for="language in articleLanguages" :key="language.code" :value="language.code" :label="language.label" />
                      </el-select>
                    </el-form-item>
                    <el-form-item :label="t('translationOf')">
                      <el-select v-model="article.translationOf" filterable remote :remote-method="lookupTranslations" clearable :aria-label="t('translationOf')" @clear="article.translationOf = null">
                        <el-option v-for="item in translationChoices" :key="item.id" :value="item.id" :label="languageLabel(item.language) + ' · ' + item.title" />
                      </el-select>
                      <p class="details">{{ t('translationLinkHint') }}</p>
                    </el-form-item>
                  </div>
                  <section v-if="article.id" class="review-panel">
                    <h3>{{ t('translations') }}</h3>
                    <p class="details">{{ t('workflowHint') }}</p>
                    <div class="button-row">
                      <el-tag v-for="language in articleLanguages" :key="language.code" :type="workflowVersion(language.code)?.reviewed && workflowVersion(language.code)?.sourceCurrent ? 'success' : 'info'">
                        {{ language.label }} · {{ workflowLabel(language.code) }}
                      </el-tag>
                    </div>
                    <div class="button-row">
                      <el-button v-if="article.language === 'zh'" type="primary" plain :disabled="!!busy || articleChanged || !aiAvailable"
                        :loading="busy === 'translateAll'" @click="confirmChineseAndTranslate">{{ t('confirmChineseTranslate') }}</el-button>
                      <el-button v-else :disabled="!!busy || articleChanged" @click="reviewCurrentArticle">{{ t('reviewCurrentLanguage') }}</el-button>
                      <el-button type="success" :disabled="!!busy || articleChanged || !currentGroup?.canPublish" @click="publishFourLanguages">{{ t('publishFourLanguages') }}</el-button>
                    </div>
                    <p v-if="translationProgress" class="details" role="status">{{ translationProgress }}</p>
                    <p v-for="failure in translationFailures" :key="failure.language" class="details" role="alert">{{ languageLabel(failure.language) }}：{{ failure.message }}</p>
                    <div class="button-row">
                      <el-button v-for="item in articleTranslations" :key="item.id" :disabled="!!busy" @click="editArticle(item.id)">
                        {{ languageLabel(item.language) }} · {{ t(item.published ? 'published' : 'draft') }}
                      </el-button>
                    </div>
                    <div class="button-row">
                      <el-select v-model="translationLanguage" :aria-label="t('translationLanguage')" style="max-width: 220px">
                        <el-option v-for="language in articleLanguages.filter(item => item.code !== article.language)" :key="language.code"
                          :value="language.code" :label="language.label" />
                      </el-select>
                      <el-button :disabled="!!busy || !translationLanguage" @click="createTranslation">{{ t('newTranslation') }}</el-button>
                      <el-button :disabled="!!busy || !aiAvailable || !translationLanguage" :loading="busy === 'translate'" @click="translateArticle">
                        {{ t('aiTranslate') }}
                      </el-button>
                    </div>
                    <p class="details">{{ t('translationDraftHint') }}</p>
                  </section>
                  <div class="article-fields">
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
                  </div>
                  <el-form-item :label="t('seoTitle')">
                    <el-input v-model="article.seoTitle" :maxlength="120" />
                  </el-form-item>
                  <el-form-item :label="t('articleDescription')">
                    <el-input v-model="article.description" type="textarea" :rows="2" :maxlength="320" />
                  </el-form-item>
                  <el-form-item :label="t('body')">
                    <el-input
                      v-model="article.body" type="textarea"
                      class="article-body" :rows="15" :maxlength="30000" :placeholder="t('bodyHint')"
                    />
                  </el-form-item>
                  <div class="button-row review-actions">
                    <el-button :loading="busy === 'check'" @click="checkArticle">
                      {{ t('checkArticle') }}
                    </el-button>
                    <el-button
                      :disabled="!aiAvailable || !canOptimizeArticle"
                      :loading="busy === 'optimize'"
                      @click="previewRevision"
                    >{{ t('previewRevision') }}</el-button>
                  </div>
                  <p class="details review-hint">{{ t('reviewHint') }}</p>
                  <section v-if="review" class="review-panel" :aria-label="t('checkResults')">
                    <h3 ref="checkHeading" tabindex="-1">{{ t('checkResults') }}</h3>
                    <p v-if="isStale(review)" class="details">{{ t('staleCheck') }}</p>
                    <ul v-if="review.issues.length" class="issue-list">
                      <li v-for="(issue, index) in review.issues" :key="index">
                        <el-tag :type="issue.level === 'warning' ? 'warning' : 'info'" size="small">
                          {{ t(issue.level === 'warning' ? 'checkWarning' : 'checkNote') }}
                        </el-tag>
                        <span>{{ issue.message }}</span>
                      </li>
                    </ul>
                    <p v-else>{{ t('noIssues') }}</p>
                  </section>
                  <section v-if="revision" class="review-panel" :aria-label="t('revisionTitle')">
                    <h3 ref="revisionHeading" tabindex="-1">{{ t('revisionTitle') }}</h3>
                    <p class="details">{{ t('revisionHint') }}</p>
                    <p v-if="isStale(revision)" class="details">{{ t('staleRevision') }}</p>
                    <dl class="revision-fields">
                      <dt>{{ t('title') }}</dt>
                      <dd>{{ revision.content.title }}</dd>
                      <dt>{{ t('seoTitle') }}</dt>
                      <dd>{{ revision.content.seoTitle }}</dd>
                      <dt>{{ t('articleDescription') }}</dt>
                      <dd>{{ revision.content.description }}</dd>
                      <dt>{{ t('body') }}</dt>
                      <dd class="revision-body">{{ revision.content.body }}</dd>
                    </dl>
                    <div class="button-row">
                      <el-button
                        type="primary" plain :disabled="isStale(revision)"
                        @click="applyRevision"
                      >{{ t('applyRevision') }}</el-button>
                      <el-button @click="revision = null">{{ t('dismissRevision') }}</el-button>
                    </div>
                  </section>
                  <div class="publish-panel">
                    <el-tag>{{ t(article.published ? 'published' : 'draft') }}</el-tag>
                    <el-button v-if="article.published" size="small" @click="article.published = false">{{ t('unpublishCurrent') }}</el-button>
                    <p class="details">{{ t('groupPublishHint') }}</p>
                  </div>
                  <div v-if="article.id || publishedSelection" class="button-row">
                    <el-button
                      v-if="article.id" type="danger" plain :loading="busy === 'deleteArticle'"
                      @click="removeArticle"
                    >{{ t('deleteArticle') }}</el-button>
                    <a
                      v-if="publishedSelection"
                      :href="articleLink(publishedSelection)"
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
        v-if="ready && tab === 'articles'" native-type="submit" type="primary" form="site-content-article-form"
        :disabled="!!busy" :loading="busy === 'saveArticle'"
      >{{ t('saveArticle') }}</el-button>
      <el-button
        v-else-if="ready" type="primary"
        :disabled="!!busy" :loading="busy === 'settings'" @click="persistSettings"
      >{{ t('saveSettings') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {Icon} from '@iconify/vue'
import {
  checkSiteArticle,
  deleteSiteArticle,
  generateSiteArticle,
  getSiteArticle,
  getSiteArticleAutomation,
  getSiteContent,
  optimizeSiteArticle,
  saveSiteArticle,
  saveSiteArticleAutomation,
  saveSiteSettings,
  uploadSiteImage,
  translateSiteArticle,
  listSiteArticleGroups,
  getSiteArticleGroup,
  reviewSiteArticle,
  publishSiteArticleGroup,
  getSiteArticleReferences,
} from '@/request/site-content.js'
import {fileToBase64} from '@/utils/file-utils.js'
import messages from './messages.js'
import ArticleLibrary from './article-library.vue'

const {locale, t} = useI18n({useScope: 'local', messages})
const maxSlides = 12
const articleLanguages = [{code: 'zh', label: '简体中文'}, {code: 'en', label: 'English'}, {code: 'ru', label: 'Русский'}, {code: 'ja', label: '日本語'}]
const translationLanguage = ref('en')
const maxImageSize = 4 * 1024 * 1024
const slideMimeTypes = ['image/jpeg', 'image/png', 'image/webp']
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const seoLanguages = [
  {code: 'en', label: 'seoLanguageEn'},
  {code: 'ru', label: 'seoLanguageRu'},
  {code: 'ja', label: 'seoLanguageJa'},
]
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
const seoLocale = ref(seoLanguages[0].code)
const imageInput = ref(null)
const imageKind = ref('slide')
const settings = ref({seoTitle: '', seoDescription: '', seoLocales: copySeoLocales(), shareImage: '', slides: [], ...defaultText})
let savedSeoLocales = copySeoLocales()
const articles = ref([])
const articleLibrary = ref(null)
const libraryOpen = ref(true)
const currentGroup = ref(null)
const translationProgress = ref('')
const translationFailures = ref([])
const translationSearch = ref([])
const article = ref(emptyArticle())
const savedArticle = ref(emptyArticle())
const topic = ref('')
const aiAvailable = ref(false)
const automation = ref(null)
const automationBusy = ref(false)
const automationFailed = ref(false)
const sourcePreview = ref(null)
const review = ref(null)
const revision = ref(null)
const checkHeading = ref(null)
const revisionHeading = ref(null)
const publishedSelection = computed(() => currentGroup.value?.versions.find(item => item.id === article.value.id && item.published))
const articleChanged = computed(() =>
  ['slug', 'title', 'seoTitle', 'description', 'body', 'published', 'language', 'translationOf'].some(key => article.value[key] !== savedArticle.value[key])
)
const articleTranslations = computed(() => (currentGroup.value?.versions || []).filter(item => item.id !== article.value.id))
const translationChoices = computed(() => [...new Map([...(currentGroup.value?.versions || []), ...translationSearch.value, ...articles.value].map(item => [item.id,item])).values()].filter(item => item.id !== article.value.id && item.language !== article.value.language))
const canOptimizeArticle = computed(() => Boolean(article.value.title.trim() && article.value.body.trim()))
const automationStatus = computed(() => {
  const status = automation.value?.lastStatus
  if (status === 'succeeded') return 'automationDraftSaved'
  if (status === 'auto-published') return 'automationPublished'
  if (status === 'needs-review') return 'automationNeedsReview'
  if (status === 'failed') return 'automationRunFailed'
  if (status === 'running') return 'automationRunning'
  if (status === 'topics-exhausted') return 'automationTopicsExhausted'
  return 'automationNeverRun'
})
const lastRunTime = computed(() => {
  if (!automation.value?.lastRunAt) return ''
  const date = new Date(automation.value.lastRunAt)
  if (!Number.isFinite(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Shanghai',
  }).format(date)
})

watch([open, tab], ([visible, activeTab]) => {
  if (visible && activeTab === 'articles') refreshAutomation()
})

function emptyArticle() {
  return {slug: '', title: '', seoTitle: '', description: '', body: '', published: false, language: 'zh', translationOf: null}
}

function copySeoLocales(locales) {
  return Object.fromEntries(seoLanguages.map(({code}) => [code, {
    title: locales?.[code]?.title ?? '',
    description: locales?.[code]?.description ?? '',
  }]))
}

function installSettings(data) {
  savedSeoLocales = copySeoLocales(data.seoLocales)
  settings.value = {
    ...defaultText,
    ...data,
    seoLocales: copySeoLocales(savedSeoLocales),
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

async function refreshAutomation() {
  if (automationBusy.value) return
  automationBusy.value = true
  automationFailed.value = false
  try {
    automation.value = await getSiteArticleAutomation()
  } catch {
    automationFailed.value = true
  } finally {
    automationBusy.value = false
  }
}

async function toggleAutomation(enabled) {
  return updateAutomationOptions({enabled})
}

async function updateAutomationOptions(options) {
  if (automationBusy.value) return
  automationBusy.value = true
  try {
    automation.value = await saveSiteArticleAutomation(options)
    automationFailed.value = false
  } catch {
    // Keep the last saved state when the request fails.
  } finally {
    automationBusy.value = false
  }
}

async function previewRecentSources() {
  await runAction('sources', async () => {
    const data = await getSiteArticleReferences()
    sourcePreview.value = data.items
  })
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
      if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(file, {resizeWidth: 32, resizeHeight: 32})
        bitmap.close()
      }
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
    const {seoTitle, seoDescription, seoLocales, shareImage, slides} = settings.value
    const localeChanges = {}
    for (const {code} of seoLanguages) {
      const changedFields = Object.entries(seoLocales[code]).filter(([field, value]) => value !== savedSeoLocales[code][field])
      if (changedFields.length) localeChanges[code] = Object.fromEntries(changedFields)
    }
    const saved = await saveSiteSettings({
      seoTitle,
      seoDescription,
      seoLocales: localeChanges,
      shareImage,
      slides: slides.map(({image, alt, link, enabled}) => ({image, alt, link: link.trim(), enabled})),
      ...Object.fromEntries(textFields.map(({key}) => [key, settings.value[key]])),
    })
    installSettings(saved)
    ElMessage.success(t('settingsSaved'))
  })
}

function setArticle(data) {
  const related = articles.value.find(item => item.id !== data.id && item.translationGroup === data.translationGroup)
  const normalized = {...emptyArticle(), ...data, translationOf: related?.id ?? data.translationOf ?? null}
  article.value = {...normalized}
  savedArticle.value = normalized
  translationLanguage.value = articleLanguages.find(item => item.code !== normalized.language).code
  review.value = null
  revision.value = null
}

async function newArticle() {
  if (articleChanged.value && !await confirmAction(t('discardEdits'))) return
  setArticle(emptyArticle())
  currentGroup.value = null
  libraryOpen.value = false
  translationProgress.value = ''
  translationFailures.value = []
  topic.value = ''
}

async function editArticle(id) {
  if (id === article.value.id) return
  if (articleChanged.value && !await confirmAction(t('discardEdits'))) return
  runAction('article', async () => {
    const [data, group] = await Promise.all([getSiteArticle(id), getSiteArticleGroup(id)])
    currentGroup.value = group
    cacheArticleRows(group.versions)
    setArticle(data)
    libraryOpen.value = false
    if (!articles.value.some(item => item.id === data.id)) {
      articles.value.unshift(data)
    }
  })
}

function reviewInput() {
  const {id, slug, title, seoTitle, description, body, language} = article.value
  return {id, slug: slug.trim() || undefined, title, seoTitle, description, body, language}
}

function isStale(result) {
  const current = reviewInput()
  return Object.keys(current).some(key => result.source[key] !== current[key])
}

function checkArticle() {
  runAction('check', async () => {
    const source = reviewInput()
    const {issues} = await checkSiteArticle(source)
    review.value = {source, issues}
    await nextTick()
    checkHeading.value?.focus()
  })
}

function previewRevision() {
  if (!aiAvailable.value || !canOptimizeArticle.value) return
  runAction('optimize', async () => {
    const source = reviewInput()
    const content = await optimizeSiteArticle(source)
    revision.value = {source, content}
    await nextTick()
    revisionHeading.value?.focus()
  })
}

async function applyRevision() {
  const candidate = revision.value
  if (!candidate || isStale(candidate) || !await confirmAction(t('applyRevisionConfirm'))) return
  if (revision.value !== candidate || isStale(candidate)) return
  const {title, seoTitle, description, body} = candidate.content
  article.value = {...article.value, title, seoTitle, description, body}
  revision.value = null
  ElMessage.success(t('revisionApplied'))
}

function persistArticle() {
  const current = article.value
  const slug = current.slug.trim()
  if (!slugPattern.test(slug) || !current.title.trim() || !current.body.trim()) {
    ElMessage.warning(t('invalidArticle'))
    return
  }

  runAction('saveArticle', async () => {
    const {id, title, seoTitle, description, body, published, language, translationOf} = current
    const saved = await saveSiteArticle({id, slug, title, seoTitle, description, body, published, language, translationOf, expectedVersion: savedArticle.value.version})
    currentGroup.value = await getSiteArticleGroup(saved.id)
    cacheArticleRows(currentGroup.value.versions)
    setArticle(saved)
    articles.value = [saved, ...articles.value.filter(item => item.id !== saved.id)]
    ElMessage.success(t(saved.published ? 'articlePublished' : 'articleSaved'))
    articleLibrary.value?.reload()
  })
}

async function removeArticle() {
  const {id, title} = article.value
  if (!await confirmAction(t('deleteConfirm', {title}))) return

  runAction('deleteArticle', async () => {
    await deleteSiteArticle(id)
    articles.value = articles.value.filter(item => item.id !== id)
    setArticle(emptyArticle())
    currentGroup.value = null
    libraryOpen.value = true
    articleLibrary.value?.reload()
    topic.value = ''
    ElMessage.success(t('articleDeleted'))
  })
}

function languageLabel(code) {
  return articleLanguages.find(item => item.code === (code || 'zh'))?.label || code
}

function cacheArticleRows(rows) {
  // Keep only the visible page and the currently edited translation group in memory.
  articles.value = [...new Map([...(currentGroup.value?.versions || []), ...rows].map(item => [item.id, item])).values()]
}

let translationLookup = 0
async function lookupTranslations(q) {
  const sequence = ++translationLookup
  try {
    const data = await listSiteArticleGroups({q, pageSize: 20})
    if (sequence === translationLookup) translationSearch.value = data.items.flatMap(item => item.versions)
  } catch { if (sequence === translationLookup) translationSearch.value = [] }
}

function workflowVersion(code) { return currentGroup.value?.versions.find(item => item.language === code) }
function workflowLabel(code) {
  const item = workflowVersion(code)
  if (!item) return t('notGenerated')
  if (!item.sourceCurrent) return t('translationNeedsUpdate')
  if (item.published && !item.reviewed) return t('publishedWithoutManualReview')
  if (item.reviewed) return t(item.published ? 'published' : 'reviewed')
  return t('awaitingReview')
}

async function refreshArticleGroup() {
  if (!article.value.id) return
  currentGroup.value = await getSiteArticleGroup(article.value.id)
  cacheArticleRows(currentGroup.value.versions)
  articleLibrary.value?.reload()
}

async function confirmChineseAndTranslate() {
  if (articleChanged.value || article.value.language !== 'zh' || !aiAvailable.value) return
  if (!await confirmAction(t('confirmChineseTranslateHint'))) return
  const id = article.value.id
  await runAction('translateAll', async () => {
    const confirmed = await reviewSiteArticle(id, article.value.version)
    setArticle(confirmed)
    translationFailures.value = []
    let completed = 0
    translationProgress.value = t('translationProgress', {done:0})
    await Promise.all(articleLanguages.filter(item => item.code !== 'zh').map(async ({code}) => {
      try {
        await translateSiteArticle(id, code, {sourceVersion: confirmed.version, replaceDraft: true})
      } catch (error) {
        translationFailures.value.push({language:code, message:error?.message || t('translationFailedRetry')})
      } finally {
        completed++
        translationProgress.value = t('translationProgress', {done:completed})
      }
    }))
    await refreshArticleGroup()
    translationProgress.value = t(translationFailures.value.length ? 'translationsPartial' : 'translationsReady')
  })
}

async function reviewCurrentArticle() {
  if (articleChanged.value) return
  await runAction('reviewLanguage', async () => {
    const chinese = workflowVersion('zh')
    const saved = await reviewSiteArticle(article.value.id, article.value.version, chinese?.version)
    setArticle(saved)
    await refreshArticleGroup()
    ElMessage.success(t('reviewed'))
  })
}

async function publishFourLanguages() {
  if (articleChanged.value || !currentGroup.value?.canPublish) return
  if (!await confirmAction(t('publishFourConfirm'))) return
  await runAction('publishGroup', async () => {
    currentGroup.value = await publishSiteArticleGroup(article.value.id, currentGroup.value.versions.map(({id,version}) => ({id,version})))
    setArticle(await getSiteArticle(article.value.id))
    cacheArticleRows(currentGroup.value.versions)
    articleLibrary.value?.reload()
    ElMessage.success(t('fourPublished'))
  })
}

function articleLink(item) {
  return (item.language === 'zh' ? '' : '/' + item.language) + '/help/' + item.slug + '/'
}

async function createTranslation() {
  if (articleChanged.value) {
    ElMessage.warning(t('saveBeforeTranslation'))
    return
  }
  const original = article.value
  const existing = articles.value.find(item => item.translationGroup === original.translationGroup && item.language === translationLanguage.value)
  if (existing) {
    await editArticle(existing.id)
    return
  }
  const language = translationLanguage.value
  setArticle(emptyArticle())
  article.value = {...emptyArticle(), language, translationOf: original.id}
}

async function translateArticle() {
  if (articleChanged.value) {
    ElMessage.warning(t('saveBeforeTranslation'))
    return
  }
  const existing = currentGroup.value?.versions.find(item => item.language === translationLanguage.value)
  if (existing) {
    await editArticle(existing.id)
    return
  }
  const id = article.value.id
  const language = translationLanguage.value
  runAction('translate', async () => {
    const translated = await translateSiteArticle(id, language)
    currentGroup.value = await getSiteArticleGroup(translated.id)
    articles.value.unshift(translated)
    setArticle(translated)
    ElMessage.success(t('translationSaved'))
    articleLibrary.value?.reload()
  })
}

async function generateDraft() {
  if (!aiAvailable.value || !topic.value.trim()) return
  if (articleChanged.value && !await confirmAction(t('aiOverwrite'))) return

  const language = article.value.language
  const translationOf = article.value.translationOf
  runAction('ai', async () => {
    const draft = await generateSiteArticle(topic.value.trim(), language)
    setArticle(emptyArticle())
    article.value = {...emptyArticle(), ...draft, language, translationOf, published: false}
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

:global(.site-content-workspace) {
  display: flex;
  flex-direction: column;
  height: min(960px, calc(100vh - 48px));
  height: min(960px, calc(100dvh - 48px));
  --el-dialog-padding-primary: 24px;
}

:global(.site-content-workspace .el-dialog__body) {
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

:global(.site-content-workspace .el-dialog__footer) {
  border-top: 1px solid var(--el-border-color-light);
}

.dialog-content {
  min-height: 100%;
  padding: 0 2px 2px;
}

.dialog-content :deep(.el-tabs__header) {
  position: sticky;
  z-index: 2;
  top: 0;
  background: var(--el-dialog-bg-color);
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

.localized-seo {
  margin: 20px 0;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-light);
}

.localized-seo h3 {
  margin: 0 0 4px;
  color: var(--el-text-color-primary);
  font-size: 15px;
}

.localized-seo form { margin-top: 14px; }
.seo-language-select { width: min(100%, 240px); }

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
.article-library-panel > summary { cursor: pointer; color: var(--el-color-primary); font-weight: 600; padding: 8px 0 14px; }

.article-toolbar a, .button-row a {
  color: var(--el-color-primary);
}

.article-layout {
  display: grid;
  grid-template-columns: minmax(185px, 280px) minmax(0, 1fr);
  gap: clamp(16px, 2.5vw, 32px);
  align-items: start;
}

.article-sidebar {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.automation-panel :deep(.el-checkbox) { height: auto; }
.automation-panel :deep(.el-checkbox__label) { white-space: normal; overflow-wrap: anywhere; }
.reference-preview a { overflow-wrap: anywhere; }

.article-editor {
  min-width: 0;
}

.article-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.article-body :deep(textarea) {
  min-height: clamp(270px, 40vh, 440px) !important;
  padding: 12px;
  line-height: 1.7;
  resize: vertical;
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

.automation-panel, .ai-panel, .publish-panel, .review-panel {
  padding: 12px 14px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}

.automation-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.automation-panel h3, .ai-panel h3, .review-panel h3 {
  margin: 0 0 6px;
  font-size: 15px;
  color: var(--el-text-color-primary);
}

.automation-status {
  margin-top: 8px;
  overflow-wrap: anywhere;
}

.automation-status p, .review-panel p {
  margin: 0 0 4px;
}

.automation-status time {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.ai-panel .details {
  margin-top: 4px;
}

.publish-panel, .review-panel {
  margin: 14px 0;
}

.review-hint {
  margin-top: 6px;
}

.issue-list {
  display: grid;
  gap: 10px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.issue-list li {
  display: flex;
  align-items: start;
  gap: 8px;
}

.issue-list li span {
  overflow-wrap: anywhere;
}

.issue-list :deep(.el-tag) {
  flex: none;
}

.revision-fields {
  display: grid;
  gap: 4px;
  margin: 12px 0;
}

.revision-fields dt {
  font-weight: 600;
}

.revision-fields dd {
  margin: 0 0 6px;
  overflow-wrap: anywhere;
}

.revision-body {
  max-height: 22rem;
  overflow: auto;
  padding: 10px 12px;
  white-space: pre-wrap;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
}

@media (max-width: 760px) {
  :global(.site-content-workspace) {
    width: 100%;
    height: 100vh;
    height: 100dvh;
    border-radius: 0;
    --el-dialog-padding-primary: 14px;
  }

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

  .article-layout, .article-fields {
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
