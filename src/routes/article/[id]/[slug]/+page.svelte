<script lang="ts">
  import type { SubmitFunction } from "@sveltejs/kit";
  import type { PageData } from "./$types";
  import Seo from "$components/common/Seo.svelte";
  import PopularTags from "$components/common/PopularTags.svelte";
  import SocialFollowCard from "$components/sidebar/SocialFollowCard.svelte";
  import GoogleNewsFollow from "$components/sidebar/GoogleNewsFollow.svelte";
  import NewsletterSignup from "$components/sidebar/NewsletterSignup.svelte";
  import PushPrompt from "$components/push/PushPrompt.svelte";
  import AdBanner from "$components/common/AdBanner.svelte";
  import CurhatPromoCard from "$components/curhatan/CurhatPromoCard.svelte";
  import EventPromoCard from "$components/event/EventPromoCard.svelte";
  import ArticleRankItem from "$components/common/ArticleRankItem.svelte";
  import SideCard from "$components/sidebar/SideCard.svelte";
  import ShareSheet from "$components/common/ShareSheet.svelte";
  import { onMount, tick } from "svelte";
  import { PUBLIC_API_URL } from "$env/static/public";
  import { enhance } from "$app/forms";
  import { page } from "$app/stores";
  import { imgSrcset, imgUrl } from '$lib/img';
  import { tagLabel } from '$lib/format';
  import { modal } from '$lib/modal';
  import { buildPageTitle } from '$lib/seo';
  import PhotoStoryHeader from '$components/articles/PhotoStoryHeader.svelte';
  import PhotoStoryGallery from '$components/articles/PhotoStoryGallery.svelte';
  import PhotoStoryViewer from '$components/articles/PhotoStoryViewer.svelte';
  import BookmarkButton from '$components/reader/BookmarkButton.svelte';
  import ReadingHistory from '$components/reader/ReadingHistory.svelte';
  import ArticleStoryShare from '$components/articles/ArticleStoryShare.svelte';
  import { openAuth } from '$lib/stores/auth-modal';

  export let data: PageData;

  $: a = data.article;
  $: seo = data.seo;
  $: siteName = data.settings?.site_name ?? "Mokultur";
  $: detailStyle = data.settings?.article_detail_style ?? "classic";
  $: path = `/article/${a.id}/${a.slug}`;
  $: trail = [
    ...(a.category ? [{ name: a.category.name, path: `/category/${a.category.slug}` }] : []),
    { name: a.title, path },
  ];
  // The API sends a breadcrumb of its own. The page's trail replaces it, so both say the same.
  $: schemas = data.jsonLd.filter((block: any) => block?.["@type"] !== "BreadcrumbList");
  $: tags = (a.tags ?? []).filter((tag, i, all) => all.findIndex((other) => other.slug === tag.slug) === i);
  // Headings such as "1. Petualangan Seru" bring their own number to the contents list.
  $: tocNumbered = (a.toc ?? []).some((item) => /^\d{1,2}[.)]\s/.test(item.title));
  // From two photos on, a photo story fills the hero itself.
  $: photoHero = (a.photoStory?.photos.length ?? 0) >= 2;
  $: brandSlug = siteName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // A poster or book cover as the cover image: shown whole inside a landscape
  // frame over a blurred copy of itself, instead of a card taller than the hero.
  $: heroPortrait = Boolean(a?.imageWidth && a?.imageHeight && a.imageHeight > a.imageWidth * 1.05);
  $: readerState = data.readerState;

  // Like state
  let liked = false;
  let likeCount = 0;
  let likeLoading = false;
  let likeError = "";

  // Comments
  let comments: any[] = [];
  let commentBody = "";
  let commentsState: "loading" | "ready" | "failed" = "loading";
  let commentTotal = 0;
  let commentPart = 1;
  let moreState: "idle" | "loading" | "failed" = "idle";
  let commentSending = false;
  let commentError = "";
  $: composerError = commentError || $page.form?.error || "";

  // Gallery inside the story
  let gallery: { src: string; caption: string }[] = [];
  let galleryIndex = 0;
  let storyViewer: PhotoStoryViewer;

  /*
   * Views are counted here, in the reader's browser: the server render reaches
   * the API from 127.0.0.1 and cached pages never reach it at all. Previews
   * don't count. The API dedupes per reader for 30 minutes.
   */
  function countView(id: number) {
    if ($page.url.searchParams.has('preview')) return;
    const url = `${PUBLIC_API_URL}/api/articles/${id}/view`;
    try {
      if (navigator.sendBeacon?.(url)) return;
    } catch {}
    void fetch(url, { method: 'POST', keepalive: true, mode: 'no-cors' }).catch(() => {});
  }

  const commentsUrl = (id: number, part: number) => `${PUBLIC_API_URL}/api/articles/${id}/comments?perPage=50&page=${part}`;

  // Likes go through the same-origin proxy so the reader's login cookie counts.
  let engagement: AbortController | null = null;
  async function loadEngagement(id: number) {
    engagement?.abort();
    const controller = (engagement = new AbortController());
    commentsState = "loading";
    const [interactions, list] = await Promise.all([
      fetch(`/api/articles/${id}/interactions`, { signal: controller.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(commentsUrl(id, 1), { signal: controller.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (controller.signal.aborted) return;
    if (interactions) {
      likeCount = Number(interactions.likes ?? 0);
      liked = Boolean(interactions.liked);
    }
    comments = list?.data ?? [];
    commentTotal = Number(list?.meta?.total ?? comments.length);
    commentPart = 1;
    commentsState = list ? "ready" : "failed";
  }

  async function loadMoreComments() {
    if (moreState === "loading") return;
    const { id } = a;
    moreState = "loading";
    const list = await fetch(commentsUrl(id, commentPart + 1)).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (a.id !== id) return;
    moreState = list ? "idle" : "failed";
    if (!list) return;
    commentPart += 1;
    // A comment sent meanwhile shifts the pages, so the same one can come back.
    const known = new Set(comments.map((comment) => comment.id));
    comments = [...comments, ...list.data.filter((comment: any) => !known.has(comment.id))];
    commentTotal = list.data.length ? Number(list.meta?.total ?? commentTotal) : comments.length;
  }

  // The component is reused when navigating from one article to another, so key on the id, not on mount.
  let mounted = false;
  let engagedId = 0;
  $: if (mounted && a?.id && a.id !== engagedId) {
    engagedId = a.id;
    liked = false;
    likeCount = 0;
    likeError = "";
    comments = [];
    commentTotal = 0;
    moreState = "idle";
    commentBody = "";
    commentError = "";
    gallery = [];
    countView(a.id);
    void loadEngagement(a.id);
    void prepareBody();
  }

  // The story arrives as HTML, so its galleries and embeds are set up after each render.
  async function prepareBody() {
    await tick();
    document.querySelectorAll<HTMLElement>(".bodyArticle .fb-gallery-item").forEach((item) => labelPhoto(item));
    processEmbeds();
  }

  // Instagram's embed.js is loaded once, and only when the story has an embed.
  // A <script> inside {@html} never runs after client-side navigation, so the
  // shortcode no longer ships one; process() renders new blockquotes each time.
  function processEmbeds() {
    if (!document.querySelector('.bodyArticle .instagram-media')) return;
    const w = window as typeof window & { instgrm?: { Embeds: { process(): void } } };
    if (w.instgrm) return w.instgrm.Embeds.process();
    if (document.getElementById('ig-embed-js')) return;
    const script = document.createElement('script');
    script.id = 'ig-embed-js';
    script.async = true;
    script.src = 'https://www.instagram.com/embed.js';
    script.onload = () => w.instgrm?.Embeds.process();
    document.body.appendChild(script);
  }

  onMount(() => {
    mounted = true;
    return () => engagement?.abort();
  });

  // The gallery shortcode prints plain tiles with the full list in data-images; role, name and keys are added here.
  function galleryPhotos(item: Element): typeof gallery {
    try {
      const photos = JSON.parse(item.closest(".fb-gallery")?.getAttribute("data-images") ?? "[]");
      return Array.isArray(photos) ? photos : [];
    } catch {
      return [];
    }
  }

  function labelPhoto(item: HTMLElement) {
    const photos = galleryPhotos(item);
    if (!photos.length) return;
    const index = Number(item.dataset.index ?? 0);
    const caption = photos[index]?.caption;
    item.tabIndex = 0;
    item.setAttribute("role", "button");
    item.setAttribute("aria-label", `Perbesar foto ${index + 1} dari ${photos.length}${caption ? `: ${caption}` : ""}`);
  }

  function openPhoto(event: Event) {
    const item = (event.target as Element).closest<HTMLElement>(".fb-gallery-item");
    const photos = item ? galleryPhotos(item) : [];
    if (!item || !photos.length) return;
    event.preventDefault();
    galleryIndex = Math.min(photos.length - 1, Math.max(0, Number(item.dataset.index ?? 0) || 0));
    gallery = photos;
  }

  function galleryOpener(node: HTMLElement) {
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") openPhoto(event);
    };
    node.addEventListener("click", openPhoto);
    node.addEventListener("keydown", onKeydown);
    return {
      destroy() {
        node.removeEventListener("click", openPhoto);
        node.removeEventListener("keydown", onKeydown);
      },
    };
  }

  function closePhoto() {
    gallery = [];
  }

  function onBackdropClick(event: MouseEvent) {
    if (!(event.target as Element).closest("img, button, .fb-lightbox-footer")) closePhoto();
  }

  function showPhoto(index: number) {
    galleryIndex = (index + gallery.length) % gallery.length;
  }

  function onPhotoKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") showPhoto(galleryIndex - 1);
    if (event.key === "ArrowRight") showPhoto(galleryIndex + 1);
  }

  function setLiked(next: boolean) {
    if (next !== liked) likeCount = Math.max(0, likeCount + (next ? 1 : -1));
    liked = next;
  }

  /** The heart changes at once; the API's answer confirms it or puts it back. */
  async function toggleLike() {
    if (likeLoading) return;
    if (!data.user) {
      openAuth('login');
      return;
    }
    const { id } = a;
    const before = liked;
    likeLoading = true;
    likeError = "";
    setLiked(!before);
    const res = await fetch(`/api/articles/${id}/like`, { method: "POST" }).catch(() => null);
    const saved = res?.ok ? await res.json().catch(() => null) : null;
    likeLoading = false;
    // The reader may have moved on to another article meanwhile.
    if (a.id !== id) return;
    setLiked(saved ? Boolean(saved.liked) : before);
    if (saved) return;
    if (res?.status === 401) openAuth('login');
    else likeError = "Suka belum tersimpan. Coba lagi sebentar lagi.";
  }

  const sendComment: SubmitFunction = ({ formElement, cancel }) => {
    if (commentSending) return cancel();
    commentSending = true;
    commentError = "";
    return async ({ result, update }) => {
      commentSending = false;
      // The error page would take the reader's text with it.
      if (result.type === "error") {
        commentError = "Komentar belum terkirim. Periksa koneksi, lalu coba lagi.";
        return;
      }
      if (result.type === "success" && result.data?.data) {
        comments = [result.data.data, ...comments];
        commentTotal += 1;
        formElement.reset();
        commentBody = "";
      }
      await update({ reset: false });
    };
  };

  // Dates are stored in UTC; readers and the newsroom work in WIB. Slicing the
  // UTC date showed stories published 00:00–06:59 WIB under the previous day.
  function formatDate(d: string | null) {
    if (!d) return "";
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
  }

  // Shown only for a real later edit, not the save right after publishing.
  $: updatedLabel =
    a.updatedAt && a.publishDate && new Date(a.updatedAt).getTime() - new Date(a.publishDate).getTime() > 3_600_000
      ? formatDate(a.updatedAt)
      : "";
  // A scheduled article is often last saved before it goes out; the modified
  // time must not precede the published one (same rule as the API's JSON-LD).
  $: modifiedIso = a.updatedAt
    ? new Date(Math.max(new Date(a.updatedAt).getTime(), a.publishDate ? new Date(a.publishDate).getTime() : 0)).toISOString()
    : null;
</script>

<Seo
  title={seo.title}
  withSiteName={false}
  shareTitle={seo.og.title}
  description={seo.description}
  path={seo.canonical}
  robots={seo.robots}
  type={seo.og.type}
  image={seo.og.image
    ? { url: seo.og.image, width: seo.og.imageWidth, height: seo.og.imageHeight, alt: seo.og.imageAlt }
    : null}
  card={seo.twitter.card === "summary" ? "summary" : "summary_large_image"}
  {trail}
  jsonLd={schemas}
/>

<svelte:head>
  {#if a.publishDate}<meta property="article:published_time" content={new Date(a.publishDate).toISOString()} />{/if}
  {#if modifiedIso}<meta property="article:modified_time" content={modifiedIso} />{/if}
  {#if a.category}<meta property="article:section" content={a.category.name} />{/if}
  {#if a.author}<meta property="article:author" content={a.author.name} />{/if}
  {#if a.image && !photoHero}
    <link rel="preconnect" href={PUBLIC_API_URL} />
    <link rel="preload" as="image" href={imgUrl(a.image, 1080) ?? a.image} imagesrcset={imgSrcset(a.image, 540)} imagesizes="(max-width: 991px) 100vw, 540px" fetchpriority="high" />
  {/if}
</svelte:head>

{#if data.isPreview}
  <div class="bg-black text-white py-2 text-center small fw-semibold">
    Mode pratinjau: artikel ini belum terbit dan tidak terlihat oleh publik.
  </div>
{/if}

<article>
<!-- Hero -->
<header
  class="article-detail article-detail--{detailStyle} home-collab-card anime-hero-full mb-0"
>
  <div class="container-xl" id="header-article">
    <div class="row g-4 align-items-center article-detail__hero-row">
      <div class="col-12 col-lg-7 article-detail__hero-copy">
        <nav aria-label="Breadcrumb" class="mb-3">
          <ol class="breadcrumb small mb-0 article-hero-breadcrumb">
            <li class="breadcrumb-item"><a href="/" class="text-decoration-none">Beranda</a></li>
            {#each trail as crumb, i (crumb.path)}
              {#if i === trail.length - 1}
                <li class="breadcrumb-item active" aria-current="page"><span class="crumb-current">{crumb.name}</span></li>
              {:else}
                <li class="breadcrumb-item"><a href={crumb.path} class="text-decoration-none">{crumb.name}</a></li>
              {/if}
            {/each}
          </ol>
        </nav>

        {#if a.category}
          <a href="/category/{a.category.slug}" class="article-detail__category">
            <span class="badge badge-main">{a.category.name}</span>
          </a>
        {/if}

        <h1
          class="home-collab-card__title article-detail__title mb-2 text-white"
        >
          {a.title}
        </h1>

        {#if a.description}
          <p
            class="home-collab-card__description article-detail__description mb-3"
          >
            {a.description}
          </p>
        {/if}

        <div class="home-collab-card__chips article-detail__meta">
          {#if a.author}
            <span>
              Oleh <a
                href="/@{a.author.username ?? a.author.id}"
                class="article-detail__author ms-1"
              >
                {a.author.name}
              </a>
            </span>
          {/if}
          {#if a.publishDate}
            <span><time datetime={a.publishDate}>{formatDate(a.publishDate)}</time></span>
          {/if}
          {#if updatedLabel && updatedLabel !== formatDate(a.publishDate)}
            <span>Diperbarui <time datetime={a.updatedAt ?? ""}>{updatedLabel}</time></span>
          {/if}
        </div>
      </div>

      {#if a.image}
        <div class="col-12 col-lg-5 article-detail__hero-media">
          {#if a.photoStory && photoHero}
            <PhotoStoryHeader story={a.photoStory} onopen={(index) => storyViewer?.open(index)} />
          {:else}
          <figure
            class="article-hero-figure mb-0"
            class:article-hero-figure--portrait={heroPortrait}
            style={heroPortrait ? `--hero-backdrop: url("${imgUrl(a.image, 540) ?? a.image}")` : undefined}
          >
            <img
              src={imgUrl(a.image, 1080) ?? a.image}
              srcset={imgSrcset(a.image, 540)}
              sizes="(max-width: 991px) 100vw, 540px"
              width={a.imageWidth ?? undefined}
              height={a.imageHeight ?? undefined}
              alt={a.title}
              class="article-hero-img w-100"
              class:article-hero-img--unsized={!a.imageWidth}
              fetchpriority="high"
              loading="eager"
              decoding="async"
            />
          </figure>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</header>

{#if a.photoStory && a.photoStory.photos.length}<PhotoStoryViewer story={a.photoStory} bind:this={storyViewer} />{/if}

<!-- Ad below hero -->
<div class="container-xl mt-3">
  <AdBanner ad={data.adHero} adSlot="article_ad_1" />
</div>

<!-- Body -->
<div class="section-md container-xl article-detail__content-shell">
  <div class="row g-4">
    <div class="col-12 col-lg-8">
      <!-- Share card -->
      <div class="share-social-card mb-4">
        <div class="share-social-card__actions">
          <button
            type="button"
            class="share-social-card__button {liked ? 'is-active' : ''}"
            on:click={toggleLike}
            title="Suka artikel ini"
            aria-label={`Suka artikel ini (${likeCount})`}
            aria-pressed={liked}
          >
            <i class="bi {liked ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i>
            <span>{likeCount}</span>
          </button>

          <ShareSheet
            url={seo.canonical}
            title={buildPageTitle(a.title, siteName)}
            triggerClass="share-social-card__button"
          >
            <svelte:fragment slot="extra" let:close>
              {#if !data.isPreview}
                <ArticleStoryShare src={`/article/${a.id}/${a.slug}/story.png`} title={a.title} filename={`${brandSlug}-story-${a.slug}.png`} {close} />
              {/if}
            </svelte:fragment>
          </ShareSheet>

          {#if !data.isPreview}
            <BookmarkButton variant="share" postId={a.id} state={readerState} loggedIn={!!data.user} returnTo={$page.url.pathname} on:updated={(event) => { readerState = event.detail; }} />
          {/if}

          <a
            href="#komentar"
            class="share-social-card__button share-social-card__button--comment"
            title="Ikut diskusi"
          >
            <i class="bi bi-chat-dots" aria-hidden="true"></i>
            <span>Komentar</span>
          </a>
        </div>
        {#if likeError}<p class="text-danger small mt-2 mb-0" role="alert">{likeError}</p>{/if}
      </div>

      <!-- TOC -->
      {#if a.toc && a.toc.length >= 2}
        <details class="article-toc mb-2" aria-label="Daftar isi artikel" open>
          <summary class="article-toc__summary">
            <span class="article-toc__title">Daftar Isi</span>
            <i class="bi bi-chevron-down" aria-hidden="true"></i>
          </summary>
          <ol class="article-toc__list" class:article-toc__list--plain={tocNumbered} role="list">
            {#each a.toc as item, i (i)}
              <li
                style={item.level > 2
                  ? `margin-left:${(item.level - 2) * 1}rem`
                  : ""}
              >
                <a href="#{item.id}">{item.title}</a>
              </li>
            {/each}
          </ol>
        </details>
      {/if}

      <!-- Review card -->
      {#if a.review}
        <section
          class="article-review-card home-collab-card mb-4"
          aria-label="Ringkasan ulasan"
        >
          <div class="article-review-card__header">
            <div class="article-review-card__score-card">
              <span class="article-review-card__score-label">Skor ulasan</span>
              <div class="article-review-card__score-value">
                {a.review.score}
              </div>
              <span class="article-review-card__score-scale">dari 10</span>
            </div>
            <div class="article-review-card__header-side">
              <span class="badge badge-main">Ringkasan ulasan</span>
              {#if a.review.summary}
                <p class="article-review-card__summary mb-0">
                  {a.review.summary}
                </p>
              {/if}
            </div>
          </div>

          <div class="home-collab-card__chips mt-3">
            <span>Skor {a.review.score}/10</span>
            {#if a.review.pros?.length}
              <span>{a.review.pros.length} Kelebihan</span>
            {/if}
            {#if a.review.cons?.length}
              <span>{a.review.cons.length} Kekurangan</span>
            {/if}
          </div>

          {#if a.review.pros?.length || a.review.cons?.length}
            <div class="article-review-card__facts mt-3">
              <div
                class="home-collab-card__panel article-review-card__fact-panel"
              >
                <div class="article-review-card__facts-grid">
                  {#if a.review.pros?.length}
                    <div>
                      <strong class="article-review-card__detail-title"
                        >Kelebihan</strong
                      >
                      <ul class="article-review-card__list">
                        {#each a.review.pros as pro, i (i)}<li>{pro}</li>{/each}
                      </ul>
                    </div>
                  {/if}
                  {#if a.review.cons?.length}
                    <div>
                      <strong class="article-review-card__detail-title"
                        >Kekurangan</strong
                      >
                      <ul class="article-review-card__list">
                        {#each a.review.cons as con, i (i)}<li>{con}</li>{/each}
                      </ul>
                    </div>
                  {/if}
                </div>
              </div>
            </div>
          {/if}

          {#if a.review.verdict}
            <div
              class="home-collab-card__panel article-review-card__verdict mt-3"
            >
              <strong class="article-review-card__detail-title"
                >Kesimpulan</strong
              >
              <p class="mb-0">{a.review.verdict}</p>
            </div>
          {/if}
        </section>
      {/if}

      <!-- Article content -->
      <div id={`reader-content-${a.id}`}>
      <div class="bodyArticle article-detail__reader pt-lg-2" use:galleryOpener>
        {@html a.content}
      </div>
      {#if a.photoStory}
        {#key a.id}
          <PhotoStoryGallery story={a.photoStory} onopen={(index) => storyViewer?.open(index)} />
        {/key}
      {/if}
      </div>
      <!-- On phones the sidebar ends up below the comments; offer the next read
           where the article ends instead. Desktop keeps it in the sidebar. -->
      {#if data.related.length > 0}
        <section class="article-next d-lg-none" aria-labelledby="article-next-title">
          <h2 class="article-next__title" id="article-next-title">Baca selanjutnya</h2>
          <ul class="list-unstyled mb-0">
            {#each data.related.slice(0, 4) as article, i (article.id)}
              <li><ArticleRankItem {article} rank={i + 1} ranked={false} /></li>
            {/each}
          </ul>
        </section>
      {/if}
      {#if !data.isPreview}
        {#key a.id}
          <ReadingHistory postId={a.id} loggedIn={!!data.user} state={readerState} />
        {/key}
        <GoogleNewsFollow settings={data.settings} variant="inline" />
        <PushPrompt />
      {/if}

      <!-- Ad after content -->
      <AdBanner ad={data.adAfterContent} adSlot="article_ad_3" />

      <!-- Tags -->
      {#if tags.length > 0}
        <div class="mt-4 pt-4 border-top">
          <h2 class="tags-title">Tagar</h2>
          <div class="d-flex flex-wrap gap-2">
            {#each tags as tag (tag.slug)}
              <a href="/tag/{tag.slug}" class="hashtag-pill" rel={tag.nofollow ? 'nofollow' : undefined}>
                <span class="hashtag-symbol">#</span>{tagLabel(tag.name).slice(1)}
              </a>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Comments -->
      <section class="article-comments mt-5" id="komentar" aria-labelledby="comments-title">
        <div class="article-comments__header">
          <h2 class="article-comments__title" id="comments-title">Komentar</h2>
          {#if commentsState === "ready" || comments.length}
            <span class="article-comments__count">{commentTotal} komentar</span>
          {/if}
        </div>

        {#if data.user}
          <form method="POST" action="?/comment" use:enhance={sendComment} class="article-comments__composer">
            <label class="article-comments__label d-block mb-2" for="commentTextarea">Tulis Komentar</label>
            <textarea
              id="commentTextarea"
              name="body"
              class="form-control article-comments__textarea mb-0"
              rows="3"
              placeholder="Tulis komentar…"
              aria-invalid={composerError ? "true" : undefined}
              aria-describedby={composerError ? "comment-error" : undefined}
              bind:value={commentBody}
            ></textarea>
            <div class="article-comments__composer-actions">
              <span id="comment-error" class="text-danger small" role="alert">{composerError}</span>
              <button type="submit" class="theme-btn theme-btn--dark theme-btn--sm" class:is-loading={commentSending} aria-disabled={commentSending}>
                {commentSending ? "Mengirim…" : "Kirim Komentar"}
              </button>
            </div>
          </form>
        {:else}
          <div class="article-comments__login">
            <span class="article-comments__empty">Masuk untuk menulis komentar.</span>
            <a href="/auth/login" rel="nofollow" data-auth-redirect="/article/{a.id}/{a.slug}#komentar" class="theme-btn theme-btn--dark theme-btn--sm">
              Masuk
            </a>
          </div>
        {/if}

        {#if comments.length > 0}
          <div class="article-comments__list">
            {#each comments as comment, i (comment.id ?? i)}
              <div class="article-comment">
                <div class="article-comment__avatar" aria-hidden="true">
                  <span>{comment.user?.name?.[0]?.toUpperCase() ?? "A"}</span>
                </div>
                <div class="article-comment__body">
                  <div class="article-comment__meta">
                    <strong>{comment.user?.name ?? "Anonim"}</strong>
                  </div>
                  <p class="small mb-0">{comment.body}</p>
                </div>
              </div>
            {/each}
          </div>
          {#if commentTotal > comments.length}
            <div class="article-comments__login">
              <span class="article-comments__empty" role="status">{moreState === "failed" ? "Komentar lain belum bisa dimuat." : `${comments.length} dari ${commentTotal} komentar ditampilkan.`}</span>
              <button type="button" class="theme-btn theme-btn--see-all theme-btn--sm" class:is-loading={moreState === "loading"} on:click={loadMoreComments}>
                {moreState === "failed" ? "Coba lagi" : "Tampilkan lainnya"}
              </button>
            </div>
          {/if}
        {:else if commentsState === "failed"}
          <div class="article-comments__login" role="alert">
            <span class="article-comments__empty">Komentar belum bisa dimuat.</span>
            <button type="button" class="theme-btn theme-btn--see-all theme-btn--sm" on:click={() => loadEngagement(a.id)}>Coba lagi</button>
          </div>
        {:else}
          <div class="article-comments__composer">
            <p class="article-comments__empty mb-0">
              {commentsState === "loading" ? "Memuat komentar…" : "Belum ada komentar. Jadilah yang pertama!"}
            </p>
          </div>
        {/if}
      </section>
    </div>

    <!-- Sidebar -->
    <aside class="col-12 col-lg-4 mt-4 mt-lg-0 article-aside" aria-label="Pelengkap artikel">
      <div class="sticky-top" style="top: calc(var(--site-header-h, 94px) + 1rem);">
        <AdBanner ad={data.adSidebar} adSlot="article_ad_2" size="sidebar" />
        <SocialFollowCard socials={data.socials} {siteName} />
        <GoogleNewsFollow settings={data.settings} />
        <NewsletterSignup source="article" />

        <!-- The schedule takes this slot when there is one; the curhatan promo
             keeps it only when there are no upcoming events, so the sidebar is
             never left with a hole. -->
        {#if data.settings?.event_enabled !== false && data.upcomingEvents?.length > 0}
          <EventPromoCard events={data.upcomingEvents} />
        {:else if data.settings?.curhat_enabled && data.promoCurhatan?.length > 0}
          <CurhatPromoCard curhatan={data.promoCurhatan} {siteName} />
        {/if}

        {#if data.related.length > 0}
          <div class="d-none d-lg-block">
            <SideCard title="Rekomendasi" headingId="article-related">
              <ul class="list-unstyled mb-0">
                {#each data.related as article, i (article.id)}
                  <li><ArticleRankItem {article} rank={i + 1} ranked={false} /></li>
                {/each}
              </ul>
            </SideCard>
          </div>
        {/if}

        <PopularTags tags={data.popularTags} />
      </div>
    </aside>
  </div>
</div>
</article>

{#if gallery.length}
  {@const photo = gallery[galleryIndex]}
  <div class="fb-lightbox active" role="dialog" aria-modal="true" aria-label="Galeri foto" tabindex="-1" use:modal={closePhoto} on:click={onBackdropClick} on:keydown={onPhotoKeydown}>
    <button type="button" class="fb-lightbox-close" aria-label="Tutup galeri" data-autofocus on:click={closePhoto}>&times;</button>
    <div class="fb-lightbox-img-wrap">
      {#if gallery.length > 1}
        <button type="button" class="fb-lightbox-nav fb-lightbox-prev" aria-label="Foto sebelumnya" on:click={() => showPhoto(galleryIndex - 1)}><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
      {/if}
      <img src={imgUrl(photo.src, 1600) ?? photo.src} alt={photo.caption || `Foto ${galleryIndex + 1}`} />
      {#if gallery.length > 1}
        <button type="button" class="fb-lightbox-nav fb-lightbox-next" aria-label="Foto berikutnya" on:click={() => showPhoto(galleryIndex + 1)}><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
      {/if}
    </div>
    <div class="fb-lightbox-footer" aria-live="polite">
      <div class="fb-lightbox-caption">{photo.caption ?? ""}</div>
      <div class="fb-lightbox-counter">{galleryIndex + 1} / {gallery.length}</div>
    </div>
  </div>
{/if}

<style>
  .article-detail__category { display: inline-flex; align-items: center; min-height: 24px; margin-bottom: 1rem; text-decoration: none; }
  .article-detail__author { padding-block: 0.25rem; color: var(--site-primary, #f1ff32); text-decoration: none; }
  .article-detail__author:hover { text-decoration: underline; }
  :global(.article-detail--clean) .article-detail__author { color: #111111; text-decoration: underline; }

  .tags-title { margin: 0 0 0.75rem; font-size: 1rem; font-weight: 800; }

  /* The gallery clips its corners, so the focus ring is drawn inside the tile. */
  .bodyArticle :global(.fb-gallery-item:focus-visible) { outline: none; }
  .bodyArticle :global(.fb-gallery-item:focus-visible::after) { content: ""; position: absolute; inset: 0; border: 3px solid #111111; box-shadow: inset 0 0 0 2px #ffffff; }

  @media (max-width: 767px) {
    .article-toc__summary,
    .hashtag-pill { min-height: 44px; }
  }
</style>
