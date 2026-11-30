<template>
  <component
    :is="href ? (isDisabled ? 'a' : AppLink) : 'button'"
    v-bind="$attrs"
    :class="buttonClasses"
    :to="href && !isDisabled ? href : undefined"
    :type="href ? undefined : (type || 'button')"
    :role="href && isDisabled ? 'link' : undefined"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :aria-label="ariaLabel"
    :target="attrs.target ?? (href && newTab ? '_blank' : undefined)"
    @click.capture="preventWhenDisabled"
  >
    <span
      v-if="icon || loading"
      class="inline-flex flex-none items-center justify-center"
      :class="[sizeClasses.symbol, { 'order-1': iconRight, 'absolute top-1/2 left-1/2 -translate-1/2': isLoadingOverlay }]"
    >
      <RiLoader4Line
        v-if="loading"
        class="flex-none animate-spin motion-reduce:animate-none"
        :class="sizeClasses.icon"
        aria-hidden="true"
        focusable="false"
      />
      <component
        :is="icon"
        v-else
        v-bind="iconAttrs"
        class="flex-none"
        :class="sizeClasses.icon"
        aria-hidden="true"
        focusable="false"
      />
    </span>
    <!--
      `wrap-break-word`: long labels wrap between words only, so a button squeezed by a flex
      or table parent never gets narrower than its longest word. `-top-px`: Marianne sits low
      in its line box, so the label is raised by 1px to be centered and level with the icon.
    -->
    <span
      v-if="hasLabel"
      class="wrap-break-word"
      :class="{
        'sr-only': iconOnly,
        'relative -top-px': !iconOnly,
        'max-sm:sr-only max-sm:top-auto': isIconOnlyOnMobile,
        'text-transparent': isLoadingOverlay,
      }"
    ><slot /></span>
    <RiExternalLinkLine
      v-if="href && newTab && !isIconOnly"
      class="flex-none"
      :class="[sizeClasses.icon, { invisible: isLoadingOverlay }]"
      aria-hidden="true"
      focusable="false"
    />
    <span
      v-if="href && newTab"
      class="sr-only"
    > ({{ t('nouvel onglet') }})</span>
  </component>
</template>

<script setup lang="ts">
import type {
  Component,
  Slot,
  VNode,
} from 'vue'
import {
  Comment,
  computed,
  inject,
  Text,
  useAttrs,
  useSlots,
} from 'vue'
import { RiExternalLinkLine, RiLoader4Line } from '@remixicon/vue'
import type { RouteLocationRaw } from 'vue-router'
import AppLink from './AppLink.vue'
import { bannerActionTypeKey } from './BannerAction.vue'
import { useTranslation } from '../composables/useTranslation'

/**
 * Recommended colors:
 * - `primary`: the main action of a group;
 * - `secondary`: an alternative action;
 * - `tertiary`: a low-emphasis action;
 * - `danger`: the confirmation of a destructive action (the button that opens it stays discreet);
 * - `warning`: an admin action shown on public pages;
 * - `white-flat`: a button on a dark or illustrated background.
 *
 * Editorial page colors, in place of `primary` on these pages only:
 * - `brown-illustration`: the dataservices (API) pages;
 * - `green-illustration`: the reuses pages.
 */
export type ColorType = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'danger' | 'brown-illustration' | 'green-illustration' | 'white-flat'

type Size = '2xs' | 'xs' | 'sm' | 'lg'

// `$attrs` is bound before the component's own attributes, so that the accessibility state
// (`aria-*`, `role`, `tabindex`) cannot be overridden by the caller. `rel` and `target`
// describe the destination, which only the caller knows (`ugc nofollow` on user links):
// `rel` is left to `$attrs` and NuxtLink's default, and the caller's `target` wins.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  size?: Size
  color?: ColorType
  disabled?: boolean
  loading?: boolean
  icon?: Component
  iconAttrs?: Record<string, string>
  href?: string | RouteLocationRaw
  newTab?: boolean
  iconOnly?: boolean
  iconOnlyOnMobile?: boolean
  iconRight?: boolean
  type?: 'submit' | 'button'
  /**
   * Aligns the content (icon or label) on the parent's edge instead of the button's frame,
   * so that it lines up with the surrounding text. The frame then overflows on that side.
   */
  flush?: 'start' | 'end'
}>(), {
  newTab: false,
  iconOnly: false,
  iconRight: false,
})

const slots = useSlots()
const { t } = useTranslation()

const bannerActionType = inject(bannerActionTypeKey, null)

const size = computed<Size>(() => {
  if (props.size) return props.size
  if (bannerActionType) return 'xs'
  return 'sm'
})

