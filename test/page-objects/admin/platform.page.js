import { $, $$ } from '@wdio/globals'
import { Page } from '#page-objects/page'
import { readEach } from '#support/element-values'

// The Platform deployments tab: a card for each environment with the release
// it runs and a Deploy button, the deployments in progress and the recent
// ones. A deployment in progress turns that card's Deploy off.
class AdminPlatformPage extends Page {
  open() {
    return super.open('/admin/platform')
  }

  get notification() {
    return $('[data-testid="team-notification"]')
  }

  get status() {
    return $('[data-testid="platform-status"]')
  }

  get cards() {
    return $$('[data-testid^="environment-card-"]')
  }

  // The card of an environment, by its code (`infradev`).
  card(code) {
    return $(`[data-testid="environment-card-${code}"]`)
  }

  cardTag(code) {
    return this.card(code).$('[data-testid="card-tag"]')
  }

  cardMessage(code) {
    return this.card(code).$('[data-testid="card-message"]')
  }

  // The release the card says the environment runs.
  release(code) {
    return this.card(code).$(
      './/dt[normalize-space()="Release"]/following-sibling::dd[1]'
    )
  }

  deployedWhen(code) {
    return this.card(code).$('[data-testid="deployed-when"]')
  }

  deployButton(code) {
    return this.card(code).$('[data-testid="deploy"]')
  }

  deployNote(code) {
    return this.card(code).$('[data-testid="deploy-note"]')
  }

  get changesInProgress() {
    return $$('[data-testid="change-in-progress"]')
  }

  get seeProgressLink() {
    return $('[data-testid="see-progress"]')
  }

  get recentChanges() {
    return $$('[data-testid="recent-change"]')
  }

  // What each recent change says, newest first: the change, in its words.
  async recentChangeTexts() {
    const rows = await this.recentChanges.getElements()
    const cells = await readEach(rows, (row) => row.$('./td[2]').getText())

    return cells.map((text) => text.trim())
  }

  // The recent change that says `text`, whose result tag is `Result`.
  recentChange(text) {
    return $(
      `//tr[@data-testid="recent-change"][td[2][contains(normalize-space(), "${text}")]]`
    )
  }
}

export default new AdminPlatformPage()
