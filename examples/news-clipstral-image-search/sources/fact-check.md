# Clipstral 本机图片找回记录

主试预登记于 2026-12-01T19:16:37+08:00。详细查找首位 5/6、前三 6/6；单词对照首位 3/6、前三 6/6。下表给出六道查询的预登记目标，以及详细和简写两种检索的实际名次。单样本素材库，不能外推通用搜图性能。

| 查询 | 目标 | 简写 | 简写名次 | 详细名次 |
|---|---|---|---:|---:|
| 沙漏里面有一块悬着的黑色芯片，下面堆着金色细沙。 | I03 | 芯片 | 2 | 1 |
| 我要找机械臂已经抓住货船的真实任务画面，背后能看到地球上的白云。 | I27 | 货运飞船 | 1 | 3 |
| 有人用手把两张透明片叠在一起，对照蓝色和橙色的轮廓线。 | I14 | 透明片 | 1 | 1 |
| 找望远镜拍到那颗暗红色小点的星空原图，周围是许多小星系。 | I29 | 星空 | 1 | 1 |
| 实验台上的三棱镜把一束光分开，投出一条彩色光带。 | I17 | 光 | 2 | 1 |
| 深蓝背景里，两侧白色圆筒的接口迎面相对，中间留着一条缝。 | I06 | 圆筒 | 3 | 1 |

实测模型 38fe0971eb3944a1273f429338a9cf704f223bff，CPU float32、8 线程。冷加载 2.27 秒；建索引 19.57 秒；一次编码 6 条细节查询并计算全体相似度 0.620 秒。均为本机单次观测。

第四页左图 I20、右图 I06。图像来源为 本项目 AI 原创。此对照是实际图像，不是生成的界面。第二页左图为本项目 AI 纸雕，右图为 NASA 12 月 1 日现场图，两者均源自实际检索结果；封面和末页用 AI 编辑插画。

各行授权类别和来源见预登记。ESA 图片署名 ESA/Euclid/Euclid Consortium/NASA, Wolf et al. 2026，依据 CC BY-SA 3.0 IGO 使用。NASA 图片取自 2026-12-01 的 Cygnus XL 捕获通报。实验中的 JPEG、检索缩略图均缩放压缩，不改变素材来源；ESA 改编缩略图继续使用相同许可。

[ESA 原图](https://www.esa.int/media/about-us/directorates/science/euclid/euclid-s-image-of-farthest-quasar) · [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) · [NASA 当日图像](https://www.nasa.gov/blogs/spacestation/2026/12/01/cygnus-xl-cargo-craft-captured-with-robotic-arm/) · [NASA 媒体指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)

## 货船查询的前三项

详细描述的第一名 I16 是 AI 纸雕，第二名 I20 是 AI 机制示意，第三名 I27 才是 NASA 实拍。三项余弦相似度依次为 0.251、0.244、0.211。改用「货运飞船」，I27 排第一（0.227）。这些分数由同一次本地索引计算，检索排序不能替代来源核验。

[Clipstral 官方模型卡](https://huggingface.co/mistralai/Mistral-Multimodal-Embed-1B) · [作者发布](https://mistral.ai/news/mistral-multimodal-embed/)
