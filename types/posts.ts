import type { Post, PostAncestor } from '@datagouv/components-next'

export type { Post, PostAncestor }

export type NewPostForApi = Omit<Post, 'id' | 'last_modified' | 'created_at' | 'datasets' | 'reuses' | 'page' | 'url' | 'ancestors' | 'is_site' | 'owner' | 'permissions'>

export type PostForm = Omit<NewPostForApi, 'image' | 'tags' | 'datasets' | 'reuses'> & {
  image: string | File | null
  tags: Array<{ text: string }>
}

// An organization page only has these settings: its content is edited on the page itself, its
// address is derived from its title at creation.
export type OrganizationPageForm = Pick<Post, 'name' | 'headline'> & {
  image: string | File | null
}