const color = computed<ColorType>(() => {
  if (props.color) return props.color
  if (bannerActionType) {
    return {
      primary: 'secondary' as ColorType,
      warning: 'warning' as ColorType,
      danger: 'danger' as ColorType,
    }[bannerActionType]
  }
  return 'primary'
})

const isDisabled = computed(() => props.disabled || props.loading)

const hasLabel = computed(() => hasSlotContent(slots.default))

// A button without a visible label is square, like an icon-only button.
const isIconOnly = computed(() => props.iconOnly || !hasLabel.value)

const isIconOnlyOnMobile = computed(() => props.iconOnlyOnMobile && !!props.icon && !isIconOnly.value)

// Without an icon to replace, the spinner is centered over the hidden label, so that
// the button keeps its size while loading.
const isLoadingOverlay = computed(() => props.loading && !props.icon && !isIconOnly.value)

// Sides that have an icon next to the label, for the optical padding.
const hasSymbol = computed(() => !!props.icon || (props.loading && isIconOnly.value))
const hasStartIcon = computed(() => hasSymbol.value && !props.iconRight)
const hasEndIcon = computed(() => (hasSymbol.value && props.iconRight) || (!!props.href && props.newTab && !isIconOnly.value))

type SideClasses = {
  padding: string
  // Smaller on the icon side: the icon's own inner space makes that side look wider
  paddingIcon: string
  // Flush offsets: the padding and the 1px border, or for an icon-only button the space
  // around the icon centered in a square as wide as the height (border included)
  flush: string
  flushIcon: string
  flushSquare: string
}

type SizeClasses = {
  button: string
  paddingY: string
  square: string
  mobileSquare: string
  symbol: string
  icon: string
  start: SideClasses
  end: SideClasses
}

const SIZES: Record<Size, SizeClasses> = {
  'lg': {
    button: 'min-h-12 text-base leading-6',
    paddingY: 'py-1.5',
    square: 'min-w-12 p-0',
    mobileSquare: 'max-sm:min-w-12 max-sm:p-0',
    symbol: 'w-5 min-h-5',
    icon: 'size-5',
    start: { padding: 'ps-5', paddingIcon: 'ps-4', flush: '-ms-[calc(--spacing(5)+1px)]', flushIcon: '-ms-[calc(--spacing(4)+1px)]', flushSquare: '-ms-3.5' },
    end: { padding: 'pe-5', paddingIcon: 'pe-4', flush: '-me-[calc(--spacing(5)+1px)]', flushIcon: '-me-[calc(--spacing(4)+1px)]', flushSquare: '-me-3.5' },
  },
  'sm': {
    button: 'min-h-10 text-sm leading-5',
    paddingY: 'py-1.5',
    square: 'min-w-10 p-0',
    mobileSquare: 'max-sm:min-w-10 max-sm:p-0',
    symbol: 'w-4 min-h-4',
    icon: 'size-4',
    start: { padding: 'ps-4', paddingIcon: 'ps-3', flush: '-ms-[calc(--spacing(4)+1px)]', flushIcon: '-ms-[calc(--spacing(3)+1px)]', flushSquare: '-ms-3' },
    end: { padding: 'pe-4', paddingIcon: 'pe-3', flush: '-me-[calc(--spacing(4)+1px)]', flushIcon: '-me-[calc(--spacing(3)+1px)]', flushSquare: '-me-3' },
  },
  'xs': {
    button: 'min-h-8 text-sm leading-5',
    paddingY: 'py-1',
    square: 'min-w-8 p-0',
    mobileSquare: 'max-sm:min-w-8 max-sm:p-0',
    symbol: 'w-4 min-h-4',
    icon: 'size-4',
    start: { padding: 'ps-3', paddingIcon: 'ps-2', flush: '-ms-[calc(--spacing(3)+1px)]', flushIcon: '-ms-[calc(--spacing(2)+1px)]', flushSquare: '-ms-2' },
    end: { padding: 'pe-3', paddingIcon: 'pe-2', flush: '-me-[calc(--spacing(3)+1px)]', flushIcon: '-me-[calc(--spacing(2)+1px)]', flushSquare: '-me-2' },
  },
  '2xs': {
    button: 'min-h-7 text-xs leading-4.5',
    paddingY: 'py-0.5',
    square: 'min-w-7 p-0',
    mobileSquare: 'max-sm:min-w-7 max-sm:p-0',
    symbol: 'w-4 min-h-4',
    icon: 'size-4',
    start: { padding: 'ps-2', paddingIcon: 'ps-1', flush: '-ms-[calc(--spacing(2)+1px)]', flushIcon: '-ms-[calc(--spacing(1)+1px)]', flushSquare: '-ms-1.5' },
    end: { padding: 'pe-2', paddingIcon: 'pe-1', flush: '-me-[calc(--spacing(2)+1px)]', flushIcon: '-me-[calc(--spacing(1)+1px)]', flushSquare: '-me-1.5' },
  },
}

