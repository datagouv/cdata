import type { App, Plugin } from 'vue'
import type { Activity, ActivityKey } from './types/activity.js'
import type { PaginatedArray } from './types/api.js'
import type { ContactPoint as ContactPointObject, ContactPointRole } from './types/contact_point.js'
import type { Badge as BadgeObject, Badges, TranslatedBadge } from './types/badges'
import type { DatasetReference, Dataset, DatasetV2, DatasetV2WithFullObject, NewDataset, Quality, Rel } from './types/datasets'
import type { DataserviceReference, NewDataservice, Dataservice } from './types/dataservices'
import type { AccessType, AccessAudience, AccessAudienceCondition, AccessAudienceType, WithAccessType, AccessTypeForm } from './types/access_types'
import type { Frequency, Frequencies } from './types/frequency'
import type { Granularity, Granularities, SpatialZone } from './types/granularity'
import type { Harvest } from './types/harvest'
import type { License } from './types/licenses'
import type { Member, MemberRole, NewOrganization, Organization, OrganizationOrSuggest, OrganizationReference, OrganizationSuggest } from './types/organizations'
import type { Owned, OwnedWithFullObject, OwnedWithId } from './types/owned'
import type { Comment, Thread } from './types/discussions'
import type { PageBloc, SectionBloc, SectionContentBloc, BlocWidth, LeafBloc, ObjectBloc, TitleBloc, DatasetBloc, DataserviceBloc, ReuseBloc, ExploreBloc, LinkInBloc, LinksListBloc, MarkdownBloc, AccordionContentBloc, AccordionItemBloc, AccordionListBloc, ButtonBloc, ImageBloc, CardBloc, ColumnBloc, ColumnContentBloc, SectionColor } from './types/pages'
import type { Post, PostAncestor } from './types/posts'
import type { ReuseReference, NewReuse, Reuse, ReuseV2, ReuseTopic, ReuseType } from './types/reuses'
import type { RegisteredSchema, Schema, SchemaDetails, SchemaField, SchemaPath, SchemaPublicationMode, SchemaResponseData, SchemaVersion, ValidataError } from './types/schemas'
import type { TopicV2, TopicElement, TopicElementClass, TopicElementRel } from './types/topics'
import type { CommunityResource, FileResourceFileType, RemoteResourceFileType, ResourceFileType, ResourceGroup, ResourceType, Resource } from './types/resources'
import type { Site } from './types/site'
import type { BadgeTone, BannerTone, TitleTag, Weight, WellType } from './types/ui'
import type { User, UserReference } from './types/users'
import type { Report, ReportSubject, ReportReason } from './types/reports'
import type { VisualizationBase, Visualization, VisualizationClass, VisualizationContent, UnsupportedVisualization, UnsupportedContent, VisualizationForApi, Chart, ChartContent, ChartForm, ChartDraftForm, ChartForApi, Indicator, IndicatorContent, IndicatorForm, IndicatorDraftForm, IndicatorForApi, FilterCondition, Filter, AndFilters, OrFilters, GenericFilter, XAxisType, XAxisSortBy, SortDirection, XAxis, XAxisForm, UnitPosition, YAxis, DataSeriesType, DataSeries, DataSeriesForm, CombinedSort, ColumnDefinition, ColumnsDefinition } from './types/visualizations'
import type { ColumnFilters, ColumnType, TabularRow, TabularUrlAlias } from './components/TabularExplorer/types'
import type { GlobalSearchConfig, SearchType, SearchTypeConfig, SortOption, HiddenFilter, BuiltInFilterKey, DatasetSearchConfig, DatasetSearchFilters, DataserviceSearchConfig, DataserviceSearchFilters, ReuseSearchConfig, ReuseSearchFilters, OrganizationSearchConfig, OrganizationSearchFilters, TopicSearchConfig, TopicSearchFilters } from './types/search'
import { getDefaultDatasetConfig, getDefaultDataserviceConfig, getDefaultReuseConfig, getDefaultOrganizationConfig, getDefaultTopicConfig, getDefaultGlobalSearchConfig, defaultDatasetSortOptions, defaultDataserviceSortOptions, defaultReuseSortOptions, defaultOrganizationSortOptions } from './types/search'
import { useSearchFilter } from './composables/useSearchFilter'
import type { UseSearchFilterOptions } from './composables/useSearchFilter'

