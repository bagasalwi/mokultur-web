<script lang="ts">
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import { invalidateAll } from '$app/navigation';
  import { timeAgo } from '$lib/format';
  import { buildPageTitle } from '$lib/seo';
  import type { PageData } from './$types';

  export let data: PageData;
  let reloading = false;
  async function reload() { reloading = true; try { await invalidateAll(); } finally { reloading = false; } }
</script>

<svelte:head><title>{buildPageTitle('Aktivitas', data.settings?.site_name ?? 'Mokultur')}</title></svelte:head>

<section aria-labelledby="me-activity-heading">
  <div class="me-head">
    <div>
      <h2 id="me-activity-heading"><ChannelTitle title="Aktivitas" lead="Semua" /></h2>
      <p>Komentar dan artikel yang kamu sukai, terbaru di atas.</p>
    </div>
  </div>

  {#if data.activityError}
    <div class="me-empty" role="alert">
      <i class="bi bi-wifi-off" aria-hidden="true"></i>
      <h3>Belum dapat dimuat</h3>
      <p>{data.activityError}</p>
      <button class="theme-btn theme-btn--primary theme-btn--sm" class:is-loading={reloading} on:click={reload}>{reloading ? 'Memuat…' : 'Coba lagi'}</button>
    </div>
  {:else if data.activity.length}
    <ol class="activity">
      {#each data.activity as item (`${item.type}-${item.id}`)}
        <li class="activity__item">
          <span class="activity__icon activity__icon--{item.type}" aria-hidden="true">
            <i class="bi {item.type === 'comment' ? 'bi-chat-dots-fill' : 'bi-heart-fill'}"></i>
          </span>
          <div class="activity__body">
            <p class="activity__what">
              {item.type === 'comment' ? 'Kamu berkomentar di' : 'Kamu menyukai'}
              {#if item.postSlug}
                <a href="/article/{item.postId}/{item.postSlug}{item.type === 'comment' ? '#komentar' : ''}">{item.postTitle ?? 'artikel'}</a>
              {:else}
                {item.postTitle ?? 'artikel yang tidak tersedia lagi'}
              {/if}
            </p>
            {#if item.excerpt}<blockquote class="activity__quote">{item.excerpt}</blockquote>{/if}
          </div>
          {#if item.createdAt}<time datetime={item.createdAt}>{timeAgo(item.createdAt)}</time>{/if}
        </li>
      {/each}
    </ol>
  {:else}
    <div class="me-empty">
      <i class="bi bi-lightning-charge" aria-hidden="true"></i>
      <h3>Belum ada aktivitas</h3>
      <p>Mulai dengan berkomentar atau menyukai artikel yang kamu baca.</p>
      <a class="theme-btn theme-btn--primary theme-btn--sm" href="/dashboard">Buka feed Untuk Kamu</a>
    </div>
  {/if}
</section>

<style>
  .activity { list-style: none; margin: 0; padding: 0; }
  .activity__item {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 0.25rem 0.9rem;
    padding: 1rem 0;
    border-bottom: 1px solid var(--bs-border-color, #ececec);
  }
  .activity__item:first-child { padding-top: 0; }
  .activity__item:last-child { border-bottom: 0; }
  .activity__icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    font-size: 0.9rem;
  }
  .activity__icon--comment { background: var(--site-dark, #111); color: var(--site-primary, #f1ff32); }
  .activity__icon--like { background: #fde8e8; color: #dc2626; }
  .activity__body { min-width: 0; padding-top: 0.2rem; }
  .activity__what { margin: 0; color: var(--bs-secondary-color, #4b5563); font-size: 0.875rem; line-height: 1.6; }
  .activity__what a { padding-block: 0.25rem; color: var(--bs-body-color, #1a1a1a); font-weight: 700; text-decoration: none; }
  .activity__what a:hover { text-decoration: underline; text-decoration-color: var(--site-primary, #f1ff32); text-decoration-thickness: 2px; text-underline-offset: 3px; }
  .activity__quote {
    width: fit-content;
    max-width: 75ch;
    margin: 0.5rem 0 0;
    padding: 0.6rem 0.85rem;
    border-radius: 0 12px 12px 12px;
    background: var(--bs-tertiary-bg, #f6f7f9);
    color: var(--bs-secondary-color, #4b5563);
    font-size: 0.8125rem;
    line-height: 1.5;
  }
  .activity time { padding-top: 0.35rem; color: var(--bs-secondary-color, #6b7280); font-size: 0.75rem; white-space: nowrap; }

  @media (max-width: 767px) {
    .activity time { grid-column: 2; padding-top: 0; }
  }
</style>
