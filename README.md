# proofofrent.com 源码导出（引擎草稿状态）

- 导出时间：2026-12-15（CST）
- 域名：`proofofrent.com`；site id：`s_4z4u4i22375a5c`
- 引擎里的状态：status=`live`，live_version=`1`，published_version=`1`（本次纯读导出，没有改动引擎的线上、草稿或发布）
- 导出的是**当前草稿层**：包含尚未发布的热敏小票 UI 改版、5 套收据样式、自定义货币/日期控件等；线上仍是 v1。
- 不含任何密钥/令牌（导出脚本只从本地环境变量取 GeFeiSites MCP 地址和令牌，没有写入本目录）；`site.json` 里的 `pvuv_ingest_token` 是引擎返回的脱敏占位「（已配置）」。

## 目录结构

```text
proofofrent-src/
├── README.md
├── site.json
├── theme/
│   ├── layout.html
│   ├── page.html
│   ├── receipt-page.html
│   ├── rent-receipt-templates.html
│   ├── script.js
│   ├── style.css
│   ├── tool-generic.html
│   ├── tool.html
├── pages/
│   ├── _index.md
│   ├── landlord-rent-receipt.md
│   ├── printable-rent-receipt.md
│   ├── privacy.md
│   ├── proof-of-rent-payment.md
│   ├── receipt-generator.md
│   ├── rent-receipt-template.md
│   ├── rental-application-form.md
│   ├── terms.md
└── tool/
    ├── receipt.css
    ├── receipt.html
    ├── receipt.js
```

共 22 个文件：README 1 + site.json 1 + theme 8 + pages 9 + tool 3。

## 各文件是什么

### 根目录

- `site.json`：引擎 `get_site` 的原样快照，含站点基础信息（site id、域名、状态、live_version/published_version、settings、主题/页面清单与 open_issues 等）。它只是快照，不参与回灌。
- `README.md`：本说明。

### theme/（主题模板、脚本、样式，共 8 个）

- `theme/layout.html`：全站外壳；`{{@head}}`、Google Fonts（IBM Plex Mono）加载、header（品牌 PROOF OF RENT + 11px 大写导航）、页脚与 `{{@body_end}}`。
- `theme/page.html`：通用内页模板（/privacy、/terms、/rental-application-form 等使用）；渲染 eyebrow/H1/lede/updated、`{{{ page.html }}}` 正文、FAQ 与 related。
- `theme/tool.html`：工具页模板，用于 `/`（首页）与 `/proof-of-rent-payment`；含首页专属的条件区块 `{{#if content.style_cards}}`「Pick a receipt style」（5 个小预览 + 链到三页）、`data-gf-tool` 工具容器（含 `data-style-default` 等 data 属性）、正文、FAQ、related。
- `theme/tool-generic.html`：通用收据工具页模板，用于 `/receipt-generator`；同样挂 `data-gf-tool="{{ tool.key }}"` 与文案/FAQ/related。
- `theme/receipt-page.html`：样式专用页模板，用于 `/printable-rent-receipt` 与 `/landlord-rent-receipt`；`data-style-default="{{ content.style_default }}"` 预设默认样式，并读取 content.label_* 作为字段标签。
- `theme/rent-receipt-templates.html`：模板总览页专用模板，用于 `/rent-receipt-template`；渲染 5 套样式预览卡 `content.style_cards`、正文、FAQ、related。
- `theme/script.js`：全站通用脚本，仅给带 `data-print` 的空白表单按钮绑定 `window.print()`。
- `theme/style.css`：**全站主题样式（老主题 style.css 就是它）**，当前是草稿里的热敏小票风格：设计令牌（台面/纸面/墨色/虚线/红色强调）、720px 居中窄栏、header/nav/footer、表单字段、按钮、正文/表格/FAQ/related、style 卡片与 5 套样式的小预览 `.mini-*`、打印隐藏规则。

### tool/（key=receipt 的在线工具，3 个文件）

- `tool/receipt.html`：工具界面 HTML：收据表单（含隐藏的原生 `#f-currency` 值源、自定义货币按钮/菜单、日期文本框/日历按钮/弹层）、Style 选择器（5 个 `data-receipt-style` 按钮）、收据预览小票（含横幅/条码/PAID 印章等装饰节点）。
- `tool/receipt.css`：**工具样式（即旧称的 tool.css）**，当前草稿热敏版；含 Style 选择器、货币自定义菜单、英文日历、5 套收据样式定义及各自 `@media print` 规则。
- `tool/receipt.js`：工具逻辑：本地存储 `por-receipt-v1`、表单渲染、打印/复制/重置、Style 切换（`STYLE_CLASSES` / `applyStyle`，读取 `root.dataset.styleDefault`）、货币自定义下拉（键盘/Esc/点击外关闭）、自定义日期输入与英文日历（MM/DD/YYYY 校验、方向键/Enter/Esc、写入隐藏 ISO 值源）。`libs` 为空，无第三方 JS 库。
- 该工具挂载在 5 个页面：`/`、`/printable-rent-receipt`、`/landlord-rent-receipt`、`/proof-of-rent-payment`、`/receipt-generator`。

