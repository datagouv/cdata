import { test, expect } from '../base'
import { ASSISTANT_CHAT_PATH, assistantChatStream, createChartOutput, createChartStream, errorStream, routeAssistantModels, routeAssistantRefusal, routeAssistantStream, textAnswerStream } from '../assistantApi'
import type { AssistantChatBody, AssistantUsage } from '../assistantApi'
import { allowClipboard } from '../helpers'
import { lastReply, RESOURCE_ID, sendAssistantMessage, setupChart } from './fixtures'

const X_COLUMN = 'nom_region'
const Y_COLUMN = 'Nombre de logements'

/** The scripted chart, on columns of the fixture profile: regions by max number of dwellings, top 5. */
function scriptedCreateStream(body: AssistantChatBody, usage?: AssistantUsage) {
  const output = createChartOutput(body.resource_id ?? RESOURCE_ID)
  output.visualization.title = 'Logements par région'
  output.visualization.content.x_axis = { ...output.visualization.content.x_axis, column_x: X_COLUMN }
  output.visualization.content.series = [{ ...output.visualization.content.series[0]!, column_y: Y_COLUMN, aggregate_y: 'max' }]
  return createChartStream(output.visualization.content.series[0]!.resource_id, output, usage)
}

test('the assistant creates a chart then updates it without refetching the data', async ({ page }) => {
  const dataRequests: Array<string> = []
  page.on('request', (request) => {
    if (/\/api\/resources\/[^/]+\/data\//.test(request.url())) dataRequests.push(request.url())
  })
  // First user turn creates the chart, later turns update its unit.
  await routeAssistantStream(page, body => assistantChatStream(body, scriptedCreateStream))
  await setupChart(page)

  // First turn: create_chart fills the form and the preview fetches the data.
  await page.getByRole('tab', { name: 'Assistant' }).click()
  const dataBeforeCreate = dataRequests.length
  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  const reasoning = lastReply(page).getByRole('button', { name: 'Raisonnement' })
  await expect(reasoning).toHaveAttribute('aria-expanded', 'false')
  await reasoning.click()
  await expect(lastReply(page)).toContainText('J’ai compris votre demande ainsi : Les 5 départements ayant le plus de premières doses cumulées.')
  await expect(lastReply(page)).toContainText('J’ai choisi un histogramme pour rendre ces résultats plus faciles à comparer.')
  await expect(lastReply(page).getByRole('button', { name: 'Outils utilisés · 1' })).toBeVisible()

  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await expect(page.getByLabel('Titre')).toHaveValue('Logements par région')
  await expect(page.getByPlaceholder('Rechercher une colonne à afficher...')).toHaveValue(X_COLUMN)
  await expect(page.getByPlaceholder('Rechercher une colonne Y...')).toHaveValue(Y_COLUMN)
  await expect(page.getByLabel('Calcul')).toHaveValue('max')
  await expect(page.getByRole('radio', { name: 'Histogramme' })).toBeChecked()
  await expect(page.getByLabel('Nombre de valeurs')).toHaveValue('5')
  await expect(page.getByTestId('x-axis-sort').locator('.input')).toContainText(`${Y_COLUMN} - Descendant`)
  // Named by its label and by the selected sort.
  await expect(page.getByRole('button', { name: new RegExp(`^Trier par\\s+${Y_COLUMN} - Descendant`) })).toBeVisible()
  await expect(page.getByTestId('chart-preview-block').locator('canvas').first()).toBeVisible()
  await expect.poll(() => dataRequests.length).toBeGreaterThan(dataBeforeCreate)

  // Second turn: update_chart only sets the unit, the data is not fetched again.
  // Let the preview settle before counting the data requests.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1000)
  const dataBeforeUpdate = dataRequests.length
  await expect(page.getByLabel('Unité', { exact: true })).toHaveValue('')
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Ajoute l’unité « doses »')
  await expect(lastReply(page)).toContainText('Unité ajoutée.')
  await lastReply(page).getByRole('button', { name: 'Raisonnement' }).click()
  await expect(lastReply(page)).toContainText('J’ai appliqué les modifications demandées au graphique existant sans recalculer ses données.')

  await page.getByRole('tab', { name: 'Édition manuelle' }).click()
  await expect(page.getByLabel('Unité', { exact: true })).toHaveValue('doses')
  await expect(page.getByLabel('Titre')).toHaveValue('Logements par région')
  await expect(page.getByLabel('Nombre de valeurs')).toHaveValue('5')
  await page.waitForTimeout(500)
  expect(dataRequests.slice(dataBeforeUpdate)).toEqual([])
})

test('opening the reasoning of an answer in a scrolled conversation keeps it where it was clicked', async ({ page }) => {
  await routeAssistantStream(page, body => assistantChatStream(body, scriptedCreateStream))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  // A second turn makes the conversation taller than its box: the log scrolls.
  await sendAssistantMessage(page, 'Ajoute l’unité « doses »')
  await expect(lastReply(page)).toContainText('Unité ajoutée.')
  const conversation = page.getByRole('log')
  expect(await conversation.evaluate(log => log.scrollTop)).toBeGreaterThan(0)

  const reasoning = lastReply(page).getByRole('button', { name: 'Raisonnement' })
  // The copy button under the answer pushes it above the top of the log: brought into view as the click would, before measuring.
  await reasoning.scrollIntoViewIfNeeded()
  const before = (await reasoning.boundingBox())!.y
  await reasoning.click()
  await expect(reasoning).toHaveAttribute('aria-expanded', 'true')
  await conversation.evaluate(log => Promise.all(log.getAnimations({ subtree: true }).map(animation => animation.finished)))

  expect((await reasoning.boundingBox())!.y).toBe(before)
})

test('the assistant shows its progress while it answers, then its reasoning', async ({ page }) => {
  let release!: () => void
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await routeAssistantStream(page, body => assistantChatStream(body, scriptedCreateStream))
  // Registered last, so it runs first: holds the answer until the timeline is checked.
  await page.route(url => url.pathname === ASSISTANT_CHAT_PATH, async (route) => {
    if (route.request().method() === 'POST') await released
    await route.fallback()
  })
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements par région, top 5')

  const timeline = page.getByTestId('assistant-timeline')
  await expect(timeline).toHaveAttribute('role', 'status')
  await expect(timeline).toContainText('Planification de la réponse…')

  release()
  await expect(lastReply(page)).toContainText('Graphique créé.')
  await expect(timeline).toHaveCount(0)
  await expect(lastReply(page).getByRole('button', { name: 'Raisonnement' })).toBeVisible()
})

test('the copy button under an answer copies it as shown, in text and in HTML', async ({ page }) => {
  await routeAssistantStream(page, textAnswerStream('Les **5 régions** les plus dotées :\n\n- Île-de-France\n- Occitanie'))
  await setupChart(page)
  await allowClipboard(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Quelles régions ont le plus de logements ?')
  await expect(lastReply(page)).toContainText('Occitanie')

  await lastReply(page).getByRole('button', { name: 'Copier la réponse' }).click()

  await expect(lastReply(page).getByRole('button', { name: 'Réponse copiée' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Les 5 régions les plus dotées :\n\nÎle-de-France\nOccitanie')
  const html = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return (await item!.getType('text/html')).text()
  })
  expect(html).toContain('<strong>5 régions</strong>')
})

test('a question shows when it was sent and copies its text', async ({ page }) => {
  await routeAssistantStream(page, textAnswerStream('Il y a 13 régions.'))
  await setupChart(page)
  await allowClipboard(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Combien de régions ?')
  await expect(lastReply(page)).toContainText('Il y a 13 régions.')

  const question = page.getByTestId('assistant-panel').locator('article[data-message-role="user"]')
  await question.hover()
  await expect(question.locator('time')).toHaveText(/^\d{2}:\d{2}$/)
  await question.getByRole('button', { name: 'Copier la question' }).click()

  await expect(question.getByRole('button', { name: 'Question copiée' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Combien de régions ?')
})

test('the actions of a question show on hover or keyboard focus only', async ({ page }) => {
  await routeAssistantStream(page, textAnswerStream('Il y a 13 régions.'))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Combien de régions ?')
  await expect(lastReply(page)).toContainText('Il y a 13 régions.')

  const question = page.getByTestId('assistant-panel').locator('article[data-message-role="user"]')
  const actions = question.locator('time').locator('..')
  await page.mouse.move(0, 0)
  await expect(actions).toHaveCSS('opacity', '0')
  await question.hover()
  await expect(actions).toHaveCSS('opacity', '1')
  await page.mouse.move(0, 0)
  await expect(actions).toHaveCSS('opacity', '0')
  await question.getByRole('button', { name: 'Copier la question' }).focus()
  await expect(actions).toHaveCSS('opacity', '1')
})

test('editing the last question replaces its exchange', async ({ page }) => {
  await routeAssistantStream(page, body => textAnswerStream(`Réponse à « ${body.messages?.at(-1)?.parts?.[0]?.text} »`))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  const first = await sendAssistantMessage(page, 'Logements par région')
  await expect(lastReply(page)).toContainText('Réponse à « Logements par région »')
  const originalId = (first.postDataJSON() as AssistantChatBody).messages?.at(-1)?.id

  const question = page.getByTestId('assistant-panel').locator('article[data-message-role="user"]')
  await question.hover()
  await question.getByRole('button', { name: 'Modifier la question' }).click()
  await expect(page.getByTestId('assistant-edit-banner')).toContainText('Modification de la question')
  await expect(page.getByTestId('assistant-edit-banner')).toContainText('La visualisation actuelle est conservée.')
  await expect(page.getByLabel('Votre demande')).toHaveValue('Logements par région')
  const edited = await sendAssistantMessage(page, 'Logements par département')

  expect(edited.postDataJSON()).toMatchObject({ trigger: 'submit-message', messageId: originalId, messages: [{ id: originalId, parts: [{ text: 'Logements par département' }] }] })
  await expect(lastReply(page)).toContainText('Réponse à « Logements par département »')
  await expect(question).toHaveCount(1)
  await expect(question).toContainText('Logements par département')
  await expect(page.getByTestId('assistant-panel')).not.toContainText('Logements par région')
  await expect(page.getByTestId('assistant-edit-banner')).toBeHidden()
})

test('the assistant answers with the chosen model, in a new conversation', async ({ page }) => {
  await routeAssistantModels(page)
  await routeAssistantStream(page, body => assistantChatStream(body, scriptedCreateStream))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  const first = await sendAssistantMessage(page, 'Logements par région, top 5')
  expect(first.postDataJSON()).toMatchObject({ model: null })
  await expect(lastReply(page)).toContainText('Graphique créé.')

  const selector = page.getByRole('button', { name: /Modèle de l’assistant/ })
  await expect(selector).toContainText('GPT-OSS-120B')
  await selector.click()
  await page.getByRole('option', { name: 'Mistral Medium 3.5' }).click()
  const dialog = page.getByRole('dialog', { name: 'Changer de modèle ?' })
  await expect(dialog).toContainText('nouvelle conversation')
  await dialog.getByRole('button', { name: 'Annuler' }).click()
  await expect(dialog).toBeHidden()
  await expect(selector).toContainText('GPT-OSS-120B')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  await expect(selector).toBeFocused()

  await selector.click()
  await page.getByRole('option', { name: 'Mistral Medium 3.5' }).click()
  await dialog.getByRole('button', { name: 'Changer de modèle' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('assistant-empty-state')).toBeVisible()
  await expect(selector).toContainText('Mistral Medium 3.5')
  await expect(selector).toBeFocused()

  const second = await sendAssistantMessage(page, 'Logements par région, top 5')
  expect(second.postDataJSON()).toMatchObject({ model: 'mistral-medium-3-5' })
  expect(second.postDataJSON().id).not.toBe(first.postDataJSON().id)
})

test('the assistant tells how many tokens the conversation used', async ({ page }) => {
  // Under 1 000: no thousands separator (a narrow no-break space in French) in the expected numbers.
  const usage = { inputTokens: 812, outputTokens: 96 }
  await routeAssistantModels(page)
  await routeAssistantStream(page, body => assistantChatStream(body, body => scriptedCreateStream(body, usage)))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await expect(page.getByLabel('Votre demande')).toBeVisible()
  await expect(page.getByTestId('assistant-token-usage')).toHaveCount(0)

  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')

  await page.getByRole('button', { name: '908 tokens utilisés par cette conversation' }).click()
  // The panel is teleported out of the usage button, into #tooltips.
  const panel = page.locator('#tooltips')
  await expect(panel.getByText('Tokens utilisés par cette conversation', { exact: true })).toBeVisible()
  await expect(panel.getByText('Entrée', { exact: true }).locator('..')).toHaveText(/Entrée\s*812/)
  await expect(panel.getByText('Réponse', { exact: true }).locator('..')).toHaveText(/Réponse\s*96/)
  await expect(panel.getByText('Total', { exact: true }).locator('..')).toHaveText(/Total\s*908/)
})

test('the token panel stays inside a phone screen', async ({ page }) => {
  await routeAssistantModels(page)
  await routeAssistantStream(page, body => assistantChatStream(body, body => scriptedCreateStream(body, { inputTokens: 812, outputTokens: 96 })))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')
  // Narrowed once the chart is set up: setupChart drives the wide layout.
  await page.setViewportSize({ width: 390, height: 844 })

  await page.getByRole('button', { name: '908 tokens utilisés par cette conversation' }).click()
  const total = page.locator('#tooltips').getByText('Total', { exact: true }).locator('..')
  await expect(total).toBeVisible()
  const box = (await total.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('the token panel opened while the assistant answers stays open with the new count', async ({ page }) => {
  const usages = [{ inputTokens: 812, outputTokens: 96 }, { inputTokens: 500, outputTokens: 100 }]
  await routeAssistantModels(page)
  await routeAssistantStream(page, body => scriptedCreateStream(body, usages.shift()))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')

  // Registered last, so it runs first: the next answer waits until the panel is open.
  let release!: () => void
  const answerReleased = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(url => url.pathname === ASSISTANT_CHAT_PATH, async (route) => {
    if (route.request().method() === 'POST') await answerReleased
    await route.fallback()
  })
  await page.getByLabel('Votre demande').fill('Ajoute une unité')
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await page.getByRole('button', { name: 'Nombre de tokens disponible à la fin de la réponse' }).click()
  const panel = page.locator('#tooltips')
  await expect(panel.getByText('Nombre de tokens disponible à la fin de la réponse', { exact: true })).toBeVisible()

  release()
  await expect(panel.getByText('Total', { exact: true }).locator('..')).toHaveText(/Total\s*600/)
  await expect(page.getByRole('button', { name: '600 tokens utilisés par cette conversation' })).toBeFocused()
})

test('the token count keeps the conversation\'s total when the next answer fails', async ({ page }) => {
  const reason = 'Le service d\'IA reçoit trop de demandes. Réessayez dans 40 secondes.'
  const streams = [(body: AssistantChatBody) => scriptedCreateStream(body, { inputTokens: 812, outputTokens: 96 }), () => errorStream(reason)]
  await routeAssistantModels(page)
  await routeAssistantStream(page, body => streams.shift()!(body))
  await setupChart(page)
  await page.getByRole('tab', { name: 'Assistant' }).click()
  await sendAssistantMessage(page, 'Logements par région, top 5')
  await expect(lastReply(page)).toContainText('Graphique créé.')

  await page.getByLabel('Votre demande').fill('Ajoute une unité')
  await page.getByRole('button', { name: 'Envoyer' }).click()

  await expect(page.getByTestId('assistant-panel').getByRole('alert')).toContainText(reason)
  await expect(page.getByRole('button', { name: '908 tokens utilisés par cette conversation' })).toBeVisible()
})

test('every model of a long list can be picked, even above the short composer without a resource', async ({ page }) => {
  const models = [
    { id: 'gpt-oss-120b', label: 'GPT-OSS-120B' },
    { id: 'mistral-medium-3-5', label: 'Mistral Medium 3.5' },
    { id: 'llama-4-scout', label: 'Llama 4 Scout' },
    { id: 'qwen-3-coder', label: 'Qwen 3 Coder' },
  ]
  await routeAssistantModels(page, models)
  await page.goto('/admin/beta/visualization')
  await page.getByRole('tab', { name: 'Assistant' }).click()

  await page.getByRole('button', { name: /Modèle de l’assistant/ }).click()
  const options = page.getByTestId('assistant-model-selector').getByRole('option')
  await expect(options).toHaveCount(models.length)
  for (const option of await options.all()) {
    // The option, not a box clipping it, receives a click at its center.
    const reachable = await option.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    })
    expect(reachable, await option.textContent() ?? '').toBe(true)
  }
})

test.describe('when udata refuses an unknown model', () => {
  test.use({ allowedConsoleMessages: ['the server responded with a status of 400'] })

  test('the default model takes its place', async ({ page }) => {
    await routeAssistantModels(page)
    await setupChart(page)
    await page.getByRole('tab', { name: 'Assistant' }).click()
    const selector = page.getByRole('button', { name: /Modèle de l’assistant/ })
    await selector.click()
    await page.getByRole('option', { name: 'Mistral Medium 3.5' }).click()
    await expect(selector).toContainText('Mistral Medium 3.5')

    // Registered last, so they answer first: the model is gone from udata's list.
    await routeAssistantModels(page, [{ id: 'gpt-oss-120b', label: 'GPT-OSS-120B' }, { id: 'llama-4-scout', label: 'Llama 4 Scout' }])
    await routeAssistantRefusal(page, 400, 'Modèle de l’assistant inconnu.')
    await page.getByLabel('Votre demande').fill('Logements par région, top 5')
    await page.getByRole('button', { name: 'Envoyer' }).click()

    await expect(page.getByTestId('assistant-panel').getByRole('alert')).toHaveText('Modèle de l’assistant inconnu.')
    await expect(selector).toContainText('GPT-OSS-120B')
    await expect(page.getByLabel('Votre demande')).toHaveValue('Logements par région, top 5')
  })
})

test.describe('when udata closes the conversation', () => {
  test.use({ allowedConsoleMessages: ['the server responded with a status of 409'] })

  test('its message shows, with a way out', async ({ page }) => {
    await routeAssistantRefusal(page, 409, 'Cette conversation utilise un modèle qui n’est plus proposé. Commencez-en une nouvelle.')
    await setupChart(page)
    await page.getByRole('tab', { name: 'Assistant' }).click()
    await page.getByLabel('Votre demande').fill('Logements par région, top 5')
    await page.getByRole('button', { name: 'Envoyer' }).click()

    const alert = page.getByTestId('assistant-panel').getByRole('alert')
    await expect(alert).toContainText('Cette conversation utilise un modèle qui n’est plus proposé. Commencez-en une nouvelle.')
    await expect(alert.getByRole('button', { name: 'Commencer une nouvelle conversation' })).toBeVisible()
    await expect(page.getByLabel('Votre demande')).toBeFocused()
  })
})

test.describe('when udata refuses a turn over the daily limit', () => {
  test.use({ allowedConsoleMessages: ['the server responded with a status of 429'] })

  test('its message shows, the turn is not kept, and Envoyer waits for the limit to reset', async ({ page }) => {
    const message = 'Vous avez atteint la limite d\'utilisation de l\'assistant pour aujourd\'hui. Réessayez dans 21 heures.'
    await page.clock.install()
    await routeAssistantRefusal(page, 429, message, { retry_after: 75600 })
    const chatRequests: Array<string> = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === ASSISTANT_CHAT_PATH) chatRequests.push(request.url())
    })
    await setupChart(page)
    await page.getByRole('tab', { name: 'Assistant' }).click()
    await page.getByLabel('Votre demande').fill('Logements par région, top 5')
    await page.getByRole('button', { name: 'Envoyer' }).click()

    const panel = page.getByTestId('assistant-panel')
    const send = page.getByRole('button', { name: 'Envoyer' })
    await expect(panel.getByRole('alert')).toContainText(message)
    await expect(page.getByLabel('Votre demande')).toHaveValue('Logements par région, top 5')
    await expect(page.getByLabel('Votre demande')).toBeFocused()
    await expect(panel.locator('article[data-message-role="user"]')).toHaveCount(0)
    await expect(panel.getByRole('button', { name: 'Commencer une nouvelle conversation' })).toHaveCount(0)
    await expect(send).toBeDisabled()
    await expect(send).toHaveAccessibleDescription(message)
    await page.getByLabel('Votre demande').press('Enter')
    await page.clock.fastForward('20:00:00')
    await expect(send).toBeDisabled()

    await page.clock.fastForward('01:00:00')
    await expect(send).toBeEnabled()
    await expect(panel.getByRole('alert')).toHaveCount(0)
    // Enter, pressed while the limit held, sent nothing.
    expect(chatRequests).toHaveLength(1)
  })
})