import AccessTypeBadge from './components/AccessTypeBadge.vue'
import ActivityActor from './components/ActivityList/ActivityActor.vue'
import ActivityEntry from './components/ActivityList/ActivityEntry.vue'
import ActivityList from './components/ActivityList/ActivityList.vue'
import ActivityListSkeleton from './components/ActivityList/ActivityListSkeleton.vue'
import UserActivityList from './components/ActivityList/UserActivityList.vue'
import AnimatedLoader from './components/AnimatedLoader.vue'
import AppLink from './components/AppLink.vue'
import Avatar from './components/Avatar.vue'
import AvatarWithName from './components/AvatarWithName.vue'
import Badge from './components/Badge.vue'
import BannerAction from './components/BannerAction.vue'
import BlankState from './components/BlankState.vue'
import BrandedButton from './components/BrandedButton.vue'
import ContactPoint from './components/ContactPoint.vue'
import CopyButton from './components/CopyButton.vue'
import DataserviceBadge from './components/DataserviceBadge.vue'
import DataserviceCard from './components/DataserviceCard.vue'
import DataserviceQuality from './components/DataserviceQuality.vue'
import DataserviceQualityInline from './components/DataserviceQualityInline.vue'
import DataserviceQualityTooltipContent from './components/DataserviceQualityTooltipContent.vue'
import DatasetBadge from './components/DatasetBadge.vue'
import DatasetCard from './components/DatasetCard.vue'
import DataStructure from './components/ResourceAccordion/DataStructure.vue'
import Downloads from './components/ResourceAccordion/Downloads.vue'
import Metadata from './components/ResourceAccordion/Metadata.vue'
import DescriptionList from './components/DescriptionList.vue'
import DescriptionListTerm from './components/DescriptionListTerm.vue'
import DescriptionListDetails from './components/DescriptionListDetails.vue'
import DiscussionMessageCard from './components/DiscussionMessageCard.vue'
import DateRangeDetails from './components/DateRangeDetails.vue'
import FilterChip from './components/FilterChip.vue'
import FormattedDate from './components/FormattedDate.vue'
import { DatasetInformationSection, DatasetTemporalitySection, DatasetSpatialSection, DatasetSchemaSection, DatasetEmbedSection, MetadataSection } from './components/DatasetInformation'
import LeafletMap from './components/LeafletMap.vue'
import Tag from './components/Tag.vue'
import DatasetQuality from './components/DatasetQuality.vue'
import DatasetQualityInline from './components/DatasetQualityInline.vue'
import QualityItem from './components/QualityItem.vue'
import QualityScore from './components/QualityScore.vue'
import ProgressBar from './components/ProgressBar.vue'
import DatasetQualityTooltipContent from './components/DatasetQualityTooltipContent.vue'
import ExtraAccordion from './components/ExtraAccordion.vue'
import LabelTag from './components/DatasetLabelTag.vue'
import LoadingBlock from './components/LoadingBlock.vue'
import MarkdownViewer from './components/MarkdownViewer.vue'
import ObjectCard from './components/ObjectCard.vue'
import ObjectCardMeta from './components/ObjectCardMeta.vue'
import ObjectCardMetric from './components/ObjectCardMetric.vue'
import ObjectCardMetrics from './components/ObjectCardMetrics.vue'
import ObjectCardOwner from './components/ObjectCardOwner.vue'
import ObjectCardShortDescription from './components/ObjectCardShortDescription.vue'
import ObjectStatusBadge from './components/ObjectStatusBadge.vue'
import OrganizationBadge from './components/OrganizationBadge.vue'
import OrganizationCard from './components/OrganizationCard.vue'
import OrganizationIdentity from './components/OrganizationIdentity.vue'
import OrganizationTypeBadge from './components/OrganizationTypeBadge.vue'
import OrganizationLogo from './components/OrganizationLogo.vue'
import OrganizationNameWithCertificate from './components/OrganizationNameWithCertificate.vue'
import OwnerIdentity from './components/OwnerIdentity.vue'
import OwnerType from './components/OwnerType.vue'
import OwnerTypeIcon from './components/OwnerTypeIcon.vue'
import PaddedContainer from './components/PaddedContainer.vue'
import Pagination from './components/Pagination.vue'
import Placeholder from './components/Placeholder.vue'
import RadioGroup from './components/RadioGroup.vue'
import RadioInput from './components/RadioInput.vue'
import PostCard from './components/PostCard.vue'
import ReadMore from './components/ReadMore.vue'
import ResourceAccordion from './components/ResourceAccordion/ResourceAccordion.vue'
import ResourceIcon from './components/ResourceAccordion/ResourceIcon.vue'
import ResourceSelector from './components/ResourceExplorer/ResourceSelector.vue'
import ResourceExplorer from './components/ResourceExplorer/ResourceExplorer.vue'
import ResourceExplorerSidebar from './components/ResourceExplorer/ResourceExplorerSidebar.vue'
import ResourceExplorerViewer from './components/ResourceExplorer/ResourceExplorerViewer.vue'
import OpenApiViewer from './components/OpenApiViewer/OpenApiViewer.vue'
import ReuseBadge from './components/ReuseBadge.vue'
import ReuseCard from './components/ReuseCard.vue'
import ReuseDetails from './components/ReuseDetails.vue'
import SchemaCard from './components/SchemaCard.vue'
import NoticeBanner from './components/NoticeBanner.vue'
import SimpleBanner from './components/SimpleBanner.vue'
import StatBox from './components/StatBox.vue'
import Tab from './components/Tabs/Tab.vue'
import TechnicalValue from './components/TechnicalValue.vue'
import MetadataEmptyValue from './components/MetadataEmptyValue.vue'
import LicenseValue from './components/LicenseValue.vue'
import CodeBlock from './components/CodeBlock.vue'
import TabGroup from './components/Tabs/TabGroup.vue'
import TabList from './components/Tabs/TabList.vue'
import TabPanel from './components/Tabs/TabPanel.vue'
import TabPanels from './components/Tabs/TabPanels.vue'
import Tooltip from './components/Tooltip.vue'
import Toggletip from './components/Toggletip.vue'
import HelpToggletip from './components/HelpToggletip.vue'
import MetadataTitle from './components/MetadataTitle.vue'
import MetadataSidebar from './components/MetadataSidebar.vue'
import TopicCard from './components/TopicCard.vue'
import TranslationT from './components/TranslationT.vue'
import UserIdentity from './components/UserIdentity.vue'
import VisualizationBadge from './components/VisualizationBadge.vue'
import VisualizationCard from './components/VisualizationCard.vue'
import SegmentedControl from './components/SegmentedControl.vue'
import GlobalSearch from './components/Search/GlobalSearch.vue'
import SearchInput from './components/Search/SearchInput.vue'
import SearchableSelect from './components/Form/SearchableSelect.vue'
import SelectGroup from './components/Form/SelectGroup.vue'
import Listbox from './components/Form/Listbox.vue'
import InfiniteLoader from './components/InfiniteLoader.vue'
import IndicatorViewer from './components/Visualization/IndicatorViewer.vue'
import TabularActiveFilters from './components/TabularExplorer/TabularActiveFilters.vue'
import TabularExplorer from './components/TabularExplorer/TabularExplorer.vue'
import TabularMobileFilters from './components/TabularExplorer/TabularMobileFilters.vue'
import TabularTable from './components/TabularExplorer/TabularTable.vue'
import TabularToolbar from './components/TabularExplorer/TabularToolbar.vue'
import TabularSkeleton from './components/TabularExplorer/TabularSkeleton.vue'
import type { UseFetchFunction } from './functions/api.types'
import { configKey, useComponentsConfig, type PluginConfig } from './config.js'
import { ofetch } from 'ofetch'
import { useTranslation } from './composables/useTranslation'
import { setDisplayedLanguages } from './composables/displayedLanguages'

