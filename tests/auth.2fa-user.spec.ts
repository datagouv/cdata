import { test, expect } from '@playwright/test'
import { generateSync } from 'otplib'
import { exec } from 'child_process'
import dotenv from 'dotenv'

dotenv.config()

const TWOFA_EMAIL = '2fa@example.com'
const TWOFA_PASSWORD = '@1337Password42'

test.beforeAll(async () => {
  if (!process.env.UDATA_WORKING_DIR) {
    throw new Error('UDATA_WORKING_DIR env is required for 2FA flow cleanup')
  }
})

test.describe('2FA Authentication Flow', () => {
  // Test credentials for 2FA setup flow

  test.beforeEach(async ({ page, baseURL }) => {
    // clean any existing session
    await page.context().clearCookies()

    const loginURL = baseURL || 'http://localhost:3000'
    await page.goto(`${loginURL}/login/?next=%2F`)
    await page.waitForLoadState('networkidle')
  })

  test('should complete 2FA setup and validation flow', async ({ page, baseURL }) => {
    const loginURL = baseURL || 'http://localhost:3000'

    // Step 1: Login normally first (no 2FA required)
    await page.getByLabel('Adresse email').fill(TWOFA_EMAIL)
    await page.getByLabel('Mot de passe').fill(TWOFA_PASSWORD)
    await page.getByRole('button', { name: 'Se connecter' }).first().click()

    // Step 2: Verify redirect to homepage
    await page.waitForURL(`${loginURL}/`)
    await expect(page).toHaveURL(`${loginURL}/`)

    // Step 3: Navigate to 2FA setup page
    await page.goto(`${loginURL}/setup-two-factor`)
    await expect(page.getByRole('heading', { name: 'Authentification deux facteurs' })).toBeVisible()

    // Step 4: Wait for QR code to be generated and displayed
    await page.waitForSelector('[data-testid="qrcode-container"]', { timeout: 10000 })
    const qrCodeElement = page.locator('[data-testid="qrcode-container"]')
    await expect(qrCodeElement).toBeVisible()

    // Step 5: Verify QR code is rendered as SVG
    const qrCodeHTML = await qrCodeElement.innerHTML()
    expect(qrCodeHTML).toContain('<svg')

    // Step 6: Extract TOTP secret and verify it
    const totpKeyElement = page.locator('[data-testid="totp-key"]')
    await expect(totpKeyElement).toBeVisible()

    const totpKey = await totpKeyElement.textContent()
    expect(totpKey).toBeTruthy()
    expect(totpKey!.length).toBeGreaterThan(16)
    expect(totpKey).toMatch(/^[A-Z2-7=-]+$/)

    // Step 7: Generate valid TOTP code
    const cleanTotpKey = totpKey!.replace(/-/g, '')
    const validTotpCode = generateSync({ secret: cleanTotpKey })

    // Step 8: Submit TOTP code to complete setup
    await page.locator('[data-testid="totp-code-input"] input').fill(validTotpCode)
    await page.getByRole('button', { name: 'Soumettre' }).first().click()

    // Step 9: Verify successful setup and redirect to homepage
    await page.waitForURL(`${loginURL}/`)
    await expect(page).toHaveURL(`${loginURL}/`)

    // Step 10: Logout and verify 2FA validation is now required
    await page.context().clearCookies()

    await page.goto(`${loginURL}/login/`)
    await page.waitForLoadState('networkidle')

    await page.getByLabel('Adresse email').fill(TWOFA_EMAIL)
    await page.getByLabel('Mot de passe').fill(TWOFA_PASSWORD)
    await page.getByRole('button', { name: 'Se connecter' }).first().click()

    // Should now redirect to validation page since 2FA is configured
    await expect(page).toHaveURL(`${loginURL}/tf-validate`)
    await expect(page.getByRole('heading', { name: 'Authentification deux facteurs' })).toBeVisible()

    // Step 11: Submit invalid TOTP code
    await page.locator('[data-testid="totp-code-input"] input').fill('000000')
    await page.getByRole('button', { name: 'Soumettre' }).first().click()

    // Step 12: Verify error message is displayed
    await expect(page.locator('.fr-error-text')).toBeVisible()
    await expect(page.locator('[data-testid="totp-code-input"]').getByText('Code invalide')).toBeVisible()

    // Should still be on the validation page after failed attempt
    await expect(page).toHaveURL(`${loginURL}/tf-validate`)

    // Step 13: Verify validation form is present (no QR code on validation page)
    await expect(page.locator('[data-testid="totp-code-input"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Soumettre' })).toBeVisible()
    await expect(page.locator('[data-testid="qrcode-container"]')).toHaveCount(0)

    // Step 14: Submit valid TOTP code to complete validation
    const newValidTotpCode = generateSync({ secret: cleanTotpKey })
    await page.locator('[data-testid="totp-code-input"] input').fill(newValidTotpCode)
    await page.getByRole('button', { name: 'Soumettre' }).first().click()

    // Step 15: Verify successful validation and redirect to homepage
    await page.waitForURL(`${loginURL}/`)
    await expect(page).toHaveURL(`${loginURL}/`)

    // Step 16: The profile says the account is protected, and offers to manage it
    await page.goto(`${loginURL}/admin/me/profile`)
    await expect(page.getByText('Votre compte est protégé par un code en plus de votre mot de passe.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Gérer', exact: true })).toBeVisible()
    await expect(page.getByText('Protégez votre compte avec un code en plus de votre mot de passe.')).toHaveCount(0)

    // Step 17: Reconfigure from the profile, with a new key: the modal and its message know
    // it is a reconfiguration
    await page.getByRole('button', { name: 'Gérer', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Authentification deux facteurs' })
    await expect(dialog.getByText('Reconfigurez votre authentification deux facteurs en scannant le nouveau QR code ci-dessous.')).toBeVisible()
    await expect(dialog.getByTestId('totp-key')).not.toBeEmpty()
    const newTotpKey = (await dialog.getByTestId('totp-key').textContent())!.trim().replace(/-/g, '')
    await dialog.locator('[data-testid="totp-code-input"] input').fill(generateSync({ secret: newTotpKey }))
    await dialog.getByRole('button', { name: 'Reconfigurer' }).click()

    await expect(page.getByText('L\'authentification deux facteurs a été reconfigurée avec succès.')).toBeVisible()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Gérer', exact: true })).toBeVisible()
  })
})

test.afterAll(async () => {
  await new Promise((resolve, reject) => {
    // We need to run the udata command since a user can't unset its 2FA.
    // Using UDATA_WORKING_DIR to run the command in the udata context (with appropriated udata.cfg)
    exec(`uv run udata user unset-two-factor ${TWOFA_EMAIL}`, {
      cwd: process.env.UDATA_WORKING_DIR,
    }, (error, _stdout) => {
      if (error) {
        console.error(`Error running udata command cleanup from ${process.env.UDATA_WORKING_DIR} directory: ${error.message}`)
        reject(error)
      }
      else {
        resolve(null)
      }
    })
  })
})
