import assert from 'node:assert/strict'
import test from 'node:test'
import { isTeamOverviewPath } from './team-address.js'

await test('the team’s overview is its path, with or without a trailing slash', () => {
  assert.equal(isTeamOverviewPath('/environments/team-a', 'team-a'), true)
  assert.equal(isTeamOverviewPath('/environments/team-a/', 'team-a'), true)
})

await test('the page of the team the person was already on counts as arrived', () => {
  // The switcher does not submit for a team that is already selected, so the
  // address never changes: it must match as it stands, not as a change.
  const before = '/environments/team-a'

  assert.equal(isTeamOverviewPath(before, 'team-a'), true)
})

await test('another team’s overview is not the chosen team’s', () => {
  assert.equal(isTeamOverviewPath('/environments/team-b', 'team-a'), false)
  assert.equal(isTeamOverviewPath('/environments/team-ab', 'team-a'), false)
})

await test('the bare Environments page and the pages below the overview are not it', () => {
  assert.equal(isTeamOverviewPath('/environments', 'team-a'), false)
  assert.equal(
    isTeamOverviewPath('/environments/team-a/infradev', 'team-a'),
    false
  )
})
