<script lang="ts">
  /**
   * The header every directory, listing and utility page opens with: trail,
   * title, one line of context, hairline. Filters go in the default slot, a
   * search form or follow button in `tools`.
   */
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import type { Crumb } from '$lib/seo';

  export let title: string;
  export let description = '';
  export let trail: Crumb[] = [];
  /** Seputar Otaku theme only, see ChannelTitle. */
  export let lead: string | null = null;
  export let mark: string | null = null;
</script>

<header class="page-head">
  {#if trail.length}<Breadcrumbs {trail} />{/if}
  <div class="page-head__row">
    <div class="page-head__text">
      <h1><ChannelTitle {title} {lead} {mark} /></h1>
      {#if description}<p class="page-head__desc">{description}</p>{/if}
      {#if $$slots.meta}<p class="page-head__meta"><slot name="meta" /></p>{/if}
    </div>
    {#if $$slots.tools}<div class="page-head__tools"><slot name="tools" /></div>{/if}
  </div>
  <slot />
</header>

<style>
  .page-head { margin-bottom: 1.75rem; padding-bottom: 1.25rem; border-bottom: 1px solid #ececec; }
  .page-head__row { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem 2rem; }
  .page-head__text { flex: 1 1 380px; min-width: 0; }
  h1 {
    margin: 0;
    font-size: clamp(1.75rem, 3vw, 2.25rem);
    font-weight: 800;
    letter-spacing: -0.025em;
    line-height: 1.1;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  .page-head__desc { max-width: 65ch; margin: 0.5rem 0 0; color: #4b5563; font-size: 0.9375rem; line-height: 1.55; }
  /* Every item starts with a dot; the clip hides the one that opens a line. */
  .page-head__meta { display: flex; flex-wrap: wrap; gap: 0.25rem 0; margin: 0.6rem 0 0 -1.35rem; color: #6b7280; font-size: 0.8125rem; font-variant-numeric: tabular-nums; clip-path: inset(-4px -4px -4px 1.35rem); }
  .page-head__meta:empty { display: none; }
  .page-head__meta > :global(span) { position: relative; padding-left: 1.35rem; }
  .page-head__meta > :global(span::before) { content: '·'; position: absolute; left: 0; width: 1.35rem; color: #9ca3af; text-align: center; }
  .page-head__tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }

  @media (max-width: 575px) {
    .page-head__tools { width: 100%; }
  }
</style>
