// 「영상으로 보는 사용법」 칸에 보일 영상 목록입니다. 위에서부터 차례로 보입니다.
// 영상을 바꾸거나 더할 때는 이 파일만 고치고 main 에 커밋·푸시하면 자동으로 배포됩니다.
//
// 항목 하나의 모양:
//   title      영상 제목. 영상 아래 캡션이자 플레이어의 접근성 이름(title 속성)입니다.
//              "{productName}" 을 쓰면 site.config.js 의 제품 이름으로 바뀝니다.
//   mp4        public/ 안의 영상 파일 경로(예: 'media/todo-demo.mp4'). 배포 하위 경로는 자동으로 붙습니다.
//   poster     public/ 안의 포스터(첫 화면) 이미지 경로. 첫 항목의 포스터는 공유 미리보기 그림(og:image)으로도 쓰입니다.
//   youtubeId  (선택) 유튜브 영상 ID 11자. 예: https://youtu.be/AbCdEfGhIjK 이면 'AbCdEfGhIjK'.
//              비워 두면 mp4 를 이 사이트에서 바로 재생하고,
//              넣으면 youtube-nocookie.com 플레이어로 보여 주고 그 아래에 mp4 파일 링크를 둡니다.

export default [
  {
    title: '할 일 추가부터 삭제까지 함께 해봐요',
    mp4: 'media/todo-demo.mp4',
    poster: 'media/todo-demo-poster.jpg',
    youtubeId: '',
  },
]
