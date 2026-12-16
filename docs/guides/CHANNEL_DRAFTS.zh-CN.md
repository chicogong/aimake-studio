# 把图刊送到公众号草稿箱

本地 AI 助手可以用 CLI 交付一份稿子，拿到可回读的 JSON 回执。需要审核通知时，作者可以另外指定一个 Telegram 会话。微信公众号后台保留最终审核和发表操作。

## 保存一份公众号草稿

在当前终端或凭证管理器中，为本次进程提供 `AIMAKE_WECHAT_APP_ID` 和 `AIMAKE_WECHAT_APP_SECRET`。公众号需要拥有草稿和素材接口权限，运行环境的出口 IP 需要符合该账号的调用设置。密钥直接传给微信获取临时令牌，工作区仅保留账号 AppID、素材 ID 和交付回执。把作者选择的公开 AppID 赋给 `wechat_account_id` 以核对目标。

```sh
aimake workspace init ./科技图刊 --starter tech-journal
aimake channel wechat-draft decks/cygnus/xiaohongshu.deck.md --workspace ./科技图刊 --account "$wechat_account_id" --json
```

第一条命令在新目录中创建包含两期完整作品的科技图刊；已有工作区可直接运行第二条。`--account` 用于核对作者选择的公众号 AppID，目标不符时会在联网前停止。稿件路径相对于工作区。支持 Markdown 及可编辑的 `.deck.md`。图片可放在稿件目录及其子目录，也支持稿件内嵌 JPEG/PNG。微信要求每张正文图片小于 1 MB。命令上传正文图片，将第一幅图片另存为永久封面，保留图刊的图注及第一条原文链接。已有永久封面或只有文字的稿件可指定 `--thumb-media-id <永久素材ID>`。

草稿创建后，Aimake 用返回的 `media_id` 向微信回读，校对标题、封面、正文、配图及原文链接。成功的回执包含 `state: "draft_saved"`、`mediaId` 和本地 `id`。作者可按标题去公众号草稿箱审核。[微信新建草稿](https://developers.weixin.qq.com/doc/subscription/api/draftbox/draftmanage/api_draft_add.html) · [获取草稿](https://developers.weixin.qq.com/doc/service/api/draftbox/draftmanage/api_getdraft.html) · [正文图片上传](https://developers.weixin.qq.com/doc/subscription/api/material/permanent/api_uploadimage.html)

## 通知审核人

先让收件人开启与机器人的会话，或给机器人发送到目标群组或频道的权限。为当前进程设置 `AIMAKE_TELEGRAM_BOT_TOKEN`，将返回的草稿回执 `id` 赋给 `draft_receipt_id`，将作者指定的数字 chat ID 赋给 `review_chat_id`。发送后将通知回执 `id` 赋给 `notification_receipt_id` 以供查询。

```sh
aimake channel telegram-notify "$draft_receipt_id" --workspace ./科技图刊 --chat-id="$review_chat_id" --json
aimake channel status "$notification_receipt_id" --workspace ./科技图刊 --json
```

通知正文含作品标题与草稿媒体 ID，仅发送已回读的稿件。Telegram 返回的消息 ID、会话 ID 和消息内容与请求匹配后，通知回执记为 `notified`。状态查询只读本地文件，支持离线使用。[Telegram sendMessage](https://core.telegram.org/bots/api#sendmessage)

## 失败后的处理

| 回执状态 | 处理方法 |
|---|---|
| `rejected` | 按 `code` 更正凭证、权限或素材。平台限流且给出 `retryAt` 时，等到该时间再执行原命令。 |
| `draft_unverified` | 已得到微信媒体 ID，以相同原稿版本重复原命令只会回读同一草稿。核对正文或配图不一致时，可先查看公众号后台的对应草稿。 |
| `unknown` | 先到目标草稿箱、素材库或 Telegram 会话核对。普通重试会保留这张回执。建稿时应答中断，且能人工找到对应草稿媒体 ID 时，在原命令追加 `--recover-media-id <草稿媒体ID>`，通过回读恢复。 |
| `draft_saved` / `notified` | 原命令返回之前的回执。修改正文、图片或目标后会产生独立的交付。 |

回执位于工作区 `.aimake/channel-receipts/<回执ID>/receipt.json`，包含原稿路径、内容哈希、目标、步骤和平台标识。CLI 对需要处理的交付返回非零退出码。开发验收可运行 `pnpm exec vitest run tests/channel-delivery.test.ts`，它使用临时工作区、专用测试凭证和回环 HTTP 端点，并在回执上标记 `local-test`。
