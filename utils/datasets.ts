import type { Dataset, DatasetV2, RegisteredSchema, Resource, CommunityResource, Schema, DatasetV2WithFullObject } from '@datagouv/components-next'
import { accessTypeToForm, accessTypeToApi, throwOnNever, DESCRIPTION_MIN_LENGTH, getResourceFilesize } from '@datagouv/components-next'
import type { FetchError } from 'ofetch'
import { v4 as uuidv4 } from 'uuid'

import { getApiErrorMessage } from '~/utils/api'
import type { CommunityResourceForm, NewCommunityResourceForApi, NewResourceForApi, DatasetForm, DatasetSuggest, FileInfo, NewDatasetForApi, ResourceForm } from '~/types/types'

const RESOURCE_TITLE_MAX_LENGTH = 350
const RESOURCE_DESCRIPTION_MAX_LENGTH = 100_000

export function useResourceForm(file: MaybeRef<ResourceForm | CommunityResourceForm>) {
  const isRemote = computed(() => toValue(file).filetype === 'remote')
  // A registered schema hides the URL field without emptying it, and `resourceToApi`
  // drops the URL: a value left behind there is never sent.
  const hasSchemaUrl = computed(() => !toValue(file).schema)
  const { t } = useTranslation()
  const config = useRuntimeConfig()

  // The limits udata applies: refused by the server, the metadata of a new file
  // would only be known as invalid once the whole file is sent.
  return useForm(file, {
    title: [required(), maxLength(RESOURCE_TITLE_MAX_LENGTH)],
    description: [maxLength(RESOURCE_DESCRIPTION_MAX_LENGTH)],
    type: [required()],
    owned: [required()],
    url: [ruleIf(isRemote, required())],
    format: [ruleIf(isRemote, required())],
    schema_url: [ruleIf(hasSchemaUrl, url())],
  }, {
    description: [minLength(DESCRIPTION_MIN_LENGTH, t(`Il est recommandé d'avoir une {property} d'au moins {min} caractères.`, { property: t('description'), min: DESCRIPTION_MIN_LENGTH }))],
    title: [testNotAllowed(config.public.demoServer?.name)],
  })
}

export const CLOSED_FORMATS = readonly(['pdf', 'doc', 'docx', 'word', 'xls', 'excel', 'xlsx'] as const)

const includeInSubtype = <T, U extends T>(array: ReadonlyArray<U>, value: T): value is U => {
  return array.includes(value as U)
}

export function isClosedFormat(resource: ResourceForm, extensions: Array<string>): boolean {
  const format = guessFormat(resource, extensions)
  if (!format) return false // Unknown format shouldn't raise a closed format error

  return includeInSubtype(CLOSED_FORMATS, format)
}

export function getDatasetAdminUrl(dataset: Dataset | DatasetV2 | DatasetV2WithFullObject): string {
  return `/admin/datasets/${dataset.id}`
}

/**
 * The DOI minted by udata, or else the one declared by the harvest source.
 */
export function getDatasetDoi(dataset: DatasetV2WithFullObject): string | null {
  return dataset.doi ?? dataset.harvest?.doi ?? null
}

/**
 * A DOI has to keep resolving to a public page: udata refuses to delete such a dataset or to make
 * it private (`Dataset.clean`). Its `permissions` only say who may act, not what the state allows.
 * A DOI declared by the harvest source does not lock the dataset: only the one udata minted does.
 */
export function isDatasetLockedByDoi(dataset: DatasetV2 | DatasetV2WithFullObject): boolean {
  return !!dataset.doi
}

/**
 * Why this dataset cannot receive a DOI, or `null` when it can.
 *
 * Mirrors the conditions `create_doi` enforces in udata.
 */
export function useDoiBlockedReason() {
  const { t } = useTranslation()

  return (dataset: DatasetV2WithFullObject): string | null => {
    if (!dataset.organization) return t('Seul un jeu de données publié par une organisation peut recevoir un DOI.')
    if (dataset.private || dataset.deleted || dataset.archived) return t('Seul un jeu de données public peut recevoir un DOI.')
    return null
  }
}

export function datasetToForm(dataset: DatasetV2WithFullObject): DatasetForm {
  return {
    owned: dataset.organization ? { organization: dataset.organization, owner: null } : { owner: dataset.owner, organization: null },
    title: dataset.title,
    description: dataset.description,
    description_short: dataset.description_short,
    acronym: dataset.acronym,
    tags: dataset.tags?.map(text => ({ text })) || [],
    ...accessTypeToForm(dataset),
    license: dataset.license || null,
    contact_points: dataset.contact_points ?? [],
    frequency: dataset.frequency || null,
    temporal_coverage: dataset.temporal_coverage ? { start: dataset.temporal_coverage.start, end: dataset.temporal_coverage.end } : { start: null, end: null }, // TODO fix this type, the API returns an object not a string
    spatial_zones: dataset.spatial?.zones || [],
    spatial_granularity: dataset.spatial?.granularity || null,
    private: dataset.private,
    featured: dataset.featured,
  }
}

