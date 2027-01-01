import type { Dataset } from './datasets'
import type { OrganizationReference } from './organizations'
import type { PageBloc } from './pages'
import type { Reuse } from './reuses'
import type { User } from './users'

export type PostAncestor = Pick<Post, 'id' | 'name' | 'page'>

// Not `Owned`: only an organization page has a producer, its organization (nobody once the
// organization is purged). A site post (news or page) belongs to the platform.
export type Post = {
  ancestors: Array<PostAncestor>
  body_type: 'markdown' | 'html' | 'blocs'
  blocs: Array<PageBloc>
  content: string
  created_at: string
  credit_to: string
  credit_url: string
  datasets: Array<Pick<Dataset, 'acronym' | 'id' | 'page' | 'title' | 'uri'>>
  headline: string
  id: string
  image: string | null
  is_site: boolean
  kind: 'news' | 'page'
  last_modified: string
  name: string
  organization: OrganizationReference | null
  owner: User | null
  // Null for the page of an organization deleted but not purged yet, which only sysadmins read:
  // the screens that can show one check it, typing it nullable would burden every site post.
  page: string
  parent: PostAncestor | null
  permissions: { edit: boolean, delete: boolean }
  published: string | null
  reuses: Array<Pick<Reuse, 'id' | 'image' | 'image_thumbnail' | 'page' | 'title' | 'uri'>>
  sidemenu: boolean
  slug: string
  tags: Array<string>
  url: string
}
