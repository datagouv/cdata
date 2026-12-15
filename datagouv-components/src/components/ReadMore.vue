<template>
  <div class="relative">
    <div
      ref="readMoreRef"
      class="overflow-hidden"
      :style="{ height: visibleHeight }"
    >
      <div ref="containerRef">
        <slot />
      </div>
    </div>
    <div
      v-if="readMoreRequired"
      class=" bottom-0 w-full cursor-pointer text-center"
      :class="{
        'relative pt-2.5': expanded,
        'absolute pt-20 bg-linear-to-b from-white/0 via-70% via-white/100 to-white/100': !expanded,
      }"
      @click.stop="toggle"
    >
      <BrandedButton
        color="tertiary"
        @click.stop="toggle"
      >
        <template v-if="expanded">
          {{ t("Lire moins") }}
        </template>
        <template v-else>
          {{ t("Lire plus") }}
        </template>
      </BrandedButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onBeforeUnmount, provide, ref, useTemplateRef, watch } from 'vue'
import { animate } from 'popmotion'
import BrandedButton from './BrandedButton.vue'
import { expandReadMoreKey } from './readMoreContext'
import { useTranslation } from '../composables/useTranslation'

const props = withDefaults(defineProps<{
  wantedHeight?: number
  maxHeight?: string
}>(), {
  wantedHeight: 284,
  maxHeight: '',
})

const { t } = useTranslation()

const expanded = ref(false)
const readMoreRequired = ref(false)
const containerRef = useTemplateRef<HTMLElement | null>('containerRef')
const readMoreRef = useTemplateRef<HTMLElement | null>('readMoreRef')
const { height } = useElementSize(containerRef)
const containerHeight = ref(props.wantedHeight)
const animatedHeight = ref<number | null>(null)
const visibleHeight = computed(() => {
  if (animatedHeight.value !== null) return `${animatedHeight.value}px`
  return readMoreRequired.value && !expanded.value ? `${containerHeight.value}px` : 'auto'
})
const getHeight = (elt: Element) => {
  const style = getComputedStyle(elt)
  return parseFloat(style.getPropertyValue('height'))
    + parseFloat(style.getPropertyValue('margin-top'))
    + parseFloat(style.getPropertyValue('margin-bottom'))
}

const getDefaultHeight = () => {
  const elementMaxHeight = document.querySelector(`[data-read-more-max-height="${props.maxHeight}"]`)
  if (!elementMaxHeight) {
    return props.wantedHeight
  }
  return Array.from(elementMaxHeight.children)
    .map(getHeight)
    .reduce((total, height) => total + height, 0)
}
const updateReadMoreHeight = (height: number) => {
  containerHeight.value = getDefaultHeight()
  readMoreRequired.value = height > containerHeight.value
  if (!readMoreRequired.value) {
    containerHeight.value = height
  }
}

watch(() => props.wantedHeight, () => {
  updateReadMoreHeight(height.value)
})
let animation: ReturnType<typeof animate> | undefined
onBeforeUnmount(() => animation?.stop())

provide(expandReadMoreKey, () => {
  animation?.stop()
  animatedHeight.value = null
  expanded.value = true
})

const toggle = () => {
  const element = readMoreRef.value
  if (!element) return
  animation?.stop()
  animatedHeight.value = element.offsetHeight
  expanded.value = !expanded.value
  animation = animate({
    from: animatedHeight.value,
    to: expanded.value ? element.scrollHeight : getDefaultHeight(),
    duration: 300,
    onUpdate: (value) => { animatedHeight.value = value },
    onComplete: () => {
      animatedHeight.value = null
      if (!expanded.value) element.scrollIntoView({ behavior: 'smooth' })
    },
  })
}
watch(height, updateReadMoreHeight)
</script>
