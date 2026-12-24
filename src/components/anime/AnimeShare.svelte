<script lang="ts">
  import ShareSheet from '$components/common/ShareSheet.svelte';
  import { animeShareImageUrl } from '$lib/api';

  /** Page URL being shared. */
  export let url: string;
  export let title = '';
  /** Which list the downloadable image should render. */
  export let list: 'season' | 'episodes' | 'genre' | 'season-year';
  export let year: number | null = null;
  export let genre: string | null = null;
  export let season: string | null = null;

  $: href5 = animeShareImageUrl({ list, year, genre, season, count: 5 });
  $: href3 = animeShareImageUrl({ list, year, genre, season, count: 3 });
</script>

<ShareSheet {url} {title}>
  <svelte:fragment slot="extra" let:close>
    <p class="share-dialog__label">Unduh gambar</p>
    <div class="share-dialog__row">
      <!-- Plain links: the endpoint sends content-disposition: attachment. -->
      <a class="share-dialog__card" href={href5} on:click={close}>
        <span class="share-dialog__card-num">5</span>
        <span class="share-dialog__card-text">Top 5<small>1080 × 1350</small></span>
      </a>
      <a class="share-dialog__card" href={href3} on:click={close}>
        <span class="share-dialog__card-num">3</span>
        <span class="share-dialog__card-text">Top 3<small>1080 × 1350</small></span>
      </a>
    </div>
  </svelte:fragment>
</ShareSheet>

<style>
  .share-dialog__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
    margin-bottom: 1.15rem;
  }

  .share-dialog__card {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.7rem 0.8rem;
    border: 1px solid var(--bs-border-color, #dee2e6);
    border-radius: 12px;
    text-decoration: none;
    color: inherit;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }

  .share-dialog__card:hover {
    border-color: var(--site-dark, #111111);
    background: rgba(0, 0, 0, 0.03);
  }

  .share-dialog__card-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.1rem;
    height: 2.1rem;
    flex-shrink: 0;
    border-radius: 0.5rem;
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
    font-weight: 800;
    font-size: 1rem;
  }

  .share-dialog__card-text {
    display: flex;
    flex-direction: column;
    font-size: 0.9rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .share-dialog__card-text small {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--bs-secondary-color, #6c757d);
  }
</style>