export type { SegmentedControlOption } from './components/SegmentedControl.vue'
export type { CopyButtonVariant } from './components/CopyButton.vue'

// Same name as the Badge component on purpose: as a type, `Badge` is the udata badge (spd, hvd, certified…)
export type Badge = BadgeObject
// Same for ContactPoint: as a type, `ContactPoint` is the udata contact point (name, email, role…)
export type ContactPoint = ContactPointObject

export { Toaster, toast } from 'vue-sonner'
export { bannerActionsKey } from './components/bannerContext'

export * from './composables/useActiveDescendant'
export * from './composables/useDebouncedRef'
export * from './composables/useMetrics'
export * from './composables/useReuseType'
export * from './composables/useTranslation'
export * from './composables/useHasTabularData'
export * from './composables/useResourceCapabilities'
export * from './composables/useTabularProfile'
export * from './composables/useDatasetResources'
export * from './composables/useResizable'

export * from './functions/activities'
export * from './functions/datasets'
export * from './functions/dates'
export * from './functions/description'
export * from './functions/helpers'
export * from './functions/markdown'
export * from './functions/matomo'
export * from './functions/metrics'
export * from './functions/never'
export * from './functions/objectStatus'
export * from './functions/organizations'
export * from './functions/owned'
export * from './functions/pathSegments'
export * from './functions/previewErrors'
export * from './functions/resources'
export * from './functions/reuses'
export * from './functions/schemas'
export * from './functions/tabular'
export * from './functions/users'
export * from './functions/tabularApi'
export * from './functions/charts'
export * from './functions/indicators'
export * from './functions/visualizations'
export { CHART_PAGE_SIZE } from './functions/chartData'
export { FILTER_CONDITIONS } from './types/visualizations'
export * from './types/access_types'

