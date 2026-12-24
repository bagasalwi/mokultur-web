<script lang="ts">
  import { onDestroy, onMount } from 'svelte';

  /** Same-origin story.png for this article. */
  export let src: string;
  export let title = '';
  export let filename = 'story.png';
  export let close: () => void = () => {};

  let file: File | null = null;
  let preview = '';
  let state: 'loading' | 'ready' | 'error' = 'loading';
  let canShareFile = false;
  let sharing = false;
  let message = '';
  let closed = false;

  /**
   * Fetched as soon as the sheet opens, not on tap: iOS only lets
   * `navigator.share` run inside the tap's own gesture, and a 1–2 s render
   * in between would cost that permission.
   */
  async function load() {
    state = 'loading';
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      if (closed) return;
      file = new File([blob], filename, { type: 'image/png' });
      preview = URL.createObjectURL(blob);
      canShareFile = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      state = 'ready';
    } catch {
      state = 'error';
    }
  }

  onMount(() => {
    void load();
  });

  onDestroy(() => {
    closed = true;
    if (preview) URL.revokeObjectURL(preview);
  });

  async function share() {
    if (!file || sharing) return;
    sharing = true;
    message = '';
    try {
      await navigator.share({ files: [file], title });
      close();
    } catch (cause) {
      // Dismissing the system sheet is not an error worth reporting.
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        message = 'Tidak bisa membuka menu bagikan. Unduh gambarnya, lalu unggah dari Instagram.';
      }
    } finally {
      sharing = false;
    }
  }
</script>

<p class="story__label">Instagram Story</p>
<div class="story">
  <div class="story__preview" class:is-loading={state === 'loading'}>
    {#if state === 'ready'}
      <img src={preview} alt="Pratinjau story artikel" width="1080" height="1920" />
    {:else if state === 'error'}
      <i class="bi bi-image" aria-hidden="true"></i>
    {/if}
  </div>
  <div class="story__body">
    {#if state === 'error'}
      <p class="story__note" role="alert">Gambar story belum bisa dibuat. Coba lagi sebentar lagi.</p>
      <button type="button" class="theme-btn theme-btn--see-all theme-btn--sm story__btn" on:click={load}>Coba lagi</button>
    {:else}
      {#if canShareFile}
        <button type="button" class="theme-btn theme-btn--primary theme-btn--sm story__btn" on:click={share} disabled={state !== 'ready' || sharing}>
          <i class="bi bi-instagram" aria-hidden="true"></i>
          {sharing ? 'Membuka…' : 'Bagikan ke Story'}
        </button>
      {/if}
      <a class="theme-btn {canShareFile ? 'theme-btn--see-all' : 'theme-btn--primary'} theme-btn--sm story__btn" href={src} download={filename} aria-disabled={state !== 'ready'} on:click={close}>
        <i class="bi bi-download" aria-hidden="true"></i>
        {state === 'loading' ? 'Menyiapkan gambar…' : 'Unduh gambar'}
      </a>
      <p class="story__note">1080 × 1920 · Tambahkan stiker Link di Instagram lalu tempel tautan artikel.</p>
      {#if message}<p class="story__note story__note--error" role="alert">{message}</p>{/if}
    {/if}
  </div>
</div>

<style>
  /* Lives in the sheet's slot, so ShareSheet's scoped rules do not reach it. */
  .story__label {
    margin: 0 0 0.5rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--bs-secondary-color, #6c757d);
  }

  .story {
    display: flex;
    gap: 0.9rem;
    align-items: stretch;
    margin-bottom: 1.15rem;
    padding-bottom: 1.15rem;
    border-bottom: 1px solid var(--bs-border-color, #dee2e6);
  }

  .story__preview {
    flex: 0 0 84px;
    aspect-ratio: 9 / 16;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: 8px;
    background: #f0f0f0;
    color: #6b7280;
  }

  .story__preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .story__preview.is-loading {
    background: linear-gradient(100deg, #f0f0f0 30%, #e6e6e6 50%, #f0f0f0 70%) 0 0 / 200% 100%;
    animation: story-shimmer 1.2s linear infinite;
  }

  .story__body {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.5rem;
    min-width: 0;
    flex: 1;
  }

  .story__btn { min-height: 44px; box-shadow: none; }
  .story__btn:focus-visible { outline: 3px solid var(--site-dark, #111111); outline-offset: 2px; }
  .story__btn:disabled,
  .story__btn[aria-disabled='true'] { opacity: 0.6; pointer-events: none; }

  .story__note {
    margin: 0;
    font-size: 0.75rem;
    line-height: 1.45;
    color: var(--bs-secondary-color, #6c757d);
  }

  .story__note--error { color: #a32121; }

  @keyframes story-shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .story__preview.is-loading { animation: none; } }
</style>
