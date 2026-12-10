export type WellType = 'primary' | 'secondary'

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'yellow' | 'danger' | 'pink' | 'teal'

// The status tones of `Badge`: `primary` invites to do something useful, `pink` is reserved for
// restricted access.
export type BannerTone = Extract<BadgeTone, 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'pink'>

export type Weight = 'light' | 'regular' | 'semi-bold' | 'bold' | 'heavy'

export type TitleTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p'
