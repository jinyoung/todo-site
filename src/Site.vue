<script setup>
// 랜딩 페이지 전체. 글자는 src/content.ko.json(Codex Astra 가 쓴 문구),
// 이름은 src/site.config.js, 영상 목록은 src/videos.js 에서 가져옵니다.
import { ref } from 'vue'
import TodoApp from './App.vue'
import copy from './content.ko.json'
import site from './site.config.js'
import videos from './videos.js'
import { fill } from './fill.js'

const vars = { productName: site.productName, companyName: site.companyName, year: new Date().getFullYear() }
const tx = (text) => fill(text, vars)

const { nav, hero, features, demo, desktop, faq, footer } = copy
const tryCopy = copy.try

// 빌드 때 vite.config.js 가 채웁니다. GitHub Actions 빌드에서만 값이 있습니다.
// eslint-disable-next-line no-undef
const deploy = __DEPLOY_STAMP__

// public/ 안의 파일 경로에 배포 하위 경로(BASE_URL, 예: /todo-site/)를 붙입니다.
const asset = (path) =>
  /^https?:\/\//.test(path) ? path : `${import.meta.env.BASE_URL}${String(path).replace(/^\/+/, '')}`

// 유튜브 영상 ID 는 11자의 영문·숫자·_·- 입니다. 모양이 다르면 이 사이트의 mp4 를 보여 줍니다.
const YOUTUBE_ID = /^[\w-]{11}$/
const videoList = videos.map((v) => {
  const youtubeId = (v.youtubeId || '').trim()
  return {
    title: tx(v.title),
    mp4: asset(v.mp4),
    poster: v.poster ? asset(v.poster) : undefined,
    youtube: YOUTUBE_ID.test(youtubeId) ? `https://www.youtube-nocookie.com/embed/${youtubeId}` : '',
  }
})

const FEATURE_ICONS = ['add', 'check', 'edit', 'filter']

const app = ref(null)
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function goToApp() {
  document.getElementById('try')?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' })
  // 마우스로 쓰는 화면에서는 입력란에 바로 커서를 둡니다(휴대폰에서는 자판이 갑자기 뜨지 않게 그대로 둡니다).
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) app.value?.focusInput()
  history.replaceState(null, '', '#try')
}
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#top">
        <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
          <rect width="64" height="64" rx="14" fill="currentColor" />
          <path d="M18 33.5 27.5 43 46 22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>{{ site.productName }}</span>
      </a>
      <nav class="site-nav">
        <a class="nav-link wide-only" href="#features">{{ nav.features }}</a>
        <a class="nav-link wide-only" href="#demo">{{ nav.demo }}</a>
        <a class="nav-link wide-only" href="#faq">{{ nav.faq }}</a>
        <a class="nav-cta" href="#try" @click.prevent="goToApp">{{ nav.try }}</a>
      </nav>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container hero-inner">
        <p class="eyebrow">{{ tx(hero.eyebrow) }}</p>
        <h1 class="hero-title">{{ tx(site.tagline) }}</h1>
        <p class="hero-sub">{{ tx(hero.sub) }}</p>
        <div class="hero-actions">
          <a class="button primary" href="#try" @click.prevent="goToApp">{{ hero.cta }}</a>
          <a class="button secondary" href="#demo">{{ tx(hero.secondary) }}</a>
        </div>
        <p class="hero-note">{{ tx(hero.note) }}</p>
      </div>
    </section>

    <section id="try" class="section try" aria-labelledby="try-title">
      <div class="container">
        <div class="section-head">
          <h2 id="try-title">{{ tryCopy.title }}</h2>
          <p class="lead">{{ tx(tryCopy.lead) }}</p>
        </div>
        <TodoApp ref="app" />
        <p class="storage-note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg>
          {{ tx(tryCopy.storageNote) }}
        </p>
      </div>
    </section>

    <section id="features" class="section features" aria-labelledby="features-title">
      <div class="container">
        <div class="section-head">
          <h2 id="features-title">{{ tx(features.title) }}</h2>
          <p class="lead">{{ tx(features.lead) }}</p>
        </div>
        <ul class="feature-grid">
          <li v-for="(item, i) in features.items" :key="item.title" class="feature-card">
            <span class="feature-icon" aria-hidden="true">
              <svg v-if="FEATURE_ICONS[i] === 'add'" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
              <svg v-else-if="FEATURE_ICONS[i] === 'check'" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.7 2.7L16.5 9.5" /></svg>
              <svg v-else-if="FEATURE_ICONS[i] === 'edit'" viewBox="0 0 24 24"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
              <svg v-else viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            </span>
            <h3>{{ tx(item.title) }}</h3>
            <p>{{ tx(item.body) }}</p>
          </li>
        </ul>
      </div>
    </section>

    <section id="demo" class="section demo" aria-labelledby="demo-title">
      <div class="container">
        <div class="section-head">
          <h2 id="demo-title">{{ tx(demo.title) }}</h2>
          <p class="lead">{{ tx(demo.lead) }}</p>
        </div>
        <ul class="video-list" :class="{ multi: videoList.length > 1 }">
          <li v-for="v in videoList" :key="v.mp4" class="video-item">
            <figure>
              <div class="video-frame">
                <iframe
                  v-if="v.youtube"
                  :src="v.youtube"
                  :title="v.title"
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerpolicy="strict-origin-when-cross-origin"
                  allowfullscreen
                ></iframe>
                <video v-else controls playsinline preload="metadata" :poster="v.poster" :title="v.title">
                  <source :src="v.mp4" type="video/mp4" />
                  <p>
                    {{ tx(demo.fallback) }} <a :href="v.mp4">{{ tx(demo.fileLink) }}</a>
                  </p>
                </video>
              </div>
              <figcaption>
                <span>{{ v.title }}</span>
                <a v-if="v.youtube" class="file-link" :href="v.mp4">{{ tx(demo.fileLink) }}</a>
              </figcaption>
            </figure>
          </li>
        </ul>
      </div>
    </section>

    <section id="desktop" class="section desktop" aria-labelledby="desktop-title">
      <div class="container">
        <div class="desktop-card">
          <span class="desktop-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
          </span>
          <div>
            <span class="badge">{{ desktop.badge }}</span>
            <h2 id="desktop-title">{{ desktop.title }}</h2>
            <p>{{ tx(desktop.body) }}</p>
            <p class="desktop-note">{{ tx(desktop.note) }}</p>
          </div>
        </div>
      </div>
    </section>

    <section id="faq" class="section faq" aria-labelledby="faq-title">
      <div class="container narrow">
        <div class="section-head">
          <h2 id="faq-title">{{ tx(faq.title) }}</h2>
        </div>
        <div class="faq-list">
          <details v-for="item in faq.items" :key="item.q" class="faq-item">
            <summary>{{ tx(item.q) }}</summary>
            <p>{{ tx(item.a) }}</p>
          </details>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-brand">{{ site.productName }}</p>
      <p>{{ tx(footer.privacy) }}</p>
      <p v-if="site.githubUrl">
        <a :href="site.githubUrl" rel="noopener">{{ tx(footer.github) }}</a>
      </p>
      <p class="rights">{{ tx(footer.rights) }}</p>
      <p v-if="deploy" class="deploy-stamp">자동 배포됨 · {{ deploy.date }} · {{ deploy.sha }}</p>
    </div>
  </footer>
