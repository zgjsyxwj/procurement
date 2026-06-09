# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Monorepo 布局

```
procurement/
├── AGENTS.md              ← 本文件，跨包共享上下文，每次会话自动加载
├── frontend/              ← React + Ant Design 前端（尚未实现，有代码后在此建 AGENTS.md）
├── backend/               ← Node.js API（尚未实现，有代码后在此建 AGENTS.md）
└── design-docs/           ← 需求/设计文档 + HTML 原型
```

子包各自的 AGENTS.md 只在该目录下工作时加载，放包专属的技术约定和命令；跨包共用的业务模型和文档规则统一维护在本文件。

## 仓库性质

这是一个**采购管理平台**的需求/设计文档 + HTML 高保真原型仓库，不是可运行的生产代码库。仓库内没有 git、没有 `package.json`、没有构建/测试/lint 工具链。两类内容：

1. **固定维护文档**（`design-docs/01-固定更新文档/`）—— 需求、设计标准、提交计划、原型说明。**全部用中文撰写**。
2. **HTML 原型**（`design-docs/03-业务演示与原型/html-prototypes/procurement-html-prototype-flow-scenarios/`）—— 纯 vanilla JS 单页应用，用于业务评审和演示。

设计文档里描述的"目标系统"技术栈（React + Ant Design 前端、Node.js API、MySQL、阿里云 OSS、SMTP、Worklife BPM/电子签/台账集成）**尚未实现**；当前仓库只有规格说明和原型。

## 运行原型

原型是纯前端 SPA，无需构建。直接在浏览器打开：

```
design-docs/03-业务演示与原型/html-prototypes/procurement-html-prototype-flow-scenarios/index.html
```

若 `file://` 下行为异常，可起一个静态服务器：

```bash
cd design-docs/03-业务演示与原型/html-prototypes/procurement-html-prototype-flow-scenarios
python3 -m http.server 8000   # 然后访问 http://localhost:8000
```

## 原型架构（关键，修改 JS 前必读）

原型是一个**单全局 `state` 对象 + 全量重渲染**的 vanilla JS 应用，没有框架、没有模块系统（脚本通过 `<script>` 顺序加载，共享同一全局作用域）。

- **脚本加载顺序至关重要**：`index.html` 按编号顺序加载 `js/00-state-data.js` → `js/09-components-render.js`，再加载 `flow-home.js`。后面的文件依赖前面定义的全局变量和函数。新增函数要放在它被调用之前定义的文件里。
- **状态**：`js/00-state-data.js` 里的全局 `const state` 是唯一数据源（含 UI 态、表单缓存、运行时新增的 `dynamicPrs/dynamicPos/dynamicContracts`）。改状态后调用 `render()` 重渲染。
- **渲染**：`render()`（`js/09-components-render.js`）把 `appShell(renderPage())` 写进 `#app` 的 `innerHTML`。`renderPage()` 里有一张 `routes` 表把 `state.page` 映射到页面渲染函数——**新增页面必须在此注册**。
- **路由**：hash 路由 `#/{role}/{page}?filter=xxx`。`inferRoleForPage()`（`js/02-shell-routing.js`）按页面名前缀推断角色（`business*`→business，`admin*`→admin，等），`setPage()` 切页。
- **事件绑定**：页面函数返回 HTML 字符串，按钮用内联 `onclick="someFn()"`。这些函数必须挂到 `window`（见 `09` 文件末尾的 `window.xxx = xxx` 列表）才能被内联调用。
- **缓存刷新**：`index.html` 中所有脚本/样式带 `?v=...` 查询串做缓存破坏。**改动 JS 或 CSS 后必须同步 bump 这个版本串**，否则浏览器读旧缓存。
- **演示模式**：`applyPresentationMode()` 会在渲染后按标题/文本关键字隐藏"解释性"卡片（`prototype-hidden-explainer`），让演示界面更干净。新增解释性内容若要在演示时隐藏，需匹配其关键字列表。

### JS 模块职责

