import { expect } from '@wdio/globals'

import AdminDeploymentPage from '#page-objects/admin/deployment.page'
import AdminDeploymentsPage from '#page-objects/admin/deployments.page'
import { signInAs } from '#support/admin-session'
import { addClientSecret, deployModel } from '#support/deployments'
import { FORCED_FAILURE_MARKERS } from '#support/journey-data'
import { isMockStack } from '#support/mock-stack'
import { createTeam } from '#support/teams'

const describeOnMockStack = isMockStack() ? describe : describe.skip

// Two teams, each with its own model, so the list has a ready deployment and
// one whose deploy failed (a Retry can be made).
const READY = { modelSlug: 'gpt-4o', modelName: 'GPT-4o' }
const DEPLOY_FAILED = { modelSlug: 'gpt-5-nano', modelName: 'GPT-5 nano' }

const NEEDS_ATTENTION = 'Needs attention'

describeOnMockStack('Platform Admin: the Team deployments tab', function () {
  // The set up deploys a model for two teams, which the mock orchestrator
  // finishes in about twenty seconds each.
  this.timeout(Math.max(this.timeout(), 600000))

  const stamp = Date.now().toString(36)
  // Team names carry one stamp, so a search for it finds these teams only.
  const named = (purpose, serviceCode) => ({
    name: `Admin journey ${stamp} ${purpose}`,
    serviceCode
  })
  const ready = named('ready', 'JDA')
  const deployFailed = named('deploy failed', 'JDB')

  before(async () => {
    await signInAs('admin')

    const readySlug = await createTeam(ready)
    await deployModel(readySlug, {
      modelSlug: READY.modelSlug,
      purpose: 'Journey test: a deployment that becomes ready'
    })
    await addClientSecret(readySlug, 'journey-a')

    await deployModel(await createTeam(deployFailed), {
      modelSlug: DEPLOY_FAILED.modelSlug,
      purpose: `Journey test ${FORCED_FAILURE_MARKERS.deployFailed}`
    })
  })

  describe('a deployment', () => {
    before(async () => {
      await AdminDeploymentsPage.open(`?search=${stamp}`)
      await AdminDeploymentsPage.teamLink(ready.name).click()
    })

    it('shows the credential, the members and the health of each model', async () => {
      await expect(AdminDeploymentPage.pageHeading).toHaveText(ready.name)
      await expect(AdminDeploymentPage.status).toHaveText('Ready')
      await expect(AdminDeploymentPage.summaryValue('Credential')).toHaveText(
        'Active'
      )
      await expect(AdminDeploymentPage.summaryValue('Members')).toHaveText(
        expect.stringContaining('1 member')
      )
      await expect(AdminDeploymentPage.summaryValue('Team status')).toHaveText(
        'Active'
      )

      await expect(AdminDeploymentPage.modelRows).toBeElementsArrayOfSize(1)
      await expect(AdminDeploymentPage.modelRow(READY.modelName)).toHaveText(
        expect.stringContaining('Ready to use')
      )
    })

    it('asks for a reconcile and says it was asked for', async () => {
      await AdminDeploymentPage.modelButton(
        READY.modelName,
        'Reconcile'
      ).click()

      await expect(AdminDeploymentPage.notification).toHaveText(
        expect.stringContaining(
          `Reconcile requested for ${READY.modelName}. The table shows where it is.`
        )
      )
      await expect(AdminDeploymentPage.pageHeading).toHaveText(ready.name)
      await expect(AdminDeploymentPage.modelRows).toBeElementsArrayOfSize(1)
    })
  })

  describe('a deployment that failed', () => {
    it('offers Retry where the deploy failed, and asks for it', async () => {
      await AdminDeploymentsPage.open(`?search=${stamp}`)
      await AdminDeploymentsPage.teamLink(deployFailed.name).click()

      await expect(AdminDeploymentPage.status).toHaveText(NEEDS_ATTENTION)
      await expect(AdminDeploymentPage.summaryValue('Credential')).toHaveText(
        'None'
      )
      await expect(
        AdminDeploymentPage.modelButton(DEPLOY_FAILED.modelName, 'Retry')
      ).toBeDisplayed()

      await AdminDeploymentPage.modelButton(
        DEPLOY_FAILED.modelName,
        'Retry'
      ).click()

      await expect(AdminDeploymentPage.notification).toHaveText(
        expect.stringContaining(
          `Retry requested for ${DEPLOY_FAILED.modelName}. The table shows where it is.`
        )
      )
    })
  })
})
