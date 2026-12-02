<template>
  <!-- xs (notifications, moderation): the compact single line of main, name and certificate icon
       truncated on one line. The metadata layout below is for base and sm. -->
  <div
    v-if="nameSize === 'xs'"
    class="flex items-center space-x-2 truncate"
  >
    <div :class="logoNoBorder ? '' : 'shrink-0 p-1.5 border'">
      <OrganizationLogo
        :organization
        :size-class="logoSizeClass || 'size-8'"
      />
    </div>
    <component
      :is="withLink ? CdataLink : 'span'"
      :to="withLink ? organization.page : undefined"
      class="flex-1 min-w-0"
      :class="{ 'link font-bold': withLink }"
    >
      <OrganizationNameWithCertificate
        class="w-full"
        :as
        :color-class="nameColor"
        :organization
        size="xs"
      />
    </component>
  </div>
  <component
    :is="as"
    v-else
    class="organization-owner group/owner"
    :data-size="nameSize"
    :data-long-name="organization.name.length > 64"
    :data-has-badges="hasBadges"
  >
    <!-- The logo repeats the link of the name for the pointer only: one stop for the keyboard. -->
    <component
      :is="withLink ? 'a' : 'span'"
      :href="withLink ? organization.page : undefined"
      class="organization-owner__logo"
      :class="{ 'is-framed': !logoNoBorder }"
      data-owner-logo
      :tabindex="withLink ? -1 : undefined"
      aria-hidden="true"
    >
      <OrganizationLogo
        :organization
        :size-class="resolvedLogoSizeClass"
      />
    </component>
    <span class="organization-owner__identity">
      <component
        :is="withLink ? 'a' : 'span'"
        :href="withLink ? organization.page : undefined"
        class="organization-owner__name"
        :class="[nameColor, { 'is-linked': withLink }, withLink && linkedHoverClasses]"
      >{{ organization.name }}</component>
      <!-- Outside the link: the underline of the name does not reach them, and their tooltip
           is not an interactive element inside another one. -->
      <span
        v-if="hasBadges"
        class="organization-owner__badges"
      >
        <Tooltip
          v-if="organizationType !== 'other'"
          as="span"
        >
          <OrganizationTypeBadge :type="organizationType" />
          <template #tooltip>
            {{ typeDescription }}
          </template>
        </Tooltip>
        <Tooltip
          v-if="certified"
          as="span"
        >
          <Badge
            tone="primary"
            size="sm"
            :icon="RiCheckboxCircleLine"
            medium
          >
            {{ $t('Certifié') }}
          </Badge>
          <template #tooltip>
            {{ $t(`L'identité de ce service public est certifiée par {certifier}`, { certifier: componentsConfig.name }) }}
          </template>
        </Tooltip>
      </span>
    </span>
  </component>
</template>

<script setup lang="ts">
import { RiCheckboxCircleLine } from '@remixicon/vue'
import CdataLink from './CdataLink.vue'
import { Badge, getOrganizationType, isOrganizationCertified, OrganizationLogo, OrganizationNameWithCertificate, OrganizationTypeBadge, Tooltip, useComponentsConfig, type Organization, type OrganizationReference } from '@datagouv/components-next'

const props = withDefaults(defineProps<{
  organization: Organization | OrganizationReference
  logoSizeClass?: string
  nameSize?: 'base' | 'sm' | 'xs'
  nameColor?: string
  logoNoBorder?: boolean
  as?: string
  withLink?: boolean
  showBadges?: boolean
}>(), {
  logoSizeClass: '',
  logoNoBorder: false,
  withLink: true,
  nameColor: 'text-gray-title',
  nameSize: 'base',
  as: 'div',
  showBadges: true,
})

const { t } = useTranslation()
const componentsConfig = useComponentsConfig()

const organizationType = computed(() => getOrganizationType(props.organization))
const certified = computed(() => isOrganizationCertified(props.organization))
const typeDescription = computed(() => ({
  'public-service': t('Administration, établissement public ou organisme chargé d’une mission de service public.'),
  'local-authority': t('Commune, département, région ou groupement de collectivités.'),
  'association': t('Organisation à but non lucratif.'),
  'company': t('Organisation à but lucratif.'),
  'other': '',
}[organizationType.value]))
const hasBadges = computed(() => props.showBadges && (organizationType.value !== 'other' || certified.value))
// With badges, the framed logo (3 px padding and 1 px border on each side) is exactly as tall as
// the name line, the gap and the badges: name line height + 6 px + 24 px badge - 8 px of frame.
const resolvedLogoSizeClass = computed(() => props.logoSizeClass || (hasBadges.value
  ? { base: 'size-[46px]', sm: 'size-11', xs: 'size-10' }
  : { base: 'size-14', sm: 'size-12', xs: 'size-10' })[props.nameSize])

// `nameColor` is a Tailwind utility, and Tailwind utilities are `!important` inside a cascade layer:
// they win over the scoped `:hover` rule. The hover colour therefore goes through Tailwind variants
// too, which come after the base utilities. Blue on hover and focus of the name or of the logo, like
// every other link of the metadata.
const linkedHoverClasses = 'hover:text-new-primary active:text-new-primary focus-visible:text-new-primary group-has-[[data-owner-logo]:hover]/owner:text-new-primary'
</script>

<style scoped>
.organization-owner {
  display: flex;
  align-items: center;
  gap: calc(var(--spacing) * 3);
  min-width: 0;
  margin: 0;
  color: var(--color-gray-title);
  font-family: var(--font-marianne);
}
/* The name and the badges are centred on the logo; a long name, on several lines, starts at
   the top of the logo instead. */
.organization-owner[data-long-name="true"] {
  align-items: flex-start;
}

.organization-owner__logo {
  display: block;
  flex: none;
  line-height: 0;
  background: #fff;
  /* DSFR draws an underline on every link through a background image. */
  background-image: none !important;
  --underline-img: none;
}
.organization-owner__logo.is-framed {
  padding: 3px;
  border: 1px solid var(--color-gray-default);
  border-radius: 4px;
}

.organization-owner__identity {
  display: grid;
  justify-items: start;
  gap: calc(var(--spacing) * 1.5);
  min-width: 0;
}

.organization-owner__name {
  min-width: 0;
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: 400;
  overflow-wrap: anywhere;
}
.organization-owner[data-size="sm"] .organization-owner__name {
  font-size: var(--text-sm);
  line-height: calc(var(--spacing) * 5.5);
}
.organization-owner[data-size="xs"] .organization-owner__name {
  font-size: var(--text-xs);
  line-height: calc(var(--spacing) * 4.5);
}
.organization-owner__name.is-linked {
  background-image: none;
  --underline-img: none;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.organization-owner__name.is-linked:hover,
.organization-owner__name.is-linked:active,
.organization-owner__name.is-linked:focus-visible,
.organization-owner:has(.organization-owner__logo:hover) .organization-owner__name.is-linked {
  color: var(--color-new-primary) !important;
}
.organization-owner__name.is-linked:focus-visible {
  outline: 2px solid var(--color-new-focus);
  outline-offset: 2px;
  border-radius: 2px;
}

.organization-owner__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--spacing);
  min-width: 0;
}
/* The tooltip wrappers are inline boxes: without this they add a line gap under each badge. */
.organization-owner__badges > *,
.organization-owner__badges > * > :deep(span) {
  display: inline-flex;
}
</style>
