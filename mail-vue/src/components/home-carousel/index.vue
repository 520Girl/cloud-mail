<template>
  <div class="home-carousel" role="region"
       :aria-label="$t('homeCarousel')"
       @pointerenter="hovered = $event.pointerType !== 'touch'"
       @pointerleave="hovered = false"
       @focusin="focused = true"
       @focusout="leaveFocus">
    <a v-if="destination" class="slide-frame slide-link" :href="destination"
       :target="external ? '_blank' : undefined" :rel="external ? 'noopener noreferrer sponsored' : undefined"
       :aria-label="slide.alt || $t('openSlideLink')">
      <img class="slide" :key="slide.image" :src="slide.image" alt="" @error="markUnavailable">
      <span class="link-indicator" aria-hidden="true"><span class="link-label">{{ $t('viewSlide') }}</span> ↗</span>
    </a>
    <div v-else-if="available" class="slide-frame">
      <img class="slide" :key="slide.image" :src="slide.image" :alt="slide.alt" @error="markUnavailable">
    </div>
    <div v-else class="slide-placeholder">
      <img :src="brandMark" alt="" width="72" height="72">
      <span>{{ $t('slideUnavailable') }}</span>
    </div>
    <div v-if="multiple" class="controls">
      <button type="button" class="control-button" :aria-label="$t('previousSlide')" @click="move(-1)">
        <span class="chevron previous" aria-hidden="true"></span>
      </button>
      <div v-if="slides.length <= 5" class="slide-steps">
        <button v-for="(item, position) in slides" :key="position" type="button"
                :class="{ active: current === position }" :aria-current="current === position ? 'true' : undefined"
                :aria-label="$t('goToSlide', {index: position + 1})" :title="item.alt || undefined"
                @click="index = position"></button>
      </div>
      <span v-else class="slide-count">{{ current + 1 }} / {{ slides.length }}</span>
      <button type="button" class="control-button" :aria-label="$t('nextSlide')" @click="move(1)">
        <span class="chevron" aria-hidden="true"></span>
      </button>
      <button v-if="!reducedMotion" type="button" class="play-control"
              :aria-label="$t(paused ? 'playSlides' : 'pauseSlides')" @click="paused = !paused">
        <span :class="paused ? 'play-icon' : 'pause-icon'" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, onUnmounted, ref, watch} from 'vue'
import {brandMark} from '@/brand.js'

const props = defineProps({
  slides: { type: Array, required: true },
})

const index = ref(0)
const paused = ref(false)
const hovered = ref(false)
const focused = ref(false)
const reducedMotion = ref(false)
const failedImages = ref(new Set())
const multiple = computed(() => props.slides.length > 1)
const current = computed(() => Math.min(index.value, Math.max(0, props.slides.length - 1)))
const slide = computed(() => props.slides[current.value])
const available = computed(() => slide.value?.image && !failedImages.value.has(slide.value.image))
const destination = computed(() => {
  if (!available.value) return ''
  const link = slide.value?.link || ''
  return /^(https?:\/\/|\/(?!\/))/i.test(link) && !/[\\\u0000-\u001f\u007f]/.test(link) ? link : ''
})
const external = computed(() => /^https?:\/\//i.test(destination.value))
const canPlay = computed(() => multiple.value && !paused.value && !hovered.value && !focused.value && !reducedMotion.value)
let motionPreference

function markUnavailable(event) {
  const path = event.currentTarget.getAttribute('src')
  if (path) failedImages.value.add(path)
}

function move(offset) {
  const count = props.slides.length
  if (count > 1) index.value = (current.value + offset + count) % count
}

function leaveFocus(event) {
  focused.value = event.currentTarget.contains(event.relatedTarget)
}

function syncMotionPreference() {
  reducedMotion.value = motionPreference.matches
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncMotionPreference()
  motionPreference.addEventListener('change', syncMotionPreference)
})

onUnmounted(() => motionPreference?.removeEventListener('change', syncMotionPreference))

watch(canPlay, (value, _previous, cleanup) => {
  if (!value) return
  const timer = window.setInterval(() => move(1), 7000)
  cleanup(() => window.clearInterval(timer))
}, { immediate: true })
</script>

<style scoped>
.home-carousel {
  --carousel-control: #142b27ef;
  position: absolute;
  inset: 0;
  z-index: 0;
  isolation: isolate;
  background: #20352e;
}

.slide-frame, .slide-frame::after {
  position: absolute;
  inset: 0;
}

.slide-frame {
  display: block;
}

.slide-frame::after {
  content: "";
  pointer-events: none;
  background: linear-gradient(0deg, #101a1866, transparent 27%);
}

.slide {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.slide-placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 16px;
  background: #20352e;
  color: #eef5ef;
  font-size: 14px;
}

.slide-link:focus-visible {
  outline: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 3px #fff;
  z-index: 1;
}

.slide-link:focus-visible::after {
  box-shadow: inset 0 0 0 3px #fff;
}

.link-indicator {
  position: absolute;
  z-index: 1;
  right: clamp(14px, 3vw, 32px);
  bottom: clamp(14px, 3vw, 32px);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid #ffffff4d;
  border-radius: 8px;
  background: var(--carousel-control);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}

.controls {
  position: absolute;
  z-index: 2;
  left: clamp(14px, 3vw, 32px);
  bottom: clamp(14px, 3vw, 32px);
  display: flex;
  align-items: center;
  gap: 4px;
}

.control-button, .play-control {
  display: grid;
  place-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid #ffffff40;
  border-radius: 8px;
  background: var(--carousel-control);
  color: #fff;
  cursor: pointer;
}

.control-button:hover, .play-control:hover, .slide-link:hover .link-indicator { background: #2a5347; }

.controls button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -3px;
}

.chevron {
  width: 8px;
  height: 8px;
  border-right: 2px solid currentColor;
  border-top: 2px solid currentColor;
  transform: rotate(45deg);
}

.chevron.previous { transform: rotate(-135deg); }

.pause-icon {
  width: 9px;
  height: 11px;
  border-inline: 2px solid currentColor;
}

.play-icon {
  width: 0;
  height: 0;
  border-block: 5px solid transparent;
  border-left: 8px solid currentColor;
}

.slide-steps, .slide-count {
  display: flex;
  align-items: center;
  min-height: 40px;
  border-radius: 8px;
  background: var(--carousel-control);
}

.slide-count {
  padding-inline: 12px;
  color: white;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.slide-steps button {
  display: grid;
  place-content: center;
  min-width: 24px;
  height: 40px;
  padding: 0;
  cursor: pointer;
}

.slide-steps button::after {
  width: 6px;
  height: 6px;
  border-radius: 4px;
  background: #dae9e0b3;
  content: "";
}

.slide-steps button.active::after, .slide-steps button:hover::after {
  background: #fff;
}

@media (max-width: 440px) {
  .link-indicator { justify-content: center; min-width: 40px; padding: 0; }
  .link-label { display: none; }
}
</style>
