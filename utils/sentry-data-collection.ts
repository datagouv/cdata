import type { DataCollection } from '@sentry/core'

const WITHOUT_SENSITIVE_KEYS = { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] }

/**
 * What Sentry may attach to events, the same on the client and the server.
 *
 * Without this option, Sentry 11 sends cookies (the udata session included), request and
 * response bodies and user info. This keeps the Sentry 10 default: none of them, and headers
 * and query parameters without the sensitive ones.
 * https://github.com/getsentry/sentry-javascript/blob/develop/MIGRATION.md
 */
export const sentryDataCollection: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: WITHOUT_SENSITIVE_KEYS,
    response: WITHOUT_SENSITIVE_KEYS,
  },
  httpBodies: [],
  urlQueryParams: WITHOUT_SENSITIVE_KEYS,
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
}
