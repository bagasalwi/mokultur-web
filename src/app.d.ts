// See https://kit.svelte.dev/docs/types#app
declare global {
  namespace App {
    interface Locals {
      user: AuthUser | null;
      /** The menus or the site settings are missing because the API failed: keep this page out of every cache. */
      incomplete?: boolean;
    }
    interface PageData {
      user?: AuthUser | null;
    }
  }

  interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: string;
    img: string | null;
    username: string | null;
    description: string | null;
    instagram: string | null;
    facebook: string | null;
  }
}

export {};
