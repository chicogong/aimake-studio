# Aimake — 로컬 퍼스트 멀티모달 제작 스튜디오 & CLI

[English](./README.md) · [简体中文](./README.zh-CN.md) · [日本語](./README.ja.md) · **한국어**

**강의 노트, 여행·로컬 가이드, 브랜드 신상품, 독서 노트, 업무 보고서, 테크 저널까지 폭넓게 지원합니다. 36개 템플릿(시나리오·비율 필터 포함)과 5종 스타터 워크스페이스를 내장해 하나의 Markdown으로 카드뉴스(`keep-all`), PDF 캐러셀, 편집 가능한 `.pptx`, HTML 리더, 60fps 영상(`MP4`)을 100% 로컬에서 생성합니다.**

웹 플레이그라운드: **[https://aimake.cc/playground/](https://aimake.cc/playground/)**

```bash
# Node.js 22 이상에서 npm으로 설치 (미리 보기: npx aimake-studio@latest studio --demo)
npm install -g aimake-studio@latest
aimake --version

# 워크스페이스 초기화 · Studio 실행 · Marp/Slidev 가져오기 · 렌더링
aimake workspace init ./my-space
aimake studio --demo
aimake import ./slides.md -o ./converted.deck.md
aimake render examples/ko-cardnews-guide.deck.md -f png -o ./out/cardnews
```

[MIT License](./LICENSE) © 2026 Aimake Labs / Chico Gong.
