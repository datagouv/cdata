<template>
  <!-- Simple messages, not banners: an icon and a line of secondary text. -->
  <p
    v-if="hasError"
    class="m-0 flex items-center gap-2 text-sm/[22px] text-gray-secondary"
    :class="{ 'p-4': flush }"
  >
    <RiAlertLine
      class="size-4 shrink-0 text-new-warning"
      aria-hidden="true"
    />
    {{ t("La structure de données de ce fichier n'a pas pu être chargée.") }}
  </p>
  <div
    v-else-if="loading"
    class="flex items-center gap-2 text-sm/[22px] text-gray-secondary"
    :class="{ 'p-4': flush }"
    role="status"
  >
    <AnimatedLoader class="size-6 shrink-0" />
    {{ t('Chargement de la structure…') }}
  </div>
  <p
    v-else-if="!columns.length"
    class="m-0 flex items-center gap-2 text-sm/[22px] text-gray-secondary"
    :class="{ 'p-4': flush }"
  >
    <RiInformationLine
      class="size-4 shrink-0"
      aria-hidden="true"
    />
    {{ t("Aucune structure de données détectée pour ce fichier.") }}
  </p>
  <!-- Laid out by the width it gets, not the screen's: the explorer may sit in a narrow panel.
       As the Données tab: a toolbar, the search on the left and the counts on the right, then
       the table. In the explorer (flush), the toolbar and the table run edge to edge. -->
  <div
    v-else
    class="@container"
    :class="flush ? '' : 'grid gap-4'"
  >
    <!-- Wraps rather than overlaps, as the Données tab's toolbar. What describes the file
         rather than its content (size, encoding, separator) is in the Métadonnées tab. -->
    <div
      class="flex flex-wrap items-center gap-x-4 gap-y-2"
      :class="{ 'border-b border-gray-default p-2': flush }"
    >
      <div class="flex min-w-0 grow basis-40 items-center">
        <label
          v-if="flush || columns.length > SEARCH_THRESHOLD"
          class="flex h-8 w-full max-w-[220px] min-w-0 items-center gap-1 rounded border border-gray-default bg-gray-some px-2"
        >
          <RiSearchLine
            class="size-3.5 shrink-0 text-gray-medium"
            aria-hidden="true"
          />
          <span class="sr-only">{{ t('Rechercher une colonne') }}</span>
          <!-- The browser's own cancel cross is hidden: it differs from one browser to the next.
               The design system's cross takes its place. -->
          <input
            v-model="query"
            type="search"
            class="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-medium [&::-webkit-search-cancel-button]:appearance-none"
            :placeholder="t('Rechercher une colonne')"
            @keydown.esc="query = ''"
          >
          <button
            v-if="query"
            type="button"
            class="-mr-1 flex size-6 shrink-0 items-center justify-center rounded text-gray-secondary hover:bg-gray-lower hover:text-gray-title focus-visible:outline-2 focus-visible:outline-new-focus"
            :aria-label="t('Effacer la recherche')"
            @click="query = ''"
          >
            <RiCloseLine
              class="size-4"
              aria-hidden="true"
            />
          </button>
        </label>
      </div>
      <!-- The counts of the Données tab, in its words and icons: label and figure on the same
           baseline, as there, and without the indent the DSFR gives a dd. -->
      <dl class="m-0 flex shrink-0 items-center gap-4 p-0 text-xs text-gray-plain">
        <div class="flex items-baseline gap-1.5">
          <RiLayoutColumnLine
            class="size-3 self-center text-mention-grey"
            aria-hidden="true"
          />
          <dt class="font-bold">
            {{ t('Colonnes') }}
          </dt>
          <dd class="m-0 p-0 font-mono tabular-nums">
            {{ formatNumber(columns.length) }}
          </dd>
        </div>
        <div
          v-if="total"
          class="flex items-baseline gap-1.5"
        >
          <RiLayoutRowLine
            class="size-3 self-center text-mention-grey"
            aria-hidden="true"
          />
          <dt class="font-bold">
            {{ t('Lignes') }}
          </dt>
          <dd class="m-0 p-0 font-mono tabular-nums">
            {{ formatNumber(total) }}
          </dd>
        </div>
      </dl>
    </div>

    <!-- How the columns split by type: one label per type, as in the table, its count last.
         A line of its own under the toolbar, as the active filters of the Données tab. -->
    <ul
      class="m-0 flex list-none flex-wrap gap-2"
      :class="flush ? 'border-b border-gray-default p-2' : 'p-0'"
      :aria-label="t('Colonnes par type')"
    >
      <li
        v-for="item in typeItems"
        :key="item.label"
      >
        <Badge
          :icon="item.icon"
          :tone="item.semantic ? 'primary' : 'neutral'"
        >
          {{ item.label }} <span class="font-bold tabular-nums">{{ item.value }}</span>
        </Badge>
      </li>
    </ul>

    <section :aria-label="t('Colonnes')">
      <!-- One row per column, as Kaggle's Column view sums up a column: how filled it is and
           how many different values it holds. Its card (values, counts, statistics) opens in
           the row. -->
      <div
        class="scrollbar-visible overflow-x-auto"
        :class="{ 'rounded border border-gray-default': !flush }"
      >
        <table class="w-full border-collapse text-left text-sm/[22px] text-gray-title">
          <caption class="sr-only">
            {{ t('Structure des données du fichier') }}
          </caption>
          <thead class="bg-gray-some">
            <tr>
              <th
                scope="col"
                class="w-8 px-1 py-3"
              >
                <span class="sr-only">{{ t('Détail') }}</span>
              </th>
              <th
                scope="col"
                class="px-3 py-3 text-xs/4 font-bold"
              >
                {{ t('Nom de la colonne') }}
              </th>
              <th
                scope="col"
                class="hidden px-3 py-3 text-xs/4 font-bold @xl:table-cell"
              >
                {{ t('Type') }}
              </th>
              <template v-if="hasStats">
                <th
                  scope="col"
                  class="px-3 py-3 text-right text-xs/4 font-bold"
                >
                  {{ t('Manquantes') }}
                </th>
                <th
                  scope="col"
                  class="hidden px-3 py-3 text-right text-xs/4 font-bold @xl:table-cell"
                >
                  {{ t('Distinctes') }}
                </th>
              </template>
            </tr>
          </thead>
          <tbody>
            <template
              v-for="column in visibleColumns"
              :key="column.name"
            >
              <!-- The whole row opens the column's card; the chevron button gives the keyboard
                   and screen readers the same action. -->
              <tr
                class="border-t border-gray-default align-middle"
                :class="[
                  expanded === column.name ? 'bg-gray-some' : '[@media(hover:hover)]:hover:bg-gray-some',
                  { 'cursor-pointer': hasStats && column.expandable, '@xl:cursor-auto': !column.wideCard },
                ]"
                @click="hasStats && column.expandable && toggle(column.name)"
              >
                <td class="px-1 py-1.5">
                  <!-- A card that only holds what the row shows with room enough (the distinct
                       values) opens only in a narrow space. -->
                  <button
                    v-if="hasStats && column.expandable"
                    type="button"
                    class="flex size-6 items-center justify-center rounded text-gray-secondary hover:bg-gray-lower hover:text-gray-title focus-visible:outline-2 focus-visible:outline-new-focus"
                    :class="{ '@xl:hidden': !column.wideCard }"
                    :aria-expanded="expanded === column.name"
                    :aria-controls="detailId(column.name)"
                    :aria-label="t('Détail de la colonne {name}', { name: column.name })"
                    @click.stop="toggle(column.name)"
                  >
                    <RiArrowRightSLine
                      class="size-4 transition-transform motion-reduce:transition-none"
                      :class="{ 'rotate-90': expanded === column.name }"
                      aria-hidden="true"
                    />
                  </button>
                </td>
                <th
                  scope="row"
                  class="px-3 py-2 font-normal"
                >
                  <span class="block min-w-28 max-w-64 font-mono text-technical [overflow-wrap:anywhere] @xl:min-w-40">{{ column.name }}</span>
                  <!-- In a narrow space the type goes under the name: four columns would not fit. -->
                  <Badge
                    :icon="column.display.icon"
                    :tone="column.semantic ? 'primary' : 'neutral'"
                    class="mt-1 @xl:hidden"
                  >
                    {{ column.display.label }}
                  </Badge>
                </th>
                <td class="hidden whitespace-nowrap px-3 py-2 @xl:table-cell">
                  <!-- Reference data (commune, SIREN…) stands out from the generic types. -->
                  <Badge
                    :icon="column.display.icon"
                    :tone="column.semantic ? 'primary' : 'neutral'"
                  >
                    {{ column.display.label }}
                  </Badge>
                </td>
                <template v-if="hasStats">
                  <td class="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    <MetadataEmptyValue v-if="column.missingRatio === null" />
                    <span
                      v-else
                      :class="column.missingRatio > HIGH_MISSING ? 'text-warning-dark' : column.missingRatio ? '' : 'text-gray-secondary'"
                    >{{ formatPercent(column.missingRatio) }}</span>
                  </td>
                  <!-- In a narrow space the count is only in the column's card. -->
                  <td class="hidden whitespace-nowrap px-3 py-2 text-right tabular-nums @xl:table-cell">
                    <template v-if="column.distinct">
                      {{ formatNumber(column.distinct) }}
                      <span
                        v-if="column.kind === 'unique'"
                        class="text-gray-secondary"
                      >{{ t('(toutes)') }}</span>
                    </template>
                    <!-- Free text is not counted: a dash. -->
                    <span
                      v-else-if="column.kind === 'uncounted'"
                      class="text-gray-secondary"
                    ><span aria-hidden="true">—</span><span class="sr-only">{{ t('Non décomptées') }}</span></span>
                    <template v-else>
                      0
                    </template>
                  </td>
                </template>
              </tr>

              <!-- The column's card: its statistics first, then what its values look like (as
                   in Kaggle), always at the same place and width. One open at a time. -->
              <tr
                v-if="expanded === column.name"
                :id="detailId(column.name)"
                class="bg-gray-some"
                :class="{ '@xl:hidden': !column.wideCard }"
              >
                <td />
                <td
                  :colspan="hasStats ? 4 : 2"
                  class="px-3 pb-5 pt-2"
                >
                  <!-- No width of its own (w-0), the full width of the cell (min-w-full): opening
                       a card leaves the widths of the table's columns as they are. -->
                  <div class="grid w-0 min-w-full gap-6">
                    <!-- Laid out as the summary: label above value, on one line. -->
                    <dl
                      v-if="column.stats.length"
                      class="m-0 flex flex-wrap gap-x-10 gap-y-3 p-0"
                      :class="{ '@xl:hidden': column.stats.every(stat => stat.narrow) }"
                    >
                      <div
                        v-for="stat in column.stats"
                        :key="stat.label"
                        :class="{ '@xl:hidden': stat.narrow }"
                      >
                        <DescriptionListTerm>{{ stat.label }}</DescriptionListTerm>
                        <DescriptionListDetails class="tabular-nums">
                          {{ stat.value }}
                        </DescriptionListDetails>
                      </div>
                    </dl>

                    <div v-if="column.kind === 'unique'">
                      <p class="!mb-2 text-sm/5 text-gray-secondary">
                        {{ t('Exemples') }}
                      </p>
                      <ul
                        class="m-0 flex list-none flex-wrap gap-1 p-0"
                        :aria-label="t('Exemples')"
                      >
                        <li
                          v-for="example in column.examples"
                          :key="example"
                          class="max-w-56 truncate rounded border border-gray-default bg-white px-1.5 font-mono text-technical"
                        >
                          {{ example }}
                        </li>
                      </ul>
                    </div>
                    <div
                      v-else-if="column.hasValues"
                      class="max-w-2xl"
                    >
                      <p class="!mb-2 text-sm/5 text-gray-secondary">
                        {{ t('Valeurs les plus fréquentes') }}
                      </p>
                      <!-- Drawn as the bar charts of the annual survey: the label on the left, as
                           wide as the longest one (up to 40 %), so the bars start right after it;
                           a solid bar scaled to the largest share; the share at its end. The other
                           values, grouped, close the list in text: as a bar they would crush the
                           others. -->
                      <ul class="m-0 grid list-none grid-cols-[fit-content(40%)_1fr_3.5rem] gap-x-2.5 gap-y-1.5 p-0">
                        <li
                          v-for="category in column.categories"
                          :key="category.value"
                          class="col-span-3 grid grid-cols-subgrid items-center text-sm/5"
                        >
                          <span
                            class="truncate"
                            :title="category.value"
                          >{{ category.value === '' ? t('(vide)') : category.value }}</span>
                          <span
                            class="h-3.5"
                            aria-hidden="true"
                          >
                            <span
                              class="block h-full min-w-0.5 rounded-r-[3px] bg-new-primary"
                              :style="{ width: `${category.bar * 100}%` }"
                            />
                          </span>
                          <span class="text-right font-medium tabular-nums">{{ formatPercent(category.ratio) }}</span>
                        </li>
                        <li
                          v-if="column.others"
                          class="col-span-3 mt-1 flex items-center justify-between gap-2.5 border-t border-gray-default pt-2 text-sm/5 text-gray-secondary"
                        >
                          <span>{{ t('Autres ({count} valeur) | Autres ({count} valeurs)', { n: column.others.count, count: formatNumber(column.others.count) }) }}</span>
                          <span class="w-14 text-right tabular-nums">{{ formatPercent(column.others.ratio) }}</span>
                        </li>
                      </ul>
                    </div>
                    <p
                      v-else-if="column.kind === 'empty'"
                      class="m-0 text-sm/[22px] text-gray-secondary"
                    >
                      {{ t('Cette colonne ne contient aucune valeur.') }}
                    </p>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
        <p
          v-if="!visibleColumns.length"
          class="m-0 border-t border-gray-default px-3 py-4 text-sm/[22px] text-gray-secondary"
        >
          {{ t('Aucune colonne ne correspond à « {q} »', { q: query }) }}
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RiAlertLine, RiArrowRightSLine, RiCloseLine, RiDatabase2Line, RiInformationLine, RiLayoutColumnLine, RiLayoutRowLine, RiSearchLine } from '@remixicon/vue'
import type { Component } from 'vue'
import type { Resource } from '../../types/resources'
import { useTranslation } from '../../composables/useTranslation'
import { injectTabularProfile } from '../../composables/useTabularProfile'
import { buildTypeConfig, REFERENCE_FORMATS, useFormatTabular } from '../../functions/tabular'
import { useColumnMetadata } from '../TabularExplorer/useColumnMetadata'
import type { ColumnDisplay } from '../TabularExplorer/useTabularContext'
import type { ColumnType } from '../TabularExplorer/types'
import DescriptionListDetails from '../DescriptionListDetails.vue'
import DescriptionListTerm from '../DescriptionListTerm.vue'
import MetadataEmptyValue from '../MetadataEmptyValue.vue'
import AnimatedLoader from '../AnimatedLoader.vue'
import Badge from '../Badge.vue'

