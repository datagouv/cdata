import type { InjectionKey, Ref } from 'vue'

// Provided by the actions of `BannerAction`: a button there is a compact secondary button tinted
// with the banner text colour, whose label wraps rather than overflows a narrow banner, and it is
// disabled with the banner. A modal opened from a banner provides `null` so that its own buttons
// keep their usual style and state.
export const bannerActionsKey = Symbol('bannerActions') as InjectionKey<{ disabled: Ref<boolean> } | null>
