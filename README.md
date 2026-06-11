# ⚛️ ChemSketch Orbital (Web)

손으로 그린 화학 도형(원자 오비탈 · 혼성 오비탈 · 분자 구조식)을 **Claude AI**가 인식해
깔끔한 SVG 그림으로 변환해주는 드로잉 앱입니다.

원래 Expo(React Native) 앱으로 설계됐던 프로젝트를 **웹 PWA로 재구축**한 버전입니다.
APK 설치 없이 브라우저에서 바로 쓰고, 폰 홈 화면에 앱처럼 추가할 수 있습니다.

## 핵심 기능

| 기능 | 설명 |
|---|---|
| ✏️ 손글씨 캔버스 | 색상·굵기 선택, 실행취소/다시실행 |
| ✨ AI 변환 | 손그림 → 오비탈/혼성/구조식 자동 인식 (힌트: 자동·오비탈·혼성·구조식) |
| 🖱 편집 모드 | 도형 탭 선택 → 드래그 이동 → 핀치(또는 ＋/−)로 크기 조절 → 삭제 |
| 🖊 주석 오버레이 | 변환 결과 위에 자유 드로잉 (Catmull-Rom 곡선, 색상·굵기 선택) |
| ⬆️ PNG 공유 | 결과를 이미지로 내보내 GoodNotes·Notability 등에 붙여넣기 |
| 💾 자동 저장 | 모든 변경이 1.2초 디바운스로 localStorage에 저장 (앱 종료에도 안전) |
| 🌙 다크 모드 | 시스템/라이트/다크 선택 |

## 처음 사용하기

1. **설정 탭**에서 Anthropic API 키 입력
   - [console.anthropic.com](https://console.anthropic.com/) → API Keys에서 발급
   - 키는 이 기기 브라우저(localStorage)에만 저장되고 Anthropic 서버로만 전송됩니다
2. 홈에서 **+** 버튼 → 캔버스에 그리기 → **✨ AI 변환**
3. 결과를 편집·주석 추가 후 **⬆️ 공유**로 PNG 내보내기

## 로컬 실행

```bash
npm install
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드 → dist/
npm run preview    # 빌드 결과 미리보기
node scripts/gen-icons.mjs   # PWA 아이콘 재생성
```

같은 Wi-Fi의 폰에서 접속하려면:

```bash
npx vite preview --host 0.0.0.0 --port 8077
# 폰 브라우저에서 http://<PC IP>:8077 접속
```

## 영구 배포 (무료, 5분 소요)

`dist/` 폴더는 순수 정적 파일이라 어디에든 올릴 수 있습니다.

### 방법 A — Netlify Drop (가장 쉬움, 계정 필요)

1. `npm run build` 실행 (또는 만들어둔 `chemsketch-orbital-dist.zip` 사용)
2. [app.netlify.com/drop](https://app.netlify.com/drop) 접속
3. `dist` 폴더(또는 zip)를 드래그&드롭 → 끝. `https://….netlify.app` 주소 발급

### 방법 B — GitHub Pages

1. GitHub에 새 저장소 생성 (예: `chemsketch-orbital`)
2. 푸시:
   ```bash
   git init && git add -A && git commit -m "ChemSketch Orbital web app"
   git branch -M main
   git remote add origin https://github.com/<아이디>/chemsketch-orbital.git
   git push -u origin main
   ```
3. 가장 간단한 방법 — `dist` 내용물을 `gh-pages` 브랜치로 푸시:
   ```bash
   npx gh-pages -d dist
   ```
   그 후 저장소 Settings → Pages에서 `gh-pages` 브랜치 선택

### 방법 C — Vercel

```bash
npx vercel deploy dist --prod
```

> 배포 주소가 **HTTPS**이면 폰에서 완전한 PWA 설치가 가능합니다.

## 폰에 앱처럼 설치 (PWA)

- **Android (Chrome)**: 배포 주소 접속 → 메뉴(⋮) → **홈 화면에 추가**
- **iOS (Safari)**: 배포 주소 접속 → 공유 버튼 → **홈 화면에 추가**

설치하면 전체 화면 단독 앱으로 실행되고, 오프라인에서도 열립니다
(AI 변환만 인터넷 필요).

## 기술 스택

- Vite 8 + React 19 + TypeScript
- 인라인 SVG 렌더링 (오비탈 그라디언트, 혼성 에너지 박스, 구조식)
- `@anthropic-ai/sdk` — 브라우저 직접 호출, 구조화된 출력(JSON Schema)으로
  응답 포맷 보장
- localStorage 저장 + 자동 저장/언로드 플러시
- 서비스 워커(network-first) + Web App Manifest

## 원본 설계 대비 개선점

원본 Expo 앱의 문제점 문서에서 지적된 항목을 모두 반영:

- **APK 크래시(P0)** → 웹 전환으로 CJS interop·네이티브 SVG 문제 원천 제거
- **LLM 응답 불안정(P0)** → 구조화된 출력(JSON Schema) + 마크다운 제거·부분 복구
  파싱 + 60초 타임아웃 + 이미지 400px 압축
- **데이터 손실(P1)** → 디바운스 자동 저장 + beforeunload/언마운트 플러시
- **편집 반응 느림(P1)** → `memo` 기반 요소 렌더러
- **스트로크 끊김(P1)** → 주석에 Catmull-Rom 스플라인
- **핀치 부자연(P2)** → 직전 거리 대비 상대 델타 방식 + 0.3~4배 제한
- **메모리 누수(P2)** → 오버레이 스트로크 50개 제한, 포인터 레퍼런스 정리