</template>

<style scoped>
.container {
  width: 100%;
  max-width: var(--container);
  margin: 0 auto;
  padding: 0 20px;
}
.container.narrow {
  max-width: 760px;
}

/* 머리글 */
.site-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: saturate(1.6) blur(10px);
  -webkit-backdrop-filter: saturate(1.6) blur(10px);
  border-bottom: 1px solid var(--border);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: var(--header-h);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
  font-weight: 700;
  font-size: 18px;
  text-decoration: none;
}
.brand-mark {
  width: 28px;
  height: 28px;
  color: var(--accent);
}
.site-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}
.nav-link {
  padding: 8px 12px;
  border-radius: 8px;
  color: var(--muted);
  font-size: 15px;
  text-decoration: none;
}
.nav-link:hover {
  color: var(--text);
  background: #f1f2f6;
}
.wide-only {
  display: none;
}
@media (min-width: 720px) {
  .wide-only {
    display: inline-block;
  }
}
.nav-cta {
  margin-left: 6px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-dark);
  font-weight: 600;
  font-size: 15px;
  text-decoration: none;
}
.nav-cta:hover {
  background: #e0e4ff;
}

/* 첫 화면 */
.hero {
  background:
    radial-gradient(60% 80% at 50% 0%, #e7e9ff 0%, rgba(231, 233, 255, 0) 70%),
    var(--bg);
  padding: 64px 0 40px;
  text-align: center;
}
.hero-inner {
  max-width: 760px;
}
.eyebrow {
  display: inline-block;
  margin: 0 0 16px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--accent-dark);
  font-size: 14px;
  font-weight: 600;
}
.hero-title {
  margin: 0;
  font-size: clamp(30px, 7.4vw, 52px);
  font-weight: 800;
}
.hero-sub {
  margin: 18px auto 0;
  max-width: 34em;
  color: var(--muted);
  font-size: clamp(16px, 2.4vw, 19px);
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 28px;
}
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 50px;
  padding: 0 26px;
  border-radius: 12px;
  font-size: 17px;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.15s, transform 0.15s, box-shadow 0.15s;
}
.button.primary {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 6px 20px rgba(79, 70, 229, 0.28);
}
.button.primary:hover {
  background: var(--accent-dark);
}
.button.secondary {
  background: var(--surface);
  color: var(--text);
  border: 1px solid #c9ced8;
}
.button.secondary:hover {
  border-color: var(--accent);
  color: var(--accent-dark);
}
@media (max-width: 420px) {
  .hero-actions .button {
    flex: 1 1 100%;
  }
}
.hero-note {
  margin: 16px 0 0;
  color: var(--muted);
  font-size: 14px;
}

