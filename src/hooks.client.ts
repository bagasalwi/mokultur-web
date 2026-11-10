import type { HandleClientError } from '@sveltejs/kit';
import { isHydrated } from '$lib/hydration';

/*
 * Every page arrives fully rendered by the server. If hydrating it then fails
 * (nearly always a JS chunk that will not load: a deploy removed it, the
 * connection dropped, or Googlebot's renderer skipped one of the ~50 files a
 * page needs), SvelteKit throws the server's HTML away and draws the root
 * error page in its place. An article became "500 - Internal Error", Google
 * indexed that, and since every such page reads the same it filed unrelated
 * articles as duplicates of each other.
 *
 * The server's page is the better one to keep. SvelteKit waits for this hook
 * before it draws the error page, so until the first page has hydrated the
 * hook never answers: the HTML stays as it was, readable and with links that
 * work as plain links, only without client-side behaviour.
 *
 * Once hydrated nothing changes: a failed client-side navigation still gets
 * SvelteKit's own handling (a full page load when a new build is out, the
 * error page otherwise).
 */
export const handleError: HandleClientError = ({ error }) => {
  console.error(error);
  if (!isHydrated()) return new Promise<never>(() => {});
  return undefined;
};
