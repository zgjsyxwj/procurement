// 02-shell-routing.js
// 路由、Hash 同步、登录、页面框架、面包屑、基础页面头和指标卡。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function inferRoleForPage(page, currentRole = state.role) {
  if (page.startsWith("business")) return "business";
  // 数据变更审批页同时给采购经理和采购员使用（Requirements 8.4, 11.4）：
  // 当前是采购员则保持 buyer 角色，否则归入 admin。
  if (page === "admin-data-change-review") return currentRole === "buyer" ? "buyer" : "admin";
  if (page.startsWith("admin")) return "admin";
  if (currentRole === "business" && ["pr-detail", "po-detail", "contract-detail"].includes(page)) return "business";
  if (["supplier-edit", "supplier-bank-edit"].includes(page)) return currentRole === "supplier" ? "supplier" : currentRole === "admin" ? "admin" : "buyer";
  const buyerPages = [
    "suppliers",
    "supplier-detail",
    "supplier-create",
    "supplier-edit",
    "supplier-bank-edit",
    "buyer-cert-upload",
    "reviews",
    "review-info-detail",
    "review-cert-detail",
    "purchase-requests",
    "pr-detail",
    "rfqs",
    "create-rfq",
    "rfq-edit",
    "rfq-detail",
    "quote-detail",
    "proxy-quote",
    "new-round",
    "bid-summary",
    "price-review",
    "price-review-quotes",
    "approval-status",
    "contracts",
    "contract-create",
    "contract-detail",
    "pos",
    "po-detail",
  ];
  if (page === "supplier-contact-edit") return currentRole === "supplier" ? "supplier" : currentRole === "admin" ? "admin" : "buyer";
  if (buyerPages.includes(page)) {
    if (currentRole === "admin") return "admin";
    return "buyer";
  }
  if (page.startsWith("supplier")) return "supplier";
  return currentRole;
}

function routeHash() {
  // 当前页若挂着列表过滤参数（来自工作台卡片跳转，Requirements 1.4 / 5.2 / 17.3），
  // 拼接 ?filter=xxx query 串到 hash，使刷新或分享链接能恢复过滤态。
  const filter = state.listFilter && state.listFilter[state.page];
  const query = filter ? `?filter=${encodeURIComponent(filter)}` : "";
  return `#/${state.role}/${state.page}${query}`;
}

function syncHash(replace = false) {
  if (typeof window === "undefined" || !window.location) return;
  const next = routeHash();
  if (window.location.hash === next) return;
  suppressHashSync = true;
  if (replace && window.history && window.history.replaceState) {
    window.history.replaceState(null, "", next);
  } else {
    window.location.hash = next;
  }
  suppressHashSync = false;
}

function applyHashRoute() {
  if (typeof window === "undefined" || !window.location) return false;
  // 先剥掉前导 #/，再拆出 path 与可选的 ?filter=xxx query
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path, queryStr] = raw.split("?");
  const parts = path.split("/").filter(Boolean);
  if (parts.length < 2 || !roleMeta[parts[0]]) return false;
  state.authed = true;
  state.role = parts[0];
  state.page = parts[1];
  state.pageHistory = [];
  // 解析 ?filter=xxx，恢复 state.listFilter[page]；
  // 无 filter 参数时清掉对应页的 filter，避免上一次跳转的过滤条件残留。
  if (queryStr) {
    const params = new URLSearchParams(queryStr);
    const filter = params.get("filter");
    if (filter) {
      state.listFilter[state.page] = filter;
    } else {
      delete state.listFilter[state.page];
    }
  } else {
    delete state.listFilter[state.page];
  }
  render();
  return true;
}

function setPage(page, options = {}) {
  if (state.authed && options.track !== false && state.page !== page) {
    state.pageHistory.push({ role: state.role, page: state.page });
    if (state.pageHistory.length > 30) state.pageHistory.shift();
  }
  state.page = page;
  state.role = inferRoleForPage(page);
  // 工作台卡片跳转传过来的 filter 参数：写入 state.listFilter[page]，
  // 列表页渲染时通过 listFilterFor(page) 读取并应用过滤。
  // 显式 clearFilter:true 才清除，否则保留先前值，避免 setPage(page) 误清空。
  if (options.filter != null) {
    state.listFilter[page] = options.filter;
  } else if (options.clearFilter) {
    delete state.listFilter[page];
  }
  render();
  if (options.hash !== false) syncHash(Boolean(options.replace));
}

function setRole(role, options = {}) {
  state.role = role;
  state.page = roleHomePage(role);
  state.reviewTab = "todo";
  state.reviewCategory = "business";
  state.pageHistory = [];
  render();
  if (options.hash !== false) syncHash(Boolean(options.replace));
}