### pages/（页面元数据 + 正文，9 个 .md）

每个页面一个 `.md` 文件，文件名对应网址：`/` → `_index.md`，`/printable-rent-receipt` → `printable-rent-receipt.md`，依次类推。文件格式与 my-sites-src 相同：开头是 `---` 包起来的 JSON 元数据（`path`、`title`、`description`、`kind`、`template`、`tool`、`status`、`content`、`noindex`、`id`、时间戳等全部字段），第二个 `---` 后面是该页 `body` 原文（Markdown / HTML 原样，不做转换）。

| 网址 | 文件 | kind | template | status |
| --- | --- | --- | --- | --- |
| `/` | `pages/_index.md` | `tool` | `tool.html` | `ready` |
| `/landlord-rent-receipt` | `pages/landlord-rent-receipt.md` | `tool` | `receipt-page.html` | `ready` |
| `/printable-rent-receipt` | `pages/printable-rent-receipt.md` | `tool` | `receipt-page.html` | `ready` |
| `/privacy` | `pages/privacy.md` | `legal` | `page.html` | `ready` |
| `/proof-of-rent-payment` | `pages/proof-of-rent-payment.md` | `tool` | `tool.html` | `ready` |
| `/receipt-generator` | `pages/receipt-generator.md` | `tool` | `tool-generic.html` | `ready` |
| `/rent-receipt-template` | `pages/rent-receipt-template.md` | `page` | `rent-receipt-templates.html` | `ready` |
| `/rental-application-form` | `pages/rental-application-form.md` | `page` | `page.html` | `ready` |
| `/terms` | `pages/terms.md` | `legal` | `page.html` | `ready` |

说明：/rental-application-form 不在原始交接列出的 8 页里，但引擎里该页存在且是 9 页之一，一并导出。

## 5 套收据样式在哪

- 样式规则全在 `tool/receipt.css`，按根节点 class 区分：`.rc-style-classic`（Classic）、`.rc-style-printable`（Printable）、`.rc-style-landlord`（Landlord）、`.rc-style-thermal`（Thermal）、`.rc-style-ledger`（Ledger），并各自带 `@media print` 规则；公共收据纸面规则也在同文件。
- 样式选择器按钮在 `tool/receipt.html`（`data-receipt-style="classic|printable|landlord|thermal|ledger"`）。
- 切换逻辑和默认样式在 `tool/receipt.js`（`STYLE_CLASSES` / `applyStyle`；页面通过模板的 `data-style-default` 预设默认样式：/printable-rent-receipt 为 printable，/landlord-rent-receipt 为 landlord，其余默认 classic）。
- 首页与 /rent-receipt-template 上的 5 个小预览在 `theme/style.css` 的 `.mini-receipt` 及 `.mini-classic / .mini-printable / .mini-landlord / .mini-thermal / .mini-ledger`。
- 页面自己定义的首屏样式默认值/卡片列表在这些页面的 JSON 头部 `content` 里：`pages/printable-rent-receipt.md`、`pages/landlord-rent-receipt.md`（`style_default`）、`pages/_index.md` 与 `pages/rent-receipt-template.md`（`style_cards`）。

## 改完怎么回灌（使用引擎 MCP 工具）

所有写操作仍通过 GeFeiSites 的 MCP 工具（连接器/令牌由站长本地配置，不写进本目录），按以下对应关系回灌：

1. **主题文件（theme/*.html、style.css、script.js）**：
   - 先 `theme_read`（site=`proofofrent.com`，path=`layout.html` 等）拿当前 `sha`；
   - 用 `theme_put`（site、path、content、base_sha=刚读到的 sha）整文件写回；新建主题文件时 `base_sha: "new"`。
   - 只想改几处可用 `theme_edit`（old/new 必须唯一匹配）。

2. **页面（pages/*.md）**：
   - 把文件按 `---` 拆出 JSON 元数据与 body；
   - 用 `page_upsert`（site、path、kind、tool（工具页传 "receipt"）、template、title、description、content、body、status）整页写回；只改局部文字可用 `page_edit`。不要改 `id`/`site_id`/时间戳等只读字段。

3. **工具（tool/receipt.html/css/js）**：
   - 用 `site_tool_put`（site=`proofofrent.com`，key=`receipt`，html=`receipt.html` 全文，css=`receipt.css` 全文，js=`receipt.js` 全文；libs 保持空数组/不传）；
   - 小改用 `site_tool_edit`（key="receipt"，field=`html|css|js`，edits=[{old,new}]）。

4. **回灌后的检查顺序**：`preview`（site + path，查看渲染/预览链接） → `check`（site，整站，0 error 才能发布） → **只有站长明确说发布时才** `publish`。`site.json` 只作快照，不要回灌；素材图标/分享图未包含在本次导出中。

> 提示：本次导出日期 2026-12-15，草稿中当前主题是站长否掉方向前的热敏风；按交接说明可直接覆盖旧草稿样式。

