import { $ } from '@wdio/globals'
import { Page } from '#page-objects/page'

// Personal access: the keys a person made for trying models on their own.
class PersonalAccessPage extends Page {
  open() {
    return super.open('/manage')
  }

  get lead() {
    return $('[data-testid="access-lead"]')
  }
}

export default new PersonalAccessPage()
