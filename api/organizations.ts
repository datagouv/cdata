import type { Organization } from '@datagouv/components-next'
import type { Assignment } from '~/types/types'

export async function updateDatasetAssignments(
  orgId: string,
  userId: string,
  subjects: Array<Assignment['subject']>,
  selected: Set<string>,
) {
  // The PUT replaces all assignments, but the selector only edits datasets.
  return useNuxtApp().$api(`/api/1/organizations/${orgId}/member/${userId}/assignments/`, {
    method: 'PUT',
    body: [
      ...subjects.filter(s => s.class !== 'Dataset').map(({ class: kind, id }) => ({ class: kind, id })),
      ...[...selected].map(id => ({ class: 'Dataset', id })),
    ],
  })
}

type UploadLogoResponse = {
  image: string
  success: boolean
}

export async function uploadLogo(oid: string, file: File) {
  const api = useNuxtApp().$fileApi
  const formData = new FormData()
  formData.append('file', file)
  const resp = await api<UploadLogoResponse>(`api/1/organizations/${oid}/logo/`, {
    method: 'POST',
    body: formData,
  })
  return resp
}

export async function updateOrganization(organization: MaybeRefOrGetter<Organization>) {
  const api = useNuxtApp().$api
  const organizationValue = toValue(organization)
  const resp = await api<Organization>(`api/1/organizations/${organizationValue.id}/`, {
    method: 'PUT',
    body: {
      ...organizationValue,
      business_number_id: cleanSiret(organizationValue.business_number_id),
    },
  })
  return resp
}

export async function uploadOrganizationBanner(oid: string, file: File) {
  const api = useNuxtApp().$fileApi
  const formData = new FormData()
  formData.append('file', file)
  const resp = await api(`api/1/organizations/${oid}/banner/`, {
    method: 'POST',
    body: formData,
  })
  return resp
}

export async function deleteOrganizationBanner(oid: string) {
  const api = useNuxtApp().$api
  const resp = await api(`api/1/organizations/${oid}/banner/`, {
    method: 'DELETE',
  })
  return resp
}
