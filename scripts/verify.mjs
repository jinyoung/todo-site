// 사이트를 GitHub Pages 프로젝트 페이지와 같은 하위 경로(/todo-site/)로 빌드해서 띄우고,
// Playwright(Chromium)로 끝까지 써 본 뒤 화면을 캡처합니다.
//
//   npm run verify                 # 로컬: 빌드 → http://127.0.0.1:4321/todo-site/ 로 검사
//   npm run verify -- --url https://<owner>.github.io/<repo>/ [--expect-sha <커밋 7자>]   # 배포된 사이트 검사
//
// 처음 한 번은 브라우저가 필요합니다: npx playwright install chromium
// 결과 화면은 screenshots/ 에 저장합니다(저장소에는 넣지 않습니다).

import { createReadStream, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const copy = JSON.parse(readFileSync(join(root, 'src/content.ko.json'), 'utf8'))
const ui = copy.app
const shotsDir = join(root, 'screenshots')
mkdirSync(shotsDir, { recursive: true })

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : '')
const argUrl = arg('--url')
// 배포 확인용: --expect-sha <커밋 앞 7자> 를 주면 바닥글의 "자동 배포됨 · … · <커밋>" 이 그 커밋인지 확인합니다.
const expectSha = arg('--expect-sha')
const live = Boolean(argUrl)
const PORT = Number(process.env.VERIFY_PORT || 4321)
const BASE = '/todo-site/'
const YT_BASE = '/todo-site-yt/'

