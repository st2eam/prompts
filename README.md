# Prompt Field

Prompt Field 提供快捷提示词、常用 GitHub Skill 和技能目录。技能目录覆盖图像生成、项目开发与跨端协作，支持查看和复制来源仓库的原始 SKILL.md。

网站：<https://st2eam.github.io/prompts/>

从顶栏进入「快捷提示词」，点击「复制」即可复制整条提示词。增补时，在 [docs/index.html](docs/index.html) 的 `quick-prompt-list` 中复制一个 `<li>`，替换正文，并为正文的 `id` 和按钮的 `aria-describedby` 设置相同的新标识。正文中的空格和换行都会保留。

### 常用 GitHub Skill

点击项目名打开仓库，点击任务名称展开预览。「复制提示词」会复制包含仓库地址、任务和交付要求的完整中文指令。粘贴到已安装对应技能或能访问仓库的 Agent 中使用。复制时无需联网，也不会自动安装工具。

| 项目 | 推荐任务 | 需要提供 |
| --- | --- | --- |
| [Lieflat Charts](https://github.com/larashero3-dotcom/lieflat-charts) | 生成交互式 HTML 图表 | 数据或表格文件 |
| [Humanizer-zh](https://github.com/op7418/Humanizer-zh) | 保留原意和语气，润色中文 | 文字或文件 |
| [MarkItDown](https://github.com/microsoft/markitdown) | 用本地转换工具生成 Markdown | 附件或文件路径 |
| [Archify](https://github.com/tt-a1i/archify) | 追踪核心流程并绘制交互式架构图 | 在目标仓库中使用 |
| [Excalidraw MCP](https://github.com/excalidraw/excalidraw-mcp) | 把文字描述画成可编辑的中文流程图 | 流程步骤和分支条件 |
| [Impeccable](https://github.com/pbakaus/impeccable) | 评审页面体验和前端质量 | 在目标项目中使用，可指定页面 |
| [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) | 评估哪些前端代码可用浏览器原生功能简化 | 在目标项目中使用，可指定组件或功能 |

### 技能目录

[BeUI 设计与动效规范](docs/beui-design-spec.md)

| 技能 | 类型 | 原始 Skill |
| --- | --- | --- |
| 摄影记忆面板 | 图像生成 | [photo-abstract-editorial](https://github.com/ZzzLc0405/photo-abstract-editorial/blob/main/SKILL.md) |
| 照片提炼海报 | 图像生成 | [scene-distillation-zine-v1-3](https://github.com/Zeejay0/gathered-scenes-zine-skill/blob/main/skills/scene-distillation-zine-v1-3/SKILL.md) |
| 实景拼贴海报 | 图像生成 | [scenes-gathered-zine-v1-3](https://github.com/Zeejay0/gathered-scenes-zine-skill/blob/main/skills/scenes-gathered-zine-v1-3/SKILL.md) |
| 主题双联版画海报 | 图像生成 | [.agents/skills/print-diptych-poster/SKILL.md](.agents/skills/print-diptych-poster/SKILL.md) |
| 照片等距双联海报 | 图像生成 | [.agents/skills/photo-isometric-diptych-poster/SKILL.md](.agents/skills/photo-isometric-diptych-poster/SKILL.md) |
| 照片印象派厚涂双联海报 | 图像生成 | [.agents/skills/photo-impressionist-impasto-diptych/SKILL.md](.agents/skills/photo-impressionist-impasto-diptych/SKILL.md) |
| 照片纸雕编辑双联海报 | 图像生成 | [.agents/skills/photo-editorial-paper-diptych/SKILL.md](.agents/skills/photo-editorial-paper-diptych/SKILL.md) |
| 城市风景淡彩水彩双联海报 | 图像生成 | [.agents/skills/photo-watercolor-diptych-poster/SKILL.md](.agents/skills/photo-watercolor-diptych-poster/SKILL.md) |
| XXD Panel 066 视觉面板 | 图像生成 | [.agents/skills/xxd-panel-066/SKILL.md](.agents/skills/xxd-panel-066/SKILL.md) |
| 黑白蜡笔信息图 | 图像生成 | [.agents/skills/black-white-crayon-infographics/SKILL.md](.agents/skills/black-white-crayon-infographics/SKILL.md) |
| 照片极简几何双联海报 | 图像生成 | [.agents/skills/photo-minimal-geometric-diptych/SKILL.md](.agents/skills/photo-minimal-geometric-diptych/SKILL.md) |
| 照片抽象标识双联海报 | 图像生成 | [.agents/skills/photo-symbol-diptych-poster/SKILL.md](.agents/skills/photo-symbol-diptych-poster/SKILL.md) |
| 照片干印图章双联海报 | 图像生成 | [.agents/skills/photo-stamp-diptych-poster/SKILL.md](.agents/skills/photo-stamp-diptych-poster/SKILL.md) |
| 电影感照片与双语字幕 | 图像生成 | [.agents/skills/photo-cinematic-subtitles/SKILL.md](.agents/skills/photo-cinematic-subtitles/SKILL.md) |
| 照片手写题字 | 图像生成 | [.agents/skills/photo-handwritten-titles/SKILL.md](.agents/skills/photo-handwritten-titles/SKILL.md) |
| AI 原生前端项目 | 项目开发 | [.agents/skills/new-project/SKILL.md](.agents/skills/new-project/SKILL.md) |
| 微信小程序与 H5 | 跨端开发 | [.agents/skills/wechat-mini-program/SKILL.md](.agents/skills/wechat-mini-program/SKILL.md) |

本地技能统一放在 `.agents/skills/`。网站是零构建的静态页面，文件在 docs/，由 GitHub Pages 从 main 分支的 /docs 目录发布。示例图位于 docs/images/，仅用于理解图像类技能的视觉方向；原始照片没有加入仓库。

技能原文来自表格链接所指的文件；本地技能（包括黑白蜡笔信息图）直接使用本仓库的 SKILL.md。使用或再发布前，请查看每个 Skill 的许可证与使用条款。

### 封面原照与许可

- 照片等距双联海报由 Stefan Hillebrand（Rapidfire）的波特兰角灯塔原照裁切并搭配等距插画，封面采用 CC BY-SA 3.0。[原照](https://commons.wikimedia.org/wiki/File:Portland-Head-Lighthouse.jpg) · [许可](https://creativecommons.org/licenses/by-sa/3.0/)
- 照片干印图章双联海报的封面上半部使用 Sony RAW 内嵌的相机预览，下半部以曲面屋顶和三尊行走雕塑为原型制作干印图章。

## 首页 Prompt 优化器

首页支持通过 DeepSeek 优化用户提示词或系统提示词，各提供三个中文模板。输入提示词，在「DeepSeek 配置」中填写 API Key 和模型名称（默认 `deepseek-flash`），然后点击「开始优化」。无需保存配置即可使用。

优化用户提示词时，如果 DeepSeek 判断某个陌生或有歧义的公开术语会影响优化的准确性，浏览器会用同一个 API Key 搜索网页，并把相关摘要交给模型作为参考。取不到可用资料时，优化仍会继续，页面会提示查证结果。成功且有结果的搜索由 DeepSeek 按次计费。 [DeepSeek Search API](https://api-docs.deepseek.com/zh-cn/api/search.md)

只有点击「保存配置」时，API Key 才会以明文保存在当前浏览器。请仅在自己的设备上保存，可随时点击「清除配置」。请求直接发送至 DeepSeek。每次优化成功后，原始提示词、优化结果和完成时间会以明文保存在当前浏览器，不上传历史或跨设备同步。「历史记录」常驻编辑区左侧，窄屏时显示在编辑区上方。点击一条记录会将原始提示词和优化结果分别载入输入区和结果区，不会自动发出请求。可通过每条记录的「更多」操作单独删除，也可在确认后清空全部历史记录；清空历史不影响配置或编辑区当前内容。结果区会实时显示 DeepSeek 返回的文本，向上阅读时不会被新内容拉回底部。取消、超时或请求失败不会新增历史；已收到的片段仍可查看和复制，也可切回上一次完整结果。

模板来自 Prompt Optimizer 的固定提交，版权、AGPL-3.0-only 许可证和提取说明见 [优化器来源说明](docs/optimizer/README.md)。本目录优化器集成同样按 AGPL-3.0-only 提供，源码公开于本仓库。
