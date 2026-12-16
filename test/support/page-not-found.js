import { expect } from '@wdio/globals'

import ErrorPage from '#page-objects/error.page'

export const SUPPORT_EMAIL = 'AICapabilityAndEnablement@defra.gov.uk'

/**
 * Expects the shared Page not found page: the same words and contact link for
 * an address, a model or a team the portal does not know, and no button.
 */
export async function expectPageNotFound() {
  await expect(ErrorPage.pageHeading).toHaveText('Page not found')
  await expect(await ErrorPage.paragraphs.map((p) => p.getText())).toEqual([
    'If you typed the web address, check it is correct.',
    'If you pasted the web address, check you copied the entire address.',
    'If the web address is correct or you selected a link or button, contact the AI Platform team.'
  ])
  await expect(ErrorPage.contactLink).toHaveText('contact the AI Platform team')
  await expect(ErrorPage.contactLink).toHaveHref(`mailto:${SUPPORT_EMAIL}`)
  await expect(ErrorPage.actionLink).not.toBeExisting()
}
