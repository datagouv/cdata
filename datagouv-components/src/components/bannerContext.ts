import type { InjectionKey } from 'vue'

// Provided by `SimpleBanner` and `BannerAction`: a button inside a banner lets its
// label wrap rather than overflow a narrow banner.
export const insideBannerKey = Symbol('insideBanner') as InjectionKey<true>
