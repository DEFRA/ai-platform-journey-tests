import { $ } from '@wdio/globals'
import { Page } from '#page-objects/page'

// The page that follows a platform deployment: its steps while it deploys (the
// status is checked again by script, and "Check progress" does it without), the
// Deployed panel when it is done, and why and what to do when it failed.
class AdminPlatformOperationPage extends Page {
  get status() {
    return $('[data-testid="platform-deploy-status"]')
  }

  get lead() {
    return $('[data-testid="deploy-lead"]')
  }

  get askedBy() {
    return $('[data-testid="deploy-asked-by"]')
  }

  get orderTag() {
    return $('[data-testid="order-tag"]')
  }

  get step() {
    return $('[data-testid="deploy-step"]')
  }

  // "Check progress" while it deploys, "See the result" once it has stopped.
  get progressLink() {
    return $('[data-testid="check-progress"]')
  }

  // The success banner the status shows when the steps have finished and it is
  // deployed: "{release} deployed to {Environment}" and "See the result".
  get deployedBanner() {
    return $('[data-testid="deployed-banner"]')
  }

  get deployedPanel() {
    return $('[data-testid="deployed-panel"]')
  }

  get action() {
    return $('[data-testid="deploy-action"]')
  }

  get tryAgainButton() {
    return $('[data-testid="try-again"]')
  }

  get chooseAnotherRelease() {
    return $('[data-testid="choose-another-release"]')
  }

  get deployAgainLink() {
    return $('[data-testid="deploy-again"]')
  }

  get rollBackNote() {
    return $('[data-testid="roll-back"]')
  }

  get backToPlatformLink() {
    return $('[data-testid="back-to-platform"]')
  }

  get errorSummary() {
    return $('.govuk-error-summary')
  }

  // The value in the result's summary list beside a key such as "Release".
  summaryValue(key) {
    return $(`//dt[normalize-space()="${key}"]/following-sibling::dd[1]`)
  }
}

export default new AdminPlatformOperationPage()
