# Do.minute plan

대학생용 스케줄러 앱. 일정을 넣기 전에 과제 마감까지 시간이 모자라는지(도미노 연쇄)를 미리 보여 주고, 옮길 대안을 제안해요.

## 실행
```
npm install
npx expo start        # 휴대폰 Expo Go로 QR 찍기 / w 키 = 웹
```
- **실제 모드:** 오늘 날짜로 동작하고, 입력한 일정은 휴대폰(웹은 브라우저)에 저장돼요. 로그인은 없어요.
- **발표용 데모 모드:** 웹 주소 끝에 `?demo` (예: `http://localhost:8081/?demo`), 또는 설정 → "발표용 데모 모드". 2026-12-02(수) 14:00으로 고정된 예시 일정이 채워지고, 저장되지 않아요.
- 웹을 넓은 화면에서 열면 폰 모양 틀 안에 보여요.

## 바꾸기 쉬운 곳
| 무엇 | 파일 |
|---|---|
| 온보딩 이미지·영상 | `assets/media/` 파일 교체, 종류(이미지/영상)는 `src/data/media.ts` |
| 색·폰트 | `src/theme.ts` (Paperlogy 파일을 받으면 `assets/fonts`에 넣고 `fonts.num*` 바꾸기) |
| 데모 예시 일정 | `src/data/sample.ts` |
| 계산 규칙 | `src/lib/chain.ts` |

## 폴더
- `src/screens/Start.tsx` 스플래시 · 온보딩
- `src/screens/Timetable.tsx` 시간표 가져오기 (텍스트 붙여넣기 · 직접 입력 · 스캔 로딩 · 결과 · 완료)
- `src/screens/Calendar.tsx` 달력(한 달·주간·1년) · 보기 다이얼 · 하루 화면 · 빈 날
- `src/screens/AddEvent.tsx` 새 일정 · 날짜 팝업 · 시간 팝업
- `src/screens/Chain.tsx` 도미노 세우는 중 · 연쇄 경고 · 왜 부족한가요 · 대안 · 직접 조정 · 적용 완료
- `src/screens/Event.tsx` 일정 상세 · 완료 기록
- `src/screens/Goals.tsx` 목표 · `src/screens/Settings.tsx` 설정·상세
- `src/components/BottomTab.tsx` 하단 탭 (피그마 Frame 126) · `Domino.tsx` 도미노 캐릭터 · `icons.tsx` 로고·아이콘

## 아직 화면만 있는 기능 (누르면 "준비 중" 안내)
스크린샷 시간표 인식(데모 모드에서는 예시로 동작), 파일 가져오기, 폰 캘린더 연결.

## 모션 규칙
로딩 화면(시간표 스캔, 도미노 세우는 중)만 반복하고, 나머지 모션은 한 번만 재생해요.

## GitHub Pages (발표용 웹 데모)
- `docs/` 폴더 = 이미 빌드된 웹 데모. 저장소 이름은 **dominute** 로 맞춰야 해요 (app.json `experiments.baseUrl` = `/dominute`).
- 저장소 Settings → Pages → Branch `main` / 폴더 `/docs` → Save.
- 주소: `https://<아이디>.github.io/dominute/?demo`
- 코드 고친 뒤 데모 다시 만들기: `npx expo export --platform web` → `dist` 를 `docs` 로 바꾸고, `_expo` 폴더 이름을 `expo` 로 바꾼 뒤 파일 안의 `/dominute/_expo/` 도 `/dominute/expo/` 로 바꾸기 (Claude에게 맡겨도 돼요).

## 피그마 맞춤 (2026-12-16)
- 화면 값은 피그마 "06. Redesign" 프레임의 위치·크기·폰트·색을 그대로 옮겼어요 (393×852 기준).
- 폰트: 헤드 영문·숫자 Paperlogy(진짜 파일 포함), 한글 헤드 에스코어드림, 본문 SUIT, 달력 숫자 Inter.
- 피그마 도형(별·구슬·클로버·빈 날 도미노)은 `src/components/fig.tsx` 에 path 값 그대로 있어요.
- 확인용 주소: `?demo&screen=calendar` · `screen=today` · `screen=day:2026-12-04` · `screen=add` · `screen=goals` · `screen=settings`
