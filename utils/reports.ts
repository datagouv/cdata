import type { Dataservice, DatasetV2, DatasetV2WithFullObject, Organization, Post, Report, ReportReason, ReportSubject, Reuse, User } from '@datagouv/components-next'
import type { ObjectType } from '~/types/delete'
import type { Thread } from '~/types/discussions'
import { isDatasetLockedByDoi } from '~/utils/datasets'

// The object a report is about, as loaded by the pages that act on it
export type ReportedObject = DatasetV2 | DatasetV2WithFullObject | Dataservice | Reuse | Organization | Post | Thread | User

// The objects that have a page of their own: a discussion is shown on the page of its subject
export type ReportedObjectWithClass = { class: 'Dataset', value: DatasetV2 | DatasetV2WithFullObject }
  | { class: 'Reuse', value: Reuse }
  | { class: 'Dataservice', value: Dataservice }
  | { class: 'Organization', value: Organization }
  | { class: 'User', value: User }
  | { class: 'Post', value: Post }

// The reasons are loaded apart from the reports: until then, the raw value stands in for the label
export function getReportReasonLabel(report: Report, reasons: Array<ReportReason> | null | undefined): string {
  return reasons?.find(reason => reason.value === report.reason)?.label || report.reason
}

// Only a dataset carries a DOI
export function isLockedByDoi(subject: ReportedObject | null | undefined): boolean {
  return !!subject && 'doi' in subject && isDatasetLockedByDoi(subject)
}

// Whether the state of an object that can be hidden prevents hiding it now
export function isHideBlocked(subject: ReportedObject | null | undefined): boolean {
  // A post is hidden by unpublishing it. The page of a deleted organization has no address and
  // stays as it is until the organization is purged: udata refuses to unpublish it.
  if (subject && 'published' in subject) return !subject.published || !subject.page
  return (!!subject && 'private' in subject && subject.private) || isLockedByDoi(subject)
}

export function getReportSubjectTitle(subject: ReportedObject | null | undefined): string | undefined {
  if (!subject) return undefined
  if ('title' in subject) return subject.title
  if ('name' in subject) return subject.name
  if ('first_name' in subject) return `${subject.first_name} ${subject.last_name}`.trim() || subject.slug
  return undefined
}

// Only the objects with a draft state can be hidden: an organization or a user cannot. A post
// goes back to draft by being unpublished.
export function getSwitchToPrivateMethodAndUrl(subject: ReportSubject): { method: 'PUT' | 'PATCH' | 'DELETE', url: string, body?: { private: true } } | null {
  return {
    Dataset: { method: 'PUT' as const, url: `/api/1/datasets/${subject.id}/`, body: { private: true as const } },
    Dataservice: { method: 'PATCH' as const, url: `/api/1/dataservices/${subject.id}/`, body: { private: true as const } },
    Reuse: { method: 'PUT' as const, url: `/api/1/reuses/${subject.id}/`, body: { private: true as const } },
    Post: { method: 'DELETE' as const, url: `/api/1/posts/${subject.id}/publish/` },
    Organization: null,
    Discussion: null,
    User: null,
  }[subject.class]
}

// `embedId` is a comment of the discussion (`Report.subject_embed_id`)
export function getDeleteUrl(subject: ReportSubject, embedId: string | null = null): string {
  if (subject.class === 'Discussion' && embedId) {
    return `/api/1/discussions/${subject.id}/comments/${embedId}/`
  }

  return {
    Dataset: `/api/1/datasets/${subject.id}/`,
    Dataservice: `/api/1/dataservices/${subject.id}/`,
    Reuse: `/api/1/reuses/${subject.id}/`,
    Organization: `/api/1/organizations/${subject.id}/`,
    Post: `/api/1/posts/${subject.id}/`,
    Discussion: `/api/1/discussions/${subject.id}/`,
    User: `/api/1/users/${subject.id}/`,
  }[subject.class]
}

export function getObjectType(subjectClass: ReportSubject['class']): ObjectType {
  return ({
    Dataset: 'dataset',
    Dataservice: 'dataservice',
    Reuse: 'reuse',
    Organization: 'organization',
    Post: 'post',
    Discussion: 'discussion',
    User: 'user',
  } as const)[subjectClass]
}
