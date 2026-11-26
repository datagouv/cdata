import { expect, test } from './base'
import { gotoHydrated } from './helpers'

test.beforeEach(async ({ page }) => {
  await gotoHydrated(page, '/design/buttons')
})

// A disabled or loading button only gets `aria-disabled`, so nothing native blocks it:
// the component has to block the click, Enter and the implicit form submission itself.
test('a loading submit button stays focusable and blocks the form submission', async ({ page }) => {
  const section = page.locator('#chargement')
  const field = section.getByRole('textbox', { name: 'Champ de test' })
  const save = section.getByRole('button', { name: 'Enregistrer' })
  const submitCount = section.getByTestId('submit-count')

  await expect(save).toHaveAttribute('aria-busy', 'true')
  await expect(save).toBeDisabled()
  await save.focus()
  await expect(save).toBeFocused()

  await field.fill('Valeur')
  await field.press('Enter')
  await expect(submitCount).toHaveText('Soumissions : 0')

  // Without `force`, Playwright waits for the button to be enabled and the guard is never hit
  await save.click({ force: true })
  await expect(submitCount).toHaveText('Soumissions : 0')

  await section.getByRole('button', { name: 'Arrêter le chargement' }).click()
  await expect(save).not.toHaveAttribute('aria-busy')
  await save.click()
  await expect(submitCount).toHaveText('Soumissions : 1')
  await field.press('Enter')
  await expect(submitCount).toHaveText('Soumissions : 2')
})