export function datasetToApi(form: DatasetForm, overrides: { deleted?: null, private?: boolean, archived?: string | null, extras?: Record<string, unknown> } = {}): NewDatasetForApi {
  const contactPoints = form.contact_points?.filter(cp => cp !== null && 'id' in cp).map(cp => cp.id) ?? []

  return {
    organization: form.owned?.organization?.id,
    owner: form.owned?.owner?.id,
    title: form.title,
    private: overrides.private,
    archived: overrides.archived,
    deleted: overrides.deleted,
    description: form.description,
    description_short: form.description_short,
    acronym: form.acronym,
    tags: form.tags.map(t => t.text),
    license: form.license?.id || null, // `null` removes the license, udata refuses `''`
    ...accessTypeToApi(form),
    contact_points: form.contact_points ? (contactPoints.length ? contactPoints : null) : undefined, // The udata API doesn't delete the last contact point if sending an empty array, we need to send `null` to remove all contact points (see :RemoveAllContactPoints in udata)
    frequency: form.frequency?.id || '',
    extras: overrides.extras,
    temporal_coverage: form.temporal_coverage.start
      ? {
          start: new Date(form.temporal_coverage.start).toISOString(),
          end: form.temporal_coverage.end ? new Date(form.temporal_coverage.end).toISOString() : null,
        }
      // `null` removes the coverage. udata refuses one without start: an end date alone is
      // left out, to keep the stored coverage rather than remove it.
      : form.temporal_coverage.end ? undefined : null,
    spatial: (form.spatial_granularity || form.spatial_zones)
      ? {
          zones: form.spatial_zones.length ? form.spatial_zones.map(z => z.id) : Array.isArray(form.spatial_zones) ? null : undefined,
          // `other` is what udata stores for no granularity, it refuses `null`.
          granularity: form.spatial_granularity ? form.spatial_granularity.id : 'other',
        }
      : undefined,
  }
}

export function resourceToForm(resource: Resource | CommunityResource, schemas: Array<RegisteredSchema>): ResourceForm | CommunityResourceForm {
  const registeredSchema = schemas.find(schema => schema.name === resource.schema?.name) || null

  let baseForm = {
    title: resource.title,
    type: resource.type,
    description: resource.description || '',
    schema: registeredSchema,
    schema_url: (registeredSchema || !resource.schema || !resource.schema.url) ? null : resource.schema.url,

    checksum_type: resource.checksum?.type || null,
    checksum_value: resource.checksum?.value || null,

    resource,
  } as ResourceForm

  if (resource.filetype === 'remote') {
    baseForm = {
      ...baseForm,
      filetype: 'remote',
      url: resource.url,
      format: resource.format,
      mime: resource.mime ? { text: resource.mime } : null,
    }
  }
  else if (resource.filetype === 'file') {
    baseForm = {
      ...baseForm,
      filetype: 'file',
      file: null,
    }
  }
  else {
    throwOnNever(resource.filetype, `Unknown resource.filetype ${resource.filetype}`)
  }

  if ('dataset' in resource) {
    // This is a community resource
    return {
      ...baseForm,
      dataset: resource.dataset,
      owned: resource.organization ? { organization: resource.organization, owner: null } : { owner: resource.owner, organization: null },
    } satisfies CommunityResourceForm
  }
  else {
    return baseForm
  }
}

