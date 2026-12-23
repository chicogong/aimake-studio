# Aimake Studio — 로컬 퍼스트 멀티모달 제작 스튜디오 & CLI

[English](./README.md) · [简体中文](./README.zh-CN.md) · [日本語](./README.ja.md) · **한국어**

**강의 노트, 여행·로컬 가이드, 브랜드 신상품, 독서 노트, 업무 보고서, 테크 저널까지 폭넓게 지원합니다. 37개 템플릿(시나리오·비율 필터 포함)과 5종 스타터 워크스페이스를 내장해 하나의 Markdown으로 카드뉴스(`keep-all`), PDF 캐러셀, 편집 가능한 `.pptx`, HTML 리더, 60fps 영상(`MP4`)을 100% 로컬에서 생성합니다.**

[웹 플레이그라운드](https://aimake.cc/playground/) · [macOS 다운로드 (v2.3.0)](https://github.com/chicogong/aimake-studio/releases/latest) · [문서](./docs/DOCS_INDEX.md) · [Discussions](https://github.com/chicogong/aimake-studio/discussions)

![Aimake Studio macOS 스테이지의 Open Bench 에디토리얼 예시](./docs/assets/desktop-open-bench.jpg)

## 빠른 시작

```bash
# Node.js 22 이상에서 npm으로 설치 (미리 보기: npx aimake-studio@latest studio --demo)
npm install -g aimake-studio@latest
aimake --version
aimake doctor

# 시나리오별 스타터로 워크스페이스 생성 (course-notes / lifestyle-guide / brand-launch / reading-notes / tech-journal)
aimake workspace init ./my-course --starter course-notes
aimake studio --workspace ./my-course

# Marp/Slidev 가져오기 및 렌더링
aimake import ./slides.md -o ./converted.deck.md
aimake render examples/ko-cardnews-guide.deck.md -f png -o ./out/cardnews

# CLI v2 계약 및 스킬 관리 (v2.3.0+)
aimake schema --json
aimake skill list --json
aimake work list --json
```

## 5종 스타터 워크스페이스

- `course-notes` — 강의 노트·지식 카드 ([샘플](./examples/workspace-starters/course-notes/))
- `lifestyle-guide` — 여행·카페·로컬 가이드 ([샘플](./examples/workspace-starters/lifestyle-guide/))
- `brand-launch` — 숍·브랜드 신상품 룩북 ([샘플](./examples/workspace-starters/brand-launch/))
- `reading-notes` — 독서 노트·개인 성장 ([샘플](./examples/workspace-starters/reading-notes/))
- `tech-journal` — 테크 저널 워크스페이스 ([샘플](./examples/workspace-tech-journal/))

[MIT License](./LICENSE) © 2026 Aimake Labs / Chico Gong.
