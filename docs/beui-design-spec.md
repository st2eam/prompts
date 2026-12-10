# BeUI 设计与动效规范

适用对象为 Prompt Field 的首页、提示词优化器、技能目录和原文详情。组件取样范围由本站实际交互决定，其余公开组件见目录索引。采样日期为 2026-12-10，组件入口由 [BeUI 公开注册表][registry]确认。

| 标记 | 证据口径 |
| --- | --- |
| **文档说明** | 官方主题或动效指南中的约定，以及组件文档里声明的用途、默认值与键盘行为。 |
| **演示实测** | Chromium 从官方预览节点读取计算样式与边界框。尺寸使用 CSS px。尺寸与颜色受主题、字体和预览缩放影响，样例注明环境。 |
| **源码提取** | 官方注册表 JSON 中的文件及符号，或独立主题 CSS。源码秒数乘以 1000 得到毫秒。Tailwind 档位按预览根字号 `16px`、`1 spacing unit = 4px` 换算。 |
| **本站适配** | Prompt Field 的实际实现值，出处为 [样式][site-css]、[HTML][site-html] 或 [优化器脚本][site-optimizer]。 |

## 一、视觉语言

### V1 · 语义色板

以下浅深色值均为**源码提取**，来自 [theme.css][theme-css] 的 `:root` 和 `.dark`。透明度保留在色值中。

| 角色 | 浅色 | 深色 |
| --- | --- | --- |
| 页面背景 `background` | `oklch(99% 0 0)` | `#151515` |
| 正文 `foreground` | `oklch(15% 0 0)` | `oklch(96% 0 0)` |
| 次要文本 `muted-foreground` | `oklch(50% 0 0)` | `oklch(62% 0 0)` |
| 卡片与弹出层 `card` / `popover` | `oklch(97% 0 0)` | `#1c1c1c` |
| 常规边线 `border` | `oklch(15% 0 0 / 0.06)` | `rgb(255 255 255 / 0.05)` |
| 强边线与默认焦点环颜色 `border-strong` / `ring` | `oklch(15% 0 0 / 0.12)` | `rgb(255 255 255 / 0.10)` |
| 主要按钮底色与文字 | `#171717` / `#fafafa` | `#f5f5f5` / `#151515` |
| 强调色与其文字 `accent` / `accent-fg` | `oklch(72% 0.18 195)` / `oklch(15% 0 0)` | `oklch(80% 0.18 195)` / `#151515` |
| 成功、警告、危险、霓虹 | `oklch(70% 0.18 155)`、`oklch(78% 0.18 75)`、`oklch(62% 0.22 25)`、`oklch(80% 0.22 145)` | 使用与浅色相同的值 |

- **源码提取** · Base Button 主按钮悬停使用主色 `90%` 混合。Outline 使用透明底和 `1px` 边线。Ghost 与 Outline 悬停使用 `60%` 的 muted 底色。禁用透明度为 `0.5`。来源为 [Button 源码][s-button]的 `VARIANT_CLASS` 与按钮节点。
- **源码提取** · Alert 的强调底色由语义色以 `5%` 不透明度混合。成功使用 Emerald 500 `oklch(69.6% 0.17 162.48)` 作为底色基色，文字在浅色为 Emerald 700 `oklch(50.8% 0.118 165.612)`、深色为 Emerald 400 `oklch(76.5% 0.177 163.223)`。警告底色基色为 Amber 500 `oklch(76.9% 0.188 70.08)`，文字为 Amber 800 `oklch(47.3% 0.137 46.201)` / Amber 300 `oklch(87.9% 0.169 91.605)`。来源为 [Alert 源码][s-alert]的 `VARIANT_CLASS` 与 [Tailwind 默认主题源码][tailwind]。
- **演示实测** · BeUI 深色、Chromium、`1280 × 800px`，Base Button 的 Continue 底色为 `#f5f5f5`、Download 底色为 `#1c1c1c`、Outline 底色为 `rgba(0,0,0,0)`。这三个按钮的 `box-shadow` 均为 `none`。 [Base Button 演示][p-button]

### V2 · 材质、圆角与阴影

阴影按 `x / y / blur / spread / color` 列出。

| 对象 | 数值和状态 | 来源 |
| --- | --- | --- |
| `.glass` | 浅色底 `oklch(99% 0 0 / .55)`，深色底 `rgb(28 28 28 / .55)`。背景模糊 `20px`，饱和度 `160%`。边框 `1px`，浅色 `oklch(15% 0 0 / .08)`，深色 `rgb(255 255 255 / .08)`。内阴影 `0 / 1px / 0 / 0 / rgb(255 255 255 / .06)`，外阴影 `0 / 24px / 60px / -24px / rgb(0 0 0 / .45)`。 | **源码提取** · [主题 CSS][theme-css] |
| `.glass-strong` | 模糊 `16px`。浅色底 `rgb(255 255 255 / .7)`，深色底 `rgb(28 28 28 / .6)`。 | **源码提取** · [主题 CSS][theme-css] |
| `.glass-thin` | 模糊 `12px`。浅色底 `rgb(255 255 255 / .45)`，深色底 `rgb(21 21 21 / .45)`，边框 `1px`，色值同 `.glass`。 | **源码提取** · [主题 CSS][theme-css] |
| 卡片、浮层和预览容器 | Card、Dropdown Menu、Center Morph Modal 圆角 `16px`，边线 `1px`。示例页外层预览框圆角 `24px`。 | **源码提取** · Card 的 `Card`、Dropdown 的 `MenuPanel`、Modal 的 `CenterMorphModalContent`。**演示实测** · 深色 `1280 × 800px` 的 [Base Button 预览][p-button]。 [Card 源码][s-card] · [Dropdown 源码][s-menu] · [Modal 源码][s-modal] |
| Select | 闭合触发器圆角 `20px`。展开列表圆角 `16px`，近触发器的一边在附着状态从 `0px` 插值到 `16px`。 | **源码提取** · `TRIGGER_RADIUS`、`PANEL_RADIUS`、`nearRadius`。 [Select 源码][s-select] |
| Dropdown Menu 阴影 | `0 / 8px / 24px / -8px / rgb(0 0 0 / .16)`。 | **源码提取** · `dropdown-menu/menu-panel.tsx` 的 `MenuPanel`。 [Dropdown 源码][s-menu] |
| 模态遮罩 | `background` 以 `10%` 不透明度叠加，背后模糊 `4px`。 | **源码提取** · `CenterMorphModalContent`。 [Modal 源码][s-modal] |
| 胶囊 | Base Button、Input、Tabs 的 pill 与 segment、Copy Button 使用 `rounded-full`。有效半径为 `min(宽度, 高度) / 2`。例如 `40px` 高、宽度至少 `40px` 的按钮，有效半径为 `20px`。 | **源码提取** · 对应组件的圆角类。 [Button][s-button] · [Input][s-input] · [Tabs][s-tabs] · [Copy Button][s-copy] |

