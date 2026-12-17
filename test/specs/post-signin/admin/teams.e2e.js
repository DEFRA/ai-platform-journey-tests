import { expect } from '@wdio/globals'

import AdminTabs from '#components/admin-tabs.component'
import AdminTeamPage from '#page-objects/admin/team.page'
import AdminTeamsPage from '#page-objects/admin/teams.page'
import { signInAs } from '#support/admin-session'
import { isMockStack, markTeamPendingRemoval } from '#support/mock-stack'
import { disableTeam } from '#support/team-lifecycle'
import { createTeam } from '#support/teams'

const describeOnMockStack = isMockStack() ? describe : describe.skip

// One stamp for the three teams, so a search for it finds exactly them and
// they sort as alpha, bravo, charlie.
const stamp = Date.now().toString(36)
const named = (purpose, serviceCode) => ({
  name: `Admin journey ${stamp} ${purpose}`,
  serviceCode
})
const active = named('alpha', 'JTA')
const disabled = named('bravo', 'JTB')
const pendingRemoval = named('charlie', 'JTC')

describeOnMockStack('Platform Admin: finding a team and opening it', () => {
  before(async () => {
    await signInAs('admin')

    await createTeam(active)
    // Disabled through the Platform Admin's own pages; only Pending removal is
    // written directly, because Delete team is deferred and has no page.
    await disableTeam(await createTeam(disabled))
    await markTeamPendingRemoval(await createTeam(pendingRemoval))
  })

  for (const [label, team, status] of [
    ['an active', active, 'Active'],
    ['a disabled', disabled, 'Disabled'],
    ['a pending removal', pendingRemoval, 'Pending removal']
  ]) {
    it(`opens ${label} team to show its status, service code, environments and members`, async () => {
      await AdminTeamsPage.open(`?search=${encodeURIComponent(stamp)}`)
      await AdminTeamsPage.teamLink(team.name).click()

      await expect(AdminTeamPage.pageHeading).toHaveText(team.name)
      await expect(AdminTabs.currentTab).toHaveText('Teams')
      await expect(AdminTeamPage.summaryValue('Status')).toHaveText(status)
      await expect(AdminTeamPage.summaryValue('Service code')).toHaveText(
        team.serviceCode
      )
      await expect(AdminTeamPage.summaryValue('Environments')).toBeDisplayed()
      await expect(await AdminTeamPage.members()).toEqual([
        expect.objectContaining({ name: 'Dev User (you)', role: 'Admin' })
      ])
    })
  }
})
