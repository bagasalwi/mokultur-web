<script lang="ts">
  import type { PageData } from './$types';
  import { onDestroy, onMount, tick } from 'svelte';
  import { browser } from '$app/environment';
  import { afterNavigate, goto, invalidateAll } from '$app/navigation';
  import { navigating, page as pageStore } from '$app/stores';
  import Seo from '$components/common/Seo.svelte';
  import ShareSheet from '$components/common/ShareSheet.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import { animeSlug } from '$lib/anime';
  import { clip, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';

  export let data: PageData;

  type Axis =
    | 'mood'
    | 'pace'
    | 'world'
    | 'heart'
    | 'stakes'
    | 'humor'
    | 'fame'
    | 'length'
    | 'era';

  type Question = { axis: Axis; question: string; positive: string; negative: string };

  /**
   * Several phrasings per axis, and only four axes are asked each run.
   *
   * Asking all nine every time made the quiz long and identical on a second
   * play, so nobody played twice. Drawing four of nine keeps it under a minute
   * and gives 126 different question sets; the phrasings mean even a repeat of
   * the same axis does not read the same way. Axes left unasked stay neutral,
   * which the matcher already handles.
   */
  const QUESTION_POOL: Question[] = [
    // mood
    { axis: 'mood', question: 'Habis hari yang berat, kamu pilih tontonan yang…', negative: 'Ringan dan bikin ketawa', positive: 'Gelap dan bikin mikir' },
    { axis: 'mood', question: 'Ending seperti apa yang kamu tahan?', negative: 'Yang bikin hati anget', positive: 'Yang bikin nyesek berhari-hari' },
    { axis: 'mood', question: 'Cerita paling berkesan buat kamu biasanya…', negative: 'Menghibur dan bikin senyum', positive: 'Berat dan menohok' },

    // pace
    { axis: 'pace', question: 'Tempo cerita yang paling nyaman buat kamu?', negative: 'Pelan, biar meresap', positive: 'Cepat, penuh aksi' },
    { axis: 'pace', question: 'Episode pertama yang bikin kamu lanjut itu…', negative: 'Yang tenang dan bikin penasaran pelan-pelan', positive: 'Yang langsung tancap gas' },

    // world
    { axis: 'world', question: 'Dunia yang paling menarik?', negative: 'Dunia nyata, orang biasa', positive: 'Dunia lain, sihir, fantasi' },
    { axis: 'world', question: 'Kamu lebih gampang nyambung sama cerita yang…', negative: 'Bisa kejadian di sekitar kamu', positive: 'Jauh dari kenyataan' },

    // heart
    { axis: 'heart', question: 'Seberapa penting urusan perasaan tokohnya?', negative: 'Nggak usah drama-drama', positive: 'Justru itu yang bikin nempel' },
    { axis: 'heart', question: 'Kalau ada subplot romansa, kamu…', negative: 'Skip, fokus ceritanya aja', positive: 'Malah paling ditunggu' },

    // stakes
    { axis: 'stakes', question: 'Taruhan cerita yang bikin kamu betah?', negative: 'Urusan sehari-hari yang dekat', positive: 'Nasib dunia dipertaruhkan' },
    { axis: 'stakes', question: 'Kamu lebih suka konflik yang…', negative: 'Kecil tapi terasa personal', positive: 'Besar dan berskala luas' },

    // humor
    { axis: 'humor', question: 'Porsi komedi yang pas buat kamu?', negative: 'Serius aja, nggak perlu becanda', positive: 'Wajib ada yang bikin ketawa' },
    { axis: 'humor', question: 'Tokoh favorit kamu biasanya…', negative: 'Yang serius dan penuh beban', positive: 'Yang celetukannya bikin ngakak' },

    // fame
    { axis: 'fame', question: 'Kalau soal judul…', negative: 'Suka yang belum banyak orang tahu', positive: 'Yang ramai dibicarakan dulu' },
    { axis: 'fame', question: 'Rekomendasi paling berguna buat kamu itu…', negative: 'Judul yang jarang disebut orang', positive: 'Judul yang semua orang sudah nonton' },

    // length
    { axis: 'length', question: 'Panjang cerita yang kamu sanggupi?', negative: 'Pendek, sekali duduk selesai', positive: 'Panjang, biar puas' },
    { axis: 'length', question: 'Kamu lebih sering menyelesaikan…', negative: 'Yang cuma belasan episode', positive: 'Yang ratusan episode pun hayo' },

    // era
    { axis: 'era', question: 'Kamu lebih sering nonton…', negative: 'Judul lama yang sudah teruji', positive: 'Yang baru keluar' },
    { axis: 'era', question: 'Kalau disuruh milih tontonan malam ini…', negative: 'Klasik yang belum sempat kamu tonton', positive: 'Yang lagi tayang musim ini' },
  ];

  const QUESTION_COUNT = 4;
  const BASE = '/anime/selera';

  function pickQuestions(): Question[] {
    const byAxis = new Map<Axis, Question[]>();
    for (const q of QUESTION_POOL) {
      if (!byAxis.has(q.axis)) byAxis.set(q.axis, []);
      byAxis.get(q.axis)!.push(q);
    }

    // Four distinct axes, then one phrasing from each — so a run never asks the
    // same thing twice in different words.
    const axes = [...byAxis.keys()].sort(() => Math.random() - 0.5).slice(0, QUESTION_COUNT);

    return axes.map((axis) => {
      const options = byAxis.get(axis)!;
      return options[Math.floor(Math.random() * options.length)];
    });
  }

  let QUESTIONS: Question[] = [];

  const BLANK: Record<Axis, number> = { mood: 0, pace: 0, world: 0, heart: 0, stakes: 0, humor: 0, fame: 0, length: 0, era: 0 };

  let answers: Record<Axis, number> = { ...BLANK };
  let step = 0;
  let questionEl: HTMLHeadingElement | undefined;

  /**
   * Navigating to the result is one wait, the AI copy is the next. Both are
   * covered by the same screen, and the navigation half reads from $navigating
   * — a manual flag set before goto() stayed true forever, because SvelteKit
   * reuses this component when only the query string changes.
   */
  $: target = $navigating?.to?.url;
  $: submitting = target?.pathname === BASE && target.search !== '';

  $: profile = data.result?.profile;
  // A result keeps its own address in the share tags, so a shared link previews that result.
  $: path = data.result ? resultPath(data.result.answers) : BASE;
  $: trail = [
    { name: 'Anime', path: '/anime' },
    { name: 'Kuis Selera', path: BASE },
    ...(data.result ? [{ name: 'Hasil', path }] : []),
  ];
  $: title = profile ? `Selera Anime: ${profile.label}` : 'Kuis Selera Anime: Cari Tontonan yang Cocok';
  $: description = profile
    ? clip(`${profile.blurb} Jawab kuisnya buat tahu selera anime kamu sendiri.`, 158)
    : `Jawab ${QUESTION_COUNT} pertanyaan singkat buat tahu selera anime kamu, lengkap dengan rekomendasi judul yang cocok dan kartu hasil untuk Instagram Story.`;
  // Taken from the account's address: the username field may hold a display name.
  $: handle = data.socials?.map((s) => s.url?.match(/instagram\.com\/([\w.]+)/i)?.[1]).find(Boolean);
  $: resultUrl = $pageStore.url.href;

  /** Answers live in the URL so a result can be shared, bookmarked and re-opened without any of it being stored server-side. */
  function resultPath(given: Record<string, number>): string {
    return `${BASE}?${new URLSearchParams(Object.entries(given).map(([k, v]) => [k, String(v)]))}`;
  }

  async function choose(axis: Axis, value: number) {
    answers = { ...answers, [axis]: value };

    if (step < QUESTIONS.length - 1) {
      step += 1;
      // The pressed button went with its question, so focus follows to the next one.
      await tick();
      questionEl?.focus();
      return;
    }

    submit();
  }

  function submit() {
    goto(resultPath(answers), { noScroll: false });
  }

  function reset() {
    answers = { ...BLANK };
    QUESTIONS = pickQuestions();
    step = 0;
    stopCooking();
  }

  function restart() {
    reset();
    goto(BASE);
  }

  // The trail links from a result back to the quiz, and this page keeps its state between the two.
  afterNavigate(({ type, from }) => {
    if (type === 'link' && from?.url.pathname === BASE && !data.answered) reset();
  });

  let retrying = false;

  async function retry() {
    retrying = true;
    try {
      await invalidateAll();
    } finally {
      retrying = false;
    }
  }

  /**
   * The AI copy is layered on top of a result that already works.
   *
   * The matcher picked the titles; this only asks a model to name the taste and
   * say why each pick fits. If it is slow or down the reader keeps the
   * deterministic profile and never learns anything was missing.
   */
  let aiLabel: string | null = null;
  let aiBlurb: string | null = null;
  let aiReasons: Record<string, string> = {};
  let cooking = false;

  const COOKING_LINES = [
    'Sedang memasak rekomendasi buat kamu…',
    'Menakar selera kamu…',
    'Menyisihkan yang terlalu mainstream…',
    'Hampir matang…',
  ];
  let cookingLine = COOKING_LINES[0];
  let cookingTimer: ReturnType<typeof setInterval> | null = null;

  let cookingGuard: ReturnType<typeof setTimeout> | null = null;

  function startCooking() {
    cooking = true;
    let i = 0;
    cookingLine = COOKING_LINES[0];
    cookingTimer = setInterval(() => {
      i = (i + 1) % COOKING_LINES.length;
      cookingLine = COOKING_LINES[i];
    }, 1800);

    // Hard ceiling. The fetch has its own timeout, but a hung connection or a
    // sleeping tab must never leave someone staring at a bowl of ramen.
    cookingGuard = setTimeout(stopCooking, 18_000);
  }

  function stopCooking() {
    cooking = false;
    if (cookingTimer) {
      clearInterval(cookingTimer);
      cookingTimer = null;
    }
    if (cookingGuard) {
      clearTimeout(cookingGuard);
      cookingGuard = null;
    }
  }

  async function enhance(result: NonNullable<PageData['result']>) {
    startCooking();

    try {
      const res = await fetch('/api/anime/taste-ai', {
        signal: AbortSignal.timeout(16_000),
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          answers: result.answers,
          fallbackLabel: result.profile.label,
          titles: result.anime.map((a) => ({
            malId: a.malId,
            title: a.title,
            score: a.score,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        aiLabel = data.label ?? null;
        aiBlurb = data.blurb ?? null;
        aiReasons = data.reasons ?? {};
      }
    } catch {
      // Deliberately silent: the deterministic result is already on screen.
    } finally {
      stopCooking();
    }
  }

  // Re-runs whenever a new result loads, including a second pass of the quiz.
  let enhancedFor: string | null = null;
  $: if (browser && data.result) {
    const key = JSON.stringify(data.result.answers);
    if (key !== enhancedFor) {
      enhancedFor = key;
      aiLabel = null;
      aiBlurb = null;
      aiReasons = {};
      enhance(data.result);
    }
  }

  // Chosen in the browser, not during SSR: a server-side Math.random would
  // render one set of questions and hydrate a different one.
  onMount(() => {
    if (!QUESTIONS.length) QUESTIONS = pickQuestions();
  });

  onDestroy(stopCooking);

  $: shownLabel = aiLabel ?? data.result?.profile.label ?? '';
  $: shownBlurb = aiBlurb ?? data.result?.profile.blurb ?? '';

  /**
   * Story card URL. Label and blurb ride along so the image matches the words
   * on screen — including the AI copy, which the API has no way to recompute.
   */
  $: storyUrl = (() => {
    if (!data.result) return '';
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(data.result.answers)) q.set(k, String(v));
    q.set('ids', data.result.anime.slice(0, 6).map((a) => a.malId).join(','));
    if (shownLabel) q.set('label', shownLabel);
    if (shownBlurb) q.set('blurb', shownBlurb);
    return `/anime/selera/story.png?${q}`;
  })();
</script>

<Seo {title} {description} {path} {trail} />

{#if cooking || submitting}
  <!-- Covers both waits with one screen: the navigation to the result and the
       AI copy that lands after it. Two separate spinners would read as the page
       stalling twice. -->
  <div class="cooking" role="status" aria-live="polite">
    <div class="cooking__inner">
      <div class="cooking__pot" aria-hidden="true">
        <span class="cooking__steam"></span>
        <span class="cooking__steam"></span>
        <span class="cooking__steam"></span>
        <span class="cooking__bowl">🍜</span>
      </div>
      {#key cookingLine}
        <p class="cooking__line" aria-hidden="true">{cookingLine}</p>
      {/key}
      <p class="cooking__sub">Sebentar ya, lagi dicocokin sama selera kamu.</p>
    </div>
  </div>
{/if}

<div class="page-shell container-xl">
  {#if !data.answered}
    <PageHeader
      title="Know Your Taste of Anime"
      mark="Taste of Anime"
      description="Beberapa pertanyaan singkat buat tahu selera anime kamu, plus rekomendasi yang cocok sama seleranya."
      {trail}
    />

    <div class="taste__card">
      {#if !QUESTIONS.length}
        <p class="taste__step">Menyiapkan pertanyaan…</p>
      {:else}
        <div class="taste__progress" aria-hidden="true">
          {#each QUESTIONS as _, i (i)}
            <span class="taste__dot" class:is-done={i <= step}></span>
          {/each}
        </div>

        <p class="taste__step" id="taste-step">Pertanyaan {step + 1} dari {QUESTIONS.length}</p>

        {#key step}
          <div class="taste__slide">
            <h2 class="taste__question" bind:this={questionEl} tabindex="-1" aria-describedby="taste-step">{QUESTIONS[step].question}</h2>

            <div class="taste__options">
              <button type="button" class="taste__option" on:click={() => choose(QUESTIONS[step].axis, -1)}>
                {QUESTIONS[step].negative}
              </button>
              <button type="button" class="taste__option" on:click={() => choose(QUESTIONS[step].axis, 1)}>
                {QUESTIONS[step].positive}
              </button>
            </div>

            <button type="button" class="taste__skip" on:click={() => choose(QUESTIONS[step].axis, 0)}>
              Dua-duanya oke
            </button>
          </div>
        {/key}
      {/if}
    </div>
  {:else if data.result}
    <Breadcrumbs {trail} />

    <header class="taste__hero">
      <p class="taste__lead">Selera anime kamu</p>
      <h1 class="taste__title">{shownLabel}</h1>
      <p class="taste__desc">{shownBlurb}</p>

      <p class="taste__share-hint">
        <i class="bi bi-instagram" aria-hidden="true"></i>
        {#if handle}
          <span>Bagikan ke Instagram Story dan tag <strong>@{handle}</strong> ya!</span>
        {:else}
          <span>Bagikan ke Instagram Story ya!</span>
        {/if}
      </p>

      <div class="taste__actions">
        <ShareSheet url={resultUrl} title={`Selera anime gue: ${shownLabel}`} triggerClass="theme-btn theme-btn--primary">
          <a slot="extra" class="share-dialog__download" href={storyUrl}>
            <i class="bi bi-instagram" aria-hidden="true"></i>
            <span>Unduh buat IG Story <small>1080 × 1920</small></span>
          </a>
        </ShareSheet>
        <button type="button" class="theme-btn theme-btn--ghost" on:click={restart}>
          <i class="bi bi-arrow-repeat" aria-hidden="true"></i> Ulangi kuis
        </button>
      </div>
    </header>

    <SectionHead title="Yang cocok buat kamu" mark="buat kamu" />
    <div class="taste__grid">
      {#each data.result.anime as anime (anime.malId)}
        <a class="taste__anime" href="/anime/{anime.malId}/{animeSlug(anime.title)}">
          <div class="taste__poster">
            <img
              src={imgUrl(anime.image, 320) ?? '/images/noimage.png'}
              srcset={imgSrcset(anime.image, 200)}
              sizes="(max-width: 767px) 45vw, 200px"
              alt=""
              loading="lazy"
              decoding="async"
              on:error={imgFallback}
            />
            {#if anime.score}
              <span class="taste__score"><i class="bi bi-star-fill" aria-hidden="true"></i> <span class="visually-hidden">Skor</span> {anime.score.toFixed(2)}</span>
            {/if}
          </div>
          <h3 class="taste__anime-title">{anime.title}</h3>
          {#if aiReasons[String(anime.malId)]}
            <p class="taste__reason">{aiReasons[String(anime.malId)]}</p>
          {/if}
        </a>
      {/each}
    </div>
  {:else}
    <PageHeader title="Know Your Taste of Anime" mark="Taste of Anime" {trail} />
    <div class="empty-state" role="alert">
      <h2>Rekomendasi belum bisa dimuat</h2>
      <p>Jawaban kamu masih ada di alamat halaman ini, jadi tidak perlu mengulang dari awal.</p>
      <button type="button" class="theme-btn theme-btn--primary" aria-busy={retrying} on:click={retry}>{retrying ? 'Memuat…' : 'Coba lagi'}</button>
    </div>
  {/if}
</div>

<style>
  /* ---- overlay "sedang memasak" ---- */
  .cooking {
    position: fixed;
    inset: 0;
    z-index: 1090;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    background: rgb(10 10 10 / 82%);
    backdrop-filter: blur(6px);
    animation: cooking-in 0.25s ease-out;
  }

  .cooking__inner {
    text-align: center;
    color: #fff;
    max-width: 22rem;
  }

  .cooking__pot {
    position: relative;
    width: 120px;
    height: 110px;
    margin: 0 auto 1.25rem;
  }

  .cooking__bowl {
    position: absolute;
    inset: auto 0 0;
    font-size: 4rem;
    line-height: 1;
    animation: cooking-bob 1.6s ease-in-out infinite;
  }

  .cooking__steam {
    position: absolute;
    bottom: 58px;
    width: 10px;
    height: 30px;
    border-radius: 999px;
    background: linear-gradient(to top, rgb(255 255 255 / 45%), transparent);
    opacity: 0;
    animation: cooking-steam 2.2s ease-out infinite;
  }

  .cooking__steam:nth-child(1) { left: 38px; animation-delay: 0s; }
  .cooking__steam:nth-child(2) { left: 55px; animation-delay: 0.5s; }
  .cooking__steam:nth-child(3) { left: 72px; animation-delay: 1s; }

  .cooking__line {
    font-size: 1.05rem;
    font-weight: 800;
    letter-spacing: -0.01em;
    margin: 0 0 0.35rem;
    animation: cooking-in 0.4s ease-out;
  }

  .cooking__sub {
    margin: 0;
    font-size: 0.85rem;
    color: rgb(255 255 255 / 75%);
  }

  @keyframes cooking-in {
    from { opacity: 0; transform: translateY(8px); }
  }

  @keyframes cooking-bob {
    0%, 100% { transform: translateY(0) rotate(-2deg); }
    50% { transform: translateY(-6px) rotate(2deg); }
  }

  @keyframes cooking-steam {
    0% { opacity: 0; transform: translateY(0) scaleX(1); }
    30% { opacity: 0.9; }
    100% { opacity: 0; transform: translateY(-38px) scaleX(1.6); }
  }

  /* ---- transisi antar pertanyaan ---- */
  .taste__slide {
    animation: taste-slide 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes taste-slide {
    from { opacity: 0; transform: translateX(18px); }
  }

  .taste__reason {
    margin: 0.3rem 0 0;
    font-size: 0.75rem;
    line-height: 1.4;
    color: var(--bs-secondary-color, #6c757d);
    animation: cooking-in 0.4s ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    .cooking,
    .cooking__line,
    .cooking__bowl,
    .cooking__steam,
    .taste__slide,
    .taste__reason {
      animation: none;
    }
  }

  .taste__hero {
    border-radius: 28px;
    padding: 2.25rem 2rem;
    color: #fff;
    margin-bottom: 1.75rem;
    background:
      radial-gradient(
        circle at top right,
        color-mix(in srgb, var(--site-accent-glow, #f1ff32) 75%, transparent),
        transparent 22%
      ),
      linear-gradient(135deg, #0a0a0a 0%, #111827 48%, #1f2937 100%);
    box-shadow: 0 24px 80px rgb(10 10 10 / 15%);
  }

  .taste__lead {
    margin: 0 0 0.35rem;
    color: rgb(255 255 255 / 78%);
    font-size: 0.875rem;
    font-weight: 600;
  }

  .taste__title {
    font-size: clamp(2rem, 4vw, 3rem);
    line-height: 1.1;
    text-wrap: balance;
    overflow-wrap: anywhere;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #fff;
    margin: 0 0 0.4rem;
  }

  .taste__desc {
    color: rgb(255 255 255 / 78%);
    max-width: 46rem;
    margin: 0;
  }

  /* The questions are picked in the browser; the height keeps the card from growing when they arrive. */
  .taste__card {
    max-width: 42rem;
    min-height: 17.5rem;
    margin: 0 auto;
    padding: 2rem;
    border-radius: 18px;
    border: 1px solid var(--bs-border-color, #dee2e6);
    background: var(--bs-body-bg, #fff);
    box-shadow: 0 10px 32px rgb(0 0 0 / 6%);
  }

  .taste__progress {
    display: flex;
    gap: 0.35rem;
    margin-bottom: 1.25rem;
  }

  .taste__dot {
    height: 4px;
    flex: 1;
    border-radius: 999px;
    background: var(--bs-border-color, #dee2e6);
    transition: background 0.2s ease;
  }

  .taste__dot.is-done {
    background: var(--bs-emphasis-color, #111111);
  }

  .taste__step {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--bs-secondary-color, #6c757d);
    margin: 0 0 0.35rem;
  }

  .taste__question {
    font-size: clamp(1.15rem, 2.4vw, 1.5rem);
    font-weight: 800;
    letter-spacing: -0.02em;
    margin: 0 0 1.5rem;
  }

  .taste__question:focus-visible {
    outline: 3px solid var(--site-dark, #111111);
    outline-offset: 4px;
  }

  .taste__options {
    display: grid;
    gap: 0.75rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .taste__option {
    padding: 1.1rem 1rem;
    border-radius: 12px;
    border: 1px solid var(--bs-border-color, #dee2e6);
    background: var(--bs-body-bg, #fff);
    color: var(--bs-body-color, #212529);
    font-weight: 700;
    font-size: 0.95rem;
    line-height: 1.35;
    cursor: pointer;
    transition: border-color 0.15s ease, transform 0.15s ease, background 0.15s ease;
  }

  .taste__option:hover {
    transform: translateY(-2px);
    border-color: var(--site-dark, #111111);
    background: color-mix(in srgb, var(--site-primary, #f1ff32) 10%, transparent);
  }

  .taste__skip {
    display: flex;
    align-items: center;
    min-height: 44px;
    margin: 0.75rem auto 0;
    padding: 0 0.8rem;
    border: 0;
    background: none;
    font-size: 0.875rem;
    color: var(--bs-secondary-color, #4b5563);
    text-decoration: underline;
    cursor: pointer;
  }

  .taste__share-hint {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 1.5rem 0 0;
    font-size: 0.9rem;
    color: rgb(255 255 255 / 78%);
  }

  .taste__share-hint strong {
    color: #fff;
  }

  .taste__share-hint i {
    color: var(--site-primary, #f1ff32);
  }

  .taste__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin-top: 1.25rem;
  }

  .taste__actions > :global(.theme-btn) {
    min-height: 44px;
  }

  /* Only the buttons themselves: the share dialog opens inside this row and is light. */
  .taste__actions > :global(:is(a, button):focus-visible) {
    outline-color: #fff;
  }

  .taste__grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1rem;
  }

  .taste__anime {
    text-decoration: none;
    color: inherit;
  }

  .taste__poster {
    position: relative;
    aspect-ratio: 2 / 3;
    border-radius: 12px;
    overflow: hidden;
    background: #14171c;
  }

  .taste__poster img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .taste__score {
    position: absolute;
    left: 0.4rem;
    bottom: 0.4rem;
    padding: 0.15rem 0.5rem;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 800;
    background: rgb(0 0 0 / 82%);
    color: #fff;
  }

  .taste__score i {
    color: var(--site-primary, #f1ff32);
  }

  .taste__anime-title {
    font-size: 0.82rem;
    font-weight: 700;
    line-height: 1.3;
    margin: 0.5rem 0 0;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  @media (max-width: 991.98px) {
    .taste__grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @media (max-width: 767.98px) {
    .taste__hero {
      border-radius: 20px;
      padding: 1.5rem;
    }

    .taste__card {
      min-height: 21rem;
      padding: 1.25rem;
    }

    .taste__options {
      grid-template-columns: 1fr;
    }

    .taste__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
    }
  }

  @media (max-width: 479.98px) {
    .taste__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
