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
      <img class="slide" :src="slide.image" alt="">
      <span class="link-indicator" aria-hidden="true">↗</span>
    </a>
    <div v-else class="slide-frame">
      <img class="slide" :src="slide.image" :alt="slide.alt">
    </div>
    <div v-if="multiple" class="controls">
      <button type="button" :aria-label="$t('previousSlide')" @click="move(-1)"><span aria-hidden="true">‹</span></button>
      <span>{{ current + 1 }} / {{ slides.length }}</span>
      <button type="button" :aria-label="$t('nextSlide')" @click="move(1)"><span aria-hidden="true">›</span></button>
      <button v-if="!reducedMotion" type="button" class="play-control"
              :aria-label="$t(paused ? 'playSlides' : 'pauseSlides')" @click="paused = !paused">
        <span aria-hidden="true">{{ paused ? '▶' : 'Ⅱ' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, onUnmounted, ref, watch} from 'vue'

const props = defineProps({
  slides: { type: Array, required: true },
})

const index = ref(0)
const paused = ref(false)
const hovered = ref(false)
const focused = ref(false)
const reducedMotion = ref(false)
const multiple = computed(() => props.slides.length > 1)
const current = computed(() => Math.min(index.value, Math.max(0, props.slides.length - 1)))
const slide = computed(() => props.slides[current.value])
const destination = computed(() => {
  const link = slide.value?.link || ''
  return /^(https?:\/\/|\/(?!\/))/i.test(link) && !/[\\\u0000-\u001f\u007f]/.test(link) ? link : ''
})
const external = computed(() => /^https?:\/\//i.test(destination.value))
const canPlay = computed(() => multiple.value && !paused.value && !hovered.value && !focused.value && !reducedMotion.value)
let motionPreference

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
  position: absolute;
  inset: 0;
  z-index: 0;
  isolation: isolate;
  background: #252050;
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
  background: linear-gradient(0deg, #15133354, transparent 25%);
}

.slide {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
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
  display: grid;
  place-content: center;
  width: 42px;
  height: 42px;
  border: 1px solid #ffffff65;
  border-radius: 50%;
  background: #17152ca8;
  color: white;
  font-size: 23px;
  line-height: 1;
}

.controls {
  position: absolute;
  z-index: 2;
  left: clamp(14px, 3vw, 32px);
  bottom: clamp(14px, 3vw, 32px);
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px;
  border: 1px solid #ffffff55;
  border-radius: 999px;
  background: #17152cc9;
  color: white;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.controls button {
  display: grid;
  place-content: center;
  min-width: 36px;
  height: 36px;
  border-radius: 50%;
  color: white;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}

.controls button:hover, .slide-link:hover .link-indicator { background: #33306b; }
.controls .play-control { font-size: 16px; }
</style>
