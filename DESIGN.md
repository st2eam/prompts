---
name: Prompt Field Skill Workbench
description: 浏览 AI 技能、读取原文与优化提示词的中文工作台。
colors:
  canvas-light: "#F5F0EB"
  canvas-dark: "#242B28"
  panel-light: "#FCF8F3"
  panel-dark: "#2F3832"
  panel-muted-light: "#E6ECE4"
  panel-muted-dark: "#39443C"
  ink-light: "#2D3831"
  ink-dark: "#EEF1E9"
  primary-light: "#4B6658"
  primary-dark: "#A9C1AE"
  primary-text-light: "#FCF8F3"
  primary-text-dark: "#243127"
  rose-light: "#8F595F"
  rose-dark: "#D5A3A6"
rounded:
  controls: "8px"
  panel: "16px"
  pill: "999px"
spacing:
  inline: "8px"
  control: "16px"
  panel: "24px"
  section: "40px"
  section-end: "64px"
---

# Prompt Field 设计系统

[BeUI 设计与动效规范](docs/beui-design-spec.md)记录上游值、演示采样与本站适配。站点运行时以 [styles.css](docs/styles.css) 中的 CSS 变量为准。

## 主题与层级

- 跟随 `prefers-color-scheme`。莫兰迪鼠尾草绿标示主按钮和选中项。浅色画布使用燕麦白，深色画布使用灰松绿。雾灰绿用于辅助面板，灰玫瑰用于品牌图标。状态文本分别使用 `--info`、`--success`、`--warning` 和 `--error`，并保留状态名称。
- 顶栏使用 `12px` 背景模糊，回退为实色画布。卡片和编辑面板使用 `1px` 描边与 `16px` 圆角。搜索、按键、分类与分段选项使用胶囊圆角，编辑字段和列表项使用 `8px` 圆角。
- 中文优先使用系统字体回退。桌面优化器标题 `44px`，目录标题 `32px`。在 `640px` 及以下分别降至 `34px` 和 `28px`。这些像素值按根字号 `16px` 换算。

## 工作台与目录

- 工作区上限 `1440px`。目录在 `640px` 及以下使用单列，`641–1099px` 使用双列，`1100px` 起使用三列。卡片内容内距桌面 `24px`、移动端 `16px`，预览框保持 `4:3`。
- `900px` 起工作台采用历史侧栏与编辑区并列。输入和输出共享一个描边面板，在 `640px` 及以下按输入、输出顺序堆叠。结果保持可选文本，只有读者停在尾部时才随新内容跟进。
- 搜索、选项和目录计数保持成组。技能卡片保留复制原文与查看原文两个动作。详情使用原生对话框，展开示例时才加载原图，并在关闭后恢复焦点。

## 动效与交互状态

- 按压使用 `120ms`、`scale(.97)`。分段指示器使用 `260ms`，模板列表使用 `200ms` 进入和 `150ms` 退出。键盘开启与关闭模板列表使用 `0ms`。上述 CSS 过渡使用 `cubic-bezier(.16, 1, .3, 1)`。
- 详情面板使用 `430ms` 展开与 `300ms` 折叠，曲线为 `cubic-bezier(.2, 0, .2, 1)`。关闭立即释放交互，退场只保留视觉效果。复制结果成功使用 `120ms` 图标淡入。
- 关键按键最小操作区 `44 × 44px`，焦点轮廓 `2px`，默认偏移 `3px`。减少动态效果时移除按压缩放、位置滑动和裁剪，保留明确的状态颜色、文本及局部淡入。
- 配置、编辑、复制和搜索保留原有键盘行为、可访问名称、状态反馈与失败恢复。账户凭据仍由用户主动保存。