const props = defineProps<{
  resource: Resource
  // In the explorer's panel: the toolbar and the table edge to edge, as the Données tab.
  flush?: boolean
}>()
const { t, locale } = useTranslation()
const { formatNumber } = useFormatTabular()

// Under this many columns the whole table fits at a glance: no search needed.
const SEARCH_THRESHOLD = 12
// Values listed in an open row: examples of an identifier, frequent values otherwise.
const EXAMPLES_SHOWN = 5
const FREQUENT_SHOWN = 10
// Up to this many distinct values, a column reads as categories, shown with their share
// (the rule of Hugging Face's viewer); beyond, its values are counted.
const FEW_VALUES = 10
// Over half missing, a column is flagged: most of its rows say nothing.
const HIGH_MISSING = 0.5
// Under this share for the most frequent value, the values are spread: not listed.
const SPREAD_SHARE = 0.05

// Profile is shared with sibling components (e.g. TabularExplorer) via
// `provideTabularProfile` in the parent. Falls back to a local fetch
// when no parent provides it (standalone usage).
const { data: profileData, status } = await injectTabularProfile(() => props.resource.id)

const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const hasError = computed(() => status.value === 'error')
const profile = computed(() => profileData.value?.profile ?? null)

// The header keeps the file's column order; older profiles only have `columns`.
const columnNames = computed(() => profile.value?.header ?? Object.keys(profile.value?.columns ?? {}))

