<script lang="ts">
  import type { ArticleListItem } from '$lib/api';
  import TechSection from '$components/home/TechSection.svelte';

  /** Event coverage and press releases: the same four layouts as TechSection, chosen by event_section_style. */
  export let articles: ArticleListItem[] = [];
  export let style: string = 'standard';
  export let title = 'Event & Press Release';
  export let description = 'Kumpulan beragam artikel dari event-event yang ada di Indonesia!';
  export let categorySlug = 'event';
  /** Seputar Otaku theme only (see ChannelTitle). */
  export let titleLead: string | null = null;
  export let titleMark: string | null = null;

  // Anything but the three named layouts is the plain card grid.
  $: layout = ['immersive', 'magazine', 'newsroom'].includes(style) ? style : 'standard';
</script>

<TechSection {articles} style={layout} {title} {description} {categorySlug} icon="bi-calendar-event" {titleLead} {titleMark} />
