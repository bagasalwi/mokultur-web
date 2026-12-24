<script lang="ts">
  /** What the reader sees after opening the confirm or unsubscribe link in one of our emails. */
  import { page } from '$app/stores';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import NewsletterSignup from '$components/sidebar/NewsletterSignup.svelte';

  export let action: 'confirm' | 'unsubscribe';
  /** `failed` is trouble on our side; without it, `ok: false` means the link itself is not known. */
  export let data: { ok: boolean; email: string | null; failed?: boolean };

  const PAGES = {
    confirm: {
      path: '/newsletter/konfirmasi',
      name: 'Konfirmasi langganan',
      titles: { done: 'Langganan aktif!', invalid: 'Tautan tidak berlaku', failed: 'Konfirmasi belum berhasil' },
    },
    unsubscribe: {
      path: '/newsletter/berhenti',
      name: 'Berhenti berlangganan',
      titles: { done: 'Kamu sudah berhenti berlangganan', invalid: 'Tautan tidak berlaku', failed: 'Permintaanmu belum diproses' },
    },
  };

  let outcome: 'done' | 'invalid' | 'failed';
  $: outcome = data.ok ? 'done' : data.failed ? 'failed' : 'invalid';
  $: info = PAGES[action];
  $: title = info.titles[outcome];
  $: trail = [{ name: info.name, path: info.path }];
  $: siteName = $page.data.settings?.site_name ?? 'Mokultur';
  $: icon = {
    done: action === 'confirm' ? 'bi-envelope-check' : 'bi-envelope-dash',
    invalid: 'bi-link-45deg',
    failed: 'bi-exclamation-circle',
  }[outcome];
  // Signing up again is the way back after stopping, or after a confirm link that no longer works.
  $: offersSignup = action === 'confirm' ? outcome === 'invalid' : outcome === 'done';
</script>

<Seo {title} description="{info.name} rangkuman mingguan {siteName}." path={info.path} robots="noindex, nofollow" {trail} />

<div class="page-shell container-xl">
  <PageHeader {title} {trail} />

  <div class="nlp">
    <div class="nlp-state">
      <span class="nlp-icon" class:nlp-icon--off={outcome !== 'done' || action !== 'confirm'} aria-hidden="true"><i class="bi {icon}"></i></span>
      <div class="nlp-text">
        {#if outcome === 'done' && action === 'confirm'}
          <p>Mulai Senin depan, rangkuman berita anime, game, dan event yang paling banyak dibaca akan dikirim ke <strong>{data.email ?? 'emailmu'}</strong>.</p>
          <a class="theme-btn theme-btn--primary" href="/">Baca berita terbaru</a>
        {:else if outcome === 'done'}
          <p><strong>{data.email ?? 'Emailmu'}</strong> tidak akan menerima rangkuman mingguan lagi. Kalau berubah pikiran, daftar ulang kapan saja.</p>
        {:else if outcome === 'failed'}
          <p>Server kami sedang bermasalah, jadi {action === 'confirm' ? 'langgananmu belum bisa dikonfirmasi' : 'permintaanmu untuk berhenti belum bisa diproses'}. Coba lagi dalam beberapa menit, tautannya tetap berlaku.</p>
          <a class="theme-btn theme-btn--dark" href="{$page.url.pathname}{$page.url.search}" data-sveltekit-reload><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Coba lagi</a>
        {:else if action === 'confirm'}
          <p>Tautannya tidak lengkap atau tidak kami kenali. Klik lagi tombol di email konfirmasi, atau daftar ulang di bawah untuk menerima email baru.</p>
        {:else}
          <p>Tautannya tidak lengkap atau tidak kami kenali, jadi langgananmu tidak berubah. Buka lagi tautan berhenti berlangganan di email terakhir dari kami. Kalau tetap gagal, hubungi kami.</p>
          <a class="theme-btn theme-btn--dark" href="/contact">Hubungi kami</a>
        {/if}
      </div>
    </div>

    {#if offersSignup}
      <NewsletterSignup variant="card" source={action === 'confirm' ? 'relink' : 'resubscribe'} />
    {/if}
  </div>
</div>

<style>
  .nlp {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 1.75rem;
    max-width: 640px;
    min-height: 45vh;
  }
  .nlp-state { display: flex; align-items: flex-start; gap: 1rem; }
  .nlp-icon {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
    font-size: 1.375rem;
  }
  .nlp-icon--off { background: var(--bs-tertiary-bg, #f3f4f6); color: var(--bs-secondary-color, #374151); }
  .nlp-text { min-width: 0; }
  .nlp-text p { margin: 0; color: var(--bs-secondary-color, #4b5563); font-size: 0.9375rem; line-height: 1.6; overflow-wrap: anywhere; }
  .nlp-text p + a { margin-top: 1rem; }
  .nlp-text strong { color: var(--bs-body-color, #111111); }
</style>
