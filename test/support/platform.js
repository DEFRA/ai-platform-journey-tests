import { browser } from '@wdio/globals'

import AdminPlatformCheckPage from '#page-objects/admin/platform-check.page'
import AdminPlatformDeployPage from '#page-objects/admin/platform-deploy.page'
import AdminPlatformOperationPage from '#page-objects/admin/platform-operation.page'
import { journeyData } from './journey-data.js'

// The environment the platform journeys deploy to. The mock orchestrator starts
// it on v0.14.0 and its fixture list holds ten releases, v0.16.0 to v0.8.0
// (the backend's `platform-fixtures.js`). Infradev has no environment before
// it, so no release is ever out of order for it.
export const PLATFORM_ENVIRONMENT = 'infradev'
export const PLATFORM_ENVIRONMENT_NAME = 'Infradev'

/**
 * Chooses a release for an environment on the "Deploy to" page, as the person
 * signed in (a Platform Admin), and checks it: the page is then "Check before
 * you deploy".
 * @param {string} release - The tag, such as `v0.15.0`.
 * @param {string} [environment]
 */
export async function chooseRelease(
  release,
  environment = PLATFORM_ENVIRONMENT
) {
  await AdminPlatformDeployPage.open(environment)
  await AdminPlatformDeployPage.choose(release)
  // The check page is the answer to a release that can be chosen.
  await browser.waitUntil(
    async () => (await browser.getUrl()).includes('/deploy/check'),
    { timeoutMsg: `Expected ${release} to be checked before it is deployed` }
  )
}

/**
 * Asks for a release to be deployed and follows the page to the deployment.
 * @param {string} release
 * @param {{reason?: string, environment?: string}} [options] - The reason a rollback needs; it carries the mock orchestrator's outcome marker, if any.
 */
export async function deployRelease(
  release,
  { reason, environment = PLATFORM_ENVIRONMENT } = {}
) {
  await chooseRelease(release, environment)
  await AdminPlatformCheckPage.deploy(reason)
}

/**
 * Waits until the deployment the page follows has stopped, either way, and
 * opens the page that shows the result. While it deploys, the status is
 * checked again by script; once it has stopped it says "See the result". A
 * page opened after it stopped shows the result at once.
 */
export async function followToResult() {
  await browser.waitUntil(
    async () => {
      if (await AdminPlatformOperationPage.deployedPanel.isExisting()) {
        return true
      }

      const status = AdminPlatformOperationPage.status

      return (
        (await status.isExisting()) &&
        (await status.getAttribute('data-in-progress')) === 'false'
      )
    },
    {
      timeout: journeyData.deployTimeoutMs,
      timeoutMsg: 'Expected the deployment to stop'
    }
  )

  if (await AdminPlatformOperationPage.progressLink.isExisting()) {
    await AdminPlatformOperationPage.progressLink.click()
  }
}