function openModal(type) {
  state.modal = type;
  render();
}

function closeModal() {
  state.modal = null;
  render();
}

function confirmModal() {
  const titleMap = {
    notifications: "消息已查看",
    businessBudgetLine: "预算明细行已保存",
    businessPoLine: "PO明细行已保存",
    priceAdjust: "改价记录已保存",
    awardLine: "最终中标明细行已添加",
    priceReviewConfirm: "核价结果已提交采购经理审批",
    offlineQuote: "代录供应商报价已保存",
    offlineArchive: "线下签署文件已上传，合同已归档",
    mergePrBundle: "PR合集已创建",
    removeBundlePr: "已移除合集明细",
    quoteSubmitted: "报价已提交",
    quoteSubmitConfirm: "报价已提交",
    modifyPayAccount: "收款账户已更新，付款已重发",
    cancelPo: "PO 已取消",
  };
  const message = titleMap[state.modal] || "操作已确认";
  // PR 合集创建：派发到独立提交函数（创建 PRG dynamicPr + 写 dynamicPrBundleItems）
  if (state.modal === "mergePrBundle") {
    submitMergePrBundle();
    return;
  }
  // 移除合集明细：调用 removePrFromBundle，prNo 由发起按钮通过 state.bundleRemoveTarget 传入
  if (state.modal === "removeBundlePr") {
    const target = state.bundleRemoveTarget;
    state.modal = null;
    if (target) removePrFromBundle(target);
    state.bundleRemoveTarget = null;
    return;
  }
  // 修改收款账户并重发付款：调用 submitModifyPayAccount，updatePoStatus 推进。
  if (state.modal === "modifyPayAccount") {
    submitModifyPayAccount();
    return;
  }
  // 取消PO：调用 submitCancelPo，updatePoStatus 把状态置为「已取消」。
  if (state.modal === "cancelPo") {
    submitCancelPo();
    return;
  }
  if (state.modal === "priceReviewConfirm") {
    state.modal = null;
    const rfqNo = state.selectedRfq || "RFQ-202605-001";
    // R7.4：提交核价审批时持久化改价记录到 state.priceAdjustments[rfqNo]，
    // 通过 updateRfqStatus 同步写入 rfq.priceAdjustments，确保跨页面跳转时保留。
    const adjustments = state.priceAdjustments[rfqNo] || [];
    if (state.selectedRfq) {
      updateRfqStatus(state.selectedRfq, "审批中", { priceAdjustments: adjustments });
    } else {
      state.rfqStatus = "审批中";
    }
    setPage("approval-status");
    showToast(message);
    return;
  }
  if (state.modal === "priceAdjust") {
    state.modal = null;
    submitPriceAdjust();
    return;
  }
  // 核价审批驳回（R7.5）：rejectApproval 弹窗在采购经理端的核价审批页触发；
  // 确认后将 RFQ 状态置为「已驳回」并跳回核价页，使采购员可在 priceReviewPage
  // 上继续编辑「调整记录」（state.priceAdjustments[rfqNo] 持久保留）后重提。
  if (state.modal === "rejectApproval") {
    state.modal = null;
    const rfqNo = state.selectedRfq || "RFQ-202605-001";
    if (state.selectedRfq) {
      updateRfqStatus(rfqNo, "已驳回");
    } else {
      state.rfqStatus = "已驳回";
    }
    showToast(`${rfqNo} 核价审批已驳回，可在核价页继续调整`);
    return;
  }
  if (state.modal === "offlineArchive") {
    if (state.selectedContract) {
      updateContractStatus(state.selectedContract, "合同完成");
    } else {
      state.contractStatus = "合同完成";
      state.poStatus = "未生成";
      state.paymentStatus = "未付款";
    }
  }
  state.modal = null;
  showToast(message);
}

function showToast(message) {
  state.toast = message;
  render();
  if (typeof window !== "undefined") {
    window.clearTimeout(window.__procurementToastTimer);
    window.__procurementToastTimer = window.setTimeout(() => {
      state.toast = null;
      render();
    }, 2200);
  }
}

function goBack() {
  const last = state.pageHistory.pop();
  if (last) {
    state.role = last.role;
    state.page = last.page;
    render();
    syncHash(true);
    return;
  }
  setRole(state.role, { replace: true });
}

function login(role = "buyer") {
  state.authed = true;
  setRole(role);
}

function logout() {
  state.authed = false;
  state.pageHistory = [];
  if (typeof window !== "undefined" && window.history && window.location) {
    window.history.pushState(null, "", window.location.pathname);
  }
  render();
}

