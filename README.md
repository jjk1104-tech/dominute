# Do.mino plan — 웹 앱 프로토타입

Figma 파일 **"06. Redesign · 캐릭터 도미 (도형 타일)"**의 화면 99장을 디자인 변경 없이 그대로 옮긴 웹 앱입니다.

- `screens/` : Figma에서 내보낸 SVG 원본 (파일 이름 = Figma 노드 ID)
- `data.js` : Figma 프로토타입 연결 51개 (자동 넘어가기 · 탭 · 전환 종류 · 시간 · 이징) + 추가한 연결 2개 (온보딩 '다음' 버튼)
- `videos/` : 온보딩 R-02~04 영상 (어디서나 자동 반복되는 움직이는 WebP, 화면 2배 해상도). Figma처럼 같은 자리·같은 크기, 가장자리 페이드는 영상 위에 그대로 덮임
- `geo.js` : Figma에서 읽어 온 레이어별 실제 위치·회전·크기·투명도 (Smart Animate 계산용)
- `links_extra.js` : Figma에 없던 버튼 연결(← 홈, 다음 화면) 167개와 하단 탭바(Figma Frame 6 / 118)
- `interact.js` : 화면별 버튼·칩·스위치·스테퍼·제스처 위치 (Figma에서 읽은 좌표)
- `app.js` : 화면 전환 엔진 (Smart Animate: 같은 이름의 레이어를 Figma처럼 위치·회전·크기·투명도로 보간, 사라지는 레이어는 페이드)
- `index.html` : 화면

## 웹에서 보기 (GitHub Pages)
1. GitHub에서 새 저장소를 만들고(Public), **Add file → Upload files**로 이 폴더 안의 파일과 `screens` 폴더를 통째로 끌어다 놓은 뒤 **Commit changes**.
2. 저장소 **Settings → Pages**에서 Source를 **Deploy from a branch**, Branch를 **main / (root)**로 두고 Save.
3. 1~2분 뒤 `https://<아이디>.github.io/<저장소이름>/` 주소로 열립니다.

## 내 컴퓨터에서 보기
`index.html`을 바로 더블클릭하면 브라우저 보안 때문에 화면이 안 열립니다. 폴더에서 `python3 -m http.server`를 실행한 뒤 http://localhost:8000 으로 여세요.
