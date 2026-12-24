<script lang="ts">
  import { onMount } from 'svelte';
  import type { PageData } from './$types';
  import type { TalentWork } from '$lib/api';
  import { PUBLIC_API_URL } from '$env/static/public';
  import Seo from '$components/common/Seo.svelte';
  import ShareButtons from '$components/common/ShareButtons.svelte';
  import SideCard from '$components/sidebar/SideCard.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import TalentBadges from '$components/talent/TalentBadges.svelte';
  import TalentReelCard from '$components/talent/TalentReelCard.svelte';
  import { clip, compactNumber, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { modal } from '$lib/modal';
  import { absoluteUrl } from '$lib/seo';
  import { collabLink } from '$lib/talent';

  export let data: PageData;

  $: talent = data.talent;
  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: path = `/talent/${talent.slug}`;
  $: trail = [{ name: 'Talent', path: '/talent' }, { name: talent.alias, path }];
  // The rendered card carries the name, badges and numbers, so a pasted link previews as a finished design.
  $: shareImage = `${PUBLIC_API_URL}/api/talents/${encodeURIComponent(talent.slug)}/share.png`;
  // Same origin, because browsers ignore `download` on another host.
  $: cardUrl = `/talent/${encodeURIComponent(talent.slug)}/card.png`;
  $: backdrop = talent.heroImage ?? talent.avatar;
  $: followers = talent.instagram?.followers ?? 0;

  $: collabUrl = collabLink(talent.contact?.url ?? null, talent.alias);
  // The contact can also be a form or an email address.
  $: collabOnWeb = /^https?:/i.test(collabUrl ?? '');
  $: collabIcon = /^https?:\/\/([\w-]+\.)*(wa\.me|whatsapp\.com)\b/i.test(collabUrl ?? '') ? 'bi-whatsapp' : 'bi-chat-dots';

  // A bio that only repeats the alias says nothing.
  $: bioShort =
    talent.bioShort && talent.bioShort.trim().toLowerCase() !== talent.alias.trim().toLowerCase()
      ? talent.bioShort
      : null;

  const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
  const sentence = (text: string) => text.trim().replace(/([^.!?…])$/, '$1.');

  $: contents = [
    talent.collabReels.length ? 'reels kolaborasi' : null,
    talent.works.length ? 'portofolio' : null,
    talent.rates.length ? 'rate card' : null,
    collabUrl ? 'kontak kerja sama' : null,
  ].filter(isText);
  $: summary = `Profil ${talent.alias} di ${siteName}${contents.length ? `: ${new Intl.ListFormat('id').format(contents)}` : ''}.`;
  $: description = clip([talent.tagline, bioShort, summary].filter(isText).map(sentence).join(' '), 158);

  $: about = bioShort ?? talent.tagline;
  $: sameAs = talent.socialLinks.map((link) => link.url).filter((url) => /^https?:\/\//i.test(url));
  $: person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: talent.alias,
    url: absoluteUrl(path),
    image: absoluteUrl(talent.avatar),
    ...(about ? { description: about } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  // The API sends past events too. Each date is midnight UTC, so an event stays listed until its day is over.
  $: agenda = talent.schedule.filter((evt) => Date.parse(evt.date) + 86_400_000 > Date.now());

  $: hasWork = talent.collabReels.length + talent.works.length + talent.gallery.length > 0;
  $: hasAside = talent.achievements.length + talent.rates.length + talent.socialLinks.length + agenda.length > 0;

  function formatPrice(price: number | null, currency: string): string {
    if (price === null) return 'Hubungi kami';

    try {
      return new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(price);
    } catch {
      // Guards against a non-ISO currency typed into the dashboard.
      return `${currency} ${price.toLocaleString('id-ID')}`;
    }
  }

  function formatDate(value: string | null): string {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
  }

  let reelsRail: HTMLDivElement | undefined;
  let reelsOverflowing = false;

  function measureReels() {
    reelsOverflowing = !!reelsRail && reelsRail.scrollWidth > reelsRail.clientWidth + 4;
  }

  function slideReels(direction: 1 | -1) {
    if (!reelsRail) return;
    // Roughly one viewport of cards, so a click never leaves a card half-shown.
    const step = Math.max(reelsRail.clientWidth * 0.8, 220);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reelsRail.scrollBy({ left: direction * step, behavior: still ? 'auto' : 'smooth' });
  }

  onMount(() => {
    measureReels();
    const observer = new ResizeObserver(measureReels);
    if (reelsRail) observer.observe(reelsRail);
    return () => observer.disconnect();
  });

  let zoomedIndex: number | null = null;
  $: zoomed = zoomedIndex === null ? null : talent.gallery[zoomedIndex] ?? null;
  $: photoName = (caption: string, i: number) => caption || `foto ${i + 1} ${talent.alias}`;

  function closeZoom() {
    zoomedIndex = null;
  }

  function stepZoom(by: number) {
    if (zoomedIndex === null) return;
    zoomedIndex = (zoomedIndex + by + talent.gallery.length) % talent.gallery.length;
  }

  function onZoomKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') stepZoom(1);
    if (event.key === 'ArrowLeft') stepZoom(-1);
  }

  function onZoomClick(event: MouseEvent) {
    // Anywhere beside the photo and its controls closes it.
    if (!(event.target as HTMLElement).closest('img, button, .fb-lightbox-footer')) closeZoom();
  }
</script>

<Seo
  title="Profil Talent {talent.alias}"
  {description}
  {path}
  type="profile"
  image={{ url: shareImage, width: 1080, height: 1350, alt: `Kartu talent ${talent.alias}` }}
  {trail}
  jsonLd={[person]}
/>

<div class="page-shell container-xl" style={`--talent-color: ${talent.themeColor}`}>
  <Breadcrumbs {trail} />

  <header class="talent-hero">
    <img
      class="talent-hero__backdrop"
      src={imgUrl(backdrop, 1080)}
      srcset={`${imgUrl(backdrop, 768)} 768w, ${imgUrl(backdrop, 1080)} 1080w`}
      sizes="100vw"
      alt=""
      fetchpriority="high"
    />
    <div class="talent-hero__veil"></div>

    <div class="talent-hero__body">
      <div class="talent-hero__intro">
        <img class="talent-hero__avatar" src={imgUrl(talent.avatar, 216)} alt="Foto profil {talent.alias}" width="108" height="108" on:error={imgFallback} />
        <div class="talent-hero__text">
          <h1>{talent.alias}</h1>
          {#if talent.instagram}<p class="talent-hero__handle">@{talent.instagram.username}</p>{/if}
          {#if talent.tagline}<p class="talent-hero__tagline">{talent.tagline}</p>{/if}
          <div class="talent-hero__badges"><TalentBadges badges={talent.badges} surface="dark" /></div>
        </div>
      </div>

      {#if bioShort}<p class="talent-hero__bio">{bioShort}</p>{/if}

      <div class="talent-hero__actions">
        {#if collabUrl}
          <a class="theme-btn theme-btn--primary" href={collabUrl} target={collabOnWeb ? '_blank' : undefined} rel={collabOnWeb ? 'noopener' : undefined}>
            <i class="bi {collabIcon}" aria-hidden="true"></i>
            {talent.contact?.label ?? `Ajak ${talent.alias} Kolaborasi`}
          </a>
        {/if}
        <a class="theme-btn theme-btn--ghost" href={cardUrl} download={`mokultur-talent-${talent.slug}.png`}>
          <i class="bi bi-download" aria-hidden="true"></i> Unduh kartu
        </a>
        <ShareButtons url={absoluteUrl(path)} title="Profil {talent.alias} di {siteName}" compact />
      </div>
    </div>

    {#if followers > 0}
      <p class="talent-hero__reach"><strong>{compactNumber(followers)}</strong> pengikut di Instagram</p>
    {/if}
  </header>

  <div class:page-grid={hasAside}>
    <div class="talent-main">
      {#if talent.collabReels.length}
        <section aria-labelledby="talent-reels">
          <SectionHead title="Reels kolaborasi" headingId="talent-reels">
            <div slot="action" class="reels-nav" class:reels-nav--shown={reelsOverflowing}>
              <button type="button" class="theme-btn theme-btn--icon theme-btn--sm theme-btn--see-all" aria-label="Geser reels ke kiri" on:click={() => slideReels(-1)}>
                <i class="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <button type="button" class="theme-btn theme-btn--icon theme-btn--sm theme-btn--see-all" aria-label="Geser reels ke kanan" on:click={() => slideReels(1)}>
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
          </SectionHead>

          <div class="reels-rail" bind:this={reelsRail}>
            {#each talent.collabReels as reel, i (i)}
              <TalentReelCard {reel} />
            {/each}
          </div>
        </section>
      {/if}

      {#if talent.works.length}
        <section aria-labelledby="talent-works">
          <SectionHead title="Portofolio" headingId="talent-works" />

          {#snippet workCardBody(work: TalentWork)}
            {#if work.thumbnail}
              <img
                class="work-card__thumb"
                src={imgUrl(work.thumbnail, 480)}
                srcset={imgSrcset(work.thumbnail, 380)}
                sizes="(max-width: 575px) 100vw, 380px"
                alt=""
                width="380"
                height="214"
                loading="lazy"
                decoding="async"
                on:error={imgFallback}
              />
            {/if}
            <div class="work-card__body">
              <h3 class="work-card__title">
                {work.title}{#if work.url}&nbsp;<i class="bi bi-box-arrow-up-right" aria-hidden="true"></i><span class="visually-hidden">(membuka tab baru)</span>{/if}
              </h3>
              <p class="work-card__meta">{[work.client, work.type, formatDate(work.publishedAt)].filter(Boolean).join(' · ')}</p>
              {#if work.description}<p class="work-card__desc">{work.description}</p>{/if}
            </div>
          {/snippet}

          <div class="works-grid">
            {#each talent.works as work, i (i)}
              {#if work.url}
                <a class="work-card" href={work.url} target="_blank" rel="noopener">{@render workCardBody(work)}</a>
              {:else}
                <article class="work-card">{@render workCardBody(work)}</article>
              {/if}
            {/each}
          </div>
        </section>
      {/if}

      {#if talent.gallery.length}
        <section aria-labelledby="talent-gallery">
          <SectionHead title="Potret {talent.alias}" headingId="talent-gallery" />

          <div class="gallery-grid">
            {#each talent.gallery as photo, i (i)}
              <button
                type="button"
                class="gallery-tile"
                class:gallery-tile--lead={i === 0}
                aria-haspopup="dialog"
                aria-label="Perbesar {photoName(photo.caption, i)}"
                on:click={() => (zoomedIndex = i)}
              >
                <img
                  src={imgUrl(photo.url, i === 0 ? 480 : 320)}
                  srcset={imgSrcset(photo.url, i === 0 ? 440 : 220)}
                  sizes={i === 0 ? '(max-width: 575px) 50vw, 440px' : '(max-width: 575px) 50vw, 220px'}
                  alt={photoName(photo.caption, i)}
                  loading="lazy"
                  decoding="async"
                  on:error={imgFallback}
                />
                <span class="gallery-tile__veil"></span>
                <span class="gallery-tile__caption">
                  {photo.caption}
                  {#if photo.year}<span class="gallery-tile__year">{photo.year}</span>{/if}
                </span>
                <span class="gallery-tile__zoom" aria-hidden="true"><i class="bi bi-arrows-angle-expand"></i></span>
              </button>
            {/each}
          </div>
        </section>
      {/if}

      {#if !hasWork}
        <div class="empty-state">
          <i class="bi bi-images" aria-hidden="true"></i>
          <h2>Karya {talent.alias} belum ditampilkan</h2>
          <p>Reels, portofolio, dan foto akan muncul di sini.</p>
        </div>
      {/if}
    </div>

    {#if hasAside}
      <aside class="page-aside" aria-label="Kerja sama dan media sosial {talent.alias}">
        {#if talent.achievements.length}
          <SideCard title="Pencapaian" headingId="talent-awards">
            <ul class="talent-rows">
              {#each talent.achievements as item, i (i)}
                <li class="talent-award">
                  <i class="bi bi-trophy-fill" aria-hidden="true"></i>
                  <div>
                    <strong>{item.title}</strong>
                    <!-- A year of 0 is a field left empty in the dashboard. -->
                    {#if item.description || item.year}<p>{item.description || item.year}</p>{/if}
                  </div>
                </li>
              {/each}
            </ul>
          </SideCard>
        {/if}

        {#if talent.rates.length}
          <SideCard title="Rate card" headingId="talent-rates">
            <ul class="talent-rows">
              {#each talent.rates as rate, i (i)}
                <li>
                  <div class="talent-rate"><span>{rate.label}</span><strong>{formatPrice(rate.price, rate.currency)}</strong></div>
                  {#if rate.unit || rate.notes}<p>{[rate.unit, rate.notes].filter(Boolean).join(' · ')}</p>{/if}
                </li>
              {/each}
            </ul>
            {#if collabUrl}
              <a class="theme-btn theme-btn--dark w-100 mt-3" href={collabUrl} target={collabOnWeb ? '_blank' : undefined} rel={collabOnWeb ? 'noopener' : undefined}>
                <i class="bi {collabIcon}" aria-hidden="true"></i> Tanya Ketersediaan
              </a>
            {/if}
          </SideCard>
        {/if}

        {#if talent.socialLinks.length}
          <SideCard title="Ikuti {talent.alias}" headingId="talent-social">
            <ul class="social-list">
              {#each talent.socialLinks as link, i (i)}
                <li>
                  <a href={link.url} target="_blank" rel="noopener" class="social-link social-link--{link.platform}">
                    <span class="social-link__icon"><i class="bi {link.icon}" aria-hidden="true"></i></span>
                    <span class="social-link__text">
                      <span class="social-link__platform">{link.platformLabel}</span>
                      <span class="social-link__handle">{link.label}</span>
                    </span>
                    <i class="bi bi-box-arrow-up-right social-link__out" aria-hidden="true"></i>
                    <span class="visually-hidden">(membuka tab baru)</span>
                  </a>
                </li>
              {/each}
            </ul>
          </SideCard>
        {/if}

        {#if agenda.length}
          <SideCard title="Agenda terdekat" headingId="talent-schedule">
            <ul class="talent-rows">
              {#each agenda as evt, i (i)}
                <li>
                  <strong>{evt.eventName}</strong>
                  <p>{[formatDate(evt.date), evt.status, evt.location].filter(Boolean).join(' · ')}</p>
                </li>
              {/each}
            </ul>
          </SideCard>
        {/if}
      </aside>
    {/if}
  </div>
</div>

{#if zoomed && zoomedIndex !== null}
  <div
    class="fb-lightbox active"
    role="dialog"
    aria-modal="true"
    aria-label="Foto {talent.alias}"
    tabindex="-1"
    use:modal={closeZoom}
    on:keydown={onZoomKeydown}
    on:click={onZoomClick}
  >
    <button class="fb-lightbox-close" type="button" aria-label="Tutup foto" on:click={closeZoom}><span aria-hidden="true">&times;</span></button>

    <div class="fb-lightbox-img-wrap">
      {#if talent.gallery.length > 1}
        <button class="fb-lightbox-nav fb-lightbox-prev" type="button" aria-label="Foto sebelumnya" on:click={() => stepZoom(-1)}>
          <i class="bi bi-chevron-left" aria-hidden="true"></i>
        </button>
      {/if}

      {#key zoomed.slug}
        <img
          src={imgUrl(zoomed.url, 1600)}
          srcset={imgSrcset(zoomed.url, 1080)}
          sizes="(max-width: 767px) 100vw, 1080px"
          alt={photoName(zoomed.caption, zoomedIndex)}
          on:error={imgFallback}
        />
      {/key}

      {#if talent.gallery.length > 1}
        <button class="fb-lightbox-nav fb-lightbox-next" type="button" aria-label="Foto berikutnya" on:click={() => stepZoom(1)}>
          <i class="bi bi-chevron-right" aria-hidden="true"></i>
        </button>
      {/if}
    </div>

    <div class="fb-lightbox-footer" aria-live="polite">
      {#if zoomed.caption}<div class="fb-lightbox-caption">{zoomed.caption}</div>{/if}
      {#if talent.gallery.length > 1}<div class="fb-lightbox-counter">{zoomedIndex + 1} / {talent.gallery.length}</div>{/if}
    </div>
  </div>
{/if}

<style>
  .talent-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1.5rem 2rem;
    align-items: end;
    margin-bottom: 2.5rem;
    padding: clamp(1.5rem, 4vw, 3rem);
    overflow: hidden;
    border-radius: 28px;
    background: var(--site-dark, #111111);
    color: #ffffff;
    isolation: isolate;
  }
  .talent-hero :global(:is(a, button):focus-visible) { outline-color: #ffffff; }

  .talent-hero__backdrop { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; opacity: 0.85; }
  /* Dense enough behind the copy for any photo, thinner towards the right so the portrait still shows. */
  .talent-hero__veil { position: absolute; inset: 0; z-index: -1; background: linear-gradient(100deg, rgb(10 10 10 / 92%), rgb(10 10 10 / 74%) 55%, rgb(10 10 10 / 60%)); }

  .talent-hero__body { min-width: 0; }
  .talent-hero__intro { display: flex; align-items: center; gap: 1.25rem; }
  .talent-hero__avatar { flex: none; width: 108px; height: 108px; border: 3px solid var(--talent-color, var(--site-primary, #f1ff32)); border-radius: 50%; object-fit: cover; }
  .talent-hero__text { min-width: 0; }
  .talent-hero h1 { margin: 0; color: #ffffff; font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; text-wrap: balance; overflow-wrap: anywhere; }
  .talent-hero__handle { margin: 0.35rem 0 0; color: rgb(255 255 255 / 80%); font-size: 0.9375rem; font-weight: 600; }
  .talent-hero__tagline { max-width: 52ch; margin: 0.35rem 0 0; color: rgb(255 255 255 / 88%); line-height: 1.6; }
  .talent-hero__badges { margin-top: 0.75rem; }
  .talent-hero__bio { max-width: 65ch; margin: 1.25rem 0 0; color: rgb(255 255 255 / 86%); line-height: 1.65; }
  .talent-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin-top: 1.5rem; }
  .talent-hero__reach { margin: 0; color: rgb(255 255 255 / 88%); font-size: 0.875rem; text-align: right; }
  .talent-hero__reach strong { display: block; color: #ffffff; font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1; }

  .talent-main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem; min-width: 0; }

  /* A feed of up to twelve reels scrolls sideways. The padding keeps the focus outline inside the scroll box. */
  .reels-rail { position: relative; display: flex; gap: 1rem; margin: 0 -5px; padding: 5px; overflow-x: auto; scroll-padding-left: 5px; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .reels-rail::-webkit-scrollbar { display: none; }
  .reels-rail > :global(.reel) { flex: none; scroll-snap-align: start; }

  /* For a mouse, which cannot swipe, and only when there is something to scroll to. */
  .reels-nav { display: none; gap: 0.4rem; }
  .reels-nav button { width: 36px; min-width: 36px; }
  @media (min-width: 992px) {
    .reels-nav--shown { display: flex; }
  }

  .works-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
  .work-card { display: block; max-width: 380px; overflow: hidden; border: 1px solid #e5e7eb; border-radius: 12px; background: #ffffff; color: inherit; text-decoration: none; transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease; }
  a.work-card:hover { border-color: var(--site-dark, #111111); transform: translateY(-3px); box-shadow: 0 12px 28px rgb(0 0 0 / 9%); }
  .work-card__thumb { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
  .work-card__body { padding: 0.75rem; }
  .work-card__title { margin: 0; font-size: 0.95rem; font-weight: 700; }
  .work-card__title i { color: #6b7280; font-size: 0.75rem; }
  .work-card__meta { margin: 0.25rem 0 0; color: #6b7280; font-size: 0.78rem; }
  .work-card__desc { margin: 0.4rem 0 0; font-size: 0.83rem; }

  /* The first photo takes a 2×2 tile, so a handful reads as a composition instead of a contact sheet. */
  .gallery-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-flow: dense; gap: 0.6rem; }
  .gallery-tile { position: relative; display: block; padding: 0; overflow: hidden; aspect-ratio: 3 / 4; border: 0; border-radius: 12px; background: #e5e7eb; cursor: zoom-in; }
  .gallery-tile--lead { aspect-ratio: 1; }
  @media (min-width: 576px) {
    .gallery-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
    .gallery-tile--lead { grid-row: span 2; grid-column: span 2; }
  }
  .gallery-tile img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 350ms cubic-bezier(0.23, 1, 0.32, 1); }
  .gallery-tile:is(:hover, :focus-visible) img { transform: scale(1.06); }
  .gallery-tile__veil { position: absolute; inset: 0; background: linear-gradient(0deg, rgb(10 10 10 / 80%), rgb(10 10 10 / 55%) 28%, transparent 60%); opacity: 0; transition: opacity 250ms ease; }
  .gallery-tile__caption { position: absolute; right: 0.65rem; bottom: 0.6rem; left: 0.65rem; color: #ffffff; font-size: 0.78rem; font-weight: 700; line-height: 1.3; text-align: left; opacity: 0; transform: translateY(4px); transition: opacity 250ms ease, transform 250ms ease; }
  .gallery-tile__year { display: block; color: rgb(255 255 255 / 80%); font-size: 0.75rem; font-weight: 600; }
  .gallery-tile__zoom { position: absolute; top: 0.55rem; right: 0.55rem; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: rgb(10 10 10 / 60%); color: #ffffff; font-size: 0.75rem; opacity: 0; transition: opacity 250ms ease; }
  .gallery-tile:is(:hover, :focus-visible) :is(.gallery-tile__veil, .gallery-tile__caption, .gallery-tile__zoom) { opacity: 1; transform: none; }
  /* Touch has no hover, so the caption is always there. */
  @media (hover: none) {
    .gallery-tile__veil,
    .gallery-tile__caption { opacity: 1; transform: none; }
  }

  .talent-rows { margin: 0; padding: 0; list-style: none; font-size: 0.9375rem; }
  .talent-rows li + li { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid #ececec; }
  .talent-rows p { margin: 0.2rem 0 0; color: #6b7280; font-size: 0.8125rem; line-height: 1.5; }
  .talent-rate { display: flex; justify-content: space-between; gap: 0.75rem; }
  .talent-rate span { font-weight: 600; }
  .talent-rate strong { white-space: nowrap; }
  .talent-award { display: flex; align-items: flex-start; gap: 0.75rem; }
  .talent-award > i { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 12px; background: #111111; color: var(--site-primary, #f1ff32); }

  .social-list { display: grid; gap: 0.25rem; margin: 0; padding: 0; list-style: none; }
  .social-link { display: flex; align-items: center; gap: 0.7rem; min-height: 48px; padding: 0.4rem 0.5rem; border-radius: 12px; color: inherit; text-decoration: none; transition: background-color 160ms ease; }
  .social-link:hover { background: #f3f4f6; }
  .social-link__icon { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; background: var(--social-color, #4b5563); color: #ffffff; }
  .social-link--instagram { --social-color: #e1306c; }
  .social-link--youtube { --social-color: #ff0000; }
  .social-link--x { --social-color: #0f1419; }
  .social-link--facebook { --social-color: #1877f2; }
  .social-link--threads { --social-color: #000000; }
  .social-link__text { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
  .social-link__platform { font-size: 0.85rem; font-weight: 800; }
  .social-link__handle { overflow: hidden; color: #6b7280; font-size: 0.78rem; text-overflow: ellipsis; white-space: nowrap; }
  .social-link__out { margin-left: auto; color: #6b7280; font-size: 0.75rem; }

  @media (max-width: 767px) {
    .talent-hero { grid-template-columns: minmax(0, 1fr); border-radius: 20px; }
    .talent-hero__reach { display: flex; align-items: baseline; gap: 0.5rem; text-align: left; }
  }
  @media (max-width: 575px) {
    .talent-hero__intro { flex-direction: column; align-items: flex-start; }
  }
</style>
