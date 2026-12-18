/**
 * Whether an address path is a team's Environments overview itself:
 * `/environments/{slug}`, with or without a trailing slash, and not one of the
 * team's environment or change pages below it.
 * @param {string} pathname
 * @param {string} slug
 * @returns {boolean}
 */
export function isTeamOverviewPath(pathname, slug) {
  return (
    pathname === `/environments/${slug}` ||
    pathname === `/environments/${slug}/`
  )
}