## 二、组件核心交互

表中动作来自**文档说明**。具体位移、等待、反馈时长和尺寸见第三、四节。

| 条目 | 从输入到结果 | 文档 |
| --- | --- | --- |
| I1 · Base / Stateful Button | 点击或键盘激活触发动作，按下与抬起有缩放反馈。Base 可从按点扩散波纹。Stateful 接收 idle、loading、success、error 状态并交换标签图标，loading 时禁止再次提交。 | [Base][d-button] · [Stateful][d-stateful] |
| I2 · Input | 聚焦、输入、失焦。校验失败时标出错误并呈现文案，成功时右侧图标换成勾选。可预留错误文案行。 | [Input][d-input] |
| I3 · Card | 静态卡展示内容与各自的操作。启用 selectable 时，内部单一控件拥有点击区、键盘焦点和选择语义，卡片提供对应反馈。 | [Card][d-card] |
| I4 · Tabs | 点击或用箭头键切换，指示器移动到当前项，相关面板随选择更新。支持自动及手动激活。 | [Tabs][d-tabs] |
| I5 · Select（Default） | 点击时列表从触发器展开。方向键移动活动选项，Enter 或 Space 确认。Escape 或点击外部关闭，提交后更新选中标签。 | [Select][d-select] |
| I6 · Gooey Popover | 点击或停留悬停打开详情，浮面由触发器变形并在离开后收回。触摸使用点击行为，可用 Escape 或外部点击关闭。 | [Popover][d-popover] |
| I7 · Dropdown Menu | 打开后通过方向键、Home、End 或输入文字查找菜单项。Enter 激活，Escape 关闭并还焦点。子菜单在指针斜向移动过程中保持打开。 | [Dropdown Menu][d-menu] |
| I8 · Center Morph Modal | 从屏幕中心展开，遮罩同步出现。面板接管焦点。按 Escape、点击遮罩或关闭按钮后退场并还焦点。 | [Center Morph Modal][d-modal] |
| I9 · Collapsible | 激活标题以切换展开状态，大纲和触发器保持原位，内容显隐并更新 `aria-expanded`。 | [Collapsible][d-collapsible] |
| I10 · Copy Button | 请求剪贴板写入，成功后切换勾选提示，计时结束恢复复制状态。 | [Copy Button][d-copy] |
| I11 · Alert | 插入或切换信息、成功、警告或失败提示。启用关闭控件时可移除提示并让其他内容重新排布。 | [Alert][d-alert] |
| I12 · Animated Sidebar | 桌面可展开、缩为图标条或收出画面。移动端打开焦点受控的侧滑面板。Cmd/Ctrl+B 可切换。 | [Animated Sidebar][d-sidebar] |
| I13 · Prompt Input | 输入多行内容，输入区随内容变化。Enter 提交，Shift+Enter 换行，输入法组合期间保留编辑。支持建议、附件及提交与停止状态。 | [Prompt Input][d-prompt] |
| I14 · Streaming Response | 随流式数据追加文本，结束后可显示复制、重试、评价和来源入口。点击来源计数展开引用。 | [Streaming Response][d-stream] |

## 三、动画参数

### M1 · 共享缓动与物理参数

下表均为**源码提取**，取自 [Base Button 注册表][s-button]内的 `lib/ease.ts`，同时与 [本站已引入的副本](../vendor/beui/lib/ease.ts)核对。刚度、阻尼与质量按 Motion API 原值记录。

| 缓动 | 参数 |
| --- | --- |
| `EASE_OUT` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `EASE_IN` | `cubic-bezier(0.55, 0, 1, 0.45)` |
| `EASE_IN_OUT` | `cubic-bezier(0.77, 0, 0.175, 1)` |
| `EASE_DRAWER` | `cubic-bezier(0.32, 0.72, 0, 1)` |

| 弹簧 | 刚度 | 阻尼 | 质量 | 时长式参数 |
| --- | ---: | ---: | ---: | --- |
| `SPRING_PRESS` | 500 | 30 | 0.6 | 物理式 |
| `SPRING_SWAP` | 460 | 30 | 0.55 | 物理式 |
| `SPRING_PANEL` | 420 | 40 | 0.5 | 物理式 |
| `SPRING_LAYOUT` | 360 | 32 | 0.6 | 物理式 |
| `SPRING_MOUSE` | 200 | 15 | 0.3 | 物理式 |
| `SPRING_GLIDE` | 700 | 50 | 0.5 | 物理式 |
| `SPRING_MORPH` | — | — | — | `duration=500ms`，`bounce=0.22` |

**文档说明** · 高频按压 `100–160ms`，Tooltip 或 Popover `125–200ms`，Dropdown 或 Select `150–250ms`，Modal 或 Drawer `200–500ms`。一般界面动作以低于 `300ms` 为默认。这里的范围是指南，组件实现在 M2 中逐条记录。 [Motion Guides][motion-guide]

### M2 · 组件状态参数

以下各行均为**源码提取**。物理式参数引用 M1 表。

