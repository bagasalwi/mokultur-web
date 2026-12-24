<script lang="ts">
  import type { EventItem } from '$lib/api';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import EventCard from './EventCard.svelte';

  export let events: EventItem[] = [];
  export let title = 'Event Mendatang';
  export let sub: string | null = 'Jadwal acara yang sedang dan akan berlangsung';
  export let limit = 4;

  $: shown = events.slice(0, limit);
</script>

<!-- Self-hiding when empty, like every other homepage section: a bare heading
     over nothing reads as a broken page. -->
{#if shown.length > 0}
  <section class="section-md" aria-labelledby="home-event-heading">
    <div class="container-xl">
      <SectionHead {title} {sub} headingId="home-event-heading">
        <a slot="action" class="theme-btn theme-btn--see-all theme-btn--sm flex-shrink-0" href="/event">
          Lihat Semua <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </a>
      </SectionHead>

      <div class="event-section__grid">
        {#each shown as event, i (i)}
          <EventCard {event} />
        {/each}
      </div>
    </div>
  </section>
{/if}

<style>
  /* Four across, matching /event and the homepage article rows, so a card is
     the same size wherever a reader meets it. */
  .event-section__grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
  }

  @media (max-width: 991.98px) {
    .event-section__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (max-width: 767.98px) {
    .event-section__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
    }
  }
</style>
