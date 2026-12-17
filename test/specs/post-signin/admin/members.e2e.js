import { browser, expect } from '@wdio/globals'

import AdminAddMemberPage from '#page-objects/admin/add-member.page'
import AdminRemoveMemberPage from '#page-objects/admin/remove-member.page'
import AdminTeamPage from '#page-objects/admin/team.page'
import { signInAs } from '#support/admin-session'
import { isMockStack, markTeamPendingRemoval } from '#support/mock-stack'
import { disableTeam } from '#support/team-lifecycle'
import { createTeam, newTeamNamed } from '#support/teams'

const describeOnMockStack = isMockStack() ? describe : describe.skip

// People in the backend's fictional directory (a fixture, never a real person).
const MEMBER = { search: 'journey test', displayName: 'Journey Test Member' }
const SECOND_ADMIN = { search: 'bashir', displayName: 'Bashir Nasser' }
// The person who signs in: they are in the directory because they have signed in.
const SIGNED_IN = { search: 'dev user', displayName: 'Dev User' }

const KEPT_ADMIN_TEXT = 'A team must keep at least one admin'

async function memberNamesAndRoles() {
  return (await AdminTeamPage.members()).map(({ name, role }) => ({
    name,
    role
  }))
}

describeOnMockStack(
  'Platform Admin: adding and removing the members of a team',
  () => {
    let teamSlug
    const team = newTeamNamed('members', 'JTM')

    before(async () => {
      await signInAs('admin')
      teamSlug = await createTeam(team)
    })

    describe('a Platform Admin who is in the team', () => {
      it('adds another Admin and shows them at once', async () => {
        await AdminAddMemberPage.open(teamSlug)
        await AdminAddMemberPage.add({ ...SECOND_ADMIN, role: 'admin' })

        await expect(AdminTeamPage.pageHeading).toHaveText(team.name)
        await expect(AdminTeamPage.notification).toHaveText(
          expect.stringContaining(`${SECOND_ADMIN.displayName} has been added`)
        )
        await expect(await memberNamesAndRoles()).toEqual(
          expect.arrayContaining([
            { name: 'Dev User (you)', role: 'Admin' },
            { name: SECOND_ADMIN.displayName, role: 'Admin' }
          ])
        )
      })

      it('removes themselves, as the team keeps another Admin', async () => {
        await AdminTeamPage.removeLink('Dev User').click()

        await expect(AdminRemoveMemberPage.warning).toHaveText(
          expect.stringContaining(
            'Removing someone does not change the team’s credentials'
          )
        )
        await expect(AdminRemoveMemberPage.warning).toHaveText(
          expect.stringContaining(
            'up to 2 hours, and Disable credentials stops calls now.'
          )
        )
        await AdminRemoveMemberPage.confirm()

        await expect(AdminTeamPage.notification).toHaveText(
          expect.stringContaining(`You have been removed from ${team.name}`)
        )
        await expect(await memberNamesAndRoles()).toEqual([
          { name: SECOND_ADMIN.displayName, role: 'Admin' }
        ])
      })
    })

    describe('a Platform Admin who is not in the team', () => {
      it('adds a person from the directory as a Member and shows them at once', async () => {
        await AdminTeamPage.addMemberButton.click()
        await AdminAddMemberPage.add({ ...MEMBER, role: 'user' })

        await expect(AdminTeamPage.notification).toHaveText(
          expect.stringContaining(`${MEMBER.displayName} has been added`)
        )
        await expect(await memberNamesAndRoles()).toEqual(
          expect.arrayContaining([{ name: MEMBER.displayName, role: 'Member' }])
        )
      })

      it('refuses adding themselves and changes nothing', async () => {
        await AdminAddMemberPage.open(teamSlug)
        await AdminAddMemberPage.add({ ...SIGNED_IN, role: 'admin' })

        await expect(AdminAddMemberPage.errorSummary).toHaveText(
          expect.stringContaining('You cannot add yourself to a team')
        )

        await AdminTeamPage.open(teamSlug)
        await expect(AdminTeamPage.memberRows).toBeElementsArrayOfSize(2)
        await expect(await memberNamesAndRoles()).not.toContainEqual(
          expect.objectContaining({ name: expect.stringContaining('Dev User') })
        )
      })

      it('refuses removing the last Admin, says what to do and keeps them', async () => {
        await AdminTeamPage.removeLink(SECOND_ADMIN.displayName).click()
        await AdminRemoveMemberPage.confirm()

        await expect(AdminRemoveMemberPage.errorSummary).toHaveText(
          expect.stringContaining(KEPT_ADMIN_TEXT)
        )
        await expect(browser).toHaveTitle(expect.stringContaining('Error:'))

        await AdminTeamPage.open(teamSlug)
        await expect(await memberNamesAndRoles()).toContainEqual({
          name: SECOND_ADMIN.displayName,
          role: 'Admin'
        })
      })
    })

    for (const status of ['disabled', 'pending-removal']) {
      describe(`a team that is ${status}`, () => {
        it('still lets a Platform Admin add and remove members', async () => {
          const stopped = newTeamNamed(`stopped ${status}`, 'JTS')
          const slug = await createTeam(stopped)

          // Disabled through the real pages; Pending removal has no page yet.
          if (status === 'disabled') {
            await disableTeam(slug)
          } else {
            await markTeamPendingRemoval(slug)
          }

          await AdminAddMemberPage.open(slug)
          await AdminAddMemberPage.add({ ...MEMBER, role: 'user' })
          await expect(AdminTeamPage.notification).toHaveText(
            expect.stringContaining(`${MEMBER.displayName} has been added`)
          )

          await AdminTeamPage.removeLink(MEMBER.displayName).click()
          await AdminRemoveMemberPage.confirm()
          await expect(AdminTeamPage.notification).toHaveText(
            expect.stringContaining(
              `${MEMBER.displayName} has been removed from ${stopped.name}`
            )
          )
          await expect(AdminTeamPage.memberRows).toBeElementsArrayOfSize(1)
        })
      })
    }
  }
)
