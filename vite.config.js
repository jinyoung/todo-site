import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import site from './src/site.config.js'
import videos from './src/videos.js'
import { fill } from './src/fill.js'

// GitHub Pages 프로젝트 페이지(https://<owner>.github.io/<repo>/)는 하위 경로에서 열립니다.
// 배포 워크플로가 actions/configure-pages 의 base_path("/<repo>")를 BASE_PATH 로 넘겨 줍니다.
// 앞뒤 슬래시를 맞춰 Vite 의 base("/<repo>/")로 씁니다. 지정하지 않으면 "/".
function normalizeBase(raw) {
  const trimmed = (raw || '').trim().replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

// 사이트의 절대 주소(예: https://owner.github.io/repo). og:url, og:image 에만 쓰입니다.
// 워크플로가 configure-pages 의 base_url 을 SITE_URL 로 넘겨 줍니다. 없으면 두 태그를 뺍니다.
const siteUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '')

const copy = JSON.parse(readFileSync(new URL('./src/content.ko.json', import.meta.url), 'utf8'))
const vars = { productName: site.productName, companyName: site.companyName }

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// site.config.js 와 content.ko.json 의 값으로 <title>, meta description, Open Graph 태그를 채웁니다.
function siteMeta() {
  const title = fill(copy.meta.title, vars)
  const description = fill(copy.meta.description, vars)
  const meta = (attr, key, content) => ({
    tag: 'meta',
    attrs: { [attr]: key, content },
    injectTo: 'head',
  })
  return {
    name: 'site-meta',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const tags = [
          meta('name', 'description', description),
          meta('property', 'og:type', 'website'),
          meta('property', 'og:locale', 'ko_KR'),
          meta('property', 'og:site_name', site.productName),
          meta('property', 'og:title', title),
          meta('property', 'og:description', description),
        ]
        if (siteUrl) {
          tags.push(meta('property', 'og:url', `${siteUrl}/`))
          // 공유 미리보기 그림은 첫 영상의 포스터를 씁니다.
          const first = videos[0]
          if (first?.poster) {
            tags.push(
              meta('property', 'og:image', `${siteUrl}/${first.poster.replace(/^\/+/, '')}`),
              meta('property', 'og:image:alt', fill(first.title, vars)),
              meta('name', 'twitter:card', 'summary_large_image'),
            )
          }
        }
        return {
          html: html.replace(/<title>.*?<\/title>/, `<title>${escapeAttr(title)}</title>`),
          tags,
        }
      },
    },
  }
}

// GitHub Actions 에서 빌드하면 바닥글에 "자동 배포됨 · 날짜 · 커밋" 을 보여 줍니다(로컬 빌드에서는 숨김).
// 새 커밋이 실제로 사이트에 반영됐는지 한눈에 확인하는 용도입니다.
function deployStamp() {
  const sha = process.env.GITHUB_SHA
  if (!sha) return null
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date())
  return { date, sha: sha.slice(0, 7) }
}

export default defineConfig({
  base: normalizeBase(process.env.BASE_PATH),
  define: { __DEPLOY_STAMP__: JSON.stringify(deployStamp()) },
  plugins: [vue(), siteMeta()],
  // 다른 프로젝트가 쓰는 5173/4173 과 겹치지 않도록 4321 을 씁니다(사용 중이면 다음 번호).
  server: { port: 4321 },
  preview: { port: 4321 },
})
