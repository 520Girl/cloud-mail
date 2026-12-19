<template>
  <div class="auth-consent">
    <input
      :id="id"
      ref="input"
      v-model="agreed"
      type="checkbox"
      :aria-labelledby="id + '-label'"
      :aria-describedby="showError ? id + '-error' : undefined"
      :aria-invalid="showError || undefined"
      required
    >
    <div>
      <span :id="id + '-label'" class="auth-consent-label">
        <label :for="id">{{ $t('authConsentLabel') }}</label>
        <a href="/terms/" target="_blank" rel="noopener">{{ $t('authConsentTerms') }}</a>
        {{ $t('authConsentJoin') }}
        <a href="/privacy/" target="_blank" rel="noopener">{{ $t('authConsentPrivacy') }}</a>
      </span>
      <p v-if="showError" :id="id + '-error'" class="auth-consent-error" role="alert">
        {{ $t('authConsentRequired') }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

defineProps({ id: { type: String, required: true } });
const agreed = defineModel({ type: Boolean, required: true });
const input = ref(null);
const showError = ref(false);

watch(agreed, () => { showError.value = false; });

function validate() {
  showError.value = !agreed.value;
  if (showError.value) input.value?.focus();
  return agreed.value;
}

defineExpose({ validate });
</script>

<style scoped>
.auth-consent {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  margin: 0 0 14px;
  color: var(--el-text-color-primary);
  font-size: .875rem;
  line-height: 1.65;
}

.auth-consent input {
  width: 24px;
  height: 24px;
  margin: 0;
  accent-color: var(--el-color-primary);
  cursor: pointer;
}

.auth-consent input:focus-visible {
  outline: 2px solid var(--mail-focus);
  outline-offset: 2px;
}

.auth-consent-label label { cursor: pointer; }
.auth-consent a {
  margin-inline: .15em;
  color: var(--mail-accent-ink);
  text-underline-offset: .2em;
  white-space: nowrap;
}
.auth-consent-error { margin-top: 4px; color: var(--el-color-danger); }
</style>