const { getColumnType, getColumnProfile, getColumnDisplay } = useColumnMetadata(profileData, columnNames, t)

// Parquet and the other formats the API indexes without csv-detective only carry
// names and types, with no or an empty `profile`: the statistics columns would be empty,
// so they are left out.
const hasStats = computed(() => Object.keys(profile.value?.profile ?? {}).length > 0)

const total = computed(() => profile.value?.total_lines ?? 0)

type Category = { value: string, ratio: number, bar: number }
// narrow: only in a narrow space, where the table leaves its column out.
type Stat = { label: string, value: string, narrow?: boolean }
type ColumnRow = {
  name: string
  type: ColumnType
  display: ColumnDisplay
  // A format of a public reference detected by csv-detective (commune, SIREN…).
  semantic: boolean
  missingRatio: number | null
  distinct: number | null
  // How the values read at a glance, as Kaggle picks a column's chart:
  // - range: a number, from its minimum to its maximum;
  // - unique: every row has its own value (an identifier);
  // - categories: a few values, with their share;
  // - many: many different values, counted;
  // - empty: no value at all;
  // - uncounted: free text, whose values the analysis does not count.
  kind: 'range' | 'unique' | 'categories' | 'many' | 'empty' | 'uncounted'
  categories: Category[]
  others: { count: number, ratio: number } | null
  // What the values look like can be shown: examples or frequent values.
  hasValues: boolean
  expandable: boolean
  // The card holds more than what the row shows with room enough.
  wideCard: boolean
  examples: string[]
  stats: Stat[]
}

