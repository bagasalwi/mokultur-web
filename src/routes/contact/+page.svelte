<script lang="ts">
  import type { PageData } from './$types';
  import { page } from '$app/stores';
  import { absoluteUrl } from '$lib/seo';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import LatestList from '$components/home/LatestList.svelte';
  import SideCard from '$components/sidebar/SideCard.svelte';
  import SocialFollowCard from '$components/sidebar/SocialFollowCard.svelte';

  export let data: PageData;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: email = data.settings?.contact_email && data.settings.contact_email !== '-' ? data.settings.contact_email : null;
  $: whatsapp = (data.settings?.contact_whatsapp ?? '').replace(/\D/g, '') || null;

  type Kind = { id: string; icon: string; label: string; desc: string; intent: string; fields: string[] };
  const KINDS: Kind[] = [
    {
      id: 'press', icon: 'bi-megaphone', label: 'Press Release',
      desc: 'Kirim rilis untuk dipublikasikan sebagai berita.',
      intent: 'mengirim press release',
      fields: ['Nama brand / perusahaan', 'Topik rilis', 'Tanggal rilis yang diinginkan', 'Link rilis & foto'],
    },
    {
      id: 'event', icon: 'bi-calendar-event', label: 'Liputan Event',
      desc: 'Masuk jadwal event, liputan, atau media partner.',
      intent: 'mendaftarkan event / mengajak liputan',
      fields: ['Nama event', 'Tanggal & jam', 'Lokasi', 'Link tiket / info', 'Poster (link)'],
    },
    {
      id: 'paid', icon: 'bi-stars', label: 'Paid Partnership',
      desc: 'Artikel bersponsor, review produk, atau konten kolaborasi.',
      intent: 'membahas paid partnership',
      fields: ['Nama brand', 'Produk / kampanye', 'Format yang diinginkan', 'Periode tayang', 'Anggaran (opsional)'],
    },
    {
      id: 'campaign', icon: 'bi-broadcast', label: 'Amplifikasi Campaign',
      desc: 'Sebar campaign lewat website dan media sosial.',
      intent: 'membahas amplifikasi campaign',
      fields: ['Nama campaign', 'Kanal yang diinginkan', 'Periode', 'Link materi'],
    },
    {
      id: 'other', icon: 'bi-chat-dots', label: 'Lainnya',
      desc: 'Pertanyaan, koreksi berita, atau ide lain.',
      intent: 'menghubungi redaksi',
      fields: ['Nama', 'Keperluan'],
    },
  ];

  // `?type=event` (e.g. from the event pages) preselects a kind.
  let selected = KINDS.find((k) => k.id === $page.url.searchParams.get('type'))?.id ?? 'press';
  $: kind = KINDS.find((k) => k.id === selected) ?? KINDS[0];

  function message(k: Kind): string {
    return `Halo tim ${siteName}! Saya ingin ${k.intent}.\n\n${k.fields.map((f) => `${f}: `).join('\n')}\n\nTerima kasih.`;
  }
  const waHref = (k: Kind) => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message(k))}` : null);
  const mailHref = (k: Kind) =>
    email ? `mailto:${email}?subject=${encodeURIComponent(`[${k.label}] Kolaborasi dengan ${siteName}`)}&body=${encodeURIComponent(message(k))}` : null;

  $: preview = message(kind);
  $: wa = waHref(kind);
  $: mail = mailHref(kind);

  $: channels = [whatsapp ? 'WhatsApp' : '', email ? 'email' : ''].filter(Boolean).join(' atau ');
  $: intro = channels
    ? `Ceritakan kebutuhanmu. Pilih jenis kolaborasi, lalu kirim lewat ${channels}. Pesannya sudah kami susun, tinggal dilengkapi.`
    : 'Ceritakan kebutuhanmu. Pilih jenis kolaborasi, lalu kirim pesannya lewat akun media sosial kami.';

  const title = 'Kontak & Kolaborasi';
  const trail = [{ name: 'Kontak', path: '/contact' }];
  $: metaDescription = `Hubungi ${siteName} untuk press release, liputan event, paid partnership, dan amplifikasi campaign. Pilih kebutuhanmu, pesan langsung tersusun.`;
  $: contactPoint = [
    ...(email ? [{ '@type': 'ContactPoint', contactType: 'customer support', email, availableLanguage: ['id', 'en'] }] : []),
    ...(whatsapp ? [{ '@type': 'ContactPoint', contactType: 'sales', telephone: `+${whatsapp}`, availableLanguage: ['id'] }] : []),
  ];
  $: contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: title,
    description: metaDescription,
    url: absoluteUrl('/contact'),
    mainEntity: {
      '@type': 'Organization',
      name: siteName,
      url: absoluteUrl('/'),
      ...(contactPoint.length ? { contactPoint } : {}),
    },
  };
</script>

<Seo {title} description={metaDescription} path="/contact" {trail} jsonLd={[contactSchema]} />

<div class="page-shell container-xl">
  <PageHeader title="Kolaborasi dengan {siteName}" mark={siteName} description={intro} {trail} />

  <div class="page-grid">
    <div class="desk-main">
      <section aria-labelledby="step-kind">
        <h2 id="step-kind" class="desk-step"><span class="desk-step__num" aria-hidden="true">1</span> Pilih jenis kolaborasi</h2>
        <div class="desk-kinds" role="radiogroup" aria-labelledby="step-kind">
          {#each KINDS as k (k.id)}
            <label class="desk-kind" class:is-on={selected === k.id}>
              <input type="radio" name="kind" value={k.id} bind:group={selected} />
              <i class="bi {k.icon}" aria-hidden="true"></i>
              <span class="desk-kind__text">
                <strong>{k.label}</strong>
                <small>{k.desc}</small>
              </span>
              <i class="bi bi-check-circle-fill desk-kind__check" aria-hidden="true"></i>
            </label>
          {/each}
        </div>
      </section>

      <section aria-labelledby="step-send">
        <h2 id="step-send" class="desk-step"><span class="desk-step__num" aria-hidden="true">2</span> {channels ? 'Kirim lewat' : 'Kirim pesannya'}</h2>
        {#if channels}
          <div class="desk-send">
            {#if wa}
              <a class="desk-channel desk-channel--wa" href={wa} target="_blank" rel="noopener">
                <i class="bi bi-whatsapp" aria-hidden="true"></i>
                <span><strong>WhatsApp</strong><small>Paling cepat dibalas</small></span>
                <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
              </a>
            {/if}
            {#if mail}
              <a class="desk-channel desk-channel--mail" href={mail}>
                <i class="bi bi-envelope" aria-hidden="true"></i>
                <span><strong>Email</strong><small>{email}</small></span>
                <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
              </a>
            {/if}
          </div>
        {/if}
        <figure class="desk-preview">
          <figcaption>Pesan yang akan terkirim · {kind.label}</figcaption>
          <pre>{preview}</pre>
        </figure>
        <noscript>
          <p class="desk-noscript">Tanpa JavaScript, pesan di atas untuk {kind.label}. Jenis lain:
            {#each KINDS.filter((k) => k.id !== kind.id) as k (k.id)}{@const link = waHref(k) ?? mailHref(k)}{#if link}{' '}<a href={link}>{k.label}</a>{/if}{/each}
          </p>
        </noscript>
      </section>

      <section aria-labelledby="ready-title">
        <SectionHead title="Siapkan ini supaya cepat diproses" headingId="ready-title" />
        <ul class="desk-ready">
          {#each kind.fields as field (field)}<li><i class="bi bi-check2" aria-hidden="true"></i>{field}</li>{/each}
        </ul>
      </section>

      {#if data.recentArticles?.length}
        <section aria-labelledby="work-title">
          <SectionHead title="Liputan terbaru kami" headingId="work-title">
            <a slot="action" class="theme-btn theme-btn--see-all theme-btn--sm" href="/media-partner">Media partner <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
          </SectionHead>
          <LatestList articles={data.recentArticles} />
        </section>
      {/if}
    </div>

    <aside class="page-aside page-aside--sticky" aria-label="Kontak dan media sosial">
      {#if channels}
        <SideCard title="Kanal resmi" headingId="side-channels">
          <dl class="desk-contacts">
            {#if email}<div><dt>Email</dt><dd><a href="mailto:{email}">{email}</a></dd></div>{/if}
            {#if whatsapp}<div><dt>WhatsApp</dt><dd><a href="https://wa.me/{whatsapp}" target="_blank" rel="noopener">+{whatsapp}</a></dd></div>{/if}
          </dl>
        </SideCard>
      {/if}
      <SocialFollowCard socials={data.socials ?? []} {siteName} />
      {#if data.bioLinks?.length}
        <SideCard title="Tautan cepat" headingId="side-links">
          <ul class="desk-links">
            {#each data.bioLinks as link (link.id)}
              <li><a href={link.url} target="_blank" rel="noopener">{link.name}<i class="bi bi-arrow-up-right" aria-hidden="true"></i></a></li>
            {/each}
          </ul>
        </SideCard>
      {/if}
    </aside>
  </div>
</div>

<style>
  .desk-main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem; }

  .desk-step { display: flex; align-items: center; gap: 0.6rem; margin: 0 0 1rem; font-size: 1.1rem; font-weight: 800; letter-spacing: -0.02em; }
  .desk-step__num {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--site-primary, #f1ff32);
    color: var(--site-primary-contrast, #111111);
    font-size: 0.875rem;
    font-weight: 800;
  }

  .desk-kinds { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  .desk-kind {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 0.85rem;
    padding: 1rem 1.1rem;
    border: 1.5px solid var(--bs-border-color, #e5e7eb);
    border-radius: 12px;
    background: var(--bs-body-bg, #ffffff);
    cursor: pointer;
    transition: border-color 160ms ease, background-color 160ms ease;
  }
  .desk-kind:hover { border-color: #9ca3af; }
  .desk-kind input { position: absolute; opacity: 0; pointer-events: none; }
  .desk-kind > i:first-of-type { margin-top: 0.1rem; font-size: 1.25rem; }
  .desk-kind__text { display: grid; gap: 0.2rem; min-width: 0; }
  .desk-kind__text strong { font-size: 0.9375rem; }
  .desk-kind__text small { color: var(--bs-secondary-color, #4b5563); font-size: 0.8125rem; line-height: 1.45; }
  .desk-kind__check { margin-left: auto; color: transparent; font-size: 1.1rem; transition: color 160ms ease; }
  .desk-kind.is-on { border-color: currentColor; background: color-mix(in srgb, var(--site-primary, #f1ff32) 12%, var(--bs-body-bg, #ffffff)); }
  .desk-kind.is-on .desk-kind__check { color: inherit; }
  .desk-kind:has(input:focus-visible) { outline: 3px solid currentColor; outline-offset: 2px; }

  .desk-send { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 0.6rem; }
  .desk-channel {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    min-height: 72px;
    padding: 0.9rem 1.1rem;
    border-radius: 12px;
    text-decoration: none;
    transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1), background-color 160ms ease;
  }
  .desk-channel > i:first-child { font-size: 1.5rem; }
  .desk-channel span { display: grid; min-width: 0; flex: 1; }
  .desk-channel strong { font-size: 1rem; }
  .desk-channel small { font-size: 0.8125rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .desk-channel--wa { background: var(--site-primary, #f1ff32); color: var(--site-primary-contrast, #111); }
  .desk-channel--mail { background: var(--site-dark, #111); color: #fff; }
  .desk-channel--mail:hover { background: color-mix(in srgb, var(--site-dark, #111) 88%, var(--site-primary, #f1ff32)); color: #fff; }
  .desk-channel--wa:hover { color: var(--site-primary-contrast, #111); }
  .desk-channel:active { transform: scale(0.98); }

  .desk-preview { margin: 1rem 0 0; padding: 1rem 1.1rem; border: 1px dashed var(--bs-border-color, #d1d5db); border-radius: 12px; background: var(--bs-tertiary-bg, #fafafa); }
  .desk-preview figcaption { margin-bottom: 0.5rem; color: var(--bs-secondary-color, #4b5563); font-size: 0.75rem; font-weight: 700; }
  .desk-preview pre { margin: 0; font-family: inherit; font-size: 0.875rem; line-height: 1.6; white-space: pre-wrap; }
  .desk-noscript { margin: 0.75rem 0 0; color: var(--bs-secondary-color, #6b7280); font-size: 0.8125rem; }
  .desk-noscript a { display: inline-block; padding-block: 0.2rem; text-decoration: underline; }

  .desk-ready { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem 1.5rem; margin: 0; padding: 0; list-style: none; }
  .desk-ready li { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9375rem; }
  .desk-ready li i { color: #16a34a; font-size: 1.1rem; }

  .desk-contacts { display: grid; gap: 0.75rem; margin: 0; }
  .desk-contacts dt { color: var(--bs-secondary-color, #6b7280); font-size: 0.75rem; font-weight: 700; }
  .desk-contacts dd { margin: 0.1rem 0 0; font-weight: 700; overflow-wrap: anywhere; }
  .desk-contacts a { display: inline-flex; align-items: center; min-height: 24px; color: inherit; text-decoration: underline; text-underline-offset: 3px; }

  .desk-links { display: grid; gap: 0.25rem; margin: 0; padding: 0; list-style: none; }
  .desk-links a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 44px;
    padding: 0.35rem 0.5rem;
    border-radius: 12px;
    color: inherit;
    font-size: 0.875rem;
    font-weight: 700;
    text-decoration: none;
    transition: background-color 160ms ease;
  }
  .desk-links a:hover { background: var(--bs-tertiary-bg, #f3f4f6); }

  @media (max-width: 767px) {
    .desk-contacts a { min-height: 44px; }
  }
  @media (max-width: 575px) {
    .desk-kinds,
    .desk-ready { grid-template-columns: minmax(0, 1fr); }
  }
  @media (prefers-reduced-motion: reduce) { .desk-channel, .desk-kind { transition: none; } }
</style>
