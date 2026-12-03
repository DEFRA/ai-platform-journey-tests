import { $, $$ } from '@wdio/globals'
import { Page } from '#page-objects/page'
import { readEach } from '#support/element-values'

// "Deploy to {environment}": the question of which release, a select that
// starts on the release the environment is on and marks it "(current)". Show
// more releases is a second submit button of the same form, so it works
// without script.
class AdminPlatformDeployPage extends Page {
  open(environment) {
    return super.open(`/admin/platform/${environment}/deploy`)
  }

  get errorSummary() {
    return $('.govuk-error-summary')
  }

  get releaseSelect() {
    return $('#release')
  }

  get releaseError() {
    return $('#release-error')
  }

  get selectedOption() {
    return $('#release option:checked')
  }

  get showMoreButton() {
    return $('[data-testid="show-more-releases"]')
  }

  get continueButton() {
    return $('[data-testid="release-continue"]')
  }

  get releaseOptions() {
    return $$('#release option')
  }

  // The text of each release offered, newest first.
  async optionTexts() {
    const options = await this.releaseOptions.getElements()
    const texts = await readEach(options, (option) => option.getText())

    return texts.map((text) => text.trim())
  }

  // Chooses the release by its tag (the value of the option) and continues.
  async choose(release) {
    await this.releaseSelect.selectByAttribute('value', release)
    await this.continueButton.click()
  }
}

export default new AdminPlatformDeployPage()
