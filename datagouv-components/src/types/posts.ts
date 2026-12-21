import type { Dataset } from './datasets'
import type { Owned } from './owned'
import type { PageBloc } from './pages'
import type { Reuse } from './reuses'

export type PostAncestor = Pick<Post, 'id' | 'name' | 'page'>

// A site post (news or page) belongs to a user, an organization page to its organization (to
// nobody once the organization is purged).
export type Post = Owned & {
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
