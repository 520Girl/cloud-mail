<template>
  <section class="article-library" :aria-label="t('articleLibrary')">
    <form class="filters" @submit.prevent="search">
      <el-input v-model="query.q" clearable :maxlength="120" :placeholder="t('searchArticles')" :aria-label="t('searchArticles')" @clear="search" />
      <el-select v-model="query.state" :placeholder="t('allStates')" :aria-label="t('filterState')" @change="search">
        <el-option :label="t('allStates')" value="" />
        <el-option :label="t('hasDrafts')" value="draft" />
        <el-option :label="t('hasPublished')" value="published" />
        <el-option :label="t('missingLanguages')" value="incomplete" />
      </el-select>
      <el-select v-model="query.language" :placeholder="t('allLanguages')" :aria-label="t('filterLanguage')" @change="search">
        <el-option :label="t('allLanguages')" value="" />
        <el-option v-for="item in languages" :key="item.code" :label="item.label" :value="item.code" />
      </el-select>
      <el-button native-type="submit" :loading="loading">{{ t('search') }}</el-button>
      <el-button :disabled="loading" @click="reload">{{ t('refreshStatus') }}</el-button>
    </form>
    <p class="hint">{{ t('groupedArticlesHint') }}</p>
    <p v-if="failed" role="alert">{{ t('articleListFailed') }} <el-button text @click="reload">{{ t('refreshStatus') }}</el-button></p>
    <el-table v-loading="loading" :data="items" row-key="translationGroup" max-height="360" style="width: 100%">
      <el-table-column :label="t('title')" min-width="230">
        <template #default="{row}">
          <el-button class="article-title" text :disabled="disabled" @click="$emit('select', row.id)">{{ row.title }}</el-button>
          <small>/help/{{ row.versions[0]?.slug }}/</small>
        </template>
      </el-table-column>
      <el-table-column :label="t('languageVersions')" min-width="330">
        <template #default="{row}">
          <div class="versions">
            <template v-for="language in languages" :key="language.code">
              <el-button v-if="version(row, language.code)" size="small" :disabled="disabled"
                :type="version(row, language.code).published ? 'success' : 'default'" plain
                @click="$emit('select', version(row, language.code).id)">
                {{ language.label }} · {{ t(version(row, language.code).published ? 'published' : 'draft') }}
              </el-button>
              <span v-else class="missing">{{ language.label }} · {{ t('notGenerated') }}</span>
            </template>
          </div>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination :current-page="page" :page-size="pageSize" :page-sizes="[10,20,50]" :total="total"
      layout="total, sizes, prev, pager, next" :disabled="disabled || loading"
      @current-change="changePage" @size-change="changeSize" />
  </section>
</template>

<script setup>
import {onMounted, reactive, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {listSiteArticleGroups} from '@/request/site-content.js'
import messages from './messages.js'
defineProps({disabled: Boolean})
const emit = defineEmits(['select', 'loaded'])
const {t} = useI18n({useScope: 'local', messages})
const languages = [{code:'zh',label:'中文'},{code:'en',label:'English'},{code:'ru',label:'Русский'},{code:'ja',label:'日本語'}]
const query = reactive({q:'', state:'', language:''})
const page = ref(1), pageSize = ref(20), total = ref(0), items = ref([]), loading = ref(false), failed = ref(false)
let request = 0
const version = (row, code) => row.versions.find(item => item.language === code)
async function reload() {
  const sequence = ++request
  loading.value = true
  failed.value = false
  try {
    const data = await listSiteArticleGroups({...query, page:page.value, pageSize:pageSize.value})
    if (sequence !== request) return
    if (!data.items.length && data.total > 0 && page.value > 1) {
      page.value = Math.ceil(data.total / pageSize.value)
      return await reload()
    }
    items.value = data.items
    total.value = data.total
    emit('loaded', data.items.flatMap(item => item.versions))
  } catch {
    if (sequence === request) { failed.value = true; items.value = [] }
  } finally { if (sequence === request) loading.value = false }
}
function search() {page.value = 1; reload()}
function changePage(value) {page.value = value; reload()}
function changeSize(value) {pageSize.value = value; search()}
onMounted(reload)
defineExpose({reload})
</script>

<style scoped>
.article-library { margin-bottom: 24px; padding: 16px; border: 1px solid var(--el-border-color); border-radius: 12px; }
.filters { display: grid; grid-template-columns: minmax(180px, 1fr) 160px 160px auto auto; gap: 10px; }
.filters .el-button { margin: 0; }
.hint, small, .missing { color: var(--el-text-color-secondary); font-size: 12px; }
small { display: block; overflow-wrap: anywhere; }
.versions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.versions .el-button { margin: 0; }
.article-title { padding: 4px 0; height: auto; white-space: normal; text-align: left; }
.article-title :deep(span) { white-space: normal; line-height: 1.6; }
.el-pagination { margin-top: 16px; flex-wrap: wrap; gap: 8px; }
@media(max-width: 760px) { .filters { grid-template-columns: 1fr 1fr; } .filters > :first-child { grid-column: 1 / -1; } }
</style>
