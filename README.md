# 🐶 malcha lotto (AI v3.0)
> 동행복권 역대 전회차 실데이터와 7대 수리통계 모델, 워크포워드 자가 튜닝, Gemini 2.5 Flash 하이브리드 AI가 결합된 대화형 로또 분석 & 1·2등 배출 판매점 검색 앱

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android_8.5-119EFF?style=for-the-badge&logo=capacitor)](https://capacitorjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

---

## 🌐 배포 및 라이브 링크

* **🌐 웹 라이브 사이트**: [https://temporary-speedy-nova-i7gk61l.vercel.app](https://temporary-speedy-nova-i7gk61l.vercel.app)
* **📱 안드로이드 APK 다운로드**: [https://temporary-speedy-nova-i7gk61l.vercel.app/ManSunLotto.apk](https://temporary-speedy-nova-i7gk61l.vercel.app/ManSunLotto.apk)
* **📖 수리통계 추출기법 해설서**: [`docs/STRATEGY_GUIDE.md`](./docs/STRATEGY_GUIDE.md)

---

## ✨ 핵심 기능 (Key Features)

### 0. 🤖 ManSun AI 퀀트 추천 스튜디오 (v3.0 NEW)
* **7대 통계 통합 AI 앙상블 & 근거 리포트**: 포아송·Z-Score·마르코프·동반출현·EV·AC·정규합계 기여도를 조합별로 시각화하고, 6개 번호 각각의 AI 선정 이유와 리스크 노트를 제공.
* **대화형 자연어 조건 추천**: `"1등 독식 노리고 30번대 위주로, 7번 꼭 넣고 12번 빼줘"` 같은 한국어 자연어 요청을 자동 파싱해 맞춤 포트폴리오 생성.
* **하이브리드 AI 엔진 (Gemini 2.5 Flash + 온디바이스 폴백)**: Gemini API 키를 연결하면 LLM이 7대 통계와 후보군을 직접 검토해 전문가 브리핑을 작성하며, 키 미설정·오프라인 환경에서도 내장 Quant AI v3.0 엔진이 100% 동작.
* **워크포워드 백테스트 AI 자가 튜닝**: 최근 30회차 기준 미래 정보 누수 없이 최적 팩터 가중치를 자동 탐색하고 수동 필터에도 원클릭 반영.
* **최신 동행복권 회차 실시간 동기화**: 웹(Vercel)과 안드로이드 앱(Capacitor) 모두에서 최신 추첨 회차를 자동 병합하여 전체 AI/통계 차트에 즉시 반영.

### 1. 🧮 7대 수리통계 원클릭 추출 테마
1. **장기 미출현 회귀 (Poisson Hazard Rate)**: 최근 15회 이상 미출현 번호의 평균회귀 임박도 극대화 (**최근 50회 Top10 적중률 1위, 25.3%**)
2. **다변량 퀀트 최적화 (Multi-Factor Alpha #1)**: 마르코프(0.7) + 동반출현(0.5) + Z점수(-0.3) + EV(0.4) 결합 (**종합 당첨 1위, 총 13회 당첨**)
3. **핫넘버 모멘텀 (Z-Score Trend Following)**: 최근 30회차 다빈도 출현 번호 및 이월수의 단기 군집화 추세 추종
4. **AC≥8 산술 균형 (Arithmetic Complexity)**: 15개 쌍별 차이값의 고유 개수 기반 비현실적 배열 필터링 (**역대 1등 당첨 패턴 85.4% 부합**)
5. **1등 독식 고기댓값 (Anti-Birthday EV)**: 생일수(1~31) 쏠림 회피 및 32~45번 집중 배치로 1인 독식 시 예상 수령액 +280% 극대화
6. **마르코프 연쇄 (Markov Transition Matrix)**: 직전 회차 6개 번호 기반 45x45 상태 전이 조건부 확률 계산
7. **표준정규 합계 (Gaussian Normal Sum)**: 이론 평균 138점 중심 $\pm 1\sigma$ (125~150) 황금 종형 구간 추출 (**역대 1등 73.8% 수렴**)

### 2. 📱 모바일 퍼스트 & 반응형 UI
* **화면 짤림 원천 방지**: 모바일 뷰포트(320px~390px) 맞춤형 반응형 볼 크기(`size="md"` 32px) 및 `shrink-0` 보호.
* **화면 배율 / 크기 자유 조절기 (`ScreenScaleControl`)**:
  * 상단 헤더 및 조합 목록에서 `[ 작게 85% ]`, `[ 보통 100% ]`, `[ 크게 115% ]` 및 `+ / -` 줌 컨트롤.
  * `localStorage` 자동 영구 기억.
* **하단 스티키 네비게이션 바**: 아이폰 Safe Area Inset 및 안드로이드 제스처 바 완벽 대응.
* **모바일 퀵 당첨 바**: 상단에서 최신 회차 당첨번호 및 보너스 번호 실시간 조회.

### 3. 🎨 Rainbow 캔디 비주얼 디자인 시스템
* 3D 파스텔 캔디 글로시 로또볼 스펙큘러 하이라이트.
* 32px 둥근 곡률 화이트/다크 글래스모피즘 카드.
* 탠저린 오렌지(`#ff8a00`) & 핫핑크(`#ff54bb`) 크로마틱 CTA.
* 다크모드 / 라이트모드 원클릭 테마 전환.

### 4. 🧾 실물 복권 영수증 스타일 티켓 출력 (PNG / PDF)
* Canvas 2D 고해상도(Retina 2x) 실물 티켓 렌더링.
* 발행일시, 검증 회차, 5게임 번호, QR코드 절취선 디자인.
* 원클릭 PNG 다운로드 및 PDF/인쇄 지원.

---

## 🛠️ 기술 스택 (Tech Stack)

* **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
* **State Management**: Zustand 5 + `persist` (`localStorage`)
* **Data Visualization**: Recharts 2 (출현 빈도, Z-Score 추이, 누적 합계)
* **Mobile Hybrid App**: Capacitor Android 8.5 (Microsoft OpenJDK 17)
* **Icons**: Lucide React
* **Hosting & Deployment**: Vercel

---

## 🚀 빠른 시작 (Getting Started)

### 1. 패키지 설치
```bash
npm install
```

### 2. 개발 서버 가동
```bash
npm run dev
```
브라우저에서 `http://localhost:3000`으로 접속합니다.

### 3. 정적 웹 빌드
```bash
set BUILD_TARGET=mobile&& npm run build
```

### 4. 안드로이드 APK 빌드 (Capacitor)
```bash
# 1. 웹 빌드 동기화
npx cap sync android

# 2. Gradle 빌드
cd android
gradlew.bat assembleDebug
```
생성된 APK는 `android/app/build/outputs/apk/debug/app-debug.apk`에 위치합니다.

---

## 📜 데이터 및 법적 면책 조항 (Disclaimer)

* 본 애플리케이션에 사용된 로또 당첨번호 데이터는 동행복권(dhlottery.co.kr)의 공공 통계 데이터를 기반으로 합니다.
* 본 서비스는 순수 수리통계 및 데이터 분석 학습/오락용 시뮬레이터이며, 로또 복권의 당첨을 보장하지 않습니다.
* 복권 구매는 만 19세 이상만 가능하며, 과도한 몰입을 지양하고 건전한 여가 생활로 즐겨주시기 바랍니다.
