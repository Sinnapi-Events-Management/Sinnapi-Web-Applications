/**
 * Lets any control (the phone header's search icon, the bottom nav's Search
 * tab, the drawer) open the one site-wide search palette owned by NavSearch,
 * without threading its state through the layout. NavSearch listens; callers
 * dispatch.
 */
export const OPEN_SEARCH_EVENT = 'sinnapi:open-search';

export function openSiteSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
