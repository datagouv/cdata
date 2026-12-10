import type { InjectionKey, Ref } from 'vue'

// Provided as `true` by the actions of `BannerAction`: a button there is a compact secondary
// button tinted with the banner text colour, whose label wraps rather than overflows a narrow
// banner. A modal opened from a banner provides `false` so that its own buttons keep their
// usual style.
export const insideBannerKey = Symbol('insideBanner') as InjectionKey<boolean>

// Provided by the actions of `BannerAction` from its `disabled` prop (and as `false` by modals):
// the buttons of a disabled banner are disabled too.
export const bannerDisabledKey = Symbol('bannerDisabled') as InjectionKey<Ref<boolean>>