export function resourceToApi(form: ResourceForm | CommunityResourceForm): NewResourceForApi | NewCommunityResourceForApi {
  let schema = null as Schema | null
  if (form.schema) {
    if ('version' in form.schema && typeof form.schema.version === 'string') {
      schema = {
        name: form.schema.name ?? null,
        url: form.schema.url ?? null,
        version: form.schema.version,
      }
    }
    else if ('versions' in form.schema && Array.isArray(form.schema.versions) && form.schema.versions.length > 0) {
      const latestVersion = form.schema.versions[form.schema.versions.length - 1]
      schema = { name: form.schema.name, url: latestVersion.schema_url, version: latestVersion.version_name }
    }
  }
  else if (form.schema_url) {
    schema = { name: null, url: form.schema_url, version: null }
  }

  let resource = {
    filetype: form.filetype,
    title: form.title,
    type: form.type,
    description: form.description,

    schema,
  } as NewResourceForApi

  if (form.checksum_type && form.checksum_value) {
    resource.checksum = {
      type: form.checksum_type,
      value: form.checksum_value,
    }
  }
  else {
    resource.checksum = null
  }

  if (!form.filetype) {
    throw new Error('Cannot convert to API a ResourceForm without filetype information')
  }
  else if (form.filetype === 'remote') {
    if (!form.format) throw new Error('`format` is required for remote Resource')

    resource = {
      ...resource,
      url: form.url,
      format: form.format,
      mime: form.mime?.text || '',
    }
  }
  else if (form.filetype === 'file') {
    // Do nothing
  }
  else {
    throwOnNever(form, 'Unknown file type')
  }

  if ('dataset' in form) {
    if (!form.owned) throw new Error('`owned` is required for CommunityResource')

    return {
      ...resource,
      dataset: form.dataset,
      ...form.owned.organization ? { organization: form.owned.organization, owner: null } : { owner: form.owned.owner, organization: null },
    } satisfies NewCommunityResourceForApi
  }

  return resource
}

export async function sendFile(url: string, resourceForm: ResourceForm | CommunityResourceForm, fileInfo: FileInfo): Promise<Resource | CommunityResource> {
  const { $fileApi } = useNuxtApp()
  const { t } = useTranslation()
  const config = useRuntimeConfig()

  if (resourceForm.filetype !== 'file') {
    throw new Error('`sendFile` needs to be called only with local files')
  }

  // We force the caller to check the existance of `resourceForm.file` before calling us (and let TypeScript ensure this)
  // but we can still check if the two objects are equals.
  if (resourceForm.file !== fileInfo) {
    throw new Error('`sendFile` was called with a `fileInfo` not belonging to this `resourceForm`')
  }

  // The request creating the resource carries its metadata, so that it is saved
  // whole or not at all. A chunked upload sends them with the request assembling the parts.
  const metadata = JSON.stringify(resourceToApi(resourceForm))

  // We do not check currently if the file is already loading if the user
  // called the function multiple times. But it shouldn't happen?
  fileInfo.state = { status: 'loading', percentage_between_0_and_1: 0 }

  const uuid = uuidv4()
  const formData = new FormData()
  formData.set('uuid', uuid)
  formData.set('filename', fileInfo.raw.name)
  formData.set('file', fileInfo.raw)
  formData.set('metadata', metadata)

  const chunkSize = config.public.resourceFileUploadChunk
  try {
    if (fileInfo.raw.size && fileInfo.raw.size > chunkSize) {
      const nbChunks = Math.ceil(fileInfo.raw.size / chunkSize)
      let chunkStart = 0

      for (let i = 0; i < nbChunks; i++) {
        const chunk = fileInfo.raw.slice(chunkStart, chunkStart + chunkSize, fileInfo.raw.type)
        const chunkData = new FormData()
        chunkData.set('uuid', uuid)
        chunkData.set('filename', fileInfo.raw.name)
        chunkData.set('file', chunk)
        chunkData.set('partindex', i.toString())
        chunkData.set('partbyteoffset', chunkStart.toString())
        chunkData.set('totalparts', nbChunks.toString())
        chunkData.set('chunksize', chunk.size.toString())

        await retry(() => {
          return $fileApi<{
            error: string | null
            message: string
            success:
            boolean
          }>(url, {
            method: 'POST',
            body: chunkData,
          })
        }, 3)

        chunkStart += chunkSize
        fileInfo.state = { status: 'loading', percentage_between_0_and_1: chunkStart / fileInfo.raw.size }
      }

      formData.delete('file') // Remove the file, it has already be sent in chunks
      formData.set('totalparts', nbChunks.toString())
    }

    const resource = await $fileApi<Resource>(url, {
      method: 'POST',
      body: formData,
    })

    fileInfo.state = { status: 'uploaded', resource }
    return resource
  }
  catch (e) {
    const notificationMessage = t('Échec du téléchargement du fichier {title}', { title: resourceForm.title })
    const fetchError = e as unknown as FetchError
    // The server answers refused metadata with their errors by field, without a message
    const formError = getApiErrorMessage(fetchError.data) || notificationMessage
    fileInfo.state = { status: 'failed', message: formError }
    throw new Error(notificationMessage, { cause: e })
  }
}