// ---------------------------------------------------------------- 결과 기록
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`)
}

// ---------------------------------------------------------------- 빌드
async function buildSite() {
  const { build } = await import('vite')
  process.env.BASE_PATH = BASE
  await build({ root, logLevel: 'warn' })

  // 유튜브 영상이 걸렸을 때의 모양도 확인하려고, 영상 목록만 바꾼 빌드를 임시 폴더에 하나 더 만듭니다.
  const tmp = mkdtempSync(join(tmpdir(), 'todo-site-verify-'))
  const fixture = join(tmp, 'videos.fixture.js')
  writeFileSync(
    fixture,
    `export default [
  { title: '유튜브 시험 영상', mp4: 'media/todo-demo.mp4', poster: 'media/todo-demo-poster.jpg', youtubeId: 'aqz-KE-bpKQ' },
  { title: '두 번째 시험 영상', mp4: 'media/todo-demo.mp4', poster: 'media/todo-demo-poster.jpg' },
]\n`,
  )
  process.env.BASE_PATH = YT_BASE
  await build({
    root,
    logLevel: 'warn',
    build: { outDir: join(tmp, 'dist'), emptyOutDir: true },
    resolve: { alias: [{ find: /^\.\/videos\.js$/, replacement: fixture }] },
  })
  return { ytDist: join(tmp, 'dist'), tmp }
}

// ---------------------------------------------------------------- 정적 서버 (GitHub Pages 흉내)
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
}

function startServer(mounts) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    for (const [prefix, dir] of Object.entries(mounts)) {
      if (path === prefix.slice(0, -1)) {
        res.writeHead(301, { Location: prefix }).end()
        return
      }
      if (!path.startsWith(prefix)) continue
      let file = normalize(join(dir, path.slice(prefix.length)))
      if (!file.startsWith(dir + sep) && file !== dir) break
      try {
        if (statSync(file).isDirectory()) file = join(file, 'index.html')
        const { size } = statSync(file)
        const type = TYPES[extname(file)] || 'application/octet-stream'
        const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '')
        if (range) {
          const start = range[1] ? Number(range[1]) : size - Number(range[2])
          const end = range[1] && range[2] ? Number(range[2]) : size - 1
          res.writeHead(206, {
            'Content-Type': type,
            'Content-Range': `bytes ${start}-${end}/${size}`,
            'Content-Length': end - start + 1,
            'Accept-Ranges': 'bytes',
          })
          createReadStream(file, { start, end }).pipe(res)
        } else {
          res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' })
          createReadStream(file).pipe(res)
        }
        return
      } catch {
        break
      }
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
  })
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)))
}

// ---------------------------------------------------------------- 페이지 감시
function watch(page, base) {
  const log = { consoleErrors: [], pageErrors: [], badResponses: [], outsideBase: [], failed: [] }
  const origin = new URL(base).origin
  const basePath = new URL(base).pathname
  page.on('console', (m) => m.type() === 'error' && log.consoleErrors.push(m.text()))
  page.on('pageerror', (e) => log.pageErrors.push(String(e)))
  page.on('response', (r) => {
    const u = new URL(r.url())
    if (u.origin !== origin) return
    if (r.status() >= 400) log.badResponses.push(`${r.status()} ${u.pathname}`)
    if (!u.pathname.startsWith(basePath)) log.outsideBase.push(u.pathname)
  })
  page.on('requestfailed', (r) => {
    const err = r.failure()?.errorText || ''
    // 영상은 메타데이터만 받고 나머지 요청을 브라우저가 스스로 끊습니다(ERR_ABORTED). 오류가 아닙니다.
    if (!(err.includes('ERR_ABORTED') && r.resourceType() === 'media')) log.failed.push(`${err} ${r.url()}`)
  })
  return log
}

function reportWatch(label, log) {
  check(`${label}: 콘솔 오류 없음`, !log.consoleErrors.length && !log.pageErrors.length, [...log.consoleErrors, ...log.pageErrors].join(' | '))
  check(`${label}: 같은 출처 요청 중 4xx/5xx 없음`, !log.badResponses.length, log.badResponses.join(', '))
  check(`${label}: 모든 요청이 하위 경로 안에서 일어남`, !log.outsideBase.length, log.outsideBase.join(', '))
  check(`${label}: 실패한 요청 없음`, !log.failed.length, log.failed.join(' | '))
}

// ---------------------------------------------------------------- 앱 조작 도우미
const items = (page) => page.locator('.todo-app li.item')
const titles = (page) => page.locator('.todo-app li.item .title').allInnerTexts()
const countText = (page) => page.locator('.todo-app .count').innerText()
const filterButton = (page, key) =>
  page.getByRole('group', { name: ui.filtersLabel }).getByRole('button', { name: ui.filters[key], exact: true })
const remainingText = (n) => ui.remaining.replace('{n}', n)

async function addByEnter(page, text) {
  const input = page.getByLabel(ui.inputLabel, { exact: true })
  await input.fill(text)
  await input.press('Enter')
}

// ---------------------------------------------------------------- 시나리오
async function runSite(browser, base, prefix) {
  // 데스크톱 1280
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ko-KR' })
  const page = await context.newPage()
  const log = watch(page, base)
  const res = await page.goto(base, { waitUntil: 'networkidle' })
  check('페이지가 200 으로 열림', res.status() === 200, `${res.status()} ${base}`)

  // 머리 정보
  const head = await page.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name=description]')?.content,
    ogTitle: document.querySelector('meta[property="og:title"]')?.content,
    ogImage: document.querySelector('meta[property="og:image"]')?.content || '',
    favicon: document.querySelector('link[rel=icon]')?.href,
    h1: document.querySelector('h1')?.innerText,
  }))
  check('title · description · og:title 이 채워짐', head.title && head.description && head.ogTitle, `${head.title} / ${head.h1}`)
  const fav = await page.request.get(head.favicon)
  check('파비콘(SVG)이 하위 경로에서 열림', fav.ok() && (fav.headers()['content-type'] || '').includes('svg'), head.favicon)
  if (head.ogImage) {
    const og = await page.request.get(head.ogImage)
    check('og:image 주소가 열림', og.ok(), head.ogImage)
  }

  // 시연 영상
  const video = page.locator('#demo video').first()
  await video.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.querySelector('#demo video')?.readyState >= 1, null, { timeout: 15000 })
  const v = await video.evaluate((el) => ({
    src: el.currentSrc,
    duration: el.duration,
    w: el.videoWidth,
    h: el.videoHeight,
    poster: el.poster,
    controls: el.controls,
    playsinline: el.hasAttribute('playsinline'),
    preload: el.getAttribute('preload'),
  }))
  check('영상 메타데이터가 하위 경로에서 로드됨', v.src.includes(`${new URL(base).pathname}media/`) && v.duration > 1, `${v.src} · ${v.duration.toFixed(1)}초 · ${v.w}x${v.h}`)
  check('영상 속성 controls · playsinline · preload=metadata', v.controls && v.playsinline && v.preload === 'metadata')
  const poster = await page.request.get(v.poster)
  check('포스터 이미지가 열림', poster.ok(), v.poster)

  // 지금 바로 써 보기 → 앱으로 이동하고 입력란에 커서
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('link', { name: copy.hero.cta, exact: true }).click()
  await page.waitForTimeout(900)
  const tryTop = await page.locator('#try').evaluate((el) => el.getBoundingClientRect().top)
  const focused = await page.evaluate((label) => document.activeElement?.getAttribute('aria-label') === label, ui.inputLabel)
  check('"지금 바로 써 보기"가 앱으로 스크롤하고 입력란에 커서를 둠', Math.abs(tryTop) < 120 && focused, `top=${Math.round(tryTop)} focused=${focused}`)

  // 처음엔 비어 있음
  check('처음엔 빈 목록 안내가 보임', await page.getByText(ui.empty.all).isVisible())

  // 추가 (Enter 두 번 + 버튼 한 번), 빈 제목은 추가되지 않음
  await addByEnter(page, '우유 사기')
  await addByEnter(page, '운동하기')
  const input = page.getByLabel(ui.inputLabel, { exact: true })
  await input.fill('보고서 작성')
  await page.getByRole('button', { name: ui.add, exact: true }).click()
  await input.fill('   ')
  await input.press('Enter')
  check('추가: 3개 추가, 공백 제목은 무시', JSON.stringify(await titles(page)) === JSON.stringify(['우유 사기', '운동하기', '보고서 작성']), (await titles(page)).join(', '))
  check('남은 개수 3', (await countText(page)) === remainingText(3), await countText(page))

  // 한글 조합 중 Enter 는 추가하지 않음 (Chromium 의 실제 IME 조합 이벤트)
  const cdp = await context.newCDPSession(page)
  await input.fill('')
  await input.focus()
  await cdp.send('Input.imeSetComposition', { text: '책 읽', selectionStart: 3, selectionEnd: 3 })
  await page.keyboard.press('Enter')
  const duringComposition = await items(page).count()
  await cdp.send('Input.insertText', { text: '책 읽기' })
  const valueAfterCommit = await input.inputValue()
  await input.press('Enter')
  check('한글 조합 중 Enter 로는 추가되지 않고, 조합이 끝난 뒤 Enter 로 한 번만 추가됨',
    duringComposition === 3 && valueAfterCommit === '책 읽기' && (await items(page).count()) === 4 && (await titles(page))[3] === '책 읽기',
    `조합 중 개수=${duringComposition}, 입력값="${valueAfterCommit}", 최종=${(await titles(page)).join(', ')}`)
  // Safari 처럼 isComposing 없이 keyCode 229 로 오는 Enter 도 막는지
  const safariLike = await input.evaluate((el) => {
    const make = (init) => { const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }); el.dispatchEvent(e); return e.defaultPrevented }
    return { composing: make({ isComposing: true }), kc229: make({ keyCode: 229 }), plain: make({}) }
  })
  check('조합용 Enter(isComposing · keyCode 229)는 막고 보통 Enter 는 통과', safariLike.composing && safariLike.kc229 && !safariLike.plain, JSON.stringify(safariLike))

  // 완료 체크
  await items(page).nth(0).getByRole('checkbox').check()
  await items(page).nth(3).getByRole('checkbox').check()
  check('완료 체크: 남은 개수 2', (await countText(page)) === remainingText(2), await countText(page))
  check('완료 항목에 줄 긋기', (await items(page).nth(0).evaluate((el) => el.classList.contains('done'))))

  // 제목 수정: 두 번 눌러 고치고 Enter, 연필 버튼으로 열고 Esc 취소
  await items(page).nth(2).locator('.title').dblclick()
  const edit = page.getByLabel(ui.editLabel, { exact: true })
  await edit.fill('주간 보고서 작성')
  await edit.press('Enter')
  await items(page).nth(1).getByRole('button', { name: ui.edit, exact: true }).click()
  await page.getByLabel(ui.editLabel, { exact: true }).fill('바뀌면 안 됨')
  await page.getByLabel(ui.editLabel, { exact: true }).press('Escape')
  check('수정: 두 번 눌러 고치기 저장, Esc 는 취소', JSON.stringify(await titles(page)) === JSON.stringify(['우유 사기', '운동하기', '주간 보고서 작성', '책 읽기']), (await titles(page)).join(', '))

  // 필터
  await filterButton(page, 'active').click()
  const active = await titles(page)
  await filterButton(page, 'done').click()
  const done = await titles(page)
  const pressed = await filterButton(page, 'done').getAttribute('aria-pressed')
  await filterButton(page, 'all').click()
  const all = await titles(page)
  check('필터: 할 일 / 완료 / 전체',
    active.join() === '운동하기,주간 보고서 작성' && done.join() === '우유 사기,책 읽기' && all.length === 4 && pressed === 'true',
    `할 일=[${active}] 완료=[${done}] 전체=${all.length}`)

  // 삭제
  await items(page).nth(1).hover()
  await items(page).nth(1).getByRole('button', { name: ui.delete, exact: true }).click()
  check('삭제: "운동하기" 삭제, 남은 개수 1', (await titles(page)).join() === '우유 사기,주간 보고서 작성,책 읽기' && (await countText(page)) === remainingText(1), `${(await titles(page)).join(', ')} · ${await countText(page)}`)

  // 새로고침 후에도 그대로
  const before = await page.evaluate(() => localStorage.getItem('todo-site.todos.v1'))
  await page.reload({ waitUntil: 'networkidle' })
  const afterTitles = await titles(page)
  const afterDone = await items(page).evaluateAll((els) => els.map((el) => el.classList.contains('done')))
  check('새로고침 후에도 목록과 완료 상태가 그대로',
    afterTitles.join() === '우유 사기,주간 보고서 작성,책 읽기' && afterDone.join() === 'true,false,true' && (await countText(page)) === remainingText(1),
    `${afterTitles.join(', ')} · 완료=${afterDone} · 저장값 ${before?.length}바이트`)

  // FAQ 펼치기
  const faq = page.locator('#faq details').first()
  await faq.locator('summary').click()
  check('FAQ 펼치기', await faq.evaluate((el) => el.open))
  await faq.locator('summary').click()

  if (expectSha) {
    const stamp = (await page.locator('.deploy-stamp').textContent().catch(() => '')) || ''
    check(`바닥글 배포 표시가 커밋 ${expectSha}`, stamp.includes(expectSha), stamp.trim())
  }

  // 데스크톱 화면 캡처
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  const desktopShot = join(shotsDir, `${prefix}desktop-1280.png`)
  await page.screenshot({ path: desktopShot, fullPage: true })
  reportWatch('데스크톱', log)

  // 모바일 390 (같은 저장소를 쓰도록 storageState 를 넘겨 줍니다)
  const state = await context.storageState()
  await context.close()
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    storageState: state,
  })
  const mpage = await mobile.newPage()
  const mlog = watch(mpage, base)
  await mpage.goto(base, { waitUntil: 'networkidle' })
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('모바일: 가로 넘침 없음', overflow <= 0, `scrollWidth-innerWidth=${overflow}`)
  check('모바일: 저장된 목록이 보임', (await titles(mpage)).length === 3)
  await mpage.getByLabel(ui.inputLabel, { exact: true }).fill('모바일에서 추가')
  await mpage.getByRole('button', { name: ui.add, exact: true }).tap()
  check('모바일: 탭으로 추가', (await titles(mpage)).includes('모바일에서 추가'))
  const mobileShot = join(shotsDir, `${prefix}mobile-390.png`)
  await mpage.screenshot({ path: mobileShot, fullPage: true })
  reportWatch('모바일', mlog)
  await mobile.close()
  return [desktopShot, mobileShot]
}

// 영상 목록에 youtubeId 가 있을 때: nocookie 플레이어 + mp4 링크, 여러 개면 2열
async function runYoutubeVariant(browser, base) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ko-KR' })
  // 검사 중에는 유튜브에 실제로 접속하지 않고 빈 페이지로 대신합니다.
  await context.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title><body style="background:#000"></body>' }),
  )
  const page = await context.newPage()
  const log = watch(page, base)
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.locator('#demo').scrollIntoViewIfNeeded()
  const info = await page.evaluate(() => {
    const li = [...document.querySelectorAll('#demo .video-item')]
    const iframe = document.querySelector('#demo iframe')
    const r = iframe?.getBoundingClientRect()
    return {
      count: li.length,
      iframeSrc: iframe?.src,
      iframeTitle: iframe?.title,
      lazy: iframe?.getAttribute('loading'),
      ratio: r ? r.width / r.height : 0,
      fileLink: document.querySelector('#demo .file-link')?.getAttribute('href'),
      secondIsVideo: Boolean(li[1]?.querySelector('video')),
      columns: getComputedStyle(document.querySelector('#demo .video-list')).gridTemplateColumns.split(' ').length,
    }
  })
  check('유튜브: youtube-nocookie 주소 · title · loading=lazy',
    info.iframeSrc === 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ' && info.iframeTitle === '유튜브 시험 영상' && info.lazy === 'lazy',
    `${info.iframeSrc} · "${info.iframeTitle}" · ${info.lazy}`)
  check('유튜브: 16:9 비율', Math.abs(info.ratio - 16 / 9) < 0.02, info.ratio.toFixed(3))
  check('유튜브: mp4 파일 링크가 함께 있음', info.fileLink === `${new URL(base).pathname}media/todo-demo.mp4`, info.fileLink)
  check('영상 여러 개: youtubeId 없는 항목은 <video>, 데스크톱 2열', info.count === 2 && info.secondIsVideo && info.columns === 2, `개수=${info.count} 열=${info.columns}`)
  const shot = join(shotsDir, 'youtube-variant-desktop-1280.png')
  await page.locator('#demo').screenshot({ path: shot })
  reportWatch('유튜브 변형', log)
  await context.close()
  return shot
}

// ---------------------------------------------------------------- 실행
let server
let tmp
const shots = []
const browser = await chromium.launch()
try {
  if (live) {
    console.log(`배포된 사이트 검사: ${argUrl}`)
    shots.push(...(await runSite(browser, argUrl, 'live-')))
  } else {
    const built = await buildSite()
    tmp = built.tmp
    server = await startServer({ [BASE]: join(root, 'dist'), [YT_BASE]: built.ytDist })
    const base = `http://127.0.0.1:${PORT}${BASE}`
    console.log(`로컬 검사: ${base}`)
    const noSlash = await fetch(`http://127.0.0.1:${PORT}/todo-site`, { redirect: 'manual' })
    const atRoot = await fetch(`http://127.0.0.1:${PORT}/assets/`, { redirect: 'manual' })
    check('서버: /todo-site → /todo-site/ 로 이동, 루트 경로는 404 (GitHub Pages 와 같음)', noSlash.status === 301 && atRoot.status === 404, `${noSlash.status} / ${atRoot.status}`)
    shots.push(...(await runSite(browser, base, '')))
    shots.push(await runYoutubeVariant(browser, `http://127.0.0.1:${PORT}${YT_BASE}`))
  }
} catch (e) {
  check('검사 도중 예외 없음', false, e.stack || String(e))
} finally {
  await browser.close()
  server?.close()
  if (tmp) rmSync(tmp, { recursive: true, force: true })
}

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} 통과`)
console.log(`화면 캡처:\n${shots.map((s) => `  ${s}`).join('\n')}`)
process.exit(failed.length ? 1 : 0)