function isNavActive(page) {
  if (page === "admin-report-executive") return state.page.startsWith("admin-report-");
  // business-pr-create / business-pr-detail 不再作为一级菜单项（Requirements 1.1, 1.6），
  // 但仍是「我的采购申请」下的子页面，因此仍把「我的采购申请」标记为激活。
  if (page === "business-prs") return state.page === "business-prs" || state.page === "business-pr-create" || state.page === "business-pr-detail";
  return state.page === page;
}

function roleHomePage(role = state.role) {
  return role === "admin" ? "admin-dashboard" : role === "supplier" ? "supplier-company" : role === "business" ? "business-dashboard" : "buyer-dashboard";
}

function rolePortalLabel(role = state.role) {
  if (role === "admin") return "采购经理端";
  if (role === "buyer") return "采购员端";
  if (role === "business") return "业务人员端";
  return "供应商端";
}

function breadcrumbParents() {
  // 供应商端联系人已并入企业信息页 tab（Requirements 12.5）：
  // - 供应商角色：联系人编辑页的父级回到「企业信息」（contacts tab）
  // - 采购员/经理角色：保持原有「供应商详情」父级
  const supplierContactParent = state.role === "supplier" ? "supplier-company" : "supplier-detail";
  const supplierContactParentLabel = state.role === "supplier" ? "企业信息" : "供应商详情";
  const supplierEditCrumbs = state.role === "supplier" ? [["supplier-company", "企业信息"]] : [["suppliers", "供应商管理"], ["supplier-detail", "供应商详情"]];
  const reviewParent = state.role === "admin" ? "admin-approval" : "reviews";
  const rfqParent = state.role === "admin" ? "admin-rfqs" : "rfqs";
  const contractParent = state.role === "admin" ? "admin-contracts" : state.role === "business" ? "business-contracts" : "contracts";
  const poParent = state.role === "admin" ? "admin-pos" : state.role === "business" ? "business-pos" : "pos";
  const map = {
    suppliers: [],
    "supplier-detail": [["suppliers", "供应商管理"]],
    "supplier-create": [["suppliers", "供应商管理"]],
    "supplier-edit": supplierEditCrumbs,
    "supplier-bank-edit": supplierEditCrumbs,
    "buyer-cert-upload": [["suppliers", "供应商管理"], ["supplier-detail", "供应商详情"]],
    reviews: [],
    "review-info-detail": [[reviewParent, "审批中心"]],
    "review-cert-detail": [[reviewParent, "审批中心"]],
    "purchase-requests": [],
    "pr-detail": [["purchase-requests", "采购申请单"]],
    rfqs: [],
    "create-rfq": [[rfqParent, "询价单管理"]],
    "offline-sourcing": [[rfqParent, "询价单管理"]],
    "rfq-edit": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    "rfq-detail": [[rfqParent, "询价单管理"]],
    "quote-detail": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    "proxy-quote": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    "new-round": [[rfqParent, "询价单管理"], ["bid-summary", "开标汇总"]],
    "bid-summary": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    "price-review": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    "price-review-quotes": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"], ["price-review", "核价页面"]],
    "approval-status": [[rfqParent, "询价单管理"], ["rfq-detail", "询价单详情"]],
    contracts: [],
    "contract-create": [[contractParent, "合同管理"]],
    "contract-detail": [[contractParent, "合同管理"]],
    "admin-contract-detail": [["admin-contracts", "合同管理"]],
    pos: [],
    "admin-pos": [],
    "po-detail": [[poParent, "履约与付款"]],
    "business-dashboard": [],
    "business-prs": [],
    "business-pr-create": [["business-prs", "我的采购申请"]],
    "business-pr-detail": [["business-prs", "我的采购申请"]],
    "business-contracts": [],
    "business-pos": [],
    "business-po-create": [["business-pos", "我的PO"]],
    "admin-approval": [["admin-dashboard", "经理工作台"]],
    "admin-approval-detail": [["admin-approval", "审批中心"]],
    "admin-rfqs": [],
    "admin-contracts": [],
    "admin-report-spend": [["admin-report-executive", "采购分析"]],
    "admin-report-process": [["admin-report-executive", "采购分析"]],
    "admin-report-suppliers": [["admin-report-executive", "采购分析"]],
    "admin-report-risks": [["admin-report-executive", "采购分析"]],
    "admin-data-settings": [],
    "admin-buyers": [["admin-data-settings", "数据设置"]],
    "admin-data-change-review": [["admin-data-settings", "数据设置"]],
    "admin-dictionary-settings": [["admin-data-settings", "数据设置"]],
    "admin-field-settings": [["admin-data-settings", "数据设置"]],
    "admin-field-library-detail": [["admin-data-settings", "数据设置"], ["admin-field-settings", "字段设置"]],
    "admin-field-create": [["admin-data-settings", "数据设置"], ["admin-field-settings", "字段设置"], ["admin-field-library-detail", "字段库详情"]],
    "admin-field-detail": [["admin-data-settings", "数据设置"], ["admin-field-settings", "字段设置"], ["admin-field-library-detail", "字段库详情"]],
    "admin-form-settings": [["admin-data-settings", "数据设置"]],
    "admin-form-detail": [["admin-data-settings", "数据设置"], ["admin-form-settings", "表单设置"]],
    "admin-form-create": [["admin-data-settings", "数据设置"], ["admin-form-settings", "表单设置"]],
    "admin-form-config": [["admin-data-settings", "数据设置"], ["admin-form-settings", "表单设置"], ["admin-form-detail", "表单详情"]],
    "admin-form-preview": [["admin-data-settings", "数据设置"], ["admin-form-settings", "表单设置"], ["admin-form-detail", "表单详情"], ["admin-form-config", "配置表单字段"]],
    "supplier-company": [],
    "supplier-cert-upload": [["supplier-company", "企业信息"]],
    // supplier-contacts 已并入企业信息页 tab；保留路由仅做向后兼容（旧 hash 进来会落到企业信息页 contacts tab）
    "supplier-contacts": [["supplier-company", "企业信息"]],
    "supplier-contact-edit": [[supplierContactParent, supplierContactParentLabel]],
    "supplier-rfqs": [],
    "supplier-rfq-detail": [["supplier-rfqs", "我的询价单"]],
    "supplier-quote": [["supplier-rfqs", "我的询价单"], ["supplier-rfq-detail", "询价单详情"]],
    "supplier-contracts": [],
    "supplier-contract-detail": [["supplier-contracts", "合同管理"]],
    "email-detail": [["email-logs", "邮件日志"]],
  };
  return map[state.page] || [];
}