| 文件 | 职责 |
| --- | --- |
| `00-state-data.js` | 全局 `state`、角色菜单、字段库/表单、供应商/PR/RFQ/合同/PO 样例数据 |
| `01-domain-state.js` | 领域状态机与派生计算 |
| `02-shell-routing.js` | 路由、hash 同步、登录、页面框架、面包屑、指标卡 |
| `03-business-pr-po.js` | 业务人员端 PR/PO 页面 |
| `04-buyer-supplier.js` | 采购员端供应商/联系人/审核页面 |
| `05-pr-rfq-price-review.js` | PR→RFQ→报价→核价页面 |
| `06-admin-report-settings.js` | 采购经理报表、字段设置、表单设置 |
| `07-contract-po-payment.js` | 合同创建/审批/签署、PO、付款页面 |
| `08-supplier-portal-extra.js` | 供应商门户页面 |
| `09-components-render.js` | 通用组件、`renderPage()` 路由表、`render()`、`window.*` 导出 |
| `flow-home.js` | 按业务流程拆分的演示场景首页 |

代码里的中文注释经常引用 `Requirements §x` 和 `design §y`，对应下面的文档。

## 文档结构与维护规则

文档自身定义了严格的维护边界，修改文档时**必须遵守**：

- **`design-docs/01-固定更新文档/03-设计标准.md`** —— 页面、流程、数据模型、接口、状态、权限、技术设计的**唯一**可交付版本。所有设计变更只更新此文件，不新建按模块拆分的文档。（文件很长，~3500 行，用 Grep 定位章节而非整读。）
- **`design-docs/01-固定更新文档/01-需求文档/`** —— 需求按模块拆分（流程逻辑、供应商管理、采购申请单、询价单、合同履约付款、报表、权限）。只保留**当前**版本口径，不保留"变更补充"章节；页面级业务改动必须转写为对应模块的用户故事和验收标准。
- **`design-docs/01-固定更新文档/02-提交文档.md`** —— 交付范围、Sprint 排期、验收口径的唯一来源。
- **`design-docs/01-固定更新文档/04-原型文档.md`** —— 原型评审/演示脚本、角色菜单、状态速查、测试数据速查表。

文档中的绝对路径示例（`/Users/qing/Documents/caigou/...`）是历史作者环境，与本仓库实际位置无关。

## 核心业务模型（理解规格的前提）

- **四类角色**：业务人员（Business_User）发起 PR、合同完成后发起 PO；采购员（Buyer）做供应商/询价/核价/合同；采购经理（Admin）拥有 Buyer 全部权限 + 全量数据 + 审批/配置；供应商（Supplier）维护企业信息、参与报价。
- **主流程闭环**：业务人员发起 PR → Worklife BPM 审批并分配采购员 → 采购员从 PR 创建 RFQ → 供应商在线报价 / 采购员代录报价 → 核价改价 → 采购经理审批 → 创建合同 → BPM 合同审批 → 电子签/线下归档 → 业务人员创建 PO → BPM 审批 → 同步台账付款回传。
- **独立状态域**：PR 主状态只表达采购流程阶段；合同状态、PO 审批状态、台账同步状态、付款状态都是**独立字段**，不写入 PR 主状态。状态枚举见 `01-需求文档/01-流程逻辑说明.md` 第八部分。
- **研发冻结口径**（见 `02-提交文档.md` §7）：① Worklife BPM 承载 PR/合同/PO 三类审批，OA/RPA 仅历史归档；② 合同创建固定"先选 PR/PR合集，再选其下已完成 RFQ"，不得跳过 RFQ；③ 单一来源/定向采购/续约不通知供应商、不开放供应商端报价，由采购员代录报价；④ PO 仅 PR 原始申请人在已归档合同上发起；⑤ 供应商银行账号用独立多账号表，主表不存单一必填银行账号。
- **编号规则**：VD（供应商）、PR/RFQ/QT/CA/CT/PO/AP/CE/CO 各有前缀格式，见 `01-流程逻辑说明.md` 统一编号规则表。
- **演示测试数据**：`PR-202605-001`（品牌活动礼品）、`RFQ-202605-001`、`PRG-202605-001/002`（PR 合集）等固定样例，见 `04-原型文档.md` §3 测试数据速查表。