export function getResourcesUrls(
  dataset: Dataset | DatasetV2 | DatasetSuggest | Omit<Dataset, 'resources' | 'community_resources'>,
  resource: Resource | CommunityResource | null,
  isCommunityResource: boolean, // Useful if `resource` is `null`
): { metadataUrl: string, metadataMethod: 'POST' | 'PUT', uploadUrl: string } {
  if (resource) {
    if (isCommunityResource) {
      // Existing community resource
      return {
        metadataUrl: `/api/1/datasets/community_resources/${resource.id}/`,
        metadataMethod: 'PUT',
        uploadUrl: `/api/1/datasets/community_resources/${resource.id}/upload/`,
      }
    }
    else {
      // Existing classic resource
      return {
        metadataUrl: `/api/1/datasets/${dataset.id}/resources/${resource.id}/`,
        metadataMethod: 'PUT',
        uploadUrl: `/api/1/datasets/${dataset.id}/resources/${resource.id}/upload/`,
      }
    }
  }
  else {
    if (isCommunityResource) {
      // New community resource
      return {
        metadataUrl: `/api/1/datasets/community_resources/`,
        metadataMethod: 'POST',
        uploadUrl: `/api/1/datasets/${dataset.id}/upload/community/`,
      }
    }
    else {
      // New classic resource
      return {
        metadataUrl: `/api/1/datasets/${dataset.id}/resources/`,
        metadataMethod: 'POST',
        uploadUrl: `/api/1/datasets/${dataset.id}/upload/`,
      }
    }
  }
}

type CommunityOrResource<T extends ResourceForm | CommunityResourceForm> = T extends CommunityResourceForm
  ? CommunityResource
  : Resource

export async function saveResourceForm<T extends ResourceForm | CommunityResourceForm>(dataset: Dataset | DatasetV2 | DatasetSuggest | Omit<Dataset, 'resources' | 'community_resources'>, resourceForm: T): Promise<CommunityOrResource<T>> {
  const { $api } = useNuxtApp()

  const { metadataUrl, metadataMethod, uploadUrl } = getResourcesUrls(dataset, resourceForm.resource, 'dataset' in resourceForm)

  if (!resourceForm.filetype) {
    throw new Error('Cannot save a resource without filetype')
  }

  // If this is a remote file, it's easy just send all the information to the server.
  if (resourceForm.filetype === 'remote') {
    return await $api<CommunityOrResource<T>>(metadataUrl, {
      method: metadataMethod,
      body: JSON.stringify(resourceToApi(resourceForm)),
    })
  }

  // A new file goes with the metadata, in the upload request.
  if (resourceForm.file && resourceForm.file.state?.status !== 'uploaded') {
    return await sendFile(uploadUrl, resourceForm, resourceForm.file) as CommunityOrResource<T>
  }

  // Otherwise only the metadata change: on the resource being edited, or on the one an
  // earlier save of this form already created with its file.
  const resource = resourceForm.file?.state?.status === 'uploaded' ? resourceForm.file.state.resource : resourceForm.resource
  if (!resource) {
    throw new Error('Cannot create a new local resource without file.')
  }

  const { metadataUrl: resourceUrl } = getResourcesUrls(dataset, resource, 'dataset' in resourceForm)
  return await $api<CommunityOrResource<T>>(resourceUrl, {
    method: 'PUT',
    body: JSON.stringify(resourceToApi(resourceForm)),
  })
}

export async function retry<T>(promise: () => Promise<T>, count: number): Promise<T> {
  try {
    return await promise()
  }
  catch (e) {
    if (count > 0) {
      return await retry(promise, count - 1)
    }
    else {
      throw e
    }
  }
}

export function guessFormat(resourceForm: ResourceForm | CommunityResourceForm, extensions: Array<string>): string | null {
  if (resourceForm.filetype === 'remote') {
    if (resourceForm.format) {
      return resourceForm.format.trim().toLowerCase()
    }
    else {
      return null
    }
  }

  if (resourceForm.resource && resourceForm.resource.format) {
    return resourceForm.resource.format.trim().toLowerCase()
  }

  if (!resourceForm.filetype || !resourceForm.file) return null
  return guessFormatFromRawFile(resourceForm.file.raw, extensions)
}

export function guessFormatFromRawFile(file: File, extensions: Array<string>): string | null {
  const formatFromMime = file.type.includes('/') ? file.type.split('/').pop() || '' : file.type
  if (extensions.includes(formatFromMime)) return formatFromMime

  const formatFromName = file.name.includes('.') ? file.name.split('.').pop() || '' : file.name
  if (extensions.includes(formatFromName)) return formatFromName

  return null
}

export function getFilesize(resourceForm: ResourceForm | CommunityResourceForm): number | null {
  if (resourceForm.filetype === 'file' && resourceForm.file) {
    return resourceForm.file.raw.size
  }

  if (resourceForm.resource) {
    return getResourceFilesize(resourceForm.resource)
  }

  return null
}
