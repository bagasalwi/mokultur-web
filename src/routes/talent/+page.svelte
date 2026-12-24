<script lang="ts">
  import type { PageData } from './$types';
  import type { TalentTier } from '$lib/api';
  import Seo from '$components/common/Seo.svelte';
  import Carousel from '$components/ui/Carousel.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import TalentCard from '$components/talent/TalentCard.svelte';
  import TalentSpotlight from '$components/talent/TalentSpotlight.svelte';
  import { absoluteUrl } from '$lib/seo';
  import { compactNumber } from '$lib/format';
  import { TIER_LABELS } from '$lib/talent';

  export let data: PageData;

  const path = '/talent';
  const title = 'Talent dan Kreator';
  const trail = [{ name: 'Talent', path }];
  /** With fewer talents than this the spotlight would only repeat the grid below it. */
  const MIN_FOR_SPOTLIGHT = 3;

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: intro = `Kreator dan talent yang sudah bekerja sama dengan ${siteName}.`;
  $: description = `${intro} Lihat profil, reels kolaborasi, dan portofolio mereka, lalu ajak bekerja sama.`;

  $: stats = [
    { value: String(data.stats.talentCount), label: 'talent' },
    { value: compactNumber(data.stats.totalFollowers), label: 'total pengikut Instagram' },
    { value: String(data.stats.totalReels), label: 'reels kolaborasi' },
  ].filter((s) => s.value !== '0');

  type Filter = TalentTier | 'all';
  let filter: Filter = 'all';

  // A chip only for a tier somebody has, so no filter comes up empty.
  $: tiers = (['verified', 'partner', 'general'] as TalentTier[])
    .map((tier) => ({ tier, count: data.talents.filter((t) => t.talentTier === tier).length }))
    .filter((t) => t.count > 0);
  $: shown = filter === 'all' ? data.talents : data.talents.filter((t) => t.talentTier === filter);
</script>

<Seo
  {title}
  {description}
  {path}
  {trail}
  jsonLd={[{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url: absoluteUrl(path),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: data.talents.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/talent/${t.slug}`), name: t.alias })),
    },
  }]}
/>

<div class="page-shell container-xl">
  <PageHeader title="Talent" lead="Daftar" description="{intro} Yuk, dicek profil mereka!" {trail}>
    <svelte:fragment slot="meta">
      {#each stats as stat (stat.label)}<span>{stat.value} {stat.label}</span>{/each}
    </svelte:fragment>
  </PageHeader>

  {#if data.featured.length && data.stats.talentCount >= MIN_FOR_SPOTLIGHT}
    <div class="page-feature">
      <Carousel items={data.featured} label="Talent unggulan" let:item>
        <TalentSpotlight talent={item} />
      </Carousel>
    </div>
  {/if}

  {#if data.talents.length}
    <section aria-labelledby="talent-list-heading">
      <SectionHead title="Semua talent" headingId="talent-list-heading" />

      {#if tiers.length > 1}
        <div class="chip-row talent-filters" role="group" aria-label="Saring talent">
          <button type="button" class:is-active={filter === 'all'} aria-pressed={filter === 'all'} on:click={() => (filter = 'all')}>
            Semua <span class="talent-count">{data.talents.length}</span>
          </button>
          {#each tiers as { tier, count } (tier)}
            <button type="button" class:is-active={filter === tier} aria-pressed={filter === tier} on:click={() => (filter = tier)}>
              {TIER_LABELS[tier]} <span class="talent-count">{count}</span>
            </button>
          {/each}
        </div>
        <p class="visually-hidden" role="status">{shown.length} dari {data.talents.length} talent ditampilkan</p>
      {/if}

      <ul class="talent-grid">
        {#each shown as talent, i (i)}
          <li><TalentCard {talent} /></li>
        {/each}
      </ul>
    </section>
  {:else}
    <div class="empty-state">
      <i class="bi bi-people" aria-hidden="true"></i>
      <h2>Belum ada talent yang ditampilkan</h2>
      <p>Profil kreator yang bekerja sama dengan {siteName} akan muncul di sini.</p>
    </div>
  {/if}
</div>

<style>
  .talent-filters { margin-bottom: 1.25rem; }
  .talent-count { font-weight: 500; font-variant-numeric: tabular-nums; }

  /* Fixed tracks: with auto-fill a single talent would stretch or sit alone at an odd size. */
  .talent-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .talent-grid li { display: grid; min-width: 0; }

  @media (max-width: 991px) {
    .talent-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (max-width: 767px) {
    .talent-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
  }
</style>
