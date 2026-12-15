import { expect, it } from 'vitest'
import { useErrorContent } from '~/components/Errors/useErrorContent'

it('offers login first and a link home on a 401', () => {
  const content = useErrorContent(401)

  expect(content.value.title).toBe('Connexion requise')
  expect(content.value.actions).toEqual(['login', 'home'])
})

it('shows access denied without offering to log in on a 403', () => {
  const content = useErrorContent(403)

  expect(content.value.title).toBe('Accès interdit')
  expect(content.value.actions).toEqual(['home'])
})
