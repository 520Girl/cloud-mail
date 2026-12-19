<template>
  <div class="auth-consent" :class="{ 'has-error': showError }">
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
  gap: 10px;
  margin: 2px 0 16px;
  padding: 10px 12px;
  border: 1px solid var(--mail-border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--mail-accent-surface) 32%, var(--el-bg-color));
  color: var(--el-text-color-primary);
  font-size: .875rem;
  line-height: 1.65;
}

.auth-consent input {
  display: grid;
  place-items: center;
  appearance: none;
  width: 21px;
  height: 21px;
  margin: 1px 0 0;
  border: 1px solid var(--mail-muted);
  border-radius: 5px;
  background: var(--el-bg-color);
  cursor: pointer;
}

.auth-consent input:checked {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary);
  color: var(--el-bg-color);
}

.auth-consent input:checked::after {
  width: 5px;
  height: 9px;
  margin-top: -2px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  content: "";
  transform: rotate(45deg);
}

.auth-consent input:focus-visible {
  outline: 2px solid var(--mail-focus);
  outline-offset: 2px;
}

.auth-consent.has-error {
  border-color: var(--el-color-danger);
}

@media (forced-colors: active) {
  .auth-consent input { appearance: auto; }
  .auth-consent input::after { display: none; }
}

.auth-consent-label label { cursor: pointer; }
.auth-consent a {
  color: var(--mail-accent-ink);
  text-underline-offset: .2em;
  white-space: nowrap;
}
.auth-consent-error { margin-top: 4px; color: var(--el-color-danger); }
</style>
