import { expect } from '@wdio/globals'

import AdminAddMemberPage from '#page-objects/admin/add-member.page'
import AdminAuditPage from '#page-objects/admin/audit.page'
import AdminRemoveMemberPage from '#page-objects/admin/remove-member.page'
import AdminTeamPage from '#page-objects/admin/team.page'
import { signInAs } from '#support/admin-session'
import { isMockStack } from '#support/mock-stack'
import { createTeam, newTeamNamed } from '#support/teams'

const describeOnMockStack = isMockStack() ? describe : describe.skip

const SECOND_ADMIN = { search: 'bashir', displayName: 'Bashir Nasser' }
const SIGNED_IN = { search: 'dev user', displayName: 'Dev User' }

const ACTION_ADDED_A_MEMBER = 'Added a member'

async function addMemberAsAdmin(teamSlug, person, role) {
  await AdminAddMemberPage.open(teamSlug)
  await AdminAddMemberPage.add({ ...person, role })
  await expect(AdminTeamPage.notification).toBeDisplayed()
}

describeOnMockStack('Platform Admin: the audit log', function () {
  this.timeout(90000)

  const teamX = newTeamNamed('audit x', 'JAX')
  let teamXId

  before(async () => {
    await signInAs('admin')

    // Another Admin joins, the Platform Admin leaves, then tries to add
    // themselves back (refused).
    const slugX = await createTeam(teamX)
    await addMemberAsAdmin(slugX, SECOND_ADMIN, 'admin')
    await AdminTeamPage.removeLink('Dev User').click()
    await AdminRemoveMemberPage.confirm()
    await expect(AdminTeamPage.notification).toBeDisplayed()
    await AdminAddMemberPage.open(slugX)
    await AdminAddMemberPage.add({ ...SIGNED_IN, role: 'admin' })
    await expect(AdminAddMemberPage.errorSummary).toBeDisplayed()

    await AdminTeamPage.open(slugX)
    teamXId = await AdminTeamPage.teamIdFromAuditLink()
  })

  it('shows who did what to which team, with the outcome as text', async () => {
    await AdminAuditPage.open(`?team=${teamXId}`)
    const events = await AdminAuditPage.events()

    const added = events.find(
      (event) =>
        event.action.includes(ACTION_ADDED_A_MEMBER) &&
        event.action.includes(`Person affected: ${SECOND_ADMIN.displayName}`)
    )

    // One row, every column: date, who, action, team, environment, outcome.
    await expect(added).toEqual(
      expect.objectContaining({
        when: expect.stringMatching(/\S/),
        who: expect.stringContaining('Dev User'),
        action: expect.stringContaining(ACTION_ADDED_A_MEMBER),
        team: teamX.name,
        environment: expect.stringMatching(/\S/),
        outcome: 'Done'
      })
    )
    await expect(added.who).toContain('Platform Admin')

    const selfAdd = events.find((event) =>
      event.action.includes('Refused: adding yourself to a team')
    )

    await expect(selfAdd).toEqual(
      expect.objectContaining({ team: teamX.name, outcome: 'Refused' })
    )

    const removed = events.find(
      (event) =>
        event.action.includes('Removed a member') &&
        event.who.includes('Dev User')
    )

    await expect(removed).toEqual(
      expect.objectContaining({ team: teamX.name, outcome: 'Done' })
    )
  })
})
