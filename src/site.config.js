// 사이트 이름과 주소는 여기 한 곳에서만 바꿉니다.
// 페이지 본문, 브라우저 탭 제목, 검색·공유 미리보기(meta, Open Graph)에 모두 이 값이 쓰입니다.
// (vite.config.js 도 이 파일을 읽어 index.html 의 meta 태그를 채웁니다.)
// 시연 영상 목록은 src/videos.js 에 있습니다.

export default {
  // 제품 이름 (아직 미정이라 자리표시 값)
  productName: 'ToDo',

  // 회사 이름 (아직 미정이라 자리표시 값). 바닥글 저작권 줄에 쓰입니다.
  companyName: '우리 회사',

  // 첫 화면 큰 제목(한 줄 가치 제안).
  tagline: '할 일은 적고, 끝낸 일은 체크해요',

  // 소스 코드 저장소 주소. 빈 문자열이면 바닥글의 링크를 숨깁니다.
  githubUrl: 'https://github.com/jinyoung/todo-site',
}
