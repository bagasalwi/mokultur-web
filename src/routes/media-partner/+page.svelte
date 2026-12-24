<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import { clip, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { absoluteUrl } from '$lib/seo';

  export let data: PageData;

  const path = '/media-partner';
  const title = 'Media Partner';
  const trail = [{ name: title, path }];

  /** By partner type; the API names these groups in English. */
  const KINDS: Record<number, string> = { 1: 'Media partnership', 2: 'Kerja sama berbayar', 3: 'Undangan' };
  const PAID = 2;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: email = data.settings?.contact_email;
  // The setting reads "-" while no address is filled in.
  $: contactUrl = email?.includes('@') ? `mailto:${email}` : '/contact?type=event';

  $: stats = [
    { label: 'Total partner', value: data.stats.total },
    { label: KINDS[1], value: data.stats.media },
    { label: KINDS[2], value: data.stats.paid },
    { label: KINDS[3], value: data.stats.invitational },
  ].filter((stat) => stat.value > 0);

  // The highlighted partners open the directory as a group of their own.
  $: groups = [
    ...(data.featured.length ? [{ label: 'Partner unggulan', description: null, partners: data.featured }] : []),
    ...data.sections.map((section) => ({ ...section, label: KINDS[section.type] ?? section.label })),
  ];

  $: names = data.sections.flatMap((section) => section.partners.slice(0, 2).map((partner) => partner.name));
  $: description = clip(
    names.length
      ? `${data.stats.total} brand, media, dan event sudah bekerja sama dengan ${siteName}, antara lain ${new Intl.ListFormat('id').format(names)}.`
      : `Brand, media, dan event yang bekerja sama dengan ${siteName}. Hubungi kami untuk kerja sama media, kerja sama berbayar, atau undangan.`,
    158,
  );

  const webLink = (link: string | null) => (link && /^https?:\/\//i.test(link) ? link : null);
</script>

<Seo
  {title}
  {description}
  {path}
  {trail}
  jsonLd={[{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Media Partner ${siteName}`, description, url: absoluteUrl(path) }]}
/>

<div class="page-shell container-xl">
  <Breadcrumbs {trail} />

  <header class="partners-hero">
    <div>
      <h1>Bergabung Bersama Media Partner Kami</h1>
      <p class="partners-hero__intro">Kami terbuka untuk kolaborasi dengan berbagai media, brand, dan komunitas yang memiliki visi serupa.</p>
      <div class="partners-hero__actions">
        <a class="theme-btn theme-btn--primary" href={contactUrl}><i class="bi bi-envelope" aria-hidden="true"></i> Hubungi Kami</a>
        <a class="theme-btn theme-btn--ghost" href="#partner-directory"><i class="bi bi-grid" aria-hidden="true"></i> Lihat Direktori</a>
      </div>
    </div>

    {#if stats.length}
      <dl class="partners-hero__stats">
        {#each stats as stat (stat.label)}
          <div><dt>{stat.label}</dt><dd>{stat.value.toLocaleString('id-ID')}</dd></div>
        {/each}
      </dl>
    {/if}
  </header>

  <div id="partner-directory" class="partners">
    {#each groups as group, g (g)}
      <section aria-labelledby="partner-group-{g}">
        <SectionHead title={group.label} sub={group.description} headingId="partner-group-{g}" />

        {#if group.partners.length}
          <ul class="partner-grid">
            {#each group.partners as partner, i (i)}
              {@const link = webLink(partner.link)}
              {@const note = [partner.industry, partner.featured && g > 0 ? 'Unggulan' : null].filter(Boolean).join(' · ')}
              <li>
                <svelte:element
                  this={link ? 'a' : 'div'}
                  class="partner"
                  href={link ?? undefined}
                  target={link ? '_blank' : undefined}
                  rel={link ? (partner.type === PAID ? 'sponsored noopener' : 'noopener') : undefined}
                >
                  <span class="partner__logo">
                    {#if partner.logo}
                      <img src={imgUrl(partner.logo, 320)} srcset={imgSrcset(partner.logo, 160)} sizes="160px" alt="" width="160" height="72" loading="lazy" decoding="async" on:error={imgFallback} />
                    {:else}
                      <span class="partner__initials" aria-hidden="true">{partner.name.slice(0, 2).toUpperCase()}</span>
                    {/if}
                  </span>
                  <h3>{partner.name}</h3>
                  {#if note}<p>{note}</p>{/if}
                  {#if link}
                    <span class="partner__visit">Kunjungi <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i><span class="visually-hidden">(membuka tab baru)</span></span>
                  {/if}
                </svelte:element>
              </li>
            {/each}
          </ul>
        {:else}
          <div class="empty-state">
            <h3>Belum ada partner di kategori ini</h3>
            <p>Tertarik bergabung? <a href={contactUrl}>Hubungi kami</a> untuk informasi lebih lanjut.</p>
          </div>
        {/if}
      </section>
    {/each}
  </div>
</div>

<style>
  .partners-hero {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: clamp(1.75rem, 4vw, 3.5rem);
    align-items: center;
    margin-bottom: 2.5rem;
    padding: clamp(1.5rem, 4vw, 3rem);
    border-radius: 28px;
    color: #ffffff;
    background:
      radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--site-accent-glow, var(--site-primary, #f1ff32)) 50%, transparent), transparent 30%),
      linear-gradient(140deg, color-mix(in srgb, var(--site-dark, #111111) 96%, #000), color-mix(in srgb, var(--site-dark, #111111) 78%, #fff));
  }
  .partners-hero a:focus-visible { outline-color: #ffffff; }
  .partners-hero h1 { margin: 0; color: #ffffff; font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; text-wrap: balance; }
  .partners-hero__intro { max-width: 52ch; margin: 1rem 0 0; color: rgb(255 255 255 / 82%); font-size: 1.0625rem; line-height: 1.65; }
  .partners-hero__actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.5rem; }
  .partners-hero__stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 1.5rem; margin: 0; }
  .partners-hero__stats div { display: flex; flex-direction: column; padding-top: 0.9rem; border-top: 1px solid rgb(255 255 255 / 24%); }
  .partners-hero__stats dt { order: 2; color: rgb(255 255 255 / 80%); font-size: 0.8125rem; font-weight: 600; }
  .partners-hero__stats dd { margin: 0 0 0.25rem; color: #ffffff; font-size: clamp(1.5rem, 2.6vw, 2.2rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }

  .partners { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem; }
  .partner-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 1rem; margin: 0; padding: 0; list-style: none; }
  .partner-grid li { display: grid; min-width: 0; }

  /* White in every theme: most logos are dark wordmarks on a transparent ground. */
  .partner { display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 1.1rem; border: 1px solid #e5e7eb; border-radius: 12px; background: #ffffff; color: #1a1a1a; text-align: center; text-decoration: none; transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease; }
  a.partner:hover { border-color: var(--site-dark, #111111); color: #1a1a1a; transform: translateY(-2px); box-shadow: 0 12px 28px rgb(0 0 0 / 8%); }
  .partner__logo { display: grid; place-items: center; height: 72px; max-width: 100%; margin-bottom: 0.9rem; }
  .partner__logo img { width: 160px; max-width: 100%; height: 72px; object-fit: contain; }
  .partner__initials { display: grid; place-items: center; width: 72px; height: 72px; border-radius: 8px; background: var(--site-dark, #111111); color: var(--site-primary, #f1ff32); font-size: 1.25rem; font-weight: 800; }
  .partner h3 { max-width: 100%; margin: 0; color: inherit; font-size: 1rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1.3; overflow-wrap: anywhere; }
  .partner p { margin: 0.2rem 0 0; color: #6b7280; font-size: 0.8125rem; line-height: 1.45; }
  .partner__visit { margin-top: auto; padding-top: 0.75rem; font-size: 0.8125rem; font-weight: 700; }

  @media (max-width: 991px) {
    .partners-hero { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 767px) {
    .partners-hero { border-radius: 20px; }
  }
  @media (max-width: 575px) {
    .partner-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
    .partner { padding: 0.9rem; }
    .partners-hero__actions a { flex: 1 1 auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    a.partner:hover { transform: none; }
  }
</style>
