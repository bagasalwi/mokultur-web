<script lang="ts">
  import type { PageData } from './$types';
  import NewsletterStatus from '$components/newsletter/NewsletterStatus.svelte';

  export let data: PageData;
</script>

<NewsletterStatus action="unsubscribe" {data} />
