import { $ } from '@wdio/globals'
import { Page } from '#page-objects/page'

// The pages a team Admin reaches from a client secret's View, Rotate and
// Revoke links: a question first, then what the answer gives (the secret
// shown once, the new secret, or the list again).
class ClientSecretActionPage extends Page {
  get reasonField() {
    return $('#reason')
  }

  // The one button of the question page: View, Yes rotate or Continue.
  get submitButton() {
    return $('main form button.govuk-button')
  }

  // The secret itself, on the page that shows it once.
  get shownSecret() {
    return $('#credential-key')
  }
}

export default new ClientSecretActionPage()
