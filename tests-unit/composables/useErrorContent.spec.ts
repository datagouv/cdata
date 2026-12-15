import { expect, it } from 'vitest'
import { useErrorContent } from '~/components/Errors/useErrorContent'

it('shows access denied without offering to log in on a 403', () => {
  const content = useErrorContent(403)

  expect(content.value.title).toBe('Accès interdit')
  expect(content.value.actions).toEqual(['home'])
})
