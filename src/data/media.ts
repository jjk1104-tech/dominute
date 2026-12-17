// 온보딩 화면 이미지·영상 — 파일만 바꾸면 교체돼요.
// 영상으로 바꾸려면 type: 'video' 와 require('../../assets/media/파일.mp4') 로 바꾸세요.
// box: 영상 자리(화면 좌표, 피그마 그대로) · fade: 가장자리를 배경색으로 녹이는 선형 그라디언트 박스 두께(px)
export type Media = { type: 'image' | 'video'; source: number; web?: string; box: { x: number; y: number; w: number; h: number }; fade: { top?: number; bottom?: number; left?: number; right?: number; fadeTopAt?: number; fadeBottomAt?: number } };

export const onboardingPages: { label: string; title: string; body: string; bg: string; fg: string; media: Media }[] = [
  { label: 'CONNECT', title: '톡! 하면 와르르', body: '일정 하나가 넘어지면 줄줄이 넘어져요.', bg: '#F5F5F5', fg: '#000000',
    media: { type: 'video', source: require('../../assets/media/onboarding1.mp4'), web: '/dominute/media/onboarding1.webp', box: { x: 1, y: 188, w: 392, h: 392 }, fade: { top: 60, bottom: 60, left: 28, right: 28 } } },
  { label: 'PREDICT', title: '넣기 전에 미리 볼까요?', body: '어떤 도미노가 쓰러질지 먼저 보여줄게요.', bg: '#FF67C3', fg: '#FFFFFF',
    media: { type: 'video', source: require('../../assets/media/onboarding2.mp4'), web: '/dominute/media/onboarding2.webp', box: { x: -48, y: 205, w: 490, h: 275 }, fade: { top: 21, bottom: 21 } } },
  { label: 'CHOOSE', title: '멈출지 말지, 손가락 한 번', body: '가벼운 일정부터 옮기는 방법을 제안해요', bg: '#84EFD3', fg: '#111111',
    media: { type: 'video', source: require('../../assets/media/onboarding3.mp4'), web: '/dominute/media/onboarding3.webp', box: { x: 0, y: 152, w: 393, h: 393 }, fade: { top: 50, bottom: 80 } } },
];
