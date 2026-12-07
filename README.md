# todo-site — ToDo 앱 소개 사이트

ToDo 앱을 소개하는 한국어 랜딩 페이지입니다. 방문자는 페이지 안에서 앱을 바로 써 볼 수 있습니다.
GitHub Pages(정적 호스팅)에 올리므로 백엔드 없이, 할 일은 **방문자 브라우저의 localStorage** 에 저장합니다.

- 주소: https://jinyoung.github.io/todo-site/
- 만든 도구: Vite + Vue 3 (UI 라이브러리, 외부 CDN, 추적 도구 없음)
- 앱 부분은 `todo-app/frontend/src` 의 `App.vue`, `components/TodoItem.vue`, `api.js` 를 복사해 온 것이고,
  `api.js` 만 같은 함수 모양(`list` · `create` · `update` · `remove`)의 localStorage 구현으로 바꿨습니다.
- 페이지 문구(`src/content.ko.json`)는 Codex(Astra 모델)가 썼습니다. 요청에 쓴 지시문은 `copy/` 에 있습니다.

## 폴더 구조

```
todo-site/
├── .github/workflows/deploy.yml   # main 에 푸시하면 빌드 → GitHub Pages 배포
├── index.html                     # meta·Open Graph 태그는 빌드 때 vite.config.js 가 채움
├── vite.config.js                 # base = BASE_PATH 환경 변수 (기본 "/")
├── public/
│   ├── favicon.svg
│   └── media/                     # 시연 영상(mp4)과 포스터 이미지
├── scripts/verify.mjs             # Playwright 검사 (npm run verify)
├── copy/                          # Astra 에게 보낸 문구 요청과 받은 원문
└── src/
    ├── site.config.js             # ★ 제품 이름 · 회사 이름 · 큰 제목 · GitHub 주소
    ├── videos.js                  # ★ 시연 영상 목록 (mp4 · 포스터 · 유튜브 ID)
    ├── content.ko.json            # 페이지 문구 (Astra 가 씀)
    ├── Site.vue                   # 랜딩 페이지 (첫 화면 · 바로 써 보기 · 기능 · 영상 · 데스크톱 앱 · FAQ · 바닥글)
    ├── App.vue                    # 할 일 앱 (todo-app 에서 복사)
    ├── components/TodoItem.vue    # 할 일 한 줄 (todo-app 에서 복사)
    ├── api.js                     # localStorage 저장 (todo-app 의 api.js 와 같은 함수 모양)
    ├── fill.js                    # "{productName}" 같은 자리표시 채우기
    ├── main.js
    └── styles.css
```

## 로컬에서 실행

Node.js 20.19 이상 또는 22.12 이상이 필요합니다(Vite 8 요구 사항).

```bash
cd todo-site
npm ci
npm run dev          # http://localhost:4321/  (고치면 바로 반영)
npm run build        # dist/ 에 배포용 파일 생성
npm run preview      # 빌드 결과를 http://localhost:4321/ 에서 보기
```

GitHub Pages 처럼 하위 경로로 빌드해 보려면:

```bash
BASE_PATH=/todo-site/ npm run build
```

### 자동 검사 (Playwright)

```bash
npx playwright install chromium   # 처음 한 번
npm run verify                    # /todo-site/ 하위 경로로 빌드 → 4321 포트에 띄우고 검사 → screenshots/ 에 캡처
npm run verify -- --url https://jinyoung.github.io/todo-site/   # 배포된 사이트 검사
```

할 일 추가 · 완료 체크 · 제목 수정 · 필터 · 삭제, 새로고침 뒤 유지, 한글 조합 중 Enter, 영상·포스터·파비콘 로드,
콘솔 오류, 모바일 가로 넘침, 유튜브 영상을 걸었을 때의 모양까지 확인합니다.
`screenshots/` 는 저장소에 넣지 않습니다(.gitignore).

## 배포 (GitHub Pages)

**main 에 커밋·푸시하면 자동 반영됩니다.**
`.github/workflows/deploy.yml` 이 `npm ci` → `npm run build` → GitHub Pages 배포를 합니다.
Actions 탭에서 **Run workflow** 로 직접 돌릴 수도 있습니다. 보통 1~2분이면 사이트에 반영됩니다.
반영됐는지는 페이지 맨 아래 바닥글의 **"자동 배포됨 · 날짜(한국 시간) · 커밋 7자"** 로 확인합니다(로컬 빌드에서는 보이지 않습니다).
`npm run verify -- --url https://jinyoung.github.io/todo-site/ --expect-sha <커밋 7자>` 로 자동 확인할 수도 있습니다.

