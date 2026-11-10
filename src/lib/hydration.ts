/**
 * Whether the first page has finished hydrating. The root layout sets it on
 * mount; hooks.client.ts reads it to tell a failure while the server's HTML is
 * still on screen from one during a later client-side navigation.
 */
let hydrated = false;

export function markHydrated(): void {
  hydrated = true;
}

export function isHydrated(): boolean {
  return hydrated;
}
