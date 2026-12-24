<script lang="ts">
  import type { AnimeCard as AnimeCardType } from '$lib/api';
  import AiringCard from './AiringCard.svelte';
  import Carousel from '$components/ui/Carousel.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import { airingDayLabel } from '$lib/anime';

  export let anime: AnimeCardType[] = [];
  export let limit = 9;

  /** English plural from MAL, e.g. "Thursdays". */
  export let day: string | null = null;

  /** Entries on one slide of the carousel. */
  export let perCard = 4;

  /**
   * Rows are laid out in this many columns inside one card. At 1 the card is a
   * narrow list for a sidebar; at 3 it becomes a full-width block that shows
   * nine entries as 3-3-3.
   */
  export let columns = 1;

  $: dayLabel = airingDayLabel(day);
  $: shown = anime.slice(0, limit);
  $: groups = Array.from({ length: Math.ceil(shown.length / perCard) }, (_, i) =>
    shown.slice(i * perCard, i * perCard + perCard)
  );
</script>

<!-- Hidden entirely when nothing airs today, rather than leaving a heading with
     an empty grid under it. Broadcast data only covers part of the cache, so an
     empty day is a normal outcome, not an error. -->
{#if shown.length}
  <section class="airing">
    <!-- Forwarded rather than hard-coded: the homepage puts its "Lihat Semua"
         link here, while /anime renders this section with nothing in the slot
         because it is already the page that link points at. -->
    <SectionHead title={`Tayang Hari Ini${dayLabel ? ` · ${dayLabel}` : ''}`} sub="Jadwal WIB.">
      <slot name="action" slot="action" />
    </SectionHead>

    <!-- Slower than the default: on the homepage this sits next to the season
         carousel, and two panels flipping in unison is a lot of movement. -->
    <Carousel items={groups} label="Jadwal tayang hari ini" interval={7000} let:item>
      <div class="airing-card" style={`--airing-cols: ${columns}`}>
        {#each item as entry (entry.malId)}
          <AiringCard anime={entry} />
        {/each}
      </div>
    </Carousel>
  </section>
{/if}

<style>
  .airing { margin-bottom: 2rem; }

  /* The carousel stacks its slides in one cell as tall as the tallest, so a card that
     fills the cell keeps its height when a group has fewer rows. */
  .airing-card {
    display: grid;
    grid-template-columns: repeat(var(--airing-cols, 1), minmax(0, 1fr));
    gap: 0.25rem 0.75rem;
    align-content: start;
    height: 100%;
    padding: 0.5rem;
    border: 1px solid var(--bs-border-color, #dee2e6);
    border-radius: 12px;
    background: var(--bs-body-bg, #fff);
  }

  /* One column on a phone whatever the caller asked for: three schedule rows
     side by side at 390px leaves no room for a title. */
  @media (max-width: 767.98px) {
    .airing-card { grid-template-columns: minmax(0, 1fr); }
  }
</style>
