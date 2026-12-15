// 온보딩 화면 이미지·영상 — 파일만 바꾸면 교체돼요.
// 영상으로 바꾸려면 type: 'video' 와 require('../../assets/media/파일.mp4') 로 바꾸세요.
export type Media = { type: 'image' | 'video'; source: number };

export const onboardingPages: { label: string; title: string; body: string; bg: string; fg: string; media: Media }[] = [
  { label: 'CONNECT', title: '톡! 하면 와르르', body: '일정 하나가 넘어지면 줄줄이 넘어져요.', bg: '#F5F5F5', fg: '#000000',
    media: { type: 'image', source: require('../../assets/media/onboarding1.jpg') } },
  { label: 'PREDICT', title: '넣기 전에 미리 볼까요?', body: '어떤 도미노가 쓰러질지 먼저 보여줄게요.', bg: '#FE52B4', fg: '#FFFFFF',
    media: { type: 'video', source: require('../../assets/media/onboarding2.mp4') } },
  { label: 'CHOOSE', title: '멈출지 말지, 손가락 한 번', body: '가벼운 일정부터 옮기는 방법을 제안해요', bg: '#84EFD3', fg: '#111111',
    media: { type: 'image', source: require('../../assets/media/onboarding3.jpg') } },
];
