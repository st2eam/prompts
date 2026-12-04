# Prompt 优化器模板来源

六个中文模板来自 [linshenkx/prompt-optimizer](https://github.com/linshenkx/prompt-optimizer)，版权 © 2025 linshenkx，许可证为 **AGPL-3.0-only**。完整许可证见 [LICENSE](./LICENSE)。本目录优化器集成代码同样按 AGPL-3.0-only 提供，无担保；允许按许可证再分发。可获取、修改本仓库公开的源码。

- 上游分支：`develop`
- 固定提交：`92c5aaadc43c60243a3ba68a2016183986e04d84`
- 提取日期：2026-10-08
- 上游目录：`packages/core/src/services/template/default-templates/`
- 用户模板：`user-prompt-basic`、`user-prompt-professional`、`user-prompt-planning`
- 系统模板：`general-optimize`、`analytical-optimize`、`output-format-optimize`

`templates.js` 为本地数据快照，保留模板的正文、消息角色、版本和每个文件的固定提交来源链接。只将 TypeScript 对象转为 JavaScript 数据，增加模式和来源元数据；不加载上游应用或模板引擎。

`optimizer.js` 对字符串模板采用上游处理器的 system + user 消息方式；消息数组模板将 `helpers.toJson` 插槽替换为 `JSON.stringify(originalPrompt)`，将 Mustache 分隔符包围的示例（如 `{{...}}`、`{{variable_name}}`）恢复为字面量。只处理模板本身，不二次替换用户输入中的占位符。

浏览器直接调用 DeepSeek 官方接口；模型默认 `deepseek-flash`，关闭思考，通过 SSE 实时接收优化结果。结果区按原样保留正文的空格与换行。结果区在底部时会跟随最新内容；向上滚动后保留阅读位置，可用「跳到最新」恢复跟随。复制会保留点击时收到的正文。取消、超时或连接中断后，结果区保留已收到的文本，并可查看上次完整结果；未完成结果不会写入历史。

开始优化不保存 API Key；只有点击「保存配置」才会将密钥和模型明文保存在当前浏览器中，可随时清除。每次优化在首轮模型请求中启用标题生成。若需要搜索且首轮没有返回标题，搜索后的续答请求也会启用标题生成。优化成功后，标题、提交的提示词、完整结果和完成时间会以明文保存在当前浏览器的 `localStorage`。历史侧栏优先显示 DeepSeek 返回的标题，缺失时取原始提示词的前 40 个字符，已有的无标题记录继续显示优化结果预览。历史默认按最新优先显示，可逐条删除或确认后清空全部。点击记录可同时载入原始提示词和优化结果，不会自动提交；若替换已有内容，可在继续编辑前撤销。历史与配置独立，不上传或同步。

用户提示词模式通过 DeepSeek 函数调用判断是否需要查证术语。只有模型调用搜索工具时，浏览器才请求 `/v1/tools/search`。一次优化最多搜索三个不同的查询词，每次返回至多五条摘要，搜索结果作为工具消息交给模型完成优化。搜索失败或没有可用结果时，模型会按原提示词继续优化。

## beUI 结果组件

结果区使用 [beUI StreamingResponse](https://beui.dev/r/streaming-response.md)。组件源码及许可证位于仓库的 `vendor/beui/`，页面从本站加载已打包的脚本，不依赖运行时 CDN。修改组件或依赖后，在仓库根目录运行 `npm ci` 和 `npm run build:beui`，并一并提交更新后的 `docs/optimizer/beui-response.js`。GitHub Pages 继续直接发布 `docs/`，无需构建步骤。

## 验证

运行 `node --test tests/optimizer.test.cjs`，检查模板装配、跨网络分片的 SSE 解码、标题、术语搜索、取消和错误处理。测试使用模拟响应。

本机有 Playwright 和 Chromium 时，运行 `node --test tests/ui.test.cjs`；若 Playwright 位于共享目录，可通过 `NODE_PATH` 指定其父级 `node_modules`。浏览器套件加载本仓库的静态页面，并用模拟请求验证搜索、筛选、原文复制、配置、取消、超时、结果保留和本地历史，不需要真实密钥。
