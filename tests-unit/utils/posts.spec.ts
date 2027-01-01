import { describe, expect, it } from 'vitest'
import type { Post } from '~/types/posts'
import { postToApi, postToForm } from '~/utils/posts'

const post: Post = {
  id: '6630b0c1d2e3f4a5b6c7d8e9',
  name: 'Bilan',
  slug: 'bilan',
  ancestors: [],
  blocs: [],
  body_type: 'markdown',
  content: 'Contenu',
  created_at: '2026-01-01T00:00:00Z',
  credit_to: '',
  credit_url: '',
  datasets: [],
  headline: '',
  image: null,
  is_site: true,
  kind: 'news',
  last_modified: '2026-01-01T00:00:00Z',
  organization: null,
  owner: {
    id: '5a5b5c5d5e5f5a5b5c5d5e5f',
    first_name: 'Ada',
    last_name: 'Lovelace',
    slug: 'ada-lovelace',
    page: 'https://www.data.gouv.fr/users/ada-lovelace',
    uri: 'https://www.data.gouv.fr/api/1/users/ada-lovelace/',
    avatar: '',
    avatar_thumbnail: '',
    about: '',
    organizations: [],
    last_login_at: null,
    password_rotation_demanded: null,
    password_rotation_performed: null,
    has_password: null,
    has_two_factor: null,
    proconnect: null,
    can_switch_to_proconnect_only: null,
    since: null,
    metrics: { datasets: 0, dataservices: 0, reuses: 0, followers: 0, following: 0 },
  },
  page: 'https://www.data.gouv.fr/posts/bilan',
  parent: null,
  permissions: { edit: true, delete: true },
  published: null,
  reuses: [],
  sidemenu: false,
  tags: ['open-data'],
  url: 'https://www.data.gouv.fr/api/1/posts/bilan/',
}

describe('postToApi', () => {
  it('does not send back the owner of the edited post', () => {
    const payload = postToApi(postToForm(post))

    expect(payload).not.toHaveProperty('owner')
    expect(payload).toMatchObject({ name: 'Bilan', content: 'Contenu', tags: ['open-data'] })
  })
})