function formatBound(value: number | string, type: string): string {
  if (type === 'year') return String(value)
  return formatNumber(value)
}

const columns = computed<ColumnRow[]>(() => {
  const rows = total.value
  return columnNames.value.map((name) => {
    const stats = getColumnProfile(name)
    const type = getColumnType(name)
    const format = profile.value?.columns?.[name]?.format
    // A revalidation by csv-detective skips the columns of no specific format and leaves
    // both counts at 0. A column with values cannot have no distinct one: 0 distinct values
    // with fewer missing values than rows means the column was not counted at all.
    const uncounted = stats?.nb_distinct === 0 && stats.nb_missing_values < rows
    const missing = stats && rows && !uncounted ? stats.nb_missing_values : null
    const filled = missing === null ? null : rows - missing
    const distinct = stats?.nb_distinct || (filled === 0 ? 0 : null)
    // The frequent values are written as in the file. Dates stay so: whether 05/03/2024 is
    // day or month first depends on the file, and the profile does not say it.
    const tops = stats?.tops ?? []
    const hasRange = ['number', 'year'].includes(type) && stats?.min != null && stats?.max != null

    let kind: ColumnRow['kind'] = 'uncounted'
    if (filled === 0) kind = 'empty'
    else if (filled && distinct === filled) kind = 'unique'
    else if (hasRange) kind = 'range'
    else if (distinct !== null && distinct <= FEW_VALUES && tops.length) kind = 'categories'
    else if (distinct) kind = 'many'

    // Shares of the filled rows, as Kaggle gives them; bars scaled to the most frequent
    // value, or ten values of 20 % would all look alike.
    const shown = kind === 'unique' ? [] : tops.slice(0, FREQUENT_SHOWN)
    const shownCount = shown.reduce((sum, top) => sum + top.count, 0)
    const othersCount = filled && distinct && distinct > shown.length && shown.length ? filled - shownCount : null
    const largest = shown[0]?.count ?? 0
    const categories = shown.map(top => ({
      value: top.value,
      ratio: filled ? top.count / filled : 0,
      bar: largest ? top.count / largest : 0,
    }))
    const others = othersCount !== null && filled
      ? { count: distinct! - shown.length, ratio: othersCount / filled }
      : null

    // The row gives the missing values and, with room enough, the distinct ones: the card
    // gives the latter only in a narrow space, and the statistics of numbers and years.
    const columnStats: Stat[] = []
    if (filled && kind !== 'uncounted') {
      const distinctValue = `${formatNumber(distinct ?? 0)}${kind === 'unique' ? ` ${t('(toutes)')}` : ''}`
      columnStats.push({ label: t('Valeurs distinctes'), value: distinctValue, narrow: true })
    }
    if (type === 'number' && stats?.mean != null) columnStats.push({ label: t('Moyenne'), value: summaryFormat.format(stats.mean) })
    if (type === 'number' && stats?.std != null) columnStats.push({ label: t('Écart type'), value: summaryFormat.format(stats.std) })
    if (hasRange) {
      columnStats.push({ label: t('Minimum'), value: formatBound(stats!.min!, type) })
      columnStats.push({ label: t('Maximum'), value: formatBound(stats!.max!, type) })
    }

    // No value stands out: the most frequent is under SPREAD_SHARE of the filled rows.
    const spread = !!filled && largest / filled < SPREAD_SHARE
    const hasValues = kind === 'unique' || (categories.length > 0 && !spread)

    return {
      name,
      type,
      display: getColumnDisplay(name),
      semantic: !!format && REFERENCE_FORMATS.has(format),
      missingRatio: missing !== null && rows ? missing / rows : null,
      distinct,
      kind,
      categories,
      others,
      hasValues,
      // A card with nothing to show (free text without statistics) does not open. The count
      // of distinct values alone makes one only in a narrow space, where the row leaves it out.
      expandable: hasValues || kind === 'empty' || columnStats.length > 0,
      wideCard: hasValues || kind === 'empty' || columnStats.some(stat => !stat.narrow),
      examples: tops.slice(0, EXAMPLES_SHOWN).map(top => top.value),
      stats: columnStats,
    }
  })
})

