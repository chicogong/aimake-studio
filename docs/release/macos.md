# macOS 安装包发行

当前版本按 MIT 许可证开源。首次试用可以直接进入[在线工坊](https://aimake.cc/playground/)。需要本地工作区的用户可以安装 GitHub Release 中的 CLI。桌面下载入口标记为技术预览版。团队获得 Developer ID Application 和公证凭据后，使用下文的正式发行流程。最新更新源首次提供已公证安装包后，后续缺少签名凭据的 Preview 会停在草稿中。

DMG 和 ZIP 都包含原生 Aimake、固定版本的 Node.js、渲染器及本机插件资源。每次只构建当前 Mac 架构的安装包，最低系统版本为 macOS 14。

| 文件名 | Apple 验证 | 交付用途 |
| --- | --- | --- |
| `Aimake-v<版本>-macOS-Preview.dmg` 或同名 ZIP | 本机临时签名，无 Apple 公证票据 | 源码开发和技术预览。通过网络下载后 Gatekeeper 可能拒绝打开。面向普通体验者可先使用在线工坊，或用下方 CLI 包运行本地工坊。 |
| `Aimake-v<版本>-macOS.dmg` 或同名 ZIP | Developer ID Application 签名，Apple 公证，已附票据并通过系统评估 | 可向体验者直接分发。 |

加 `--dev` 会生成可与 Aimake 并存的 `Aimake Dev.app`，文件名以 `Aimake-Dev-` 开头。

## 本地预览

```sh
pnpm install --frozen-lockfile
pnpm build
node scripts/build-macos-dmg.mjs --dev --out dist-desktop/dev
```

脚本会验证 DMG 完整性，挂载镜像并解压 ZIP，分别从包内 Node 运行渲染和 OpenCode 插件检查。只需本地运行时，也可以用 `pnpm desktop:build` 构建开发应用。

## 正式发行

需要 Xcode 命令行工具、已解锁钥匙串中的 **Developer ID Application 证书和对应私钥**，以及 Apple 公证服务的认证。可以在“钥匙串访问”中查找证书，或运行 `security find-identity -v -p codesigning` 检查可用身份。准备一次公证凭据，例如使用 Apple ID、Team ID 和 App 专用密码。

```sh
xcrun notarytool store-credentials aimake-release
```

使用交互式提示输入凭据。也可通过该命令保存 App Store Connect API 密钥。构建只接收钥匙串配置名和签名身份。

```sh
export AIMAKE_MACOS_DEVELOPER_ID='Developer ID Application: 你的主体名称 (TEAMID)'
export AIMAKE_MACOS_NOTARY_PROFILE=aimake-release
pnpm build
node scripts/build-macos-dmg.mjs --release --out dist-desktop/release
```

`AIMAKE_MACOS_DEVELOPER_ID` 也可以是证书的完整 SHA-1 指纹。使用独立钥匙串时，设置 `AIMAKE_MACOS_KEYCHAIN` 为其绝对路径，并将证书及公证凭据保存在该钥匙串。直接调用 `build-macos-app.mjs --release` 会得到签名的应用，完整公证及安装包验收由 DMG 构建脚本完成。

构建先签内置 Node，再签外层应用，两者均启用强化运行时及安全时间戳，JIT 权限仅分配给 Node。脚本把应用的临时 ZIP 提交给 Apple，等待 Accepted 并把票据附到应用，再创建可分发 ZIP。DMG 装入已附票据的应用后，单独签名、提交和附票据。两个最终包都会重新打开，验证其中的应用签名、票据和系统分发评估。失败时可凭输出的提交 ID 执行 `xcrun notarytool log <提交ID> --keychain-profile aimake-release` 查看 Apple 的诊断。

[Apple 代码签名](https://developer.apple.com/documentation/xcode/creating-distribution-signed-code-for-the-mac) · [Apple 公证流程](https://developer.apple.com/documentation/security/customizing-the-notarization-workflow) · [Apple 安装包指南](https://developer.apple.com/documentation/xcode/packaging-mac-software-for-distribution)

## GitHub Actions

修改原生客户端、桌面打包或更新脚本的 PR 会在 macOS 上验证 Dev 安装与 Sparkle 签名，并实际构建、重新打开 Preview DMG 和 ZIP。该检查只读取仓库。

工作流 `desktop.yml` 的手动运行可选择 `preview` 或 `release`。推送 `v<package.json 版本>` 标签时，完整签名配置会启用正式发行。Apple 签名项目全部留空时生成明确标为 Preview 的安装包。部分配置或显式要求 release 时缺少凭据会中止构建。

| 仓库设置 | 用途 |
| --- | --- |
| Secret `SPARKLE_ED_PRIVATE_KEY` | Sparkle `generate_keys` 导出的 Ed25519 密钥，标签构建用它签署更新清单与最终 ZIP |
| Variable `MACOS_DEVELOPER_ID` | 完整 Developer ID Application 主体名称或指纹 |
| Secrets `MACOS_CERTIFICATE_P12_BASE64`、`MACOS_CERTIFICATE_PASSWORD` | 包含证书和私钥的 PKCS#12 文件 Base64 及其导出密码 |
| Secrets `MACOS_NOTARY_KEY_BASE64`、`MACOS_NOTARY_KEY_ID`、`MACOS_NOTARY_ISSUER_ID` | 团队 App Store Connect API 的公证密钥 Base64、Key ID 和 Issuer ID |

工作流在临时钥匙串中载入 Apple 凭据并于结束时清理。标签对应的 GitHub Release 附带两个安装包、Sparkle 更新清单 `appcast.xml`、版本一致的 npm 包 `aimake-studio-<版本>.tgz`、`aimake-tech-journal-<版本>.zip` 和 `aimake-local-marketplace-<版本>.zip`。

下载 npm 包后，可在装有 Node.js 22 或更新版本的电脑上运行 `npm install -g ./aimake-studio-<版本>.tgz`。将科技图刊 ZIP 解压后，用 `aimake studio --workspace "./科技图刊"` 在浏览器中打开可编辑的示例工作区。


## 桌面更新清单

从 2.1.2 起，正式应用通过 Sparkle 检查 GitHub 最新正式版本上的 `appcast.xml`。从 2.1.1 及更早版本升级时，先安装一次带更新器的应用。之后可以通过应用菜单检查，或由应用自动检查。更新包的 Sparkle 签名负责验证来源与内容，首次下载的 macOS Preview 仍按系统的 Gatekeeper 规则检查。[Sparkle 更新发布说明](https://sparkle-project.org/documentation/publishing/)

发版时推送与 `package.json` 一致的版本标签。需要预写发行说明时，可先创建同标签草稿。流水线从已经验收的最终 ZIP 生成更新清单，用仓库内的公钥独立验证清单和 ZIP，并核对其版本、下载地址、包标识与包内公钥。GitHub 确认各附件的 SHA-256 后才发布草稿。旧版本排在新版本之后完成时会保留在版本历史中。重跑已正式发布的同一标签会重新下载原有更新包和清单，再次验证两份签名。

维护者的签名密钥位于登录钥匙串的 Sparkle 条目 `cc.aimake.desktop`。私钥的备份应和发行凭据一起保管。构建使用版本固定、已校验哈希的 Sparkle 官方工具，直接运行下列命令可取得工具目录并查看本地公钥。它应与 `desktop/macos/sparkle-public-key.txt` 一致。

```sh
sparkle_sdk=$(node scripts/sparkle-tools.mjs)
"$sparkle_sdk/bin/generate_keys" --account cc.aimake.desktop -p
```

下载该标签的 macOS ZIP 和清单到同一目录，在对应标签的源码下运行以下命令即可独立核验，校验只读取公开数据。

```sh
node scripts/macos-appcast.mjs --verify --assets ./downloaded-release
```