// Hover only applies on devices that can hover (Tailwind's `hover:`), so that a tapped
// button does not stay highlighted on touch screens.
const COLORS: Record<ColorType, string> = {
  'primary': 'border-transparent bg-new-primary text-white hover:bg-new-primary-hover active:bg-new-primary-clic',
  'secondary': 'border-new-gray-dark bg-white text-new-gray-dark hover:bg-gray-some active:bg-gray-active',
  'tertiary': 'border-transparent bg-transparent text-new-gray-dark hover:bg-gray-some active:bg-gray-active',
  'warning': 'border-new-warning bg-white text-new-warning hover:bg-gray-some active:bg-gray-active',
  'danger': 'border-new-error bg-white text-new-error hover:bg-gray-some active:bg-gray-active',
  'white-flat': 'border-transparent bg-white text-new-primary hover:bg-gray-some active:bg-gray-active',
  'brown-illustration': 'border-transparent bg-new-brown-illustration text-white hover:brightness-95 active:brightness-90',
  'green-illustration': 'border-transparent bg-new-green-illustration text-white hover:brightness-95 active:brightness-90',
}

// Shared by every color, for disabled and loading buttons
const DISABLED = 'border-gray-default bg-new-disabled-background text-new-disabled-text opacity-100'

const sizeClasses = computed(() => SIZES[size.value])

function sideClasses(side: SideClasses, hasIcon: boolean, isFlush: boolean) {
  if (isIconOnly.value) return isFlush ? side.flushSquare : ''
  return [
    hasIcon ? side.paddingIcon : side.padding,
    isFlush ? (hasIcon ? side.flushIcon : side.flush) : '',
  ]
}

const buttonClasses = computed(() => [
  // `bg-none`, `no-underline` and `after:content-none` override the DSFR rules on links
  'relative inline-flex items-center justify-center gap-2 box-border max-w-full border rounded-none bg-none font-marianne font-medium text-center no-underline whitespace-normal after:hidden after:content-none',
  'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-new-focus',
  // Touch targets: an invisible 44px hit area centered on the button, so that compact
  // buttons keep their visual size and the layout does not change
  'pointer-coarse:before:absolute pointer-coarse:before:top-1/2 pointer-coarse:before:left-1/2 pointer-coarse:before:size-[max(100%,--spacing(11))] pointer-coarse:before:-translate-1/2',
  sizeClasses.value.button,
  isIconOnly.value ? sizeClasses.value.square : sizeClasses.value.paddingY,
  sideClasses(sizeClasses.value.start, hasStartIcon.value, props.flush === 'start'),
  sideClasses(sizeClasses.value.end, hasEndIcon.value, props.flush === 'end'),
  isIconOnlyOnMobile.value ? sizeClasses.value.mobileSquare : '',
  isDisabled.value ? DISABLED : COLORS[color.value],
  props.loading ? 'cursor-wait' : (isDisabled.value ? 'cursor-default' : 'cursor-pointer'),
])

// The slot (visible or sr-only) is the accessible name. The `title` is only a fallback
// when there is no slot at all, so that it does not replace a more precise label. An
// explicit `aria-label` replaces the content, so it gets the new-tab mention too.
const attrs = useAttrs()
const ariaLabel = computed(() => {
  const label = (attrs['aria-label'] ?? attrs.ariaLabel) as string | undefined
  if (label) return props.href && props.newTab ? `${label} (${t('nouvel onglet')})` : label
  if (!hasLabel.value) return attrs.title as string | undefined
  return undefined
})

// A disabled or loading button only gets `aria-disabled`, not the `disabled`
// attribute: it stays focusable, so keyboard and screen reader users keep their
// place while it loads and can still reach it to read why it is disabled.
// Its activation (and form submission for `type="submit"`) is blocked here,
// before the listeners set by the parent. A disabled link has no `disabled` in HTML:
// it is rendered as an `<a>` without `href` (out of the tab order, leading nowhere),
// with `role="link"` so that it is still announced as a disabled link.
function preventWhenDisabled(event: Event) {
  if (!isDisabled.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

function hasSlotContent(slot: Slot | undefined, slotProps = {}): boolean {
  if (!slot) return false

  return slot(slotProps).some((vnode: VNode) => {
    if (vnode.type === Comment) return false

    if (Array.isArray(vnode.children) && !vnode.children.length) return false

    return (
      vnode.type !== Text
      || (typeof vnode.children === 'string' && vnode.children.trim() !== '')
    )
  })
}
</script>
