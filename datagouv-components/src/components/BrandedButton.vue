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
      :class="{ 'order-1': iconRight, 'absolute top-1/2 left-1/2 -translate-1/2': isLoadingOverlay }"
    >
      <RiLoader4Line
        v-if="loading"
        class="flex-none size-(--btn-icon) animate-spin motion-reduce:animate-none"
        aria-hidden="true"
        focusable="false"
      />
      <component
        :is="icon"
        v-else
        v-bind="iconAttrs"
        class="flex-none size-(--btn-icon)"
        aria-hidden="true"
        focusable="false"
      />
    </span>
    <!--
      `wrap-break-word`: long labels wrap between words only, so a button squeezed by a flex
      or table parent never gets narrower than its longest word. `text-box`: the line box is
      trimmed to the capitals, so that they are centered in the button, like in the tags.
    -->
    <span
      v-if="hasLabel"
      class="wrap-break-word [text-box:trim-both_cap_alphabetic]"
      :class="{
        'text-start': insideBanner,
        'sr-only': iconOnly,
        'max-sm:sr-only': isIconOnlyOnMobile,
        'text-transparent': isLoadingOverlay,
      }"
    ><slot /></span>
    <RiExternalLinkLine
      v-if="href && newTab && !isIconOnly"
      class="flex-none size-(--btn-icon)"
      :class="{ invisible: isLoadingOverlay }"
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
import { bannerDisabledKey, insideBannerKey } from './bannerContext'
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

// In a banner (`SimpleBanner`, `BannerAction`), buttons are compact secondary buttons tinted
// with the banner's text colour, and
// a disabled `BannerAction` disables them. A tertiary button asked for in a banner takes the
// colour of the banner's text.
const insideBanner = inject(insideBannerKey, false)
const bannerDisabled = inject(bannerDisabledKey, null)

const size = computed<Size>(() => {
  if (props.size) return props.size
  if (insideBanner) return 'xs'
  return 'sm'
})

const color = computed<ColorType>(() => {
  if (props.color) return props.color
  if (insideBanner) return 'secondary'
  return 'primary'
})

const isDisabled = computed(() => props.disabled || props.loading || !!bannerDisabled?.value)

const hasLabel = computed(() => hasSlotContent(slots.default))

// A button without a visible label is square, like an icon-only button.
const isIconOnly = computed(() => props.iconOnly || !hasLabel.value)

const isIconOnlyOnMobile = computed(() => props.iconOnlyOnMobile && !!props.icon && !isIconOnly.value)

// Without an icon to replace, the spinner is centered over the hidden label, so that
// the button keeps its size while loading.
const isLoadingOverlay = computed(() => props.loading && !props.icon && !isIconOnly.value)

// Sides that have an icon next to the label, for the optical padding.
const hasStartIcon = computed(() => !!props.icon && !props.iconRight)
const hasEndIcon = computed(() => (!!props.icon && props.iconRight) || (!!props.href && props.newTab))

type SizeClasses = {
  // The four values a size is made of, as CSS variables read by the shared classes below:
  // height, horizontal padding, padding on the icon side and icon size
  variables: string
  text: string
  paddingY: string
}

const SIZES: Record<Size, SizeClasses> = {
  'lg': {
    variables: '[--btn-h:--spacing(12)] [--btn-px:--spacing(5)] [--btn-px-icon:--spacing(4)] [--btn-icon:--spacing(5)]',
    text: 'text-base leading-6',
    paddingY: 'py-1.5',
  },
  'sm': {
    variables: '[--btn-h:--spacing(10)] [--btn-px:--spacing(4)] [--btn-px-icon:--spacing(3)] [--btn-icon:--spacing(4)]',
    text: 'text-sm leading-5',
    paddingY: 'py-1.5',
  },
  'xs': {
    variables: '[--btn-h:--spacing(8)] [--btn-px:--spacing(3)] [--btn-px-icon:--spacing(2)] [--btn-icon:--spacing(4)]',
    text: 'text-sm leading-5',
    paddingY: 'py-1',
  },
  '2xs': {
    variables: '[--btn-h:--spacing(7)] [--btn-px:--spacing(2)] [--btn-px-icon:--spacing(1)] [--btn-icon:--spacing(4)]',
    text: 'text-xs leading-4.5',
    paddingY: 'py-0.5',
  },
}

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

