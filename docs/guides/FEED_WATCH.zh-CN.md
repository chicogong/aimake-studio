# 后台订阅与 AI 研读

可以让工作区在关闭 Studio 后继续采集新闻。采集记录显示在「素材」，AI 研读保存在「知识库」，每篇都带有原文地址和发布日期。

在已有工作区的终端运行下面的命令。也可以给每条命令加上 `--workspace "/完整路径/工作区"` 指定目录。

```sh
aimake watch status
aimake watch subscribe https://www.nasa.gov/feed/ --name NASA --minutes 60
aimake watch start --ai
aimake watch status
```

需要停止后台采集服务时，单独执行：

```sh
aimake watch stop
```

- `start` 默认仅采集，加上 `--ai` 开启自动研读。先在 Studio 的「设置 → 模型」填好兼容 OpenAI 的模型 API 和模型名。本机 Ollama 和需要密钥的模型服务都可使用。每次请求只包含该条订阅的来源名称、标题和摘要。
- 后台进程绑定一个工作区。关闭 Studio 或终端后仍会运行。电脑重启或用户退出登录后，重新运行 `start` 即可补查到期订阅。希望在自己的进程管理器中托管时，可运行 `aimake watch serve --ai`。
- `status` 显示后台状态、来源下次检查时间、模型状态、待处理数量、失败原因、下次重试时间以及新知识卡的工作区相对路径。用 `aimake --json watch status` 可供外部工具读取。取消订阅可使用 `aimake watch unsubscribe <订阅ID>`，ID 在状态中可见。
- `aimake watch once --ai` 会单次检查到期来源，每轮最多整理三条材料。源站暂时不可用时会在五分钟内重试。模型暂时不可用时仍保存素材，失败条目会在一分钟至一小时的退避期后重试。服务停止期间也可以运行 `aimake watch once --ai --retry` 立即重试模型。
- 重复收到同一版本只产生一份记录。来源修改同一篇报道后，新版本另存并保留旧证据。机器摘要和待核实问题在知识卡中标明，编辑可以对照原文核查。采集与整理均只写入本地工作区。

工作区的初始订阅与 Studio 相同。在「设置 → 素材与订阅」添加的来源，后台也会按对应间隔采集。可逐条取消默认源，只保留自己的订阅。没有工作区时，先用 `aimake workspace init ./科技编辑部` 建立一个。
