import { browser, expect } from '@wdio/globals'

import AdminTabs from '#components/admin-tabs.component'
import ErrorPage from '#page-objects/error.page'
import AdminPlatformCheckPage from '#page-objects/admin/platform-check.page'
import AdminPlatformDeployPage from '#page-objects/admin/platform-deploy.page'
import AdminPlatformOperationPage from '#page-objects/admin/platform-operation.page'
import AdminPlatformPage from '#page-objects/admin/platform.page'
import AdminTeamsPage from '#page-objects/admin/teams.page'
import { signInAs } from '#support/admin-session'
import { FORCED_FAILURE_MARKERS, journeyData } from '#support/journey-data'
import { clearPlatformDeployments, isMockStack } from '#support/mock-stack'
import {
  chooseRelease,
  deployRelease,
  followToResult,
  PLATFORM_ENVIRONMENT,
  PLATFORM_ENVIRONMENT_NAME
} from '#support/platform'

// Needs the local stack (mock sign-in, the mock orchestrator and the backend's
// fixture releases and environments) because it gives and takes away the
// Platform Admin role in the local MongoDB and forgets the platform
// deployments earlier runs made. See the README.
const describeOnMockStack = isMockStack() ? describe : describe.skip

const ENV = PLATFORM_ENVIRONMENT
const ENV_NAME = PLATFORM_ENVIRONMENT_NAME

// The mock starts Infradev on v0.14.0 (the backend's fixture), with releases
// from v0.16.0 down to v0.8.0. Infradev has no environment before it, so a
// newer release is in order and an earlier one is a rollback.
const START = 'v0.14.0'
const UPGRADE = 'v0.15.0'
const NEWEST = 'v0.16.0'
const ROLLBACK = 'v0.13.0'
const REFUSED = 'v0.12.0'
const OLDER_THAN_FIRST_PAGE = 'v0.8.0'

const FIRST_PAGE = 6
const ALL_RELEASES = 10

const REFUSAL_HEADING = 'Only a Platform Admin can use this page'

