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
    class="group/owner flex gap-3 min-w-0 m-0 text-gray-title font-marianne"
    :class="organization.name.length > 64 ? 'items-start' : 'items-center'"
  >
    <!-- The name and the badges are centred on the logo; a long name, on several lines, starts at
         the top of the logo instead.
         The logo repeats the link of the name for the pointer only: one stop for the keyboard. -->
    <component
      :is="withLink ? 'a' : 'span'"
      :href="withLink ? organization.page : undefined"
      class="block flex-none leading-0 bg-white bg-none"
      :class="{ 'p-0.75 border border-gray-default rounded': !logoNoBorder }"
      data-owner-logo
      :tabindex="withLink ? -1 : undefined"
      aria-hidden="true"
    >
      <OrganizationLogo
        :organization
        :size-class="resolvedLogoSizeClass"
      />
    </component>
    <span class="grid justify-items-start gap-1.5 min-w-0">
      <component
        :is="withLink ? 'a' : 'span'"
        :href="withLink ? organization.page : undefined"
        class="min-w-0 font-normal wrap-anywhere"
        :class="[
          nameColor,
          nameSize === 'sm' ? 'text-sm/5.5' : 'text-base',
          { 'bg-none underline decoration-1 underline-offset-3 hover:text-new-primary active:text-new-primary focus-visible:text-new-primary group-has-[[data-owner-logo]:hover]/owner:text-new-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-new-focus focus-visible:rounded-xs': withLink },
        ]"
      >{{ organization.name }}</component>
      <!-- Outside the link: the underline of the name does not reach them, and their tooltip
           is not an interactive element inside another one. The tooltip wrappers are inline
           boxes, hence `inline-flex`: otherwise they add a line gap under each badge. -->
      <span
        v-if="hasBadges"
        class="flex flex-wrap items-center gap-1 min-w-0 *:inline-flex [&>*>span]:inline-flex"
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
</script>
