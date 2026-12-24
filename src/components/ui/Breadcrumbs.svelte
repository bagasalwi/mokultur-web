<script lang="ts">
  /**
   * The visible trail above a page title: Beranda, then `trail`, current page
   * last. Give the same array to <Seo>, so page and structured data agree.
   */
  import type { Crumb } from '$lib/seo';

  export let trail: Crumb[];
</script>

<nav class="crumbs" aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Beranda</a></li>
    {#each trail as crumb, i (crumb.path)}
      <li>
        <i class="bi bi-chevron-right" aria-hidden="true"></i>
        {#if i === trail.length - 1}<span aria-current="page">{crumb.name}</span>{:else}<a href={crumb.path}>{crumb.name}</a>{/if}
      </li>
    {/each}
  </ol>
</nav>

<style>
  .crumbs { margin-bottom: 0.75rem; color: #6b7280; font-size: 0.8125rem; }
  ol { display: flex; flex-wrap: wrap; align-items: center; gap: 0 0.4rem; margin: 0; padding: 0; list-style: none; }
  li { display: inline-flex; align-items: center; gap: 0.4rem; min-width: 0; }
  i { flex: none; font-size: 0.65rem; }
  a { display: inline-flex; align-items: center; min-height: 24px; }
  a { color: #4b5563; text-decoration: none; }
  a:hover { color: #1a1a1a; text-decoration: underline; }
  /* The current page fills what is left of the line, and moves down only when that is very little. */
  li:last-child { flex: 1 1 5rem; }
  span { display: block; overflow: hidden; color: #1a1a1a; font-weight: 600; line-height: 24px; text-overflow: ellipsis; white-space: nowrap; }
</style>