function breadcrumbHtml() {
  const portalName = rolePortalLabel();
  const items = [
    ["首页", `setRole('${state.role}')`],
    [portalName, `setRole('${state.role}')`],
    ...breadcrumbParents().map(([page, label]) => [label, `setPage('${page}')`]),
    [currentTitle(), `setPage('${state.page}')`],
  ];
  return `<nav class="breadcrumb" aria-label="面包屑导航">${items.map(([label, action], index) => `
    ${index > 0 ? `<span class="breadcrumb-sep">/</span>` : ""}
    <button class="breadcrumb-btn ${index === items.length - 1 ? "current" : ""}" onclick="${action}">${label}</button>
  `).join("")}</nav>`;
}

function appShell(content) {
  const meta = roleMeta[state.role];
  const portalName = rolePortalLabel();
  return `
    <div class="layout">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="logo">采</div>
          <div><strong>采购管理平台</strong><span>Procurement SaaS</span></div>
        </div>
        <div class="role-card">
          <div class="role-card-title">${portalName}</div>
          <div class="role-card-desc">${meta.name} · ${meta.label}${meta.company ? " · " + meta.company : ""}</div>
        </div>
        <div>
          <div class="nav-section-title">功能导航</div>
          <nav class="nav">
            ${navs[state.role]
              .map(([page, icon, label]) => `<button class="nav-btn ${isNavActive(page) ? "active" : ""}" onclick="setPage('${page}')"><span class="nav-icon">${icon}</span>${label}</button>`)
              .join("")}
          </nav>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="topbar-left">
            <button class="btn ghost back-btn" onclick="goBack()">‹ 返回</button>
            ${breadcrumbHtml()}
          </div>
          <div class="top-actions">
            <button class="btn ghost" onclick="openModal('notifications')">消息 8</button>
            <div class="user-pill">
              <div class="avatar">${meta.initial}</div>
              <div>
                <strong>${meta.name}</strong>
                <div class="hint">${meta.label}${meta.company ? " / " + meta.company : ""}</div>
              </div>
            </div>
            <button class="btn" onclick="logout()">退出到角色入口</button>
          </div>
        </header>
        <section class="content">${content}</section>
      </main>
    </div>
    ${modalHtml()}
    ${toastHtml()}
  `;
}