// A mean is a summary, not a measure: two decimals, or two significant digits for a value
// under 1, which two decimals would round to 0 (a mean of 0.0034 is not 0).
const summaryFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, maximumSignificantDigits: 2, roundingPriority: 'morePrecision' })

type TypeItem = { icon: Component, label: string, value: string, semantic: boolean }

const typeConfig = buildTypeConfig(t)

// How many columns of each type. A column with a detected format (commune, SIREN…) counts
// as reference data rather than as its generic type, so the counts add up to the number
// of columns.
const typeItems = computed<TypeItem[]>(() => {
  const counts = new Map<ColumnType, number>()
  let semantic = 0
  for (const column of columns.value) {
    if (column.semantic) semantic++
    else counts.set(column.type, (counts.get(column.type) ?? 0) + 1)
  }
  const items: TypeItem[] = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ icon: typeConfig[type].icon, label: typeConfig[type].label, value: formatNumber(count), semantic: false }))
  if (semantic)
    items.push({ icon: RiDatabase2Line, label: t('Données de référence'), value: formatNumber(semantic), semantic: true })
  return items
})

const expanded = ref<string | null>(null)
function toggle(name: string) {
  expanded.value = expanded.value === name ? null : name
}
function detailId(name: string): string {
  return `structure-${props.resource.id}-${columnNames.value.indexOf(name)}`
}

const query = ref('')
const visibleColumns = computed(() => {
  const q = query.value.trim().toLocaleLowerCase(locale)
  if (!q) return columns.value
  return columns.value.filter(column => column.name.toLocaleLowerCase(locale).includes(q))
})

function formatPercent(ratio: number): string {
  // A few values out of thousands are not "0 %".
  if (ratio > 0 && ratio < 0.01) return `< ${(0.01).toLocaleString(locale, { style: 'percent' })}`
  // Nor is one missing value out of thousands "100 %".
  if (ratio > 0.999 && ratio < 1) return `> ${(0.999).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 })}`
  return ratio.toLocaleString(locale, { style: 'percent', maximumFractionDigits: ratio > 0.99 && ratio < 1 ? 1 : 0 })
}
</script>
