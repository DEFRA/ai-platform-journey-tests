import { expect } from '@wdio/globals'

import ServiceNavigation from '#components/service-navigation.component'
import { signInAs } from '#support/admin-session'
import { isMockStack } from '#support/mock-stack'

// Needs the local stack (mock sign-in) because it gives and takes away the
// Platform Admin role in the local MongoDB. See the README.
const describeOnMockStack = isMockStack() ? describe : describe.skip

describeOnMockStack('Platform Admin: who can use the Admin area', () => {
  describe('a person who is not a Platform Admin', () => {
    before(async () => {
      await signInAs('non-admin')
    })

    it('does not see the Admin link', async () => {
      await expect(await ServiceNavigation.linkTexts()).not.toContain('Admin')
    })
  })
})
