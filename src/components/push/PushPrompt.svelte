<script lang="ts">
  import { page } from '$app/stores';
  import { hasWebFeature } from '$lib/features';
  import { onMount } from 'svelte';
  import { consent } from '$lib/consent';
  import { disablePush, dismissedRecently, enablePush, pushState, rememberDismiss, type PushState } from '$lib/push';

  /**
   * 'card': a soft ask at the end of an article, shown only when push can work,
   * has not been answered, and the cookie banner is out of the way.
   * 'setting': an on/off row for the reader's account page.
   */
  export let variant: 'card' | 'setting' = 'card';

  let state: PushState = 'unsupported';
  let ready = false;
  let busy = false;
  let error = '';
  let hidden = false;

  onMount(async () => {
    state = await pushState();
    hidden = variant === 'card' && dismissedRecently();
    ready = true;
  });

  async function enable() {
    if (busy) return;
    busy = true; error = '';
    try {
      state = await enablePush();
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : '';
      // Browser-level refusals (private/incognito windows, blocked push service) read as gibberish; say what to do instead.
      error = /permission denied|incognito|push service|AbortError|not supported/i.test(text)
        ? 'Browser ini belum bisa menerima notifikasi (misalnya di mode penyamaran). Coba dari jendela browser biasa.'
        : cause instanceof TypeError || !text
          ? 'Notifikasi belum aktif. Periksa koneksimu, lalu coba lagi.'
          : text;
    } finally { busy = false; }
  }

  async function disable() {
    if (busy) return;
    busy = true; error = '';
    try {
      state = await disablePush();
    } catch {
      error = 'Notifikasi belum bisa dimatikan. Periksa koneksimu, lalu coba lagi.';
    } finally { busy = false; }
  }

  function later() {
    rememberDismiss();
    hidden = true;
  }

  $: showCard = ready && !hidden && $consent !== null && state === 'available';

  // Only on a site that offers it (WEB_FEATURES).
  $: featureOn = hasWebFeature($page.data.site?.features, 'push');
  $: siteName = $page.data.settings?.site_name ?? 'Mokultur';
</script>

{#if featureOn}
{#if variant === 'card'}
  {#if showCard}
    <aside class="push-card" aria-label="Notifikasi berita">
      <span class="push-card__icon" aria-hidden="true"><i class="bi bi-bell-fill"></i></span>
      <div class="push-card__text">
        <p class="push-card__title">Dapat kabar penting duluan</p>
        <p>Hasil pertandingan dan berita besar langsung muncul di perangkatmu. Bisa dimatikan kapan saja.</p>
        {#if error}<p class="push-card__error" role="alert">{error}</p>{/if}
      </div>
      <div class="push-card__actions">
        <button type="button" class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={busy} aria-disabled={busy} on:click={enable}>{busy ? 'Mengaktifkan…' : 'Aktifkan notifikasi'}</button>
        <button type="button" class="theme-btn theme-btn--ghost theme-btn--sm" on:click={later}>Nanti</button>
      </div>
    </aside>
  {/if}
{:else}
  <div class="push-setting">
    <div>
      <strong>Notifikasi push</strong>
      <p class="push-setting__state" role="status">
        {#if !ready}Memeriksa browser ini…
        {:else if state === 'subscribed'}Aktif di perangkat ini. Kamu akan menerima berita penting dan hasil pertandingan.
        {:else if state === 'denied'}Diblokir oleh browser. Izinkan notifikasi untuk {$page.url.host} di pengaturan situs browser.
        {:else if state === 'unsupported'}Browser ini belum mendukung notifikasi. Di iPhone, tambahkan {siteName} ke Layar Utama dulu.
        {:else}Belum aktif di perangkat ini.{/if}
      </p>
      {#if error}<p class="reader-error push-setting__error" role="alert">{error}</p>{/if}
    </div>
    {#if ready && (state === 'subscribed' || state === 'available')}
      <button
        type="button"
        class="theme-btn theme-btn--sm {state === 'subscribed' ? 'theme-btn--see-all' : 'theme-btn--primary'}"
        class:is-loading={busy}
        aria-disabled={busy}
        on:click={state === 'subscribed' ? disable : enable}
      >{busy ? 'Memproses…' : state === 'subscribed' ? 'Matikan' : 'Aktifkan'}</button>
    {/if}
  </div>
{/if}
{/if}

<style>
  .push-card {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin: 1rem 0 0;
    padding: 1rem 1.1rem;
    border-radius: 18px;
    color: #fff;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--site-accent-glow, #f1ff32) 26%, transparent), transparent 45%),
      linear-gradient(135deg, var(--site-dark, #0d0d0d), #101827 60%, #1f2937);
  }
  .push-card__icon { display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px; border-radius: 12px; background: var(--site-primary, #f1ff32); color: var(--site-primary-contrast, #111); font-size: 1.1rem; }
  .push-card__text { flex: 1; min-width: 0; }
  .push-card__text p { margin: 0; color: rgba(255, 255, 255, 0.78); font-size: 0.8125rem; line-height: 1.5; }
  .push-card__text .push-card__title { margin-bottom: 0.15rem; color: #fff; font-size: 0.9375rem; font-weight: 800; }
  .push-card__text .push-card__error { margin-top: 0.35rem; color: #fca5a5; }
  .push-card__actions { display: flex; flex-direction: column; align-items: stretch; gap: 0.35rem; flex: none; }
  .push-card button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }

  .push-setting { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .push-setting strong { font-size: 0.9375rem; }
  .push-setting__state,
  .push-setting__error { margin: 0.2rem 0 0; font-size: 0.8125rem; line-height: 1.5; }
  .push-setting__state { color: var(--bs-secondary-color, #6b7280); }
  .push-setting > button { flex: none; }

  @media (max-width: 575px) {
    .push-card { flex-wrap: wrap; }
    .push-card__text { flex-basis: calc(100% - 60px); }
    .push-card__actions { flex: 1 1 100%; flex-direction: row; }
    .push-card__actions button:first-child { flex: 1; }
  }
  @media (max-width: 767px) {
    .push-card .theme-btn { min-height: 44px; }
  }
</style>