describeOnMockStack(
  'Platform Admin: the Platform deployments tab',
  function () {
    // Each deployment takes the mock orchestrator about a quarter of a minute.
    this.timeout(Math.max(this.timeout(), 600000))

    before(async () => {
      await signInAs('admin')
      await clearPlatformDeployments()
    })

    describe('the tab', () => {
      it('is a tab of the Admin area, after Team deployments', async () => {
        await AdminTeamsPage.open()

        await expect(await AdminTabs.tabTexts()).toEqual([
          'Teams',
          'Team deployments',
          'Platform deployments',
          'Audit log'
        ])

        await AdminTabs.tab('Platform deployments').click()

        await expect(browser).toHaveUrl(
          expect.stringContaining('/admin/platform')
        )
        await expect(AdminPlatformPage.pageHeading).toHaveText(
          'Platform deployments'
        )
        await expect(AdminTabs.currentTab).toHaveText('Platform deployments')
      })

      it('shows the release Infradev runs and when it was deployed, with Deploy on', async () => {
        await expect(AdminPlatformPage.cardTag(ENV)).toHaveText('Available')
        await expect(AdminPlatformPage.release(ENV)).toHaveText(
          expect.stringContaining(START)
        )
        await expect(AdminPlatformPage.deployedWhen(ENV)).toHaveText(
          expect.stringContaining('Deployed')
        )
        await expect(AdminPlatformPage.deployButton(ENV)).toBeClickable()
        // The environment is in the button's name, for a screen reader.
        const name =
          await AdminPlatformPage.deployButton(ENV).getComputedLabel()

        await expect(name.replace(/\s+/g, ' ').trim()).toEqual(
          `Deploy to ${ENV_NAME}`
        )
      })
    })

    describe('choosing a release', () => {
      before(async () => {
        await AdminPlatformPage.open()
        await AdminPlatformPage.deployButton(ENV).click()
      })

      it('opens the question, with the release Infradev runs chosen and marked current', async () => {
        await expect(browser).toHaveUrl(
          expect.stringContaining(`/admin/platform/${ENV}/deploy`)
        )
        await expect(AdminPlatformDeployPage.pageHeading).toHaveText(
          `Deploy to ${ENV_NAME}`
        )
        await expect(AdminPlatformDeployPage.selectedOption).toHaveText(
          expect.stringContaining(`${START}, released`)
        )
        await expect(AdminPlatformDeployPage.selectedOption).toHaveText(
          expect.stringContaining('(current)')
        )
      })

      it('lists the six newest releases, newest first', async () => {
        const options = await AdminPlatformDeployPage.optionTexts()

        await expect(options).toHaveLength(FIRST_PAGE)
        await expect(options[0]).toMatch(new RegExp(`^${NEWEST}, released \\w`))
        await expect(options.at(-1)).toMatch(/^v0\.12\.0, released/)
        await expect(AdminPlatformDeployPage.showMoreButton).toBeDisplayed()
      })

      it('adds six more releases on Show more releases, keeps the answer and then offers no more', async () => {
        await AdminPlatformDeployPage.releaseSelect.selectByAttribute(
          'value',
          REFUSED
        )
        await AdminPlatformDeployPage.showMoreButton.click()

        // The page that answers has all ten; the one before it had six.
        await expect(
          AdminPlatformDeployPage.releaseOptions
        ).toBeElementsArrayOfSize(ALL_RELEASES)
        await expect(
          AdminPlatformDeployPage.releaseSelect.$(
            `option[value="${OLDER_THAN_FIRST_PAGE}"]`
          )
        ).toBeExisting()
        await expect(AdminPlatformDeployPage.releaseSelect).toHaveValue(REFUSED)
        await expect(AdminPlatformDeployPage.showMoreButton).not.toBeExisting()
      })

      it('asks for a different release when the one Infradev runs is chosen again', async () => {
        await AdminPlatformDeployPage.choose(START)

        await expect(AdminPlatformDeployPage.errorSummary).toHaveText(
          expect.stringContaining('Choose a different release')
        )
        await expect(AdminPlatformDeployPage.releaseError).toHaveText(
          expect.stringContaining('Choose a different release')
        )
        await expect(browser).toHaveTitle(expect.stringContaining('Error:'))
      })
    })

    describe('upgrading Infradev to a newer release', () => {
      let operationUrl

      it('checks the choice: no warning, no reason and what will happen', async () => {
        await AdminPlatformDeployPage.choose(UPGRADE)

        await expect(browser).toHaveUrl(
          expect.stringContaining(`/admin/platform/${ENV}/deploy/check`)
        )
        await expect(AdminPlatformCheckPage.pageHeading).toHaveText(
          'Check before you deploy'
        )
        await expect(AdminPlatformCheckPage.summaryValue('Release')).toHaveText(
          expect.stringContaining(`${UPGRADE}, replacing ${START} (current)`)
        )
        await expect(AdminPlatformCheckPage.warnings).toBeElementsArrayOfSize(0)
        await expect(AdminPlatformCheckPage.reasonField).not.toBeExisting()
        // Until the team files move on their own, each deployment applies them again.
        await expect(AdminPlatformCheckPage.note).toHaveText(
          expect.stringContaining(
            `The teams in ${ENV_NAME} are then applied again at the same release`
          )
        )
      })

      it('starts the deployment and follows it', async () => {
        await AdminPlatformCheckPage.deploy()

        await expect(browser).toHaveUrl(
          expect.stringContaining('/admin/platform/operations/')
        )
        await expect(AdminPlatformOperationPage.pageHeading).toHaveText(
          `Deploying ${UPGRADE} to ${ENV_NAME}`
        )
        await expect(AdminPlatformOperationPage.status).toBeDisplayed()
        await expect(AdminPlatformOperationPage.orderTag).not.toBeExisting()

        operationUrl = await browser.getUrl()
      })

      it('turns Deploy off on the card while it deploys, and says why', async () => {
        await AdminPlatformPage.open()

        await expect(AdminPlatformPage.cardTag(ENV)).toHaveText('Deploying')
        await expect(AdminPlatformPage.deployButton(ENV)).toBeDisabled()
        await expect(AdminPlatformPage.deployNote(ENV)).toHaveText(
          `${UPGRADE} is deploying. You can deploy again when it finishes.`
        )
        await expect(
          AdminPlatformPage.changesInProgress
        ).toBeElementsArrayOfSize(1)
        await expect(AdminPlatformPage.seeProgressLink).toHaveHref(
          expect.stringContaining('/admin/platform/operations/')
        )
      })

      it('refuses a second deployment to Infradev while one is open', async () => {
        // The mock finishes the upgrade about 15 seconds after it was asked
        // for, and this cannot pause it. So the second deployment is the same
        // release: while the upgrade is open it can still be chosen (Infradev
        // runs START), and is refused here. Once the upgrade has finished
        // Infradev runs UPGRADE, so the page refuses to choose it again
        // before anything is deployed: a slow run fails the test, it never
        // deploys a second release that later tests would trip over.
        await chooseRelease(UPGRADE)
        await AdminPlatformCheckPage.deploy()

        await expect(browser).toHaveUrl(
          expect.stringMatching(/\/admin\/platform$/)
        )
        await expect(AdminPlatformPage.notification).toHaveText(
          expect.stringContaining(
            `A deployment to ${ENV_NAME} is already in progress. You can deploy again when it finishes.`
          )
        )
        await expect(AdminPlatformPage.deployButton(ENV)).toBeDisabled()
      })

      it('ends on the Deployed panel with what changed', async () => {
        await browser.url(operationUrl)
        await followToResult()

        await expect(AdminPlatformOperationPage.deployedPanel).toHaveText(
          expect.stringContaining(`${UPGRADE} deployed`)
        )
        await expect(AdminPlatformOperationPage.deployedPanel).toHaveText(
          expect.stringContaining(`to ${ENV_NAME}`)
        )
        await expect(browser).toHaveTitle(
          expect.stringContaining(`${UPGRADE} deployed to ${ENV_NAME}`)
        )
        await expect(
          AdminPlatformOperationPage.summaryValue('Release')
        ).toHaveText(UPGRADE)
        await expect(
          AdminPlatformOperationPage.summaryValue('Previous release')
        ).toHaveText(START)
        await expect(
          AdminPlatformOperationPage.summaryValue('Order')
        ).not.toBeExisting()
        await expect(AdminPlatformOperationPage.rollBackNote).toHaveText(
          `Deploy ${START} to ${ENV_NAME} to roll it back.`
        )
      })

      it('shows the new release on the card, with Deploy on again, and the deployment under Recent changes', async () => {
        await AdminPlatformOperationPage.backToPlatformLink.click()

        await expect(AdminPlatformPage.cardTag(ENV)).toHaveText('Available')
        await expect(AdminPlatformPage.release(ENV)).toHaveText(
          expect.stringContaining(UPGRADE)
        )
        await expect(AdminPlatformPage.deployButton(ENV)).toBeClickable()
        await expect(
          AdminPlatformPage.changesInProgress
        ).toBeElementsArrayOfSize(0)
        await expect(
          AdminPlatformPage.recentChange(`Deploy ${UPGRADE}`)
        ).toHaveText(expect.stringContaining('Done'))
      })
    })

    describe('rolling Infradev back', () => {
      const reason = 'Journey test: put Infradev back after the upgrade'

      it('warns that the release is earlier and asks why', async () => {
        await chooseRelease(ROLLBACK)

        await expect(AdminPlatformCheckPage.warningTexts()).resolves.toEqual([
          `${ROLLBACK} is earlier than ${UPGRADE}, the release ${ENV_NAME} runs now. Deploying it rolls ${ENV_NAME} back.`
        ])
        await expect(AdminPlatformCheckPage.reasonLabel).toHaveText(
          `Why are you rolling ${ENV_NAME} back?`
        )
      })

      it('needs a reason: the summary and the box say so, and nothing is deployed', async () => {
        await AdminPlatformCheckPage.deploy()

        const words = `Enter why you are rolling ${ENV_NAME} back`

        await expect(AdminPlatformCheckPage.errorSummary).toHaveText(
          expect.stringContaining(words)
        )
        await expect(AdminPlatformCheckPage.reasonError).toHaveText(
          expect.stringContaining(words)
        )
        await expect(browser).toHaveTitle(expect.stringContaining('Error:'))
        await expect(browser).toHaveUrl(
          expect.stringContaining(`/admin/platform/${ENV}/deploy/check`)
        )
      })

      it('deploys with a reason, as a rollback', async () => {
        await AdminPlatformCheckPage.deploy(reason)

        await expect(AdminPlatformOperationPage.pageHeading).toHaveText(
          `Deploying ${ROLLBACK} to ${ENV_NAME}`
        )
        await expect(AdminPlatformOperationPage.orderTag).toHaveText(
          expect.stringContaining('Rollback')
        )
      })

      it('says it is deployed when the steps finish, with a link to the result', async () => {
        await AdminPlatformOperationPage.deployedBanner.waitForDisplayed({
          timeout: journeyData.deployTimeoutMs,
          timeoutMsg: 'Expected the status to say it is deployed'
        })

        await expect(AdminPlatformOperationPage.deployedBanner).toHaveText(
          expect.stringContaining(`${ROLLBACK} deployed to ${ENV_NAME}`)
        )
        await expect(AdminPlatformOperationPage.progressLink).toHaveText(
          'See the result'
        )
        // It does not move on by itself: the link is the way on.
        await expect(
          AdminPlatformOperationPage.deployedPanel
        ).not.toBeExisting()

        await AdminPlatformOperationPage.progressLink.click()

        await expect(AdminPlatformOperationPage.deployedPanel).toBeDisplayed()
      })

      it('shows the order and the reason in the result', async () => {
        await followToResult()

        await expect(AdminPlatformOperationPage.deployedPanel).toHaveText(
          expect.stringContaining(`${ROLLBACK} deployed`)
        )
        await expect(
          AdminPlatformOperationPage.summaryValue('Order')
        ).toHaveText(expect.stringContaining('Rollback'))
        await expect(
          AdminPlatformOperationPage.summaryValue('Reason')
        ).toHaveText(reason)
        await expect(
          AdminPlatformOperationPage.summaryValue('Previous release')
        ).toHaveText(UPGRADE)
      })
    })

    describe('a deployment the checks refuse', () => {
      before(async () => {
        await deployRelease(REFUSED, {
          reason: `${FORCED_FAILURE_MARKERS.checksFailed} Journey test: the checks refuse it`
        })
        await followToResult()
      })

      it('says nothing changed and which release Infradev still runs', async () => {
        await expect(AdminPlatformOperationPage.pageHeading).toHaveText(
          `${REFUSED} was not deployed to ${ENV_NAME}`
        )
        await expect(AdminPlatformOperationPage.lead).toHaveText(
          `Nothing changed in ${ENV_NAME}. It still runs ${ROLLBACK}.`
        )
      })

      it('offers Choose another release and no Try again', async () => {
        await expect(
          AdminPlatformOperationPage.chooseAnotherRelease
        ).toBeDisplayed()
        await expect(
          AdminPlatformOperationPage.tryAgainButton
        ).not.toBeExisting()
        await expect(
          AdminPlatformOperationPage.deployedPanel
        ).not.toBeExisting()
        await expect(
          AdminPlatformOperationPage.deployedBanner
        ).not.toBeExisting()
      })

      it('leaves the card on the release it ran, with Deploy on, and records the failure', async () => {
        await AdminPlatformOperationPage.backToPlatformLink.click()

        await expect(AdminPlatformPage.release(ENV)).toHaveText(
          expect.stringContaining(ROLLBACK)
        )
        await expect(AdminPlatformPage.cardTag(ENV)).toHaveText('Available')
        await expect(AdminPlatformPage.deployButton(ENV)).toBeClickable()
        await expect(
          AdminPlatformPage.recentChange(`Deploy ${REFUSED}`)
        ).toHaveText(expect.stringContaining('Failed'))
      })

      it('goes back to the question from Choose another release', async () => {
        await deployRelease(REFUSED, {
          reason: `${FORCED_FAILURE_MARKERS.checksFailed} Journey test: again`
        })
        await followToResult()
        await AdminPlatformOperationPage.chooseAnotherRelease.click()

        await expect(browser).toHaveUrl(
          expect.stringContaining(`/admin/platform/${ENV}/deploy`)
        )
        await expect(AdminPlatformDeployPage.pageHeading).toHaveText(
          `Deploy to ${ENV_NAME}`
        )
      })
    })

    describe('a person who is not a Platform Admin', () => {
      before(async () => {
        await signInAs('non-admin')
      })

      for (const [page, path] of [
        ['the Platform deployments tab', '/admin/platform'],
        ['the Deploy to page', `/admin/platform/${ENV}/deploy`],
        [
          'the Check before you deploy page',
          `/admin/platform/${ENV}/deploy/check`
        ],
        ['a deployment', '/admin/platform/operations/000000000000000000000000']
      ]) {
        it(`is refused ${page} with the page that says who can use it`, async () => {
          await browser.url(path)

          await expect(ErrorPage.pageHeading).toHaveText(REFUSAL_HEADING)
          await expect(browser).toHaveTitle(
            expect.stringContaining(REFUSAL_HEADING)
          )
          await expect(AdminTabs.root).not.toBeDisplayed()
        })
      }
    })
  }
)
