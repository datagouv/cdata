// One color per series: DSFR illustrative colors that reach 3:1 on white (RGAA 3.3).
export const CHART_COLORS = ['#000091', '#CE614A', '#009081', '#A558A0', '#417DC4', '#695240', '#447049', '#B34000']
// The color is not the only cue (RGAA 3.1): each line series has its own marker and dash, each bar series its own pattern.
export const LINE_SYMBOLS = ['circle', 'rect', 'triangle', 'diamond', 'emptyCircle', 'emptyRect', 'emptyTriangle', 'emptyDiamond']
export const LINE_TYPES = ['solid', 'dashed', 'dotted'] as const
const DECAL_COLOR = 'rgba(255, 255, 255, 0.6)'
const STRIPES = { symbol: 'rect', symbolSize: 1, dashArrayX: [1, 0], dashArrayY: [2, 4], color: DECAL_COLOR }
export const BAR_DECALS = [
  undefined,
  { ...STRIPES, rotation: -Math.PI / 4 },
  { symbol: 'circle', symbolSize: 0.6, dashArrayX: [[4, 4], [0, 4, 4, 0]], dashArrayY: [4, 0], color: DECAL_COLOR },
  { ...STRIPES, rotation: Math.PI / 4 },
  { ...STRIPES, rotation: 0 },
  { ...STRIPES, rotation: Math.PI / 2 },
  { symbol: 'triangle', symbolSize: 0.8, dashArrayX: [[6, 6], [0, 6, 6, 0]], dashArrayY: [6, 0], color: DECAL_COLOR },
  { symbol: 'diamond', symbolSize: 0.8, dashArrayX: [[6, 6], [0, 6, 6, 0]], dashArrayY: [6, 0], color: DECAL_COLOR },
]

// Shifts the pattern once per round of colours, so that no two of 64 slices look the same.
export function pieSliceDecal(index: number) {
  return BAR_DECALS[(index + Math.floor(index / CHART_COLORS.length)) % BAR_DECALS.length]
}

// Set on the legend option too: ECharts' default gap (8) would not draw the rows legendRows computes.
export const LEGEND_ITEM_WIDTH = 25
export const LEGEND_GAP = 10
export const LEGEND_PADDING = 5
// No taller than the LEGEND_FONT text, so the text alone sets the row height.
export const LEGEND_ITEM_HEIGHT = 12
// ECharts puts 5px between the icon and its text.
const LEGEND_ICON_WIDTH = LEGEND_ITEM_WIDTH + 5
export const LEGEND_FONT = '12px Marianne, arial, sans-serif'

// Long labels share a row two or three at a time, instead of one row each.
const LEGEND_LABEL_MAX_WIDTH = 180

export function legendLabelMaxWidth(chartWidth: number): number {
  return Math.max(0, Math.min(LEGEND_LABEL_MAX_WIDTH, chartWidth - 2 * LEGEND_PADDING - LEGEND_ICON_WIDTH))
}

// Cut in the middle: series labels differ by their calculation or their column's end (« Somme de Part_…_OPH (%) »).
export function legendLabels(
  labels: Array<string>,
  maxWidth: number,
  measure: (text: string) => number,
  numbers: Array<number>,
): Array<string> {
  return numberAlike(
    labels.map(label => cutMiddle(label, '', maxWidth, measure)),
    index => cutMiddle(labels[index]!, ` (${numbers[index]})`, maxWidth, measure),
  )
}

/** Gives every label that reads like another its numbered form, the first one included. */
export function numberAlike(labels: Array<string>, numbered: (index: number) => string): Array<string> {
  const drawn = [...labels]
  const done = new Set<number>()
  // A numbered label can still read like an unnumbered one: number that one too.
  for (let alike = alikeIndexes(drawn, done); alike.length > 0; alike = alikeIndexes(drawn, done)) {
    for (const index of alike) {
      drawn[index] = numbered(index)
      done.add(index)
    }
  }
  return drawn
}

function alikeIndexes(drawn: Array<string>, numbered: Set<number>): Array<number> {
  return drawn.flatMap((label, index) => !numbered.has(index) && drawn.indexOf(label) !== drawn.lastIndexOf(label) ? [index] : [])
}

function cutMiddle(label: string, suffix: string, maxWidth: number, measure: (text: string) => number): string {
  if (measure(label + suffix) <= maxWidth) return label + suffix
  // Code points, not UTF-16 units: a cut never splits a character.
  const chars = Array.from(label)
  const keeping = (kept: number) => {
    const head = Math.ceil(kept / 2)
    return `${chars.slice(0, head).join('')}…${chars.slice(chars.length - kept + head).join('')}${suffix}`
  }
  // A cut keeping more characters is never narrower: search the most that fit.
  let fits = 0
  let tooWide = chars.length
  while (tooWide - fits > 1) {
    const kept = Math.floor((fits + tooWide) / 2)
    if (measure(keeping(kept)) <= maxWidth) fits = kept
    else tooWide = kept
  }
  return keeping(fits)
}

export function legendRows(labelWidths: Array<number>, chartWidth: number): number {
  if (labelWidths.length === 0) return 0
  const maxWidth = chartWidth - 2 * LEGEND_PADDING
  let rows = 1
  let x = 0
  for (const labelWidth of labelWidths) {
    const itemWidth = LEGEND_ICON_WIDTH + labelWidth
    if (x > 0 && x + itemWidth > maxWidth) {
      rows++
      x = 0
    }
    x += itemWidth + LEGEND_GAP
  }
  return rows
}

export function legendHeight(rows: number): number {
  if (rows === 0) return 0
  return rows * LEGEND_ITEM_HEIGHT + (rows - 1) * LEGEND_GAP + 2 * LEGEND_PADDING
}

export const LEGEND_ROW_STEP = LEGEND_ITEM_HEIGHT + LEGEND_GAP
