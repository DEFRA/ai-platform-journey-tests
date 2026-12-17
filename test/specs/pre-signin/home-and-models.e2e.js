import { browser, expect } from '@wdio/globals'

import ModelsPage from '#page-objects/models.page'

const MODEL_SLUG = process.env.JOURNEY_TEST_MODEL_SLUG || 'gpt-4o'

describe('Pre-signin: home and model browsing', () => {
  it('shows a model detail page', async () => {
    await ModelsPage.open()
    await ModelsPage.openModel(MODEL_SLUG)
    await expect(browser).toHaveUrl(
      expect.stringContaining(`/models/${MODEL_SLUG}`)
    )
  })
})