export type {
  GlobalSearchConfig,
  SearchType,
  SearchTypeConfig,
  SortOption,
  HiddenFilter,
  BuiltInFilterKey,
  DatasetSearchConfig,
  DatasetSearchFilters,
  DataserviceSearchConfig,
  DataserviceSearchFilters,
  ReuseSearchConfig,
  ReuseSearchFilters,
  OrganizationSearchConfig,
  OrganizationSearchFilters,
  TopicSearchConfig,
  TopicSearchFilters,
  UseSearchFilterOptions,
  UseFetchFunction,
  AccessType,
  AccessAudience,
  AccessAudienceCondition,
  AccessAudienceType,
  WithAccessType,
  AccessTypeForm,
  Activity,
  ActivityKey,
  BadgeTone,
  BannerTone,
  Badges,
  CommunityResource,
  ContactPointRole,
  DatasetReference,
  Dataset,
  DatasetV2,
  DatasetV2WithFullObject,
  DataserviceReference,
  Dataservice,
  Comment,
  NewDataservice,
  FileResourceFileType,
  Frequency,
  Frequencies,
  Granularity,
  Granularities,
  Harvest,
  License,
  Member,
  MemberRole,
  NewDataset,
  NewOrganization,
  NewReuse,
  Organization,
  OrganizationReference,
  OrganizationSuggest,
  OrganizationOrSuggest,
  Owned,
  OwnedWithFullObject,
  OwnedWithId,
  PageBloc,
  SectionBloc,
  SectionContentBloc,
  BlocWidth,
  LeafBloc,
  ObjectBloc,
  TitleBloc,
  DatasetBloc,
  DataserviceBloc,
  ReuseBloc,
  ExploreBloc,
  LinkInBloc,
  LinksListBloc,
  MarkdownBloc,
  AccordionContentBloc,
  AccordionItemBloc,
  AccordionListBloc,
  ButtonBloc,
  ImageBloc,
  CardBloc,
  ColumnBloc,
  ColumnContentBloc,
  SectionColor,
  PaginatedArray,
  Post,
  PostAncestor,
  Thread,
  Quality,
  RegisteredSchema,
  Rel,
  RemoteResourceFileType,
  Report,
  ReportSubject,
  ReportReason,
  Resource,
  ResourceFileType,
  ResourceGroup,
  ResourceType,
  ReuseReference,
  Reuse,
  ReuseV2,
  ReuseTopic,
  ReuseType,
  Schema,
  SchemaDetails,
  SchemaField,
  SchemaPath,
  SchemaPublicationMode,
  SchemaResponseData,
  SchemaVersion,
  Site,
  SpatialZone,
  TitleTag,
  TranslatedBadge,
  TopicV2,
  TopicElement,
  TopicElementClass,
  TopicElementRel,
  User,
  UserReference,
  ValidataError,
  Weight,
  WellType,
  VisualizationBase,
  Visualization,
  VisualizationClass,
  VisualizationContent,
  UnsupportedVisualization,
  UnsupportedContent,
  VisualizationForApi,
  Chart,
  ChartContent,
  ChartForm,
  ChartDraftForm,
  ChartForApi,
  Indicator,
  IndicatorContent,
  IndicatorForm,
  IndicatorDraftForm,
  IndicatorForApi,
  CombinedSort,
  ColumnDefinition,
  ColumnFilters,
  ColumnType,
  ColumnsDefinition,
  TabularRow,
  TabularUrlAlias,
  FilterCondition,
  Filter,
  AndFilters,
  OrFilters,
  GenericFilter,
  XAxisType,
  XAxisSortBy,
  SortDirection,
  XAxis,
  XAxisForm,
  UnitPosition,
  YAxis,
  DataSeriesType,
  DataSeries,
  DataSeriesForm,
}

export {
  getDefaultDatasetConfig,
  getDefaultDataserviceConfig,
  getDefaultReuseConfig,
  getDefaultOrganizationConfig,
  getDefaultTopicConfig,
  getDefaultGlobalSearchConfig,
  defaultDatasetSortOptions,
  defaultDataserviceSortOptions,
  defaultReuseSortOptions,
  defaultOrganizationSortOptions,
  useSearchFilter,
}