/* 공통 섹션 */
.section {
  padding: 56px 0;
}
@media (min-width: 768px) {
  .hero {
    padding: 96px 0 56px;
  }
  .section {
    padding: 88px 0;
  }
}
.section-head {
  max-width: 640px;
  margin: 0 auto 28px;
  text-align: center;
}
.section-head h2 {
  margin: 0;
  font-size: clamp(24px, 4.6vw, 34px);
  font-weight: 800;
}
.lead {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 17px;
}

/* 바로 써 보기 */
.try {
  padding-top: 32px;
}
.storage-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 10px auto 0;
  max-width: 560px;
  color: var(--muted);
  font-size: 14px;
  text-align: center;
}
.storage-note svg {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--accent);
}

/* 기능 */
.features {
  background: var(--surface);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.feature-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}
@media (min-width: 640px) {
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (min-width: 1024px) {
  .feature-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
.feature-card {
  padding: 24px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg);
}
.feature-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
}
.feature-icon svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.feature-card h3 {
  margin: 16px 0 6px;
  font-size: 18px;
}
.feature-card p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

/* 시연 영상 */
.video-list {
  list-style: none;
  margin: 0 auto;
  padding: 0;
  display: grid;
  gap: 24px;
  max-width: 880px;
}
.video-list.multi {
  max-width: none;
}
@media (min-width: 900px) {
  .video-list.multi {
    grid-template-columns: repeat(2, 1fr);
  }
}
.video-item figure {
  margin: 0;
}
.video-frame {
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: var(--radius);
  overflow: hidden;
  background: #111827;
  border: 1px solid var(--border);
  box-shadow: 0 12px 32px rgba(16, 24, 40, 0.12);
}
.video-frame video,
.video-frame iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
.video-frame p {
  margin: 0;
  padding: 16px;
  color: #fff;
}
.video-frame p a {
  color: #c7d2fe;
}
figcaption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 16px;
  margin-top: 12px;
  color: var(--muted);
  font-size: 15px;
}
.file-link {
  font-weight: 600;
}

/* 데스크톱 앱 */
.desktop {
  padding-top: 0;
}
.desktop-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 880px;
  margin: 0 auto;
  padding: 28px;
  border: 1px dashed #b8bdf5;
  border-radius: var(--radius);
  background: linear-gradient(135deg, #f4f5ff, #ffffff);
}
@media (min-width: 640px) {
  .desktop-card {
    flex-direction: row;
    align-items: flex-start;
    padding: 36px;
  }
}
.desktop-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: var(--accent-soft);
  color: var(--accent);
}
.desktop-icon svg {
  width: 30px;
  height: 30px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: #fff4d6;
  color: #7a4b00;
  font-size: 13px;
  font-weight: 700;
}
.desktop-card h2 {
  margin: 10px 0 8px;
  font-size: clamp(22px, 4vw, 28px);
  font-weight: 800;
}
.desktop-card p {
  margin: 0;
  color: var(--muted);
}
.desktop-card .desktop-note {
  margin-top: 8px;
  font-size: 15px;
}

/* 자주 묻는 질문 */
.faq {
  background: var(--surface);
  border-top: 1px solid var(--border);
}
.faq-list {
  display: grid;
  gap: 12px;
}
.faq-item {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--bg);
}
.faq-item summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  font-weight: 700;
  cursor: pointer;
  list-style: none;
}
.faq-item summary::-webkit-details-marker {
  display: none;
}
.faq-item summary::after {
  content: '+';
  flex-shrink: 0;
  color: var(--accent);
  font-size: 22px;
  font-weight: 400;
  line-height: 1;
}
.faq-item[open] summary::after {
  content: '−';
}
.faq-item p {
  margin: 0;
  padding: 0 20px 18px;
  color: var(--muted);
}

/* 바닥글 */
.site-footer {
  padding: 36px 0 44px;
  border-top: 1px solid var(--border);
  background: var(--bg);
  color: var(--muted);
  font-size: 14px;
}
.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 20px;
}
.footer-inner p {
  margin: 0;
}
.footer-brand {
  color: var(--text);
  font-weight: 700;
}
.rights {
  width: 100%;
}
.deploy-stamp {
  width: 100%;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>
