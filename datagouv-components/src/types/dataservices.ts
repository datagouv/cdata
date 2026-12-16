import type { Harvest } from './harvest'
import type { Owned, OwnedWithId } from './owned'
import type { ContactPoint } from './contact_point'
import type { WithAccessType } from './access_types'
import type { DatasetReference } from './datasets'
import type { Theme } from './themes'

export type DataserviceReference = {
  class: 'Dataservice'
  id: string
  title: string
  self_api_url: string
  self_web_url: string
}

export type BaseDataservice = Owned & WithAccessType & {
  acronym: string
  availability: number | null
  base_api_url: string | null
  datasets: Array<DatasetReference>
  description: string
  machine_documentation_url: string | null
  technical_documentation_url: string | null
  business_documentation_url: string | null
  license: string | null
  themes?: Array<Theme>
  private: boolean
  rate_limiting: string
  rate_limiting_url: string | null
  title: DataserviceReference['title']
  contact_points: Array<ContactPoint>
}

export type NewDataservice = Omit<BaseDataservice, keyof OwnedWithId> & OwnedWithId

export type DataserviceQuality = {
  has_description: boolean
  has_machine_documentation: boolean
  has_technical_documentation: boolean
  has_business_documentation: boolean
  has_contact_point: boolean
  has_base_api_url: boolean
  availability_documented: boolean
  rate_limiting_documented: boolean
  access_conditions_clear: boolean
  score: number
}

export type Dataservice = Owned & WithAccessType & {
  acronym: string
  archived_at: string | null
  availability: number | null
  base_api_url: string | null
  contact_points: Array<ContactPoint>
  created_at: string
  datasets: {
    href: string
    rel: 'subsection'
    total: number
    type: 'GET'
  }
  deleted_at: string | null
  description: string
  featured: boolean
  machine_documentation_url: string | null
  technical_documentation_url: string | null
  business_documentation_url: string | null
  extras: Record<string, unknown>
  format: string
  harvest: Harvest
  id: DataserviceReference['id']
  license: string | null
  metadata_modified_at: string
  metrics: {
    discussions: number
    discussions_open: number
    followers: number
    reuses: number
    views: number
  }
  permissions: { edit: boolean, delete: boolean }
  private: boolean
  rate_limiting: string
  rate_limiting_url: string | null
  self_api_url: DataserviceReference['self_api_url']
  self_web_url: DataserviceReference['self_web_url']
  slug: string
  tags: Array<string>
  themes?: Array<Theme>
  title: string
  quality?: DataserviceQuality
}
