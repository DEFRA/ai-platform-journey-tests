import { $ } from '@wdio/globals'

// The slim band under the menu on every team page: the team the person is
// working in, and a Change team link when they have more than one.
class TeamBar {
  get root() {
    return $('[data-testid="team-bar"]')
  }

  get teamName() {
    return $('[data-testid="team-bar-name"]')
  }

  get changeTeamLink() {
    return $('[data-testid="team-bar-change"]')
  }
}

export default new TeamBar()
