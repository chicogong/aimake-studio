# Seller Closed-Loop 复盘样例（Phase 2 Reference Sample）

> 本样例展示 `Compile → Publish → Pull/Import → Report → WorkDeck Feedback` 端到端闭环的标准数据形态与 CLI/MCP 消费方式（示例数值为合成基线，真实上线后由 `.aimake/analytics/ledger.jsonl` 自动产出）。

## 1. 数据采集（T+24h / T+7d）

```bash
# X 渠道通过官方 API v2 拉取 public_metrics 并回写 metrics.json v2 + ledger.jsonl
aimake analytics pull --all --channel x --window T+24h --json

# 小红书 / 公众号通过创作者后台导出 CSV 或剪贴板导入
aimake analytics import ./exports/xhs-weekly.csv --channel xhs --window T+24h --json
```

## 2. 归因复盘输出（`aimake analytics report --since 30d --json`）

| 排名 | 组合（channel \| template \| hook） | 样本数 | 总曝光 | 平均收藏率 | 综合分 | 站外转化（访问 / 复制指令） |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `channel=xhs \| template=xhs-warm-magazine \| hook=editorial-cover` | 2 | 12,400 | 7.6% | 5.21 | 195 / 34 |
| 2 | `channel=x \| template=xhs-swiss-grid \| hook=demo-first` | 2 | 18,900 | 1.9% | 2.84 | 140 / 22 |
| 3 | `channel=xhs \| template=minimal-text \| hook=plain-list` | 1 | 1,800 | 1.1% | 0.94 | 12 / 1 |

## 3. 自动生成的迭代建议（供下一轮 BYOA Agent 消费）

1. **优先沿用**：`channel=xhs | template=xhs-warm-magazine | hook=editorial-cover`（高收藏率 + 强 PLG 指令复制转化）。
2. **避免直接复用**：`channel=xhs | template=minimal-text | hook=plain-list`（综合分低于头部 60%，需先重构封面与前 3 秒钩子）。

## 4. 高信号反向摄入 WorkDeck（Seller → Builder）

```bash
# 预览将写入 WorkDeck 的 idea / notice（默认 dry-run）
aimake analytics feedback --workdeck-dir ~/Github/.workdeck --product aimake-studio --json

# 确认后正式写入 WorkDeck
aimake analytics feedback --workdeck-dir ~/Github/.workdeck --product aimake-studio --apply --json
```

对应生成的 WorkDeck 反向记录：
- `idea`：`[Seller PLG 转化突破] channel=xhs | template=xhs-warm-magazine | hook=editorial-cover` — 将该模板与 `editorial-cover` 钩子提升为默认预设，并在官网 Playground 首屏高亮展示。
- `notice`：`[Seller 低效组合待优化] channel=xhs | template=minimal-text | hook=plain-list` — 提示下轮迭代前重审封面视觉层级。
