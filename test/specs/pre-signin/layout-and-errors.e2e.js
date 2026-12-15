import { browser, expect } from '@wdio/globals'

import HomePage from '#page-objects/home.page'
import ErrorPage from '#page-objects/error.page'
import Layout from '#components/layout.component'

const SUPPORT_EMAIL = 'AICapabilityAndEnablement@defra.gov.uk'

// The centre of the service name may differ from the centre of the page by
// scrollbars and rounding, no more.
const CENTRE_TOLERANCE_PX = 4

describe('Pre-signin: layout and error pages', () => {
  it('shows the service name in the header, linked to the home page', async () => {
    await HomePage.open()

    await expect(Layout.serviceName).toHaveText('AI Platform Portal')
    await expect(Layout.serviceName).toHaveHref('/')
  })

  it('centres the service name in the header', async () => {
    if (browser.isMobile) {
      return
    }

    await browser.setWindowSize(1280, 900)
    await HomePage.open()

    const { x } = await Layout.serviceName.getLocation()
    const { width } = await Layout.serviceName.getSize()
    const { width: pageWidth } = await Layout.header.getSize()

    expect(Math.abs(x + width / 2 - pageWidth / 2)).toBeLessThan(
      CENTRE_TOLERANCE_PX
    )
  })

  it('has no phase banner and no breadcrumbs', async () => {
    await HomePage.open()

    await expect(Layout.phaseBanner).not.toBeExisting()
    await expect(Layout.breadcrumbs).not.toBeExisting()
  })

  it('links Privacy, Cookies, Accessibility statement and Give feedback in the footer', async () => {
    await HomePage.open()

    const links = await Layout.footerLinks.map(async (link) => ({
      text: await link.getText(),
      href: await link.getAttribute('href')
    }))

    await expect(links).toEqual([
      { text: 'Privacy', href: 'https://www.gov.uk/help/privacy-notice' },
      { text: 'Cookies', href: 'https://www.gov.uk/help/cookies' },
      {
        text: 'Accessibility statement',
        href: 'https://www.gov.uk/help/accessibility-statement'
      },
      { text: 'Give feedback', href: `mailto:${SUPPORT_EMAIL}` }
    ])
  })

  it('says who maintains the portal, with the team mailbox as a link', async () => {
    await HomePage.open()

    await expect(Layout.maintainedBy).toHaveText(
      `Maintained by the AI Capability and Enablement team. Email ${SUPPORT_EMAIL}`
    )
    await expect(Layout.maintainedByLink).toHaveHref(`mailto:${SUPPORT_EMAIL}`)
  })

  it('shows Page not found, in words, for an address it does not know', async () => {
    await browser.url('/no-such-page')

    await expect(ErrorPage.pageHeading).toHaveText('Page not found')
    await expect(await ErrorPage.paragraphs.map((p) => p.getText())).toEqual([
      'If you typed the web address, check it is correct.',
      'If you pasted the web address, check you copied the entire address.',
      'If the web address is correct or you selected a link or button, contact the AI Platform team.'
    ])
    await expect(ErrorPage.contactLink).toHaveText(
      'contact the AI Platform team'
    )
    await expect(ErrorPage.contactLink).toHaveHref(`mailto:${SUPPORT_EMAIL}`)
  })
})
