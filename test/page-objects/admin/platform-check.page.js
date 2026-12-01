import { $, $$ } from '@wdio/globals'
import { Page } from '#page-objects/page'
import { readEach } from '#support/element-values'

// "Check before you deploy": the environment and the release chosen, a warning
// and a required reason when the release is earlier than the one the
// environment runs, and the button that deploys.
class AdminPlatformCheckPage extends Page {
  get errorSummary() {
    return $('.govuk-error-summary')
  }

  get warnings() {
    return $$('[data-testid="deploy-warning"]')
  }

  async warningTexts() {
    const warnings = await this.warnings.getElements()
    const texts = await readEach(warnings, (warning) =>
      warning.$('.govuk-warning-text__text').getText()
    )

    // The text starts with the visually hidden "Warning".
    return texts.map((text) => text.replace(/^\s*Warning\s+/, '').trim())
  }

  get note() {
    return $('[data-testid="deploy-note"]')
  }

  get reasonField() {
    return $('#reason')
  }

  get reasonLabel() {
    return $('label[for="reason"]')
  }

  get reasonError() {
    return $('#reason-error')
  }

  get changeReleaseLink() {
    return $('#change-release')
  }

  get deployButton() {
    return $('[data-testid="deploy-release"]')
  }

  // The value in the summary list beside a key such as "Release".
  summaryValue(key) {
    return $(`//dt[normalize-space()="${key}"]/following-sibling::dd[1]`)
  }

  // Deploys, with a reason where the page asks for one.
  async deploy(reason) {
    if (reason !== undefined) {
      await this.reasonField.setValue(reason)
    }

    await this.deployButton.click()
  }
}

export default new AdminPlatformCheckPage()