async function installConfig(app: App, options: PluginConfig) {
  // Default `$fetch` to an ofetch instance carrying the datagouv API specifics + the consumer's
  // auth hooks, so everything downstream (the default `useFetch`, imperative helpers) can rely on
  // a single configured fetch. A consumer that provides its own `$fetch` keeps full control.
  if (!options.$fetch) {
    options.$fetch = ofetch.create({
      baseURL: options.apiBase,
      onRequest(context) {
        if (options.onRequest) {
          if (Array.isArray(options.onRequest)) options.onRequest.forEach(hook => hook(context))
          else options.onRequest(context)
        }
        context.options.headers.set('Content-Type', 'application/json')
        context.options.headers.set('Accept', 'application/json')
        if (options.devApiKey) context.options.headers.set('X-API-KEY', options.devApiKey)
        const { locale } = useTranslation()
        if (locale) {
          context.options.params ??= {}
          context.options.params['lang'] = locale
        }
      },
      onRequestError: options.onRequestError,
      onResponse: options.onResponse,
      onResponseError: options.onResponseError,
    })
  }
  app.provide(configKey, options)
  if (!options.textClamp) {
    const textClamp = await import('vue3-text-clamp')
    options.textClamp = textClamp.default
  }
}

// Vue Plugin
const datagouv: Plugin<PluginConfig> = {
  // Not `async`: an invalid `languages` must throw from `app.use` itself, not become a rejected promise nobody awaits.
  install(app: App, options) {
    setDisplayedLanguages(options.languages)
    return installConfig(app, options)
  },
}

export {
  datagouv,
  useComponentsConfig,
  AccessTypeBadge,
  ActivityActor,
  ActivityEntry,
  ActivityList,
  ActivityListSkeleton,
  AnimatedLoader,
  AppLink,
  Avatar,
  AvatarWithName,
  Badge,
  BannerAction,
  BlankState,
  BrandedButton,
  ContactPoint,
  CopyButton,
  DataserviceBadge,
  DataserviceCard,
  DataserviceQuality,
  DataserviceQualityInline,
  DataserviceQualityTooltipContent,
  DatasetBadge,
  DatasetCard,
  DataStructure,
  Downloads,
  Metadata,
  DatasetInformationSection,
  DatasetTemporalitySection,
  DatasetSpatialSection,
  DatasetSchemaSection,
  DatasetEmbedSection,
  MetadataSection,
  DescriptionList,
  DescriptionListTerm,
  DescriptionListDetails,
  DiscussionMessageCard,
  DatasetQuality,
  DatasetQualityInline,
  QualityItem,
  QualityScore,
  DatasetQualityTooltipContent,
  DateRangeDetails,
  FilterChip,
  FormattedDate,
  ExtraAccordion,
  LabelTag,
  LeafletMap,
  LoadingBlock,
  Tag,
  MarkdownViewer,
  ObjectCard,
  ObjectCardMeta,
  ObjectCardMetric,
  ObjectCardMetrics,
  ObjectCardOwner,
  ObjectCardShortDescription,
  ObjectStatusBadge,
  OrganizationBadge,
  OrganizationCard,
  OrganizationIdentity,
  OrganizationTypeBadge,
  OrganizationLogo,
  OrganizationNameWithCertificate,
  OwnerIdentity,
  OwnerType,
  OwnerTypeIcon,
  PaddedContainer,
  Pagination,
  Placeholder,
  ProgressBar,
  PostCard,
  RadioGroup,
  RadioInput,
  ReadMore,
  ResourceAccordion,
  ResourceExplorer,
  ResourceExplorerSidebar,
  ResourceExplorerViewer,
  ResourceIcon,
  ResourceSelector,
  ReuseBadge,
  ReuseCard,
  ReuseDetails,
  SchemaCard,
  NoticeBanner,
  SimpleBanner,
  StatBox,
  OpenApiViewer,
  Tab,
  TechnicalValue,
  MetadataEmptyValue,
  LicenseValue,
  CodeBlock,
  TabGroup,
  TabList,
  TabPanel,
  TabPanels,
  Tooltip,
  Toggletip,
  HelpToggletip,
  MetadataSidebar,
  MetadataTitle,
  TopicCard,
  TranslationT,
  UserActivityList,
  UserIdentity,
  VisualizationBadge,
  VisualizationCard,
  GlobalSearch,
  SegmentedControl,
  SearchInput,
  SearchableSelect,
  SelectGroup,
  Listbox,
  InfiniteLoader,
  IndicatorViewer,
  TabularActiveFilters,
  TabularExplorer,
  TabularMobileFilters,
  TabularSkeleton,
  TabularTable,
  TabularToolbar,
}