function currentTitle() {
  const all = Object.values(navs).flat();
  const match = all.find(([page]) => page === state.page);
  const custom = {
    "create-rfq": "创建询价单",
    "offline-sourcing": "代录报价",
    "rfq-detail": "询价单详情",
    "bid-summary": "开标汇总",
    "price-review": "核价页面",
    "price-review-quotes": "核价页面",
    "approval-status": "审批状态",
    "supplier-detail": "供应商详情",
    "supplier-create": "创建供应商",
    "supplier-edit": "编辑供应商",
    "supplier-bank-edit": "编辑银行信息",
    "buyer-cert-upload": "手动添加供应商证件",
    "review-info-detail": "信息变更审核详情",
    "review-cert-detail": "证件审核详情",
    "pr-detail": "采购申请单详情",
    "rfq-edit": "编辑询价单",
    "supplier-quote": "报价页面",
    "supplier-rfq-detail": "供应商询价单详情",
    "quote-detail": "报价详情",
    "proxy-quote": "代询价",
    "new-round": "开启新一轮",
    contracts: "合同管理",
    "contract-create": "创建合同",
    "contract-detail": "合同详情",
    pos: "履约与付款",
    "po-detail": "PO详情",
    "admin-pos": "履约与付款",
    "admin-approval-detail": "核价审批详情",
    "admin-report-executive": "采购分析",
    "admin-report-spend": "支出分析",
    "admin-report-process": "流程效率",
    "admin-report-suppliers": "供应商分析",
    "admin-report-risks": "异常与风险",
    "admin-contracts": "合同管理",
    "admin-data-settings": "数据设置",
    "admin-data-change-review": "数据变更审批",
    "admin-buyers": "采购员账号",
    "admin-contract-detail": "合同详情",
    "admin-field-settings": "字段设置",
    "admin-field-library-detail": "字段库详情",
    "admin-field-create": "创建字段",
    "admin-field-detail": "字段详情",
    "admin-form-settings": "表单设置",
    "admin-form-detail": "表单详情",
    "admin-form-create": "创建表单",
    "admin-form-config": "配置表单字段",
    "admin-form-preview": "表单预览",
    "business-dashboard": "工作台",
    "business-prs": "我的采购申请",
    "business-pr-create": "创建采购申请单",
    "business-pr-detail": "采购申请单跟踪",
    "business-contracts": "我的合同",
    "business-pos": "我的PO",
    "business-po-create": "创建PO",
    "email-detail": "邮件详情",
    "supplier-cert-upload": "上传证件",
    "supplier-contact-edit": "编辑联系人",
    "supplier-contracts": "合同管理",
    "supplier-contract-detail": "合同详情",
  };
  return custom[state.page] || (match ? match[2] : "工作台");
}

function loginPage() {
  return `
    <div class="login-shell">
      <div class="login-panel">
        <div class="brand-mark">采</div>
        <h1>采购管理平台</h1>
        <p>请选择角色入口。四个端的菜单、工作台和可操作页面互相独立。</p>
        <div class="login-roles">
          <button class="login-role-card" onclick="login('business')">
            <span class="login-role-icon">业</span>
            <strong>业务人员端</strong>
            <em>采购申请单创建、审批跟踪、合同与PO进度查看</em>
          </button>
          <button class="login-role-card" onclick="login('buyer')">
            <span class="login-role-icon">采</span>
            <strong>采购员端</strong>
            <em>供应商主数据、PR、询价、核价、合同创建</em>
          </button>
          <button class="login-role-card" onclick="login('admin')">
            <span class="login-role-icon">经</span>
            <strong>采购经理端</strong>
            <em>核价审批、全量询价查询、合同管理和基础配置</em>
          </button>
          <button class="login-role-card" onclick="login('supplier')">
            <span class="login-role-icon">供</span>
            <strong>供应商端</strong>
            <em>企业信息、证件联系人、我的询价单和报价</em>
          </button>
        </div>
        <div class="notice" style="margin-top:16px;">静态原型入口：无需真实账号密码，点击角色卡片即可进入对应独立页面。</div>
      </div>
    </div>
  `;
}

function pageHead(title, desc, actions = "") {
  return `
    <div class="page-head">
      <div><h2>${title}</h2></div>
      <div class="actions">${actions}</div>
    </div>
  `;
}

function metrics(items) {
  return `<div class="grid cols-${Math.min(items.length, 5)}">${items
    .map((x) => {
      const [label, value, desc, page] = x;
      const click = page ? ` role="button" tabindex="0" aria-label="${label}，点击查看详情" onclick="event.stopPropagation(); setPage('${page}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); event.stopPropagation(); setPage('${page}')}"` : "";
      return `<div class="metric ${page ? "clickable-card" : ""}"${click}><div class="label">${label}</div><div class="value">${value}</div>${desc ? `<div class="delta">${desc}</div>` : ""}</div>`;
    })
    .join("")}</div>`;
}
