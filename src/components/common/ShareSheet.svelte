<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { modal } from '$lib/modal';

  /** Page URL being shared. Absolute, so the copied link works off-site. */
  export let url: string;
  export let title = '';
  /** Lets each page match the sheet's trigger to its own button row. */
  export let triggerClass = 'theme-btn theme-btn--surface theme-btn--sm';
  export let triggerLabel = 'Bagikan';

  let open = false;
  let copied = false;
  let copyFailed = false;
  let copyTimer: ReturnType<typeof setTimeout>;

  $: encUrl = encodeURIComponent(url);
  $: encText = encodeURIComponent(`${title ? `${title} ` : ''}${url}`);

  function close() {
    open = false;
    copyFailed = false;
  }

  async function copyLink() {
    copyFailed = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (copied = false), 2000);
    } catch {
      copied = false;
      copyFailed = true;
    }
  }

  /**
   * Native share sheet where the browser offers one (mostly mobile); the
   * dialog's own options are the fallback everywhere else.
   */
  async function nativeShare() {
    if (!canNativeShare) return;
    try {
      await navigator.share({ title, url });
      close();
    } catch {
      // Sheet dismissed — leave the dialog open so the other options remain.
    }
  }

  /**
   * Resolved on the client only. The component server-renders, where there is
   * no `navigator`; testing it in the template would also run during SSR, and
   * `navigator.share` is typed as always-present so a truthiness check does not
   * narrow anything.
   */
  let canNativeShare = false;
  onMount(() => {
    canNativeShare = typeof navigator.share === 'function';
  });

  onDestroy(() => clearTimeout(copyTimer));
</script>

<button type="button" class={triggerClass} on:click={() => (open = true)} aria-label={triggerLabel || 'Bagikan artikel'} aria-haspopup="dialog">
  <i class="bi bi-share-fill" aria-hidden="true"></i> <span>{triggerLabel}</span>
</button>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="share-dialog" on:click={close}>
    <div
      class="share-dialog__panel"
      role="dialog"
      aria-modal="true"
      aria-label="Bagikan"
      tabindex="-1"
      use:modal={close}
      on:click|stopPropagation
    >
      <div class="share-dialog__head">
        <h2 class="share-dialog__title">Bagikan</h2>
        <button type="button" class="share-dialog__close" on:click={close} aria-label="Tutup">
          <i class="bi bi-x-lg" aria-hidden="true"></i>
        </button>
      </div>

      <!-- Page-specific extras (e.g. the anime image downloads) go above the links. -->
      <slot name="extra" {close} />

      <p class="share-dialog__label">Bagikan tautan</p>
      <div class="share-dialog__links">
        {#if canNativeShare}
          <button type="button" class="share-dialog__link" on:click={nativeShare}>
            <i class="bi bi-share-fill" aria-hidden="true"></i> Lainnya
          </button>
        {/if}
        <button type="button" class="share-dialog__link" on:click={copyLink}>
          <i class="bi {copied ? 'bi-check-lg' : 'bi-link-45deg'}" aria-hidden="true"></i>
          {copied ? 'Tersalin' : 'Salin tautan'}
        </button>
        <a class="share-dialog__link" href={`https://wa.me/?text=${encText}`} target="_blank" rel="noopener">
          <i class="bi bi-whatsapp" style="color:#25d366" aria-hidden="true"></i> WhatsApp
        </a>
        <a class="share-dialog__link" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encUrl}`} target="_blank" rel="noopener">
          <i class="bi bi-twitter-x" aria-hidden="true"></i> X
        </a>
        <a class="share-dialog__link" href={`https://www.facebook.com/sharer/sharer.php?u=${encUrl}`} target="_blank" rel="noopener">
          <i class="bi bi-facebook" style="color:#1877f2" aria-hidden="true"></i> Facebook
        </a>
      </div>
      <p class={copyFailed ? 'share-dialog__status' : 'visually-hidden'} role="status">
        {copied ? 'Tautan tersalin' : copyFailed ? 'Tautan belum tersalin. Salin alamatnya dari bilah browser.' : ''}
      </p>
    </div>
  </div>
{/if}

<style>
  .share-dialog {
    position: fixed;
    inset: 0;
    z-index: 1080;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(2px);
  }

  .share-dialog__panel {
    width: min(420px, 100%);
    padding: 1.25rem;
    border-radius: 18px;
    background: var(--bs-body-bg, #fff);
    /*
     * Stated explicitly, not inherited.
     *
     * The dialog renders in place rather than portalled to <body>, so it picks
     * up the colour of whatever contains its trigger. Opened from a button
     * inside a dark hero, every label here — which uses `color: inherit` —
     * turned white on the panel's white background and vanished.
     */
    color: var(--bs-body-color, #212529);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    outline: none;
  }

  .share-dialog__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .share-dialog__title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .share-dialog__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin: -0.4rem -0.4rem -0.4rem 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: color-mix(in srgb, currentColor 8%, transparent);
    color: inherit;
  }

  .share-dialog__close:hover {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }

  /* The label and the download link are global inside the panel: a page puts
     its own ones in the `extra` slot, where scoped rules do not reach. */
  .share-dialog__panel :global(.share-dialog__label) {
    margin: 0 0 0.35rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--bs-secondary-color, #6c757d);
  }

  .share-dialog__panel :global(.share-dialog__download) {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 44px;
    margin-bottom: 0.75rem;
    padding: 0.6rem 0.9rem;
    border: 1px solid var(--bs-border-color, #dee2e6);
    border-radius: 12px;
    color: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
  }

  .share-dialog__panel :global(.share-dialog__download:hover) {
    background: color-mix(in srgb, currentColor 6%, transparent);
  }

  .share-dialog__panel :global(.share-dialog__download small) {
    display: block;
    color: var(--bs-secondary-color, #6c757d);
    font-size: 0.8125rem;
    font-weight: 400;
  }

  .share-dialog__status {
    margin: 0.5rem 0 0;
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .share-dialog__links {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .share-dialog__link {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    width: 100%;
    min-height: 44px;
    padding: 0.55rem 0.6rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    text-align: left;
    text-decoration: none;
  }

  .share-dialog__link:hover {
    background: color-mix(in srgb, currentColor 6%, transparent);
    color: inherit;
  }

  @media (max-width: 575.98px) {
    .share-dialog {
      align-items: flex-end;
      padding: 0;
    }

    .share-dialog__panel {
      width: 100%;
      border-radius: 18px 18px 0 0;
    }
  }
</style>
