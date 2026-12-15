import { $, $$ } from '@wdio/globals'

// What every page shares: the header, the footer, and what the portal no
// longer shows (a phase banner, breadcrumbs).
class Layout {
  get header() {
    return $('header.defra-header')
  }

  get serviceName() {
    return $('a.defra-header__svc')
  }

  get phaseBanner() {
    return $('.govuk-phase-banner')
  }

  get breadcrumbs() {
    return $('.govuk-breadcrumbs')
  }

  get footer() {
    return $('footer.defra-footer')
  }

  get footerLinks() {
    return $$('.defra-footer__list a')
  }

  get maintainedBy() {
    return $('.defra-footer p.govuk-body')
  }

  get maintainedByLink() {
    return $('.defra-footer p.govuk-body a')
  }
}

export default new Layout()