| 条目 | 动作与可核实的参数 | 文件中的定位 |
| --- | --- | --- |
| I1 · Base Button | 按下 `scale 1 → 0.97`，抬起回 `1`，使用 `SPRING_PRESS`。可选波纹 `800ms EASE_OUT`，缩放 `0.05 → 1`、透明度 `0.3 → 0`。主题 CSS 另有 `.press`，`120ms EASE_OUT`、按压缩放 `0.97`。 | `Button`、`pressScale` 与 ripple 节点。 [Button 源码][s-button] · [主题 CSS][theme-css] |
| I1 · Stateful Button | 宽度与标签换位用 `SPRING_SWAP`。字符入场间隔 `25ms`，纵向位移 `+105% → 0%`，模糊 `6px → 0px`。退场 `160ms EASE_OUT`、纵向到 `−105%`，字符延迟为入场延迟的 `0.5` 倍。减少动态效果时标签淡入淡出 `150ms`。 | `CASCADE_STAGGER`、`CASCADE_LETTER_VARIANTS`、`StatefulButton`。 [Stateful 源码][s-stateful] |
| I2 · Input | 边框及文字颜色过渡 `200ms`。报错横向抖动 `450ms`，关键帧依序为 `0, −6, 6, −4, 4, −2, 0px`。勾选描边 `350ms EASE_OUT`。错误信息 `200ms`、进出位移 `−4px ↔ 0px`、模糊 `4px ↔ 0px`。减少动态效果时移除抖动与提示位移。 | `Input` 的错误 effect 与成功、错误节点。 [Input 源码][s-input] |
| I3 · Card | interactive 按下缩放 `0.985`、释放回 `1`，使用 `SPRING_PRESS`。默认静态卡没有该缩放。 | `Card` 的 pointer down/up。 [Card 源码][s-card] |
| I4 · Tabs | 指示器弹簧刚度 `245`、阻尼 `36`、质量 `1.2`。面板 `180ms EASE_OUT`、透明度 `0 → 1`、位移 `4px → 0px`。减少动态效果时指示器 `0ms`、面板位移 `0px`。 | `transition`、`TabsContent`。 [Tabs 源码][s-tabs] |
| I5 · Select | 指针进场弹簧 `visualDuration=200ms`、`bounce=0.12`，退场 `150ms EASE_OUT`。标签进入 `180ms`、退出 `120ms`，均用 `EASE_OUT`。键盘开关 `0ms`，减少动态效果时指针切换为 `120ms`。 | `UNFOLD_SPRING`、`UNFOLD_EXIT`、`LABEL_IN`、`LABEL_OUT`、`INSTANT`。 [Select 源码][s-select] |
| I6 · Gooey Popover | 展开与收起分别为 `visualDuration=300ms / 210ms`，两者 `bounce=0.15`。悬停进入延迟 `100ms`、离开延迟 `120ms`。减少动态效果时淡入 `150ms`、淡出 `120ms`。 | `GOO_OPEN_SPRING`、`GOO_CLOSE_SPRING`、`HOVER_*_DELAY`、`FADE_IN/OUT`。 [Popover 源码][s-popover] |
| I7 · Dropdown Menu | 指针打开 `200ms EASE_OUT`，从 `scale=0.94`、沿开合轴偏移 `6px` 到 `1`、`0px`。关闭 `120ms EASE_OUT` 到 `scale=0.97`。键盘即时分支 `0ms`。单选与多选勾选从 `0.6 → 1`，使用 `SPRING_PANEL`，减少动态效果时改为 `100ms` 的透明度变化。 | `dropdown-menu/menu-panel.tsx` 的 `OPEN/EXIT` 与 `dropdown-menu.tsx` 的勾选图标。 [Dropdown 源码][s-menu] |
| I8 · Center Morph Modal | 面板从四边各裁掉 `48%` 到 `0%`，圆角恒 `16px`。展开 `430ms`、关闭 `300ms`，均用 `cubic-bezier(0.2, 0, 0.2, 1)`。遮罩淡入 `280ms`、淡出 `200ms`，均用 `EASE_OUT`。减少动态效果时面板淡入淡出各 `140ms`、遮罩各 `100ms`。关闭控件的出现延迟 `160ms`、进入 `200ms`、退出 `100ms`。 | `CENTER_*_CLIP`、`CENTER_*_TRANSITION`、`CenterMorphModalContent`。 [Modal 源码][s-modal] |
| I9 · Collapsible | 布局伸缩用 `SPRING_LAYOUT`，内容淡入 `180ms`、淡出 `120ms`，均用 `EASE_OUT`。减少动态效果时取消布局弹簧。 | `CollapsibleContent`、`CollapsibleIndicator`。 [Collapsible 源码][s-collapsible] |
| I10 · Copy Button | 按下 `scale=0.95`，使用 `SPRING_PRESS`。图标淡入及退场各 `120ms EASE_OUT`，缩放基值 `0.5`、模糊基值 `4px`。勾选描边延迟 `60ms`、绘制 `280ms EASE_OUT`，默认确认停留 `1600ms`。减少动态效果时描边 `0ms`。 | `EXIT`、`FADE_IN`、`DRAW`、`ICON_VARIANTS`、`timeout`。 [Copy Button 源码][s-copy] |
| I11 · Alert | 面板位移 `−6px → 0px` 用 `200ms EASE_OUT`，淡入 `180ms`、退场 `120ms`。图标以 `4px → 0px`、`0.9 → 1` 在 `180ms` 内进入，退场 `100ms` 到 `−4px` 和 `0.9`。布局用 `SPRING_LAYOUT`。 | `Alert` 的面板与图标过渡。 [Alert 源码][s-alert] |
| I12 · Animated Sidebar | 桌面宽度弹簧刚度 `380`、阻尼 `35`、质量 `0.75`。移动面板 `360ms EASE_DRAWER`。标签入场延迟 `80ms`、入场 `200ms`、离场 `120ms`，使用 `EASE_OUT`。 | `animated-sidebar/motion.ts` 的 `PANEL_TRANSITION`、`SIDEBAR_MORPH_TRANSITION`、`LABEL_*_TRANSITION`。 [Sidebar 源码][s-sidebar] |
| I13 · Prompt Input | 建议区从 `6px`、`scale=0.98` 进入，`180ms EASE_OUT`；向 `4px` 退出，`120ms EASE_OUT`。建议行退场 `100ms`，其余行布局用 `SPRING_LAYOUT`。发送与停止图标用 `SPRING_SWAP`，进入从 `3px`、`scale=0.8`、`blur(2px)` 回零和原始大小。等待指示每周旋转 `360° / 1000ms`、linear，减少动态效果时旋转角度 `0°`。 | `LIST_IN`、`LIST_OUT`、`ROW_OUT`、`ROW_MOVE`、action 图标。 [Prompt Input 源码][s-prompt] |
| I14 · Streaming Response | 操作栏由 `4px`、透明度 `0` 过渡到 `0px`、透明度 `1`，`220ms EASE_OUT`。减少动态效果时只淡入 `120ms`。操作按钮按下 `0.95` 用 `SPRING_PRESS`，引用图标用 `SPRING_SWAP`。 | `StreamingResponse`、`ActionButton`。 [Streaming Response 源码][s-stream] |

### M3 · 无法量化或不适用的项

- **源码提取** · 物理弹簧的最终停止毫秒数取决于起点、位移、速度与库的停止阈值。M1、M2 给出实际输入参数。Select、Gooey Popover 及 `SPRING_MORPH` 源码直接使用时长式参数，显式刚度、阻尼和质量无法从该实现读取。
- **源码提取** · Input 抖动和错误文字入场只设置时长，缓动由运行时推断。Popover 的减少动态效果淡入淡出也沿用运行时缓动。保留该来源限制。
- **源码提取** · Streaming Response 的片段到达间隔由数据源决定，文档只规定收到数据时更新内容。静态 Card 和输入后的原文文本没有固定的独立入场时钟。 [Input][s-input] · [Card][s-card] · [Popover][s-popover] · [Streaming Response][s-stream]
- **演示实测** · 文本宽度、自动换行高度与弹层边缘位置随字符串、字体、视口和触发器矩形变化。提供样本值与计算依据。玻璃叠加后的颜色随背后内容变化，V2 记录材质的原始色、透明度和滤镜。
- **文档说明** · 音色、触感和品牌观感属于内容或感知判断。目录索引中的声音条目只保留入口。按钮可选音效的有无按组件文档记录。

