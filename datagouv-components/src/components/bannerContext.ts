import type { InjectionKey } from 'vue'

// Provided as `true` by `SimpleBanner` and `BannerAction`: a button inside a banner is a
// small tertiary button in the colour of the banner text, whose label wraps rather than
// overflows a narrow banner. A modal opened from a banner provides `false` so that its
// own buttons keep their usual style.
export const insideBannerKey = Symbol('insideBanner') as InjectionKey<boolean>