처음 한 번만 저장소에서 설정합니다:

> **Settings → Pages → Build and deployment → Source: GitHub Actions**

같은 설정을 명령줄로 하려면 `gh api -X POST repos/<owner>/<repo>/pages -f build_type=workflow` 입니다.

하위 경로(`/todo-site/`)는 워크플로가 `actions/configure-pages` 의 `base_path` 를 `BASE_PATH` 로 넘겨 맞춥니다.
저장소 이름을 바꾸거나 사용자 페이지(`<owner>.github.io`)로 옮겨도 따로 고칠 것은 없습니다.

## 이름 바꾸기

제품 이름과 회사 이름은 아직 정하지 않아 자리표시 값(`ToDo`, `우리 회사`)을 넣어 두었습니다.
**`src/site.config.js` 한 곳만 고치면** 페이지 본문, 브라우저 탭 제목, 검색·공유 미리보기(meta, Open Graph)에 모두 반영됩니다.

```js
export default {
  productName: 'ToDo',          // 제품 이름
  companyName: '우리 회사',      // 회사 이름 (바닥글 저작권 줄)
  tagline: '할 일은 적고, 끝낸 일은 체크해요',  // 첫 화면 큰 제목
  githubUrl: 'https://github.com/jinyoung/todo-site',  // 빈 문자열이면 바닥글 링크 숨김
}
```

페이지 문구(`src/content.ko.json`)에서는 이름 자리에 `{productName}`, `{companyName}` 을 씁니다.
이름이 받침 있는 말로 바뀌어도 어색하지 않도록, 자리표시 바로 뒤에는 조사를 붙이지 않았습니다.
저장된 할 일은 이름과 상관없는 고정 키(`todo-site.todos.v1`)에 있으므로 이름을 바꿔도 방문자의 목록은 그대로입니다.

## 유튜브 영상 거는 법

시연 영상 칸은 **`src/videos.js`** 의 목록을 그대로 그립니다. 항목 하나의 모양은 이렇습니다.

```js
{
  title: '할 일 추가부터 삭제까지 함께 해봐요',  // 영상 아래 캡션 · 플레이어 이름
  mp4: 'media/todo-demo.mp4',                    // public/ 안의 영상 파일
  poster: 'media/todo-demo-poster.jpg',          // public/ 안의 포스터 이미지 (첫 항목은 공유 미리보기 그림)
  youtubeId: '',                                 // 유튜브 영상 ID 11자 (선택)
}
```

1. 유튜브에 올린 영상의 주소에서 ID 를 찾습니다. `https://youtu.be/AbCdEfGhIjK` 나
   `https://www.youtube.com/watch?v=AbCdEfGhIjK` 라면 `AbCdEfGhIjK` 입니다.
2. `src/videos.js` 에서 해당 항목의 `youtubeId: ''` 를 `youtubeId: 'AbCdEfGhIjK'` 로 바꿉니다.
3. main 에 커밋·푸시하면 자동으로 배포됩니다.

```bash
git add src/videos.js
git commit -m "시연 영상을 유튜브로 연결"
git push
```

- `youtubeId` 가 있으면 개인정보 보호 모드 플레이어(`https://www.youtube-nocookie.com/embed/<ID>`, `loading="lazy"`, 16:9)를 보여 주고,
  그 아래에 이 사이트의 mp4 파일을 여는 링크를 함께 둡니다(유튜브가 막힌 곳에서도 볼 수 있게).
- `youtubeId` 가 비어 있거나 11자 모양이 아니면 mp4 를 이 사이트에서 바로 재생합니다.
- 영상을 더 넣으려면 목록에 항목을 하나 더 추가합니다. 두 개 이상이면 넓은 화면에서 두 줄로 나란히 보입니다.
- 새 mp4 로 바꿀 때는 파일을 `public/media/` 에 넣고 `mp4` · `poster` 경로를 고칩니다.
  포스터는 `ffmpeg -ss 30 -i public/media/새영상.mp4 -frames:v 1 -q:v 3 public/media/새영상-poster.jpg` 처럼 뽑을 수 있습니다.
- 영상 칸 설명 문장(`content.ko.json` 의 `demo.lead`, "약 45초간 …")은 지금 영상에 맞춘 것이니, 영상 내용이 크게 바뀌면 함께 고쳐 주세요.
- 유튜브 플레이어는 외부(YouTube) 콘텐츠입니다. 바닥글의 "광고나 방문자 추적 도구를 쓰지 않아요." 문구와 맞는지 함께 검토해 주세요.
