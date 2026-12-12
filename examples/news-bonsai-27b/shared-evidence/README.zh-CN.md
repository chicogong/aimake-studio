# 下载 Bonsai 2.5 前，我先看这两行

同一份模型卡数据生成中文图卡、中文竖屏稿、英文 LinkedIn 图文和英文 Shorts。替换一次数据，四份稿件使用同一个新值。运行内存留作本机复测。

[英文说明](./README.md) · [模型卡原表截取](../README.md#数字来自哪里)

## 打开中文样稿

在仓库根目录执行。视频为静音，PNG 和视频需要可用的浏览器，视频还需要 FFmpeg。

```sh
pnpm build
example=examples/news-bonsai-27b/shared-evidence
trial=$(mktemp -d)
node "$example/prepare.mjs" "$trial/current"
node dist/cli.js desktop "$trial/current/decks/xiaohongshu.deck.md" --workspace "$trial/current"
```

同一工作区的 `decks/vertical.zh-CN.deck.md` 可以预览 9:16 竖屏稿，`chinese-post.md` 可以用作发布正文。

```sh
node dist/cli.js render "$trial/current/decks/xiaohongshu.deck.md" -f png -o "$trial/小红书图卡"
node dist/cli.js render "$trial/current/decks/vertical.zh-CN.deck.md" -f mp4 -o "$trial/竖屏稿.mp4"
```

## 试一次数字更正

把本示例目录复制到临时目录，在副本的 `evidence.json` 中把 `compressedWeightGb` 先设成发布公告约数 `5.9`，生成一份工作区。再改回模型卡的 `5.93`，生成另一份。对照两份工作区，检查中英文图文、竖屏稿和引用都更新。要保留各渠道独有的标题，可以直接改副本中的 `.in` 模板再生成。已经在 Studio 中手工修改的稿件留在原工作区，跨版本合并见 [#93](https://github.com/chicogong/aimake-creator/issues/93)。