const START: SideClasses = {
  padding: 'ps-(--btn-px)',
  paddingIcon: 'ps-(--btn-px-icon)',
  flush: '-ms-[calc(var(--btn-px)+1px)]',
  flushIcon: '-ms-[calc(var(--btn-px-icon)+1px)]',
  flushSquare: '-ms-[calc((var(--btn-h)-var(--btn-icon))/2)]',
}

const END: SideClasses = {
  padding: 'pe-(--btn-px)',
  paddingIcon: 'pe-(--btn-px-icon)',
  flush: '-me-[calc(var(--btn-px)+1px)]',
  flushIcon: '-me-[calc(var(--btn-px-icon)+1px)]',
  flushSquare: '-me-[calc((var(--btn-h)-var(--btn-icon))/2)]',
}

// Hover only applies on devices that can hover (Tailwind's `hover:`), so that a tapped
// button does not stay highlighted on touch screens.
const COLORS: Record<ColorType, string> = {
  'primary': 'border-transparent bg-new-primary text-white hover:bg-new-primary-hover active:bg-new-primary-clic',
  'secondary': 'border-new-gray-dark bg-white text-new-gray-dark hover:bg-gray-some active:bg-gray-active',
  'tertiary': 'border-transparent text-new-gray-dark hover:bg-gray-some active:bg-gray-active',
  'warning': 'border-new-warning bg-white text-new-warning hover:bg-gray-some active:bg-gray-active',
  'danger': 'border-new-error bg-white text-new-error hover:bg-gray-some active:bg-gray-active',
  // No text color: the caller sets the tint of its section (`text-new-green-illustration`…)
  'white-flat': 'border-transparent bg-white hover:bg-gray-some active:bg-gray-active',
  'brown-illustration': 'border-transparent bg-new-brown-illustration text-white hover:brightness-95 active:brightness-90',
  'green-illustration': 'border-transparent bg-new-green-illustration text-white hover:brightness-95 active:brightness-90',
}

// Tertiary in a banner: the banner's text colour, and a hover tinted with it
const BANNER_TERTIARY = 'banner-button border-transparent text-current hover:bg-current/10 active:bg-current/15'
// Secondary in a banner: tinted with the banner's text colour, on white
const BANNER_SECONDARY = 'border-current bg-white text-current hover:bg-[color-mix(in_oklab,currentColor_8%,white)] active:bg-[color-mix(in_oklab,currentColor_14%,white)]'
// Disabled tertiary in a banner: still a tertiary, greyed, so that a disabled banner does
// not get a heavier button than an active one
const BANNER_TERTIARY_DISABLED = 'banner-button border-transparent text-new-disabled-text opacity-100'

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
  // `bg-none`, `no-underline` and `after:content-none` override the DSFR rules on links.
  // No `white-space` and no transparent background: the defaults already apply, and a parent
  // (a `whitespace-nowrap` toolbar, a `bg-white` floating button) can then set them freely.
  'branded-button relative inline-flex items-center justify-center gap-2 box-border border bg-none font-marianne font-medium text-center no-underline after:hidden after:content-none',
  'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-new-focus',
  // Touch targets: an invisible 44px hit area centered on the button, so that compact
  // buttons keep their visual size and the layout does not change
  'pointer-coarse:before:absolute pointer-coarse:before:top-1/2 pointer-coarse:before:left-1/2 pointer-coarse:before:size-[max(100%,--spacing(11))] pointer-coarse:before:-translate-1/2',
  sizeClasses.value.variables,
  // The padding of each side, read by the banners to line the content up with their text
  hasStartIcon.value ? '[--btn-ps:var(--btn-px-icon)]' : '[--btn-ps:var(--btn-px)]',
  hasEndIcon.value ? '[--btn-pe:var(--btn-px-icon)]' : '[--btn-pe:var(--btn-px)]',
  insideBanner ? 'max-w-full' : '',
  sizeClasses.value.text,
  'min-h-(--btn-h)',
  isIconOnly.value ? 'min-w-(--btn-h) p-0' : sizeClasses.value.paddingY,
  sideClasses(START, hasStartIcon.value, props.flush === 'start'),
  sideClasses(END, hasEndIcon.value, props.flush === 'end'),
  isIconOnlyOnMobile.value ? 'max-sm:min-w-(--btn-h) max-sm:p-0' : '',
  insideBanner && color.value === 'tertiary'
    ? (isDisabled.value ? BANNER_TERTIARY_DISABLED : BANNER_TERTIARY)
    : (isDisabled.value
        ? DISABLED
        : (insideBanner && color.value === 'secondary' ? BANNER_SECONDARY : COLORS[color.value])),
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
