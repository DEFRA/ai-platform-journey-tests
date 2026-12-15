import { $ } from '@wdio/globals'

import { readEach } from '#support/element-values'

// The service navigation under the header: Teams, Environments, Usage, Model
// catalogue, Your keys and Help (and Admin for a Platform Admin) once signed
// in; Model catalogue and Help before. Sign in and Sign out sit at its end.
class ServiceNavigation {
  get root() {
    return $('.govuk-service-navigation')
  }

  link(text) {
    return this.root.$(`a=${text}`)
  }

  async linkTexts() {
    const links = await this.root
      .$$('a.govuk-service-navigation__link')
      .getElements()
    const texts = await readEach(links, (link) => link.getText())

    return texts.map((text) => text.trim()).filter(Boolean)
  }
}

export default new ServiceNavigation()
