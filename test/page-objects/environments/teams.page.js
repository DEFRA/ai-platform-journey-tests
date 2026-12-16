import { $ } from '@wdio/globals'
import { Page } from '#page-objects/page'

// A team's Environments page, with the select that chooses another of the
// person's teams (more than one team). `/environments` itself opens the team
// they used last, or their first.
class TeamsPage extends Page {
  open() {
    return super.open('/environments')
  }

  get teamSelect() {
    return $('[data-testid="team-switcher"] select')
  }

  teamOption(teamName) {
    return this.teamSelect.$(`option=${teamName}`)
  }

  // The team's slug: the value of its option, which is what the switcher
  // submits and what the team's address ends in.
  teamSlug(teamName) {
    return this.teamOption(teamName).getAttribute('value')
  }

  // With script, choosing a team goes to it, unless it is already the chosen
  // one; the select has no button to press.
  chooseTeam(teamName) {
    return this.teamSelect.selectByVisibleText(teamName)
  }
}

export default new TeamsPage()
