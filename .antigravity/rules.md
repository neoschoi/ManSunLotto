# StatLotto Global Agentic Rules (Antigravity 2.0)

1. **SSOT 준수**: 모든 에이전트는 `src/types/lotto.ts`의 인터페이스를 단일 진실 공급원으로 삼으며, 오케스트레이터 승인 없이 타입을 변경하지 않는다.
2. **UI 스레드 보호**: 814만 조합 필터링, 몬테카를로 시뮬레이션, 비트마스킹 백테스팅은 절대 React 컴포넌트 내부에서 직접 실행하지 않고 `src/workers/statEngine.worker.ts`를 통해서만 수행한다.
3. **다크모드 기본 디자인**: 모든 UI는 `#0B0F19` 배경과 고대비 네온 볼 컬러 시스템을 기본으로 적용한다.
4. **모듈 격리**: 각 서브에이전트는 자신의 마크다운 스킬 파일에 명시된 `allowed_paths` 내에서만 파일을 생성하거나 수정한다.