## 四、布局规则

### L1 · 组件尺寸与留白

| 条目 | 尺寸、间距与定位 | 来源 |
| --- | --- | --- |
| I1 · Base Button | sm `32px` 高、水平内距 `12px`、内容间隔 `6px`；md `40 / 20 / 8px`；lg `48 / 24 / 8px`；icon `32 × 32px`。Stateful 示例的提交按钮套用 md。 | **源码提取** · Button 尺寸表。**演示实测** · [Base][p-button]、[Stateful][p-stateful]，深色 `1280 × 800px`。 [Button 源码][s-button] |
| I2 · Input | 控件 `44px` 高，标签组间隔 `6px`，左图标边距 `12px`、图标 `16 × 16px`，焦点环 `2px`。 | **源码提取** · `Input` 的容器、字段与图标类。**演示实测** · 深色 `1280 × 800px`，字段外壳 `44px`，两条 `1px` 边框间的原生输入为 `42px`。 [Input 源码][s-input] · [演示](https://beui.dev/components/motion/input) |
| I3 · Card | default 的内边距及内容块间隔 `24px`，compact 为 `16px`。卡头内部间隔 `6px`，页脚动作间隔 `8px`。 | **源码提取** · `ROOT_SIZE_CLASS`、`INSET_CLASS`。**演示实测** · compact 样例在深色 `390 × 844px` 得到 `16px` 的块内距和间隔。 [Card 源码][s-card] · [演示][p-card] |
| I4 · Tabs | pill 列表内距 `4px`、间隔 `4px`；segment 内距 `2px`、间隔 `0px`；underline 间隔 `4px`、底线 `1px`。面板上边距 `16px`。 | **源码提取** · `TabsList` 变体与 `TabsContent`。**演示实测** · 深色 `1280 × 800px`，pill 列表高 `40px`、单个页签高 `32px`。 [Tabs 源码][s-tabs] · [演示](https://beui.dev/components/motion/tabs) |
| I5 · Select | 触发器高 `40px`、水平内距 `16px`、图标间隔 `8px`。列表离开触发器 `8px`，列表内距 `8px`，开启动画先显示 `8px` 的列表边。选中勾图标 `14 × 14px`。 | **源码提取** · `GAP`、`LIP`、`SelectTrigger/Content/Item`。**演示实测** · Default 独立演示（深色 `1280 × 800px`）触发器 `40px`；总览的 Next.js 预览（深色 `1280 × 720px`）计算高度 `40px`，缩放后边界框约 `24.28px`。 [Select 源码][s-select] · [总览](https://beui.dev/components/motion/select) · [独立演示][p-select] |
| I6 · Gooey Popover | 面板内距 `16px`，最大宽度 `min(视口宽度 × 0.92, 320px)`，开放面板半径默认 `16px`，融合滤镜模糊半径默认 `8px`。 | **源码提取** · `PopoverContent`、`PopoverProps`。 [Popover 源码][s-popover] |
| I7 · Dropdown Menu | 面板最小宽 `192px`，内距 `8px`，离触发器默认 `6px`。 | **源码提取** · `DropdownMenuContent`、`MenuPanel`。 [Dropdown 源码][s-menu] |
| I8 · Center Morph Modal | 面板最大宽 `416px`，圆角 `16px`。 | **源码提取** · `CenterMorphModalContent`。 [Modal 源码][s-modal] |
| I9 · Collapsible | 触发器最小高 `40px`，内距 `8px 12px`，间隔 `12px`，圆角 `16px`。 | **源码提取** · `CollapsibleTrigger`。**演示实测** · 深色 `1280 × 800px`，More details 控件四项一致。 [Collapsible 源码][s-collapsible] · [演示][p-collapsible] |
| I10 · Copy Button | 默认高 `32px`，水平内距 `8px`，图标 `16 × 16px`。 | **源码提取** · `CopyButton`。**演示实测** · 深色 `1280 × 800px`，按钮高与内距一致。 [Copy Button 源码][s-copy] · [演示][p-copy] |
| I11 · Alert | 面板内距 `16px`，图标与正文间隔 `12px`，动作间隔 `8px`，关闭按钮 `32 × 32px`。 | **源码提取** · `Alert`、`AlertAction`、`AlertClose`。 [Alert 源码][s-alert] |
| I12 · Animated Sidebar | 桌面展开宽 `256px`、图标条宽 `68px`、移动面板宽 `288px`，移动模式上限 `767px`。浮动模式外距 `8px`。 | **源码提取** · `SidebarProvider`、`animated-sidebar/use-is-mobile.ts`。 [Sidebar 源码][s-sidebar] |
| I13 · Prompt Input | 编辑器外壳圆角 `24px`、内距 `8px`、边线 `1px`。底栏高度至少 `32px`、操作间隔 `4px`。 | **源码提取** · `PromptInput` 表单与底栏。 [Prompt Input 源码][s-prompt] |
| I14 · Streaming Response | 操作按钮 `28 × 28px`，常规图标 `14 × 14px`，工具栏上边距 `12px`、按钮间隔 `2px`，引用面板外圆角 `16px`、内距 `8px`。 | **源码提取** · `ActionButton`、`StreamingResponse` 的动作与引用面板。 [Streaming Response 源码][s-stream] |

### L2 · 官方目录索引

以下目录链接来自 **文档说明** [官方注册表][registry]。I1–I14 已在正文说明，索引保留相关组件的其他变体和站内目前未用到的条目。

注册表收录 **205 个条目**，覆盖 7 类。另列的变体链接归在所属组件下。

<details>
<summary>通用组件 · 61 个条目</summary>

- [Action Swap](https://beui.dev/components/motion/action-swap) · [Cascade](https://beui.dev/r/action-swap-cascade.md)、[Blur](https://beui.dev/r/action-swap-blur.md)、[Roll](https://beui.dev/r/action-swap-roll.md)
- [Adaptive Stepper](https://beui.dev/components/motion/adaptive-stepper)
- [Animated Alert](https://beui.dev/components/motion/alert)（正文有拆解）
- [Animated Avatar Group](https://beui.dev/components/motion/avatar-group)
- [Animated Badge](https://beui.dev/components/motion/animated-badge)
- [Animated Breadcrumb](https://beui.dev/components/motion/breadcrumb)
- [Animated Collapsible](https://beui.dev/components/motion/collapsible)（正文有拆解）
- [Animated Color Selector](https://beui.dev/components/motion/color-selector)
- [Animated Context Menu](https://beui.dev/components/motion/context-menu)
- [Animated CTA Buttons](https://beui.dev/components/motion/expanding-arrow-button) · [Expanding Arrow Button](https://beui.dev/r/expanding-arrow-button.md)、[Hold Action Button](https://beui.dev/r/hold-action-button.md)、[Slide Action Button](https://beui.dev/r/slide-action-button.md)
- [Animated Pagination](https://beui.dev/components/motion/pagination)
- [Animated Sidebar](https://beui.dev/components/motion/animated-sidebar)（正文有拆解）
- [Animated Toast Stack](https://beui.dev/components/motion/animated-toast-stack)
- [Arc Picker](https://beui.dev/components/motion/arc-picker)
- [Aspect Ratio](https://beui.dev/components/motion/aspect-ratio)
- [Before After Slider](https://beui.dev/components/motion/before-after-slider)
- [Bookshelf](https://beui.dev/components/motion/bookshelf)
- [Bottom Sheet](https://beui.dev/components/motion/bottom-sheet)
- [Bounce Sidebar](https://beui.dev/components/motion/bounce-sidebar)
- [Bouncy Accordion](https://beui.dev/components/motion/bouncy-accordion)
- [Button](https://beui.dev/components/motion/button)（正文有拆解） · [Metallic Button](https://beui.dev/r/button-metallic.md)、[Magnetic Button](https://beui.dev/r/button-magnetic.md)
- [Card](https://beui.dev/components/motion/card)（正文有拆解）
- [Center Morph Modal](https://beui.dev/components/motion/center-morph-modal)（正文有拆解）
- [Checkbox](https://beui.dev/components/motion/checkbox)
- [Color Picker](https://beui.dev/components/motion/color-picker)
- [Combobox](https://beui.dev/components/motion/combobox)
- [Cylinder Carousel](https://beui.dev/components/motion/cylinder-carousel)
- [Date Range Picker](https://beui.dev/components/motion/date-range-picker)
- [Dock](https://beui.dev/components/motion/dock)
- [Drawer](https://beui.dev/components/motion/drawer)
- [Dropdown Menu](https://beui.dev/components/motion/dropdown-menu)（正文有拆解）
- [Expandable Control](https://beui.dev/components/motion/expandable-control)
- [File Tree](https://beui.dev/components/motion/file-tree)
- [Image Viewer](https://beui.dev/components/motion/image-viewer) · [Morphing](https://beui.dev/r/morphing-lightbox.md)
- [Input](https://beui.dev/components/motion/input)（正文有拆解）
- [Loader](https://beui.dev/components/motion/loader)
- [Marquee](https://beui.dev/components/motion/marquee)
- [Morphing Modal](https://beui.dev/components/motion/morphing-modal)
- [Multi Select](https://beui.dev/components/motion/multi-select)
- [Number Animation](https://beui.dev/components/motion/number) · [Digit Swap](https://beui.dev/r/digit-swap.md)、[Number Ticker](https://beui.dev/r/number-ticker.md)、[Animated Number](https://beui.dev/r/animated-number.md)
- [Popover](https://beui.dev/components/motion/popover)（正文有拆解） · [Morph Popover](https://beui.dev/r/popover-morph.md)
- [Preview Rail](https://beui.dev/components/motion/preview-rail)
- [Pull to Refresh](https://beui.dev/components/motion/pull-to-refresh)
- [QR Code](https://beui.dev/components/motion/qr-code)
- [Radio Group](https://beui.dev/components/motion/radio)
- [Range Slider](https://beui.dev/components/motion/range-slider) · [Inline Slider](https://beui.dev/r/range-slider-inline.md)、[Range Slider](https://beui.dev/r/range-slider.md)、[Fluid Slider](https://beui.dev/r/range-slider-fluid.md)、[Wave Slider](https://beui.dev/r/range-slider-wave.md)、[Bubble Slider](https://beui.dev/r/range-slider-bubble.md)、[Ruler Slider](https://beui.dev/r/range-slider-ruler.md)
- [Scroll Animation](https://beui.dev/components/motion/scroll-animation) · [Smooth Scroll](https://beui.dev/r/smooth-scroll.md)、[Scroll Progress](https://beui.dev/r/scroll-progress.md)、[Parallax](https://beui.dev/r/parallax.md)、[Scroll To](https://beui.dev/r/scroll-to.md)、[Scroll Reveal](https://beui.dev/r/scroll-reveal.md)
- [Select](https://beui.dev/components/motion/select)（正文有拆解） · [Morph Select](https://beui.dev/r/select-morph.md)
- [Shader Background](https://beui.dev/components/motion/shader-background)
- [Shared Layout Background](https://beui.dev/components/motion/shared-layout-bg)
- [Sortable List](https://beui.dev/components/motion/sortable-stack)
- [Switch](https://beui.dev/components/motion/switch)
- [Table](https://beui.dev/components/motion/table) · [Data Table](https://beui.dev/r/table.md)、[Editable Table](https://beui.dev/r/table-editable.md)、[Async Table](https://beui.dev/r/table-async.md)
- [Tabs](https://beui.dev/components/motion/tabs)（正文有拆解）
- [Text Animation](https://beui.dev/components/motion/text-animation) · [Text Scramble](https://beui.dev/r/text-scramble.md)、[Dia Text Animation](https://beui.dev/r/chromatic-text-reveal.md)、[Text Reveal](https://beui.dev/r/text-reveal.md)、[Text Shimmer](https://beui.dev/r/text-shimmer.md)、[Text Cascade](https://beui.dev/r/text-cascade.md)
- [Theme Toggle](https://beui.dev/components/motion/theme-toggle)
- [Tilt Card](https://beui.dev/components/motion/tilt-card)
- [Timeline](https://beui.dev/components/motion/timeline)
- [Tooltip](https://beui.dev/components/motion/tooltip)
- [Wave Reveal](https://beui.dev/components/motion/wave-reveal)
- [Wheel Picker](https://beui.dev/components/motion/wheel-picker)

</details>

<details>
<summary>AI Agent · 20 个条目</summary>

- [Agent Activity](https://beui.dev/components/agents/agent-activity)
- [Agent Loading States](https://beui.dev/components/agents/loading-states) · [Reasoning Text](https://beui.dev/r/reasoning-text.md)、[Thinking Shimmer](https://beui.dev/r/thinking-shimmer.md)、[Agent Progress](https://beui.dev/r/agent-progress.md)
- [AI Sidebar](https://beui.dev/components/agents/ai-sidebar)
- [Approval Card](https://beui.dev/components/agents/approval-card)
- [Chat App](https://beui.dev/components/agents/chat-app)
- [Citations](https://beui.dev/components/agents/citations)
- [Code Block](https://beui.dev/components/agents/code-block)
- [Context Meter](https://beui.dev/components/agents/context-meter)
- [File Diff](https://beui.dev/components/agents/file-diff)
- [Image Generation](https://beui.dev/components/agents/image-generation)
- [Message](https://beui.dev/components/agents/message)
- [Message Bubble](https://beui.dev/components/agents/message-bubble)
- [Message Scroller](https://beui.dev/components/agents/message-scroller)
- [Prompt Input](https://beui.dev/components/agents/prompt-input)（正文有拆解）
- [Streaming Response](https://beui.dev/components/agents/streaming-response)（正文有拆解）
- [Todo List](https://beui.dev/components/agents/todo-list)
- [Tool Approval](https://beui.dev/components/agents/tool-approval)
- [Tool Result](https://beui.dev/components/agents/tool-result)
- [Voice Note](https://beui.dev/components/agents/voice-note)
- [Voice Orb](https://beui.dev/components/agents/voice-orb)

</details>

<details>
<summary>区块 · 26 个条目</summary>

- [404 / Not Found](https://beui.dev/components/blocks/not-found) · [Glitch](https://beui.dev/r/not-found-glitch.md)、[Magnetic](https://beui.dev/r/not-found-magnetic.md)、[Spotlight](https://beui.dev/r/not-found-spotlight.md)、[Stacked](https://beui.dev/r/not-found-stacked.md)、[Terminal](https://beui.dev/r/not-found-terminal.md)
- [Availability Scheduler](https://beui.dev/components/blocks/availability-scheduler)
- [Bloom Menu](https://beui.dev/components/blocks/bloom-menu)
- [Card Dealer](https://beui.dev/components/blocks/card-dealer)
- [Card Folder](https://beui.dev/components/blocks/card-folder)
- [Command Palette](https://beui.dev/components/blocks/command-palette)
- [Dynamic Island](https://beui.dev/components/blocks/dynamic-island)
- [Expandable Action Bar](https://beui.dev/components/blocks/expandable-action-bar)
- [Expandable Tabs](https://beui.dev/components/blocks/expandable-tabs)
- [Feedback Widget](https://beui.dev/components/blocks/feedback-widget)
- [File Upload](https://beui.dev/components/blocks/file-upload) · [Attachment Upload](https://beui.dev/r/attachment-upload.md)、[Upload Queue](https://beui.dev/r/file-upload.md)
- [Fixtures](https://beui.dev/components/blocks/knockout-bracket) · [Knockout Wheel](https://beui.dev/r/knockout-wheel.md)、[Knockout Bracket](https://beui.dev/r/knockout-bracket.md)
- [Flight Seat Map](https://beui.dev/components/blocks/flight-seat-map)
- [Infinite Masonry](https://beui.dev/components/blocks/infinite-masonry)
- [Morphing Search](https://beui.dev/components/blocks/morphing-search) · [Chip Search](https://beui.dev/r/morphing-search-chips.md)、[Morphing Search](https://beui.dev/r/morphing-search.md)
- [Morphing Tabs](https://beui.dev/components/blocks/morphing-tabs)
- [Multi-chain Swap](https://beui.dev/components/blocks/swap)
- [Notification Stack](https://beui.dev/components/blocks/notification-stack)
- [OTP Input](https://beui.dev/components/blocks/otp-input)
- [Overflow Actions](https://beui.dev/components/blocks/overflow-actions)
- [Prediction Market](https://beui.dev/components/blocks/prediction-market) · [Market Cards](https://beui.dev/r/prediction-market-card.md)、[Trade Ticket](https://beui.dev/r/prediction-market.md)
- [Project Folder](https://beui.dev/components/blocks/project-folder)
- [Sign Up Form](https://beui.dev/components/blocks/signup-form)
- [Swipe Deck](https://beui.dev/components/blocks/swipe-deck)
- [Swipeable List](https://beui.dev/components/blocks/swipeable-list)
- [Wallet Card](https://beui.dev/components/blocks/wallet-card)

</details>

<details>
<summary>微交互 · 28 个条目</summary>

- [Add to Cart](https://beui.dev/micro-interactions/add-to-cart)
- [Back To Top](https://beui.dev/micro-interactions/back-to-top)
- [Bookmark Button](https://beui.dev/micro-interactions/bookmark-button)
- [Clap Button](https://beui.dev/micro-interactions/clap-button)
- [Click Burst](https://beui.dev/micro-interactions/click-burst)
- [Confetti](https://beui.dev/micro-interactions/confetti)
- [Copy Button](https://beui.dev/micro-interactions/copy-button)（正文有拆解）
- [Delete Button](https://beui.dev/micro-interactions/delete-button)
- [Download Button](https://beui.dev/micro-interactions/download-button)
- [Follow Button](https://beui.dev/micro-interactions/follow-button)
- [Like Button](https://beui.dev/micro-interactions/like-button)
- [Lock Toggle](https://beui.dev/micro-interactions/lock-toggle)
- [Message Status](https://beui.dev/micro-interactions/message-status)
- [Mute Toggle](https://beui.dev/micro-interactions/mute-toggle)
- [Notification Bell](https://beui.dev/micro-interactions/notification-bell)
- [Password Reveal](https://beui.dev/micro-interactions/password-reveal)
- [Pin Button](https://beui.dev/micro-interactions/pin-button)
- [Poll Vote](https://beui.dev/micro-interactions/poll-vote)
- [Reaction Picker](https://beui.dev/micro-interactions/reaction-picker)
- [Refresh Button](https://beui.dev/micro-interactions/refresh-button)
- [Resend Button](https://beui.dev/micro-interactions/resend-button)
- [Send Button](https://beui.dev/micro-interactions/send-button)
- [Share Button](https://beui.dev/micro-interactions/share-button)
- [Star Rating](https://beui.dev/micro-interactions/star-rating)
- [Status Icon](https://beui.dev/micro-interactions/status-icon)
- [Task Check](https://beui.dev/micro-interactions/task-check)
- [Text Morph](https://beui.dev/micro-interactions/text-morph)
- [Upvote Button](https://beui.dev/micro-interactions/upvote-button)

</details>

<details>
<summary>图表 · 17 个条目</summary>

- [Bar Chart](https://beui.dev/charts/bar-chart)
- [Bump Chart](https://beui.dev/charts/bump-chart)
- [Candlestick Chart](https://beui.dev/charts/candlestick-chart)
- [Composition Chart](https://beui.dev/charts/composition-chart)
- [Donut Chart](https://beui.dev/charts/donut-chart)
- [Funnel Chart](https://beui.dev/charts/funnel-chart)
- [Heat Calendar](https://beui.dev/charts/heat-calendar)
- [Line Chart](https://beui.dev/charts/line-chart)
- [Liquidity Heatmap](https://beui.dev/charts/liquidity-heatmap)
- [Order Book](https://beui.dev/charts/order-book)
- [Price Target Fan](https://beui.dev/charts/price-target-fan)
- [Returns Calendar](https://beui.dev/charts/returns-calendar)
- [Sankey Chart](https://beui.dev/charts/sankey-chart)
- [Sparkline](https://beui.dev/charts/sparkline)
- [Status Bar](https://beui.dev/charts/status-bar)
- [Treemap](https://beui.dev/charts/treemap)
- [Volume Profile](https://beui.dev/charts/volume-profile)

</details>

<details>
<summary>游戏 · 4 个条目</summary>

- [Crash](https://beui.dev/casino/crash) · [Plane](https://beui.dev/r/crash.md)、[Balloon](https://beui.dev/r/crash-balloon.md)、[Tower](https://beui.dev/r/crash-tower.md)
- [Mines](https://beui.dev/casino/mines)
- [Plinko](https://beui.dev/casino/plinko)
- [Slide](https://beui.dev/casino/slide-game)

</details>

<details>
<summary>声音 · 49 个条目</summary>

- [Bell Sound](https://beui.dev/sounds/bell-sound)
- [Bubble Sound](https://beui.dev/sounds/bubble-sound)
- [Burst Sound](https://beui.dev/sounds/burst-sound)
- [Buzz Sound](https://beui.dev/sounds/buzz-sound)
- [Camera Sound](https://beui.dev/sounds/camera-sound)
- [Check Sound](https://beui.dev/sounds/check-sound)
- [Chime Sound](https://beui.dev/sounds/chime-sound)
- [Close Sound](https://beui.dev/sounds/close-sound)
- [Coin Sound](https://beui.dev/sounds/coin-sound)
- [Collapse Sound](https://beui.dev/sounds/collapse-sound)
- [Connect Sound](https://beui.dev/sounds/connect-sound)
- [Copy Sound](https://beui.dev/sounds/copy-sound)
- [Delete Sound](https://beui.dev/sounds/delete-sound)
- [Disconnect Sound](https://beui.dev/sounds/disconnect-sound)
- [Dismiss Sound](https://beui.dev/sounds/dismiss-sound)
- [Dock Sound](https://beui.dev/sounds/dock-sound)
- [Drop Sound](https://beui.dev/sounds/drop-sound)
- [Error Sound](https://beui.dev/sounds/error-sound)
- [Expand Sound](https://beui.dev/sounds/expand-sound)
- [Heart Sound](https://beui.dev/sounds/heart-sound)
- [Lift Sound](https://beui.dev/sounds/lift-sound)
- [Lock Sound](https://beui.dev/sounds/lock-sound)
- [Navigate Sound](https://beui.dev/sounds/navigate-sound)
- [Notify Sound](https://beui.dev/sounds/notify-sound)
- [Open Sound](https://beui.dev/sounds/open-sound)
- [Ping Sound](https://beui.dev/sounds/ping-sound)
- [Pop Sound](https://beui.dev/sounds/pop-sound)
- [Press Sound](https://beui.dev/sounds/press-sound)
- [Receive Sound](https://beui.dev/sounds/receive-sound)
- [Refresh Sound](https://beui.dev/sounds/refresh-sound)
- [Reveal Sound](https://beui.dev/sounds/reveal-sound)
- [Select Sound](https://beui.dev/sounds/select-sound)
- [Send Sound](https://beui.dev/sounds/send-sound)
- [Shutter Sound](https://beui.dev/sounds/shutter-sound)
- [Snap Sound](https://beui.dev/sounds/snap-sound)
- [Sound Kit](https://beui.dev/sounds/sound-kit)
- [Star Sound](https://beui.dev/sounds/star-sound)
- [Success Sound](https://beui.dev/sounds/success-sound)
- [Swipe Sound](https://beui.dev/sounds/swipe-sound)
- [Switch Sound](https://beui.dev/sounds/switch-sound)
- [Tap Sound](https://beui.dev/sounds/tap-sound)
- [Tick Sound](https://beui.dev/sounds/tick-sound)
- [Timer Sound](https://beui.dev/sounds/timer-sound)
- [Toggle Sound](https://beui.dev/sounds/toggle-sound)
- [Trash Sound](https://beui.dev/sounds/trash-sound)
- [Type Sound](https://beui.dev/sounds/type-sound)
- [Unlock Sound](https://beui.dev/sounds/unlock-sound)
- [Warning Sound](https://beui.dev/sounds/warning-sound)
- [Whisper Sound](https://beui.dev/sounds/whisper-sound)

</details>

[registry]: https://beui.dev/r
[theme-css]: https://beui.dev/theme.css
[motion-guide]: https://beui.dev/docs/motion-patterns
[tailwind]: https://github.com/tailwindlabs/tailwindcss/blob/v4.1.18/packages/tailwindcss/theme.css
[site-css]: styles.css
[site-html]: index.html
[site-optimizer]: optimizer/optimizer.js
[p-button]: https://beui.dev/components/motion/button/base
[d-button]: https://beui.dev/r/button-base.md
[s-button]: https://beui.dev/r/button-base.json
[p-stateful]: https://beui.dev/components/motion/button/stateful
[d-stateful]: https://beui.dev/r/button-stateful.md
[s-stateful]: https://beui.dev/r/button-stateful.json
[p-card]: https://beui.dev/components/motion/card
[d-card]: https://beui.dev/r/card.md
[s-card]: https://beui.dev/r/card.json
[p-input]: https://beui.dev/components/motion/input
[d-input]: https://beui.dev/r/input.md
[s-input]: https://beui.dev/r/input.json
[p-tabs]: https://beui.dev/components/motion/tabs
[d-tabs]: https://beui.dev/r/tabs.md
[s-tabs]: https://beui.dev/r/tabs.json
[p-select]: https://beui.dev/components/motion/select/default
[d-select]: https://beui.dev/r/select.md
[s-select]: https://beui.dev/r/select.json
[p-popover]: https://beui.dev/components/motion/popover/gooey
[d-popover]: https://beui.dev/r/popover.md
[s-popover]: https://beui.dev/r/popover.json
[p-menu]: https://beui.dev/components/motion/dropdown-menu
[d-menu]: https://beui.dev/r/dropdown-menu.md
[s-menu]: https://beui.dev/r/dropdown-menu.json
[p-modal]: https://beui.dev/components/motion/center-morph-modal
[d-modal]: https://beui.dev/r/center-morph-modal.md
[s-modal]: https://beui.dev/r/center-morph-modal.json
[p-collapsible]: https://beui.dev/components/motion/collapsible
[d-collapsible]: https://beui.dev/r/collapsible.md
[s-collapsible]: https://beui.dev/r/collapsible.json
[p-copy]: https://beui.dev/micro-interactions/copy-button
[d-copy]: https://beui.dev/r/copy-button.md
[s-copy]: https://beui.dev/r/copy-button.json
[p-alert]: https://beui.dev/components/motion/alert
[d-alert]: https://beui.dev/r/alert.md
[s-alert]: https://beui.dev/r/alert.json
[p-sidebar]: https://beui.dev/components/motion/animated-sidebar
[d-sidebar]: https://beui.dev/r/animated-sidebar.md
[s-sidebar]: https://beui.dev/r/animated-sidebar.json
[p-prompt]: https://beui.dev/components/agents/prompt-input
[d-prompt]: https://beui.dev/r/prompt-input.md
[s-prompt]: https://beui.dev/r/prompt-input.json
[p-stream]: https://beui.dev/components/agents/streaming-response
[d-stream]: https://beui.dev/r/streaming-response.md
[s-stream]: https://beui.dev/r/streaming-response.json

## 迁移应用方案

### 模块、条目与优先级

表中的落地数值均为 **本站适配**。P0 先落主题和控件，P1 迁移功能表面，P2 接反馈状态。

| 优先级与模块 | 对应规范 | 已落地与验收 |
| --- | --- | --- |
| P0 · 主题与导航 | V1、V2 | 系统浅深色驱动画布、面板和鼠尾草绿主按钮。浅色画布 `#F5F0EB`，深色 `#242B28`。顶栏使用 `12px` 模糊和 `1px` 玻璃边线，画布实色与薄玻璃按 `78% / 22%` 混合。回退为实色画布。线条和文字焦点能在两种主题下辨认。 [样式][site-css] |
| P0 · 按钮、搜索与输入 | I1、I2、M2、L1 | 主动作和分类选中为反相胶囊，CSS 圆角 `999px`。关键操作区至少 `44 × 44px`，按钮横向内距 `16px`。按下至 `0.97`，`120ms EASE_OUT`。搜索高 `52px`、常驻输入，配置字段圆角 `8px`。焦点轮廓 `2px`、默认偏移 `3px`。 [样式][site-css] |
| P1 · 优化器与历史侧栏 | I4–I7、I12–I14、M2、L1 | 输入输出共享 `16px` 面板和 `1px` 分隔线，编辑区标题条最小高 `48px`。分段控件两侧各 `3px` 内距、间隔 `2px`、滑条 `260ms EASE_OUT`。模板触发器最小高 `52px`，与分段控件对齐。列表圆角 `16px`，间距 `8px`，最大高 `min(300px, 60dvh)`。指针进出为 `200 / 150ms EASE_OUT`，起始位移 `−4px`、纵向缩放 `0.96`。键盘开关 `0ms`，关闭后列表立即失去交互能力。配置及历史动作淡入 `150ms EASE_OUT`。 [样式][site-css] · [优化器脚本][site-optimizer] |
| P1 · 技能目录与技能卡 | I1–I4、I10、V2、L1 | 卡片使用 `16px` 圆角、`1px` 边线、桌面 `24px` 与移动端 `16px` 内容内距。卡片间隔桌面 `24px`、移动端 `16px`。图片盒比例 `4:3`、内距 `8px`，保留完整示例。分类由 `aria-pressed` 表示，搜索保留原始输入行为。 [样式][site-css] |
| P1 · 技能原文详情 | I8、I9、M2、V2、L1 | 原生对话框保留源码查看区，桌面宽度 `min(760px, 100% − 32px)`，小视口四周至少 `12px`。四边裁剪从 `48%` 到 `0%`，圆角 `16px`，进出 `430 / 300ms`，缓动 `cubic-bezier(.2, 0, .2, 1)`。遮罩进出 `280 / 200ms EASE_OUT`，模糊 `4px`，浅深主题分别使用 `rgb(26 35 29 / .35)` 和 `rgb(18 25 21 / .48)`。示例内容展开淡入 `180ms EASE_OUT`。支持退场过渡的浏览器在关闭时立即释放交互，旧浏览器使用进场动画和原生即时关闭。 [样式][site-css] · [详情脚本](app.js) |
| P2 · 复制、运行与错误反馈 | I10、I11、I14、M2、V1 | 结果复制勾选淡入 `120ms EASE_OUT`，确认停留 `2000ms`。流式文本沿用已引入的 Streaming Response，状态徽标与动作由工作台负责。已有可访问状态消息继续报告成功、错误、部分结果和恢复动作。 [样式][site-css] · [优化器脚本][site-optimizer] · [渲染适配](../src/optimizer/beui-response.tsx) |

### 本站颜色、尺寸和动效适配

| 角色 | 浅色 | 深色 |
| --- | --- | --- |
| 画布与主要面板 | `#F5F0EB` / `#FCF8F3` | `#242B28` / `#2F3832` |
| 主按钮与选中底色 | `#4B6658` | `#A9C1AE` |
| 辅助面板与可操作边线 | `#E6ECE4` / `#748579` | `#39443C` / `#87978B` |
| 正文与次要文字 | `#2D3831` / `#4F6056` | `#EEF1E9` / `#BDC8BE` |
| 焦点轮廓 | `#426754` | `#B0C6B4` |
| 运行文字与底色 | `#465D70` / `#E6EDF0` | `#B8CDD8` / `#34444D` |
| 成功文字与底色 | `#3E6050` / `#E5EDE3` | `#BDD4BE` / `#34483B` |
| 警告文字与底色 | `#704E38` / `#EFE4D5` | `#E2C4A1` / `#4A3F34` |
| 错误文字与底色 | `#824D54` / `#F2E2E2` | `#E8BBBF` / `#4B393D` |
| 品牌图标 | `#8F595F` | `#D5A3A6` |

以上均为 **本站适配**。模板浮层阴影为 `0 8px 24px -8px rgb(45 56 49 / .24)`（浅色）及 `0 8px 24px -8px rgb(18 25 21 / .55)`（深色）。 [样式][site-css]

- **本站适配** · 工作区上限 `1440px`。水平页面内距为 `clamp(20px, 视口宽度 × 0.06, 88px)`，`640px` 及以下为 `16px`。目录 `≤640px` 为单列，`641–1099px` 为双列，`≥1100px` 为三列。 [样式][site-css]
- **本站适配** · `≥900px` 时历史侧栏占工作台 `24%`，限在 `232–312px`，与编辑区相隔 `24px`。优化器编辑区双列宽比 `9:11`，在 `≤640px` 时先输入、后输出。桌面标题 `44 / 32px`，移动端 `34 / 28px`，按根字号 `16px` 换算。 [样式][site-css]
- **本站适配** · Tabs 与 Select 的弹簧感用同一 `EASE_OUT` CSS 曲线实现，分别为 `260ms` 和 `200ms`。减少动态效果时，按压缩放、指示器位移、列表变形和详情裁剪全部停用。复制勾选及展开内容保留淡入。 [样式][site-css]
- **本站适配** · 技能详情和 DeepSeek 配置保留原生对话框或现有 HTML 控件，视觉层通过 CSS 复现。现有静态部署路径、原文逐字复制、输入法、历史记录、流式取消和失败恢复继续走现有入口。 [HTML][site-html] · [目录脚本](app.js) · [优化器脚本][site-optimizer] · [浏览器回归测试](../tests/ui.test.cjs)
