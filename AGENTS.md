# AGENTS.md — 곱셈 마스터 RPG · 천공대전

이 폴더의 프로젝트 설정, 확정된 교육/게임 규칙, 아키텍처, 실행 및 테스트 방법은 **[GEMINI.md](./GEMINI.md)** 에 모두 정리되어 있습니다.

작업 시작 전 반드시 아래 두 문서를 먼저 확인하세요:
1. `./GEMINI.md` — 전체 프로젝트 규칙·파일 맵·확정 요구사항(절대 회귀 금지 사항 포함)
2. `./docs/reference/dev_direction.jpg`, `./docs/reference/student_error.jpg` — 사용자 원본 스케치 및 학생 오류 사진

## 빠른 실행 & 테스트
- 로컬 서버 실행: `python server.py` → `http://127.0.0.1:8765/index.html`
- 수학 엔진 단위 테스트: `http://127.0.0.1:8765/tests/verify_math_engine.html` (`17/17 PASS` 유지)
- URL 테스트 파라미터 예시: `?diff=beginner&mode=battle&a=23&b=23&atkSec=3`
