// 09-components-render.js
// 图标化列表操作、表格/筛选/表单组件、弹窗、Toast、最终路由表和全局事件绑定。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function actionIconType(label) {
  if (/上移/.test(label)) return "arrow-up";
  if (/下移/.test(label)) return "arrow-down";
  if (/删除|移除/.test(label)) return "trash";
  if (/停用|取消|驳回|退回/.test(label)) return "x";
  if (/合作中|启用|通过|完成|保存/.test(label)) return "check";
  if (/邀请|邮件|发送|重发|重新发送/.test(label)) return "mail";
  if (/上传|更新|重新上传/.test(label)) return "upload";
  if (/创建|新增|添加/.test(label)) return "plus";
  if (/编辑|修改|配置|维护|改价|报价|代询价|重新报价|填写/.test(label)) return "edit";
  if (/付款|支付/.test(label)) return "wallet";
  if (/合同|归档/.test(label)) return "file";
  if (/查看|详情|跟踪|下钻|处理|原因|预览/.test(label)) return "eye";
  return "more";
}

function actionIcon(type) {
  const attrs = 'class="action-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  const icons = {
    "eye": `<svg ${attrs}><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/></svg>`,
    "edit": `<svg ${attrs}><path d="M4 20h4.5L19 9.5a2.1 2.1 0 0 0-3-3L5.5 17 4 20Z"/><path d="m14.5 8.5 3 3"/></svg>`,
    "plus": `<svg ${attrs}><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
    "trash": `<svg ${attrs}><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 14h10l1-14"/><path d="M9 7V4h6v3"/></svg>`,
    "mail": `<svg ${attrs}><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></svg>`,
    "check": `<svg ${attrs}><path d="M20 6 9 17l-5-5"/></svg>`,
    "x": `<svg ${attrs}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    "upload": `<svg ${attrs}><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/></svg>`,
    "arrow-up": `<svg ${attrs}><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>`,
    "arrow-down": `<svg ${attrs}><path d="M12 5v14"/><path d="m18 13-6 6-6-6"/></svg>`,
    "wallet": `<svg ${attrs}><path d="M4 7h15a2 2 0 0 1 2 2v9H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h13"/><path d="M16 13h3"/></svg>`,
    "file": `<svg ${attrs}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/></svg>`,
    "more": `<svg ${attrs}><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>`,
  };
  return icons[type] || icons.more;
}

function convertButtonToIcon(button, options = {}) {
  if (!button || button.classList.contains("icon-action-btn")) return;
  const labelSource = options.label || button.dataset.actionLabel || button.getAttribute("aria-label") || button.textContent || button.title || "操作";
  const label = labelSource.replace(/\s+/g, " ").trim() || "操作";
  button.dataset.actionLabel = label;
  button.setAttribute("title", label);
  button.setAttribute("aria-label", label);
  button.classList.add("icon-action-btn");
  button.innerHTML = `${actionIcon(actionIconType(label))}<span class="sr-only">${escapeHtml(label)}</span>`;
}

function applyIconActions() {
  document.querySelectorAll("table").forEach((tableNode) => {
    const headers = Array.from(tableNode.querySelectorAll("thead th")).map((th) => th.textContent.trim());
    headers.forEach((label, index) => {
      if (!["操作", "演示工具"].includes(label)) return;
      const headCell = tableNode.querySelectorAll("thead th")[index];
      headCell?.classList.add("table-action-head");
      tableNode.querySelectorAll("tbody tr").forEach((row) => {
        const cell = row.children[index];
        if (!cell) return;
        cell.classList.add("table-action-cell");
        cell.querySelectorAll("button").forEach((button) => convertButtonToIcon(button));
      });
    });
  });
}

// 演示工具栏：统一收纳所有以"模拟"开头的按钮，与真实业务按钮做视觉区分。
// 参见 design § 3.6 / requirements R22.1, R22.2。
// buttons: [{ label, onClick, disabled?, primary? }, ...]
// options: { title?: string, compact?: boolean }
function demoToolbar(buttons, options = {}) {
  if (!buttons || !buttons.length) return "";
  const title = options.title || "演示工具";
  const compact = options.compact ? " compact" : "";
  const escapedTitle = String(title).replace(/"/g, "&quot;");
  return `
    <div class="demo-toolbar${compact}" role="toolbar" aria-label="${escapedTitle}">
      <span class="demo-toolbar-label">🎬 ${title}</span>
      <div class="demo-toolbar-actions">
        ${buttons.map((b) => `
          <button
            class="btn demo${b.primary ? " primary" : ""}"
            ${b.disabled ? "disabled" : ""}
            ${b.onClick ? `onclick="${b.onClick}"` : ""}>
            ${b.label}
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function table(heads, rows) {
  return `<div class="table-wrap"><div class="table-scroll-hint">左右滑动查看更多字段</div><table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function tableWrap(heads, rows) {
  return table(heads, rows);
}

function currentFilters() {
  if (!state.filters[state.page]) state.filters[state.page] = {};
  return state.filters[state.page];
}

// 列表页读取来自工作台卡片跳转的过滤条件（Requirements 1.4 / 5.2 / 17.3）
// 与 currentFilters() 不同：这里是「跨页面的工作台跳转 filter 上下文」，
// currentFilters() 是「列表内部 filter 控件值」。两者可叠加生效。
function listFilterFor(page = state.page) {
  return (state.listFilter && state.listFilter[page]) || null;
}

function setFilter(key, value) {
  currentFilters()[key] = value;
  if (state.page === "suppliers") state.supplierListPage = 1;
  render();
}

function filterMultiValues(key) {
  const value = currentFilters()[key];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  return String(value).split("||").filter(Boolean);
}

function setMultiFilter(key, option, checked) {
  const values = new Set(filterMultiValues(key));
  if (checked) {
    values.add(option);
  } else {
    values.delete(option);
  }
  currentFilters()[key] = Array.from(values);
  if (state.page === "suppliers") state.supplierListPage = 1;
  render();
}

function resetFilters() {
  state.filters[state.page] = {};
  if (state.page === "suppliers") state.supplierListPage = 1;
  render();
}

function setPrForm(key, value) {
  state.prForm[key] = value;
  render();
}

// =====================================================================
// Contract Create Form Helpers（合同创建表单 — 受控字段 + 超预算校验）
// design § 5.2 task 3.6；Requirements 9.1, 9.2
// =====================================================================

// 受控字段写入：保持表单状态在 state.contractForm 上，render() 后输入框回填值。
function setContractForm(key, value) {
  // 数值字段做容错：金额输入空字符串 / NaN 时回退为 0，避免 banner 计算抛错。
  if (key === "amount") {
    const n = Number(String(value).replace(/[¥,\s]/g, ""));
    state.contractForm.amount = Number.isFinite(n) ? n : 0;
  } else {
    state.contractForm[key] = value;
  }
  render();
}

// 切换来源 PR 时同步带出关联 RFQ / 默认合同名 / 默认金额（取核价总额演示值）。
// 演示用映射：仅维护 PR-202605-001 / 008 / 012 三个常用 PR 的默认值；
// 未命中则保留用户自行填写值。
function selectContractCreatePr(prNo) {
  const presets = {
    "PR-202605-001": { rfqNo: "RFQ-202605-001", contractName: "品牌活动礼品采购合同", amount: 70914,  supplier: "山西德利仁、上海博夷" },
    "PR-202605-008": { rfqNo: "RFQ-202605-008", contractName: "仓储标签打印设备合同",     amount: 72000,  supplier: "南京云杉办公用品有限公司" },
    "PR-202605-012": { rfqNo: "RFQ-202605-012", contractName: "云监控订阅服务合同",         amount: 64000,  supplier: "上海博夷信息技术有限公司" },
  };
  const cf = state.contractForm;
  cf.prNo = prNo;
  const preset = presets[prNo];
  if (preset) {
    cf.rfqNo = preset.rfqNo;
    cf.contractName = preset.contractName;
    cf.amount = preset.amount;
    cf.supplier = preset.supplier;
  }
  // 切换 PR 时清空超预算说明，避免上一个 PR 的说明被当作当前 PR 的说明继续使用。
  cf.overBudgetReason = "";
  render();
}

// 取来源 PR 的预算（CNY 数值）。优先从 allPrs() 取真实记录的 amount；找不到时
// 退回 prForm.budgetLines / 0，以兼容运行时新增的 dynamic PR。
function contractSourcePrBudget(prNo) {
  if (!prNo) return 0;
  const pr = allPrs().find((p) => p[0] === prNo);
  if (!pr) return 0;
  if (Number.isFinite(pr.amount) && pr.amount > 0) return pr.amount;
  if (Array.isArray(pr.budgetLines)) {
    return pr.budgetLines.reduce((sum, l) => sum + (Number(l.total) || 0), 0);
  }
  return 0;
}

// 是否超预算 / 差额。差额 = max(amount - budget, 0)。
function contractOverBudgetInfo() {
  const cf = state.contractForm;
  const budget = contractSourcePrBudget(cf.prNo);
  const amount = Number(cf.amount) || 0;
  const diff = amount - budget;
  return {
    budget,
    amount,
    diff,
    isOver: budget > 0 && diff > 0,
    currency: cf.currency || "CNY",
  };
}

// 提交：构造合同记录调用 addDynamicContract + updateContractStatus("外部审批推送中")。
// 合同记录列结构与 contracts 数组对齐：
//   [contractNo, name, prNo, rfqNo, supplier, amount(formatted string), status, expectSign]
function submitContractCreate() {
  const cf = state.contractForm;
  const info = contractOverBudgetInfo();
  if (info.isOver && !String(cf.overBudgetReason || "").trim()) {
    showToast("请填写超预算说明后再推送审批");
    return;
  }
  // 生成合同编号（演示用：基于现有合同总数顺延，避免与静态数据冲突）。
  const seq = String(allContracts().length + 1).padStart(3, "0");
  const contractNo = `CON-202605-${seq}`;
  const amount = Number(cf.amount) || 0;
  const currency = cf.currency || "CNY";
  const formattedAmount = formatMoney(amount, currency);
  const record = [
    contractNo,
    cf.contractName || "新建合同",
    cf.prNo,
    cf.rfqNo,
    cf.supplier || "-",
    formattedAmount,
    "外部审批推送中",
    "合同处理中",
  ];
  enrichMoneyRow(record, 5);
  if (info.isOver) {
    record.overBudget = true;
    record.overBudgetReason = String(cf.overBudgetReason || "").trim();
    record.overBudgetDiff = info.diff;
  }
  addDynamicContract(record);
  state.selectedContract = contractNo;
  state.selectedPr = cf.prNo;
  // 状态推进单一入口：写入 state.contractStatusByNo + 反馈 toast。
  updateContractStatus(contractNo, "外部审批推送中");
  setPage("contract-detail");
}

function filterValue(key) {
  return currentFilters()[key] || "";
}

function textIncludes(values, query) {
  if (!query) return true;
  const normalized = String(query).trim().toLowerCase();
  if (!normalized) return true;
  return values.some((value) => String(value ?? "").toLowerCase().includes(normalized));
}

function exactMatch(value, selected) {
  return !selected || selected === "全部" || String(value) === selected;
}

function multiMatch(value, selected) {
  const selectedValues = Array.isArray(selected) ? selected.filter(Boolean) : String(selected || "").split("||").filter(Boolean);
  if (!selectedValues.length) return true;
  const values = Array.isArray(value) ? value.map(String) : [String(value ?? "")];
  return selectedValues.some((item) => values.includes(item));
}

function stripHtml(value) {
  return String(value ?? "").replace(/<[^>]*>/g, "");
}

function filters(items) {
  return `<div class="filters" style="--filter-count:${Math.min(items.length, 4)}"><div class="filter-fields">${items.map((item, i) => {
    const key = typeof item === "string" ? `f${i}` : item.key || `f${i}`;
    const value = filterValue(key);
    if (typeof item === "string") {
      return i === 0 || item.includes("/") || item.includes("名称") || item.includes("时间") || item.includes("联系人") || item.includes("部门") || item.includes("供应商") || item.includes("收件人") || item.includes("摘要") || item.includes("内容")
        ? `<input class="input" placeholder="${item}" value="${value}" oninput="setFilter('${key}', this.value)" />`
        : `<select class="select" onchange="setFilter('${key}', this.value)"><option value="">${item}</option><option ${value === "全部" ? "selected" : ""}>全部</option></select>`;
    }
    if (item.multiple) {
      const values = filterMultiValues(key);
      const selectedHtml = values.length ? values.map((option) => tag(option, "blue")).join("") : `<span class="placeholder">${item.label}</span>`;
      return `<details class="multi-select-dropdown filter-multi-select"><summary class="select multi-select-trigger"><span class="multi-select-value">${selectedHtml}</span><span class="multi-select-arrow">⌄</span></summary><div class="multi-select-menu">${item.options.map((option) => `<label class="multi-option"><input type="checkbox" ${values.includes(option) ? "checked" : ""} onchange="setMultiFilter('${key}', '${option}', this.checked)" /> <span>${option}</span></label>`).join("")}</div></details>`;
    }
    return `<select class="select" onchange="setFilter('${key}', this.value)"><option value="">${item.label}</option><option ${value === "全部" ? "selected" : ""}>全部</option>${item.options.map((option) => `<option ${value === option ? "selected" : ""}>${option}</option>`).join("")}</select>`;
  }).join("")}</div><div class="filter-actions"><button class="btn primary" onclick="render()">查询</button><button class="btn ghost reset-btn" onclick="resetFilters()">重置</button></div></div>`;
}

function summary(title, tags, meta, actions = "") {
  return `<div class="summary"><div class="summary-top"><div><h2>${title}</h2><div class="summary-meta"><span>${tags}</span><span>${meta || ""}</span></div></div><div class="actions">${actions}</div></div></div>`;
}

function infoGrid(items) {
  return `<div class="info-grid">${items.map(([k, v]) => `<div class="info-item"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("")}</div>`;
}

function detailList(items) {
  return `<dl class="detail-list">${items.map(([k, v]) => `<div class="detail-row"><dt>${k}</dt><dd>${v || "-"}</dd></div>`).join("")}</dl>`;
}

function helpTip(text) {
  return `<span class="help-tip" title="${text}">?</span>`;
}

function contractStatusHelp(status) {
  const map = {
    合同草稿: "合同申请已生成但尚未推送至 Worklife BPM。",
    外部审批推送中: "采购系统正在将合同申请推送至 Worklife BPM，等待 Worklife BPM 接收结果。",
    "Worklife BPM审批中": "Worklife BPM 已接收合同申请，正在进行外部审批，审批结果会回传采购系统。",
    "Worklife BPM审批驳回": "Worklife BPM 已驳回合同申请，请采购员根据驳回原因修改合同后重新推送审批。",
    "Worklife BPM审批通过": "Worklife BPM 已审批通过，采购系统可继续发起电子签或线下签署归档。",
    待签署: "合同审批已通过，等待选择电子签或上传线下签署归档。",
    电子签署中: "已调用电子签系统，等待采购方与供应商完成签署。",
    合同完成: "合同已签署归档，并已同步合同状态至采购申请单。",
    合同已归档: "合同已签署归档，并已同步合同状态至采购申请单。",
  };
  return map[status] || "合同状态来自采购系统、Worklife BPM 或电子签系统的流转回写。";
}

function steps(items, current) {
  return `<div class="steps">${items.map((it, i) => `<div class="step ${i + 1 < current ? "done" : i + 1 === current ? "active" : ""}"><span class="step-dot">${i + 1}</span>${it}</div>${i < items.length - 1 ? '<span class="step-line"></span>' : ""}`).join("")}</div>`;
}

function field(label, value, disabled = false) {
  return `<div class="field"><label>${label}</label><input class="input" value="${value}" ${disabled ? "disabled" : ""} /></div>`;
}


function supplierServiceSceneList(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input.filter(Boolean);
  if (Array.isArray(input.serviceScenes)) return input.serviceScenes.filter(Boolean);
  const raw = typeof input === "string" ? input : input.serviceScene;
  if (!raw) return [];
  return String(raw).split(/[、,，/]+/).map((item) => item.trim()).filter(Boolean);
}

function serviceSceneDisplay(input) {
  const scenes = supplierServiceSceneList(input);
  if (!scenes.length) return "-";
  return `<div class="scene-tags">${scenes.map((item) => tag(item, "blue")).join("")}</div>`;
}

function multiSelectField(label, options, selected = []) {
  const values = supplierServiceSceneList(selected);
  const selectedHtml = values.length ? values.map((item) => tag(item, "blue")).join("") : `<span class="placeholder">请选择${label}</span>`;
  return `<div class="field"><label>${label}</label><details class="multi-select-dropdown"><summary class="select multi-select-trigger"><span class="multi-select-value">${selectedHtml}</span><span class="multi-select-arrow">⌄</span></summary><div class="multi-select-menu">${options.map((o) => `<label class="multi-option"><input type="checkbox" ${values.includes(o) ? "checked" : ""} /> <span>${o}</span></label>`).join("")}</div></details></div>`;
}

// 报价附件上传组件外观（Requirements 13.1）：虚线框 + 提示 + 已上传文件列表。
// 原型态：不接入真实上传后端，使用 state.supplierQuoteAttachments 作为 mock。
function quoteAttachmentUpload() {
  const files = state.supplierQuoteAttachments || [];
  const fileList = files.length
    ? `<ul class="upload-files">${files
        .map(
          (name, idx) => `
        <li class="upload-file-item">
          <span class="upload-file-icon">PDF</span>
          <span class="upload-file-name">${name}</span>
          <button type="button" class="btn link danger upload-file-remove" onclick="removeQuoteAttachment(${idx})">删除</button>
        </li>`
        )
        .join("")}</ul>`
    : `<div class="upload-empty">尚未上传报价附件</div>`;
  return `
    <div class="field">
      <label>报价附件</label>
      <div class="upload-zone" onclick="addMockQuoteAttachment()" role="button" tabindex="0">
        <div class="upload-icon">⬆</div>
        <div class="upload-prompt"><strong>点击上传</strong> / 拖拽到此处</div>
        <div class="upload-hint">支持 PDF、JPG、PNG、Excel，单个文件不超过 10MB</div>
      </div>
      ${fileList}
    </div>
  `;
}

// 原型态：模拟"上传"附件——往 state.supplierQuoteAttachments 追加一个文件名。
function addMockQuoteAttachment() {
  const samples = [
    "报价补充说明_附录A.pdf",
    "运费与配送说明.xlsx",
    "样品图_LOGO定稿.png",
    "供应商资质_税务登记证.jpg",
  ];
  const existing = state.supplierQuoteAttachments || [];
  const next = samples.find((s) => !existing.includes(s)) || `报价附件_${existing.length + 1}.pdf`;
  state.supplierQuoteAttachments = [...existing, next];
  showToast(`已上传附件：${next}`);
}

function removeQuoteAttachment(idx) {
  const list = state.supplierQuoteAttachments || [];
  if (idx < 0 || idx >= list.length) return;
  const removed = list[idx];
  state.supplierQuoteAttachments = list.filter((_, i) => i !== idx);
  showToast(`已删除附件：${removed}`);
}

function selectField(label, options) {
  return `<div class="field"><label>${label}</label><select class="select">${options.map((o) => `<option>${o}</option>`).join("")}</select></div>`;
}

function controlledSelectField(label, options, value, key) {
  return `<div class="field"><label>${label}</label><select class="select" onchange="setPrForm('${key}', this.value)">${options.map((o) => `<option ${value === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>`;
}

function textareaField(label, value) {
  return `<div class="field full"><label>${label}</label><textarea class="textarea">${value}</textarea></div>`;
}

function timeline(title, desc) {
  return `<div class="timeline-item"><span class="timeline-dot"></span><div><strong>${title}</strong><span>${desc}</span></div></div>`;
}

function modalHtml() {
  if (!state.modal) return "";
  const templates = {
    notifications: ["消息提醒", "待审核 5 条、报价截止提醒 4 条、审批驳回 1 条。"],
    createSupplier: ["创建供应商", `<div class="form-grid">${field("供应商企业名称", "上海示例供应商有限公司")}${multiSelectField("服务场景", stateOptions.serviceScene, ["市场类", "商城类"])}${field("联系人姓名", "王强")}${field("联系人手机号", "13900000000")}${field("联系人邮箱", "wangqiang@example.com")}</div>`],
    inviteSent: ["邀请已发送", "供应商账号已创建，系统已发送包含登录地址、手机号和初始密码的邀请邮件；供应商状态更新为待进入。"],
    supplierSaved: ["已保存供应商", "供应商已创建成功，当前状态为创建成功。后续可在供应商详情中发送邀请、设为合作中或停用。"],
    supplierActivated: ["供应商状态已更新", "原型模拟：采购员已将供应商状态调整为合作中，系统记录操作人、操作时间、调整前后状态和备注。"],
    supplierDisabled: ["供应商已停用", "原型模拟：采购员已将供应商状态调整为已停用。该供应商不可登录、不可参与新询价，历史单据仍可查询。"],
    reviewInfo: ["信息变更审核", "供应商提交了银行账号和主力客户变更。请在真实系统中以左右对比表核对差异后通过或驳回。"],
    reviewCert: ["证件审核", "证件类型：完税证明。有效期：2025-01-01 至 2026-05-20。文件预览区域在高保真原型中可替换为 PDF 预览。"],
    reviewApproved: ["审核通过", "审核已通过，相关信息将正式生效，并通知供应商。"],
    reviewRejected: ["审核驳回", "审核已驳回，系统将通知供应商根据原因重新提交。"],
    returnQuote: ["退回报价", `<div class="field"><label>退回原因</label><textarea class="textarea">报价明细缺少交货周期说明，请补充后重新提交。</textarea></div>`],
    businessBudgetLine: ["新增预算明细", `<div class="notice">业务人员在 PR 创建时按行维护预算明细。保存后会回到 Budget 表格，用于计算 PR 预算总额。</div><div class="form-grid" style="margin-top:14px;">${field("产品/服务需求", "活动现场摄影摄像服务")}${field("采购数量", "1")}${selectField("单位", ["项", "套", "个", "天", "月"])}${field("采购单价", "12000")}${selectField("货币 Currency", ["CNY", "USD", "EUR"])}${field("总价", "12,000.00", true)}${textareaField("备注 Remark", "含摄影、短视频剪辑和活动照片精修。")}</div><div class="notice" style="margin-top:14px;">计算规则：总价 = 采购数量 × 采购单价；数量和单价必须大于 0；货币按行保存，PR 总预算按相同币种汇总展示。</div>`],
    businessPoLine: ["新增PO明细", `<div class="notice">PO 明细从合同明细带出，业务人员可按成本中心或销售订单拆分。保存后重新计算 PO 金额。</div><div class="form-grid" style="margin-top:14px;">${field("项目", "活动现场摄影摄像服务")}${field("数量", "1")}${selectField("单位", ["项", "套", "个", "天", "月"])}${field("单价", "12000")}${field("金额", "12,000.00", true)}${selectField("币种", ["CNY", "USD", "EUR"])}${field("成本中心", "MKT-2026-BRAND")}${field("销售订单号", "业务类PO时必填")}</div><div class="notice" style="margin-top:14px;">控制规则：费用类 PO 必填成本中心；业务类 PO 必填销售订单；金额合计不得超过合同可用金额。</div>`],
    buyerQuoteLine: ["报价内容明细行", `<div class="notice">该表单用于采购员在创建询价单时维护标准报价明细行。供应商报价页会默认带出这些明细行，供应商也可以新增自由报价行。</div><div class="form-grid" style="margin-top:14px;">${field("物料/服务名称", "定制帆布袋")}${field("数量", "3000")}${field("单价", "18.00")}${field("小计", "54,000.00", true)}${field("服务/交货天数", "18天")}${textareaField("备注", "带品牌 LOGO，含打样。")}</div><div class="notice" style="margin-top:14px;">计算规则：小计 = 数量 × 单价，保留 2 位小数；保存后刷新创建询价单的报价内容表。至少需要保留 1 行报价明细。</div>`],
    quoteLine: ["新增报价明细行", `<div class="notice">供应商可按采购员设置的报价内容填写，也可以补充自由报价项，例如配送费、安装费、折扣、增值服务等。</div><div class="form-grid" style="margin-top:14px;">${field("物料/服务名称", "上海市内配送费")}${field("数量", "1")}${field("单价", "0.00")}${field("小计", "0.00", true)}${field("服务/交货天数", "随货交付")}</div><div class="notice" style="margin-top:14px;">保存规则：小计由系统自动计算；报价提交前可编辑或删除明细行；报价提交后不可自行修改，除非采购员退回报价。</div>`],
    createFormField: ["新增字段", `<div class="form-grid">${field("字段编码", "certificate_license_no")}${field("字段名称", "许可证编号")}${selectField("控件类型", ["文本", "数字", "金额", "日期", "下拉选择", "附件上传", "多行文本"])}${selectField("数据类型", ["string", "number", "decimal", "date", "file", "boolean"])}${selectField("是否必填", ["是", "否"])}${field("校验规则", "最大50字，不允许重复")}${textareaField("选项/说明", "用于食品经营许可证、医疗机构执业许可证等证件类型的扩展字段。")}</div>`],
    createFormTemplate: ["创建表单", `<div class="form-grid">${field("表单名称", "供应商证件上传表单")}${selectField("业务对象", ["采购申请单 PurchaseRequest", "供应商信息 Supplier", "供应商证件 Certificate", "联系人 Contact"])}${textareaField("表单说明", "创建表单后同步生成该表单独立字段库，用于配置分组、排序、必填、显示条件和校验规则。")}</div>`],
    certTypeFieldConfig: ["配置证件类型字段", `<div class="notice">证件类型可绑定基础字段和扩展字段。供应商选择证件类型后，上传表单会动态显示对应字段。</div><div style="height:14px"></div>${table(["字段", "控件类型", "是否必填", "显示条件"], [["证件类型", "下拉选择", tag("必填", "red"), "全部证件"], ["证件文件", "附件上传", tag("必填", "red"), "全部证件"], ["有效期开始", "日期", tag("必填", "red"), "全部证件"], ["有效期截止", "日期", tag("必填", "red"), "全部证件"], ["许可证编号", "文本", tag("必填", "red"), "食品经营许可证"], ["经营项目", "多选", tag("必填", "red"), "食品经营许可证"]])}`],
    offlineQuote: ["代录供应商报价", `<div class="notice">单一来源、定向采购、续约不通知供应商，由采购员代录报价，并必须上传供应商报价附件。</div><div class="form-grid" style="margin-top:14px;">${field("供应商名称", "上海博夷信息技术有限公司")}${field("联系人", "沈家伟")}${field("电话/邮箱", "13321832330 / jerry.shen@iboye.com")}${field("物料/服务", "云监控订阅服务")}${field("数量", "12")}${field("单位", "月")}${field("未税单价", "5030")}${field("税率", "6%")}${field("报价附件", "上海博夷_报价邮件.pdf")}${textareaField("备注", "附件为供应商报价凭证，保存后进入统一核价流程。")}</div>`],
    mergePrBundle: ["创建PR合集", mergePrBundleModalBody()],
    removeBundlePr: ["移除合集明细", removeBundlePrModalBody()],
    priceAdjust: ["新增改价", priceAdjustModalBody()],
    awardLine: ["添加最终中标明细", `<div class="notice">添加行用于补充进入审批、合同和 PO 的最终中标明细。新增行必须绑定当前最终中标供应商，并记录来源和原因。</div><div class="form-grid" style="margin-top:14px;">${selectField("最终中标供应商", ["山西德利仁信息技术服务有限公司", "上海博夷信息技术有限公司", "上海乐尔芙农业科技有限公司"])}${field("物料/服务名称", "补充包装打样服务")}${field("数量", "1")}${field("单位", "项")}${field("单价", "1200")}${field("小计", "1200", true)}${field("税率", "6%")}${field("含税小计", "1272", true)}${field("服务/交货天数", "5")}${selectField("来源", ["供应商报价附件", "采购员补充归集", "采购经理审批调整"])}${textareaField("添加原因", "报价附件中包含该服务项，需补充进入最终中标明细。")}</div>`],
    priceReviewConfirm: ["提交核价审批确认", `<div class="notice">请确认本次提交给采购经理审批的核价结果。该弹窗只做提交确认，不展示审批摘要预览或审批前检查模块。</div><div class="form-grid" style="margin-top:14px;">${field("RFQ编号", "RFQ-202605-001", true)}${field("核价含税总额", "70,914.00", true)}${field("最终中标供应商", "山西德利仁信息技术服务有限公司", true)}${field("最终成交价说明", "整单中标；最终中标明细包含定制帆布袋和礼盒包装服务两行", true)}${field("审批人", "采购经理 周敏", true)}${textareaField("提交说明", "报价明细、最终成交价和附件已确认，提交采购经理审批。")}</div>`],
    proxyQuote: ["代询价", "进入代询价页面：采购员代供应商填写报价，并必须上传供应商报价附件。"],
    newRound: ["开启新一轮报价", `<div class="form-grid">${field("新报价开始时间", "2026-05-14 09:00")}${field("新报价结束时间", "2026-05-16 18:00")}${field("新开标时间", "2026-05-17 10:00")}</div>`],
    rejectApproval: ["审批驳回", `<div class="field"><label>驳回原因</label><textarea class="textarea">请补充供应商选择理由和拆分中标依据。</textarea></div>`],
    approved: ["审批通过", "RFQ 核价审批已通过。采购员将在采购员端「合同管理」列表顶部点击「创建合同」，选择该 RFQ 后生成合同申请。"],
    oaPending: ["Worklife BPM审批进度", "Worklife BPM 合同审批已发起，审批单号 BPM-CON-202605-001。原型中可点击“模拟Worklife BPM审批通过”进入下一步。"],
    esignPending: ["电子签进度", "电子签署流程已发起，等待采购方和供应商完成签署。原型中可点击“模拟签署完成并同步PR”。"],
    offlineArchive: ["线下签署文档上传归档", `<div class="notice">Worklife BPM审批通过后，如选择线下签署，采购员需要上传双方签署完成的合同文件并录入线下合同编号。确认后合同状态变为「合同完成」，并回写 PR 合同状态。</div><div class="form-grid" style="margin-top:14px;">${field("线下合同编号", "OFF-CON-202605-013")}${field("签署完成日期", "2026-05-18")}${field("采购方签署人", "张伟")}${field("供应商签署人", "沈家伟")}${field("归档文件", "品牌活动礼品采购合同_双方盖章版.pdf")}${selectField("文件校验", ["已核对双方盖章签字", "待补充签署页"])}${textareaField("归档备注", "合同已完成线下签署，扫描件上传归档，原件由采购部留存。")}</div>`],
    quoteSubmitted: ["报价已提交", "你的报价已提交成功。MVP 规则下报价截止前也不可自行修改；如采购员驳回报价，可重新提交。"],
    quoteSubmitConfirm: ["确认提交报价", `<div class="notice">请确认以下报价信息将一并提交至采购员审核。提交后报价不可自行修改，如需调整需等采购员驳回。</div><div class="form-grid" style="margin-top:14px;">${field("RFQ编号", "RFQ-202605-001", true)}${field("供应商名称", "上海博夷信息技术有限公司", true)}${field("合计未税", formatMoney(67500, "CNY"), true)}${field("合计含税（6%）", formatMoney(71550, "CNY"), true)}</div><div style="margin-top:14px;"><strong>已上传附件</strong>${(state.supplierQuoteAttachments && state.supplierQuoteAttachments.length) ? `<ul class="upload-files" style="margin-top:8px;">${state.supplierQuoteAttachments.map((n) => `<li class="upload-file-item"><span class="upload-file-icon">PDF</span><span class="upload-file-name">${n}</span></li>`).join("")}</ul>` : `<div class="notice" style="margin-top:8px;color:var(--red);">尚未上传任何报价附件，建议先上传后再提交。</div>`}</div>`],
    modifyPayAccount: ["修改收款账户并重发付款", `<div class="notice">付款失败常见于供应商收款账户信息变更或银行冻结。请填写最新收款账户信息，确认后系统将重新发起付款，付款状态切回「待付款」。</div><div class="form-grid" style="margin-top:14px;">${field("收款人户名", "上海博夷信息技术有限公司")}${field("开户银行", "招商银行上海分行")}${field("开户支行", "招商银行上海分行营业部")}${field("银行账号", "121919443310602")}</div><div class="notice" style="margin-top:14px;">确认后系统记录账户变更人、变更时间，并向 PO 付款记录追加一条「修改账户重发」记录。</div>`],
    cancelPo: ["取消PO", `<div class="notice">取消后该 PO 状态置为「已取消」，并从合同已用金额累计中剔除（合同可用金额相应释放）。该操作不可逆，请谨慎确认。</div><div class="field full" style="margin-top:14px;"><label>取消原因</label><textarea class="textarea" placeholder="请填写取消原因（必填），例如：供应商无法履约、付款失败后业务暂缓等。">付款多次失败，业务暂缓采购该项物料。</textarea></div>`],
  };
  const [title, body] = templates[state.modal];
  const conciseText = typeof body === "string" && !body.startsWith("<")
    ? body
        .replace(/^原型模拟：/, "")
        .replace(/在真实系统中/g, "")
        .replace(/高保真原型中/g, "")
        .replace(/后续可/g, "可")
        .split("。")
        .filter(Boolean)
        .slice(0, 1)
        .join("。") + "。"
    : body;
  return `
    <div class="modal-backdrop" onclick="closeModal()">
      <div class="modal" onclick="event.stopPropagation()">
        <h3>${title}</h3>
        ${String(conciseText).startsWith("<") ? conciseText : `<p>${conciseText}</p>`}
        <div class="actions" style="justify-content:flex-end;margin-top:16px;">
          <button class="btn" onclick="closeModal()">取消</button>
          <button class="btn primary" onclick="confirmModal()">确认</button>
        </div>
      </div>
    </div>
  `;
}

function toastHtml() {
  if (!state.toast) return "";
  return `<div class="toast" role="status">${state.toast}</div>`;
}

function renderPage() {
  const routes = {
    "buyer-dashboard": buyerDashboard,
    suppliers: suppliersPage,
    "supplier-detail": supplierDetail,
    "supplier-create": supplierCreatePage,
    "supplier-edit": supplierEditPage,
    "supplier-bank-edit": supplierBankEditPage,
    "buyer-cert-upload": buyerCertUploadPage,
    reviews: reviewsPage,
    "review-info-detail": reviewInfoDetailPage,
    "review-cert-detail": reviewCertDetailPage,
    "purchase-requests": purchaseRequestsPage,
    "pr-detail": prDetailPage,
    rfqs: rfqsPage,
    "create-rfq": createRfqPage,
    "offline-sourcing": offlineSourcingPage,
    "rfq-edit": rfqEditPage,
    "rfq-detail": rfqDetailPage,
    "quote-detail": quoteDetailPage,
    "proxy-quote": proxyQuotePage,
    "new-round": newRoundPage,
    "bid-summary": bidSummaryPage,
    "price-review": priceReviewPage,
    "price-review-quotes": priceReviewQuotesPage,
    "approval-status": approvalStatusPage,
    contracts: contractsPage,
    "contract-create": contractCreatePage,
    "contract-detail": contractDetailPage,
    pos: poListPage,
    "po-detail": poDetailPage,
    "admin-contract-detail": contractDetailPage,
    "admin-dashboard": adminDashboard,
    "admin-approval": reviewsPage,
    "admin-approval-detail": () => adminApprovalPage(false),
    "admin-data-settings": adminDataSettingsPage,
    "admin-data-change-review": adminDataChangeReviewPage,
    "admin-buyers": () => adminListPage("采购员账号管理"),
    "admin-field-settings": fieldSettingsPage,
    "admin-field-library-detail": fieldLibraryDetailPage,
    "admin-field-create": fieldCreatePage,
    "admin-field-detail": fieldDetailPage,
    "admin-form-settings": formSettingsPage,
    "admin-form-detail": formDetailPage,
    "admin-form-create": formCreatePage,
    "admin-form-config": formConfigPage,
    "admin-form-preview": formPreviewPage,
    "admin-rfqs": adminRfqQueryPage,
    "admin-contracts": adminContractsPage,
    "admin-pos": poListPage,
    "admin-report-executive": adminReportExecutivePage,
    "admin-report-spend": adminReportSpendPage,
    "admin-report-process": adminReportProcessPage,
    "admin-report-suppliers": adminReportSuppliersPage,
    "admin-report-risks": adminReportRisksPage,
    "business-prs": businessPrsPage,
    "business-dashboard": businessDashboardPage,
    "business-pr-create": businessPrCreatePage,
    "business-pr-detail": businessPrDetailPage,
    "business-contracts": businessContractsPage,
    "business-pos": businessPosPage,
    "business-po-create": businessPoCreatePage,
    "supplier-dashboard": supplierCompanyPage,
    "supplier-company": supplierCompanyPage,
    "supplier-certs": () => { state.supplierTab = "certs"; return supplierCompanyPage(); },
    // supplier-contacts 已并入企业信息页 tab（Requirements 12.5）。
    // 保留路由以兼容旧 hash：渲染企业信息页并切到「联系人」tab。
    "supplier-contacts": () => { state.supplierTab = "contacts"; return supplierCompanyPage(); },
    "supplier-rfqs": () => supplierSimpleList("supplier-rfqs"),
    "supplier-rfq-detail": supplierRfqDetailPage,
    "supplier-quote": supplierQuotePage,
    "supplier-contracts": supplierContractsPage,
    "supplier-contract-detail": supplierContractDetailPage,
    "supplier-cert-upload": supplierCertUploadPage,
    "supplier-contact-edit": supplierContactEditPage,
    "email-logs": emailLogsPage,
    "email-detail": emailDetailPage,
  };
  return (routes[state.page] || buyerDashboard)();
}


function applyPresentationMode() {
  document.body.classList.add("ant-pro-prototype");
  const explanatoryTitles = [
    "保存后流转",
    "创建后流程",
    "创建后系统动作",
    "保存说明",
    "字段覆盖规则",
    "业务闭环",
    "审批流转",
    "合同流程",
    "操作结果",
    "后续动作",
    "规则说明",
    "校验结果",
    "变更影响",
    "保存后系统动作",
    "主流程速览",
    "外部流程状态",
    "流程跟踪",
    "台账状态说明",
    "状态回写规则",
    "系统同步",
    "页面说明",
    "操作说明",
    "演示工具",
    "审批前检查",
    "系统规则",
    "控制规则",
    "计算规则",
    "辅助说明",
    "推荐演示",
  ];
  const explanatoryText = ["演示数据", "后续", "操作结果", "仅用于说明", "规则说明", "状态说明", "开发", "原型模拟", "控制规则", "计算规则"];
  const hideNode = (node) => node?.classList?.add("prototype-hidden-explainer");
  document.querySelectorAll(".card").forEach((card) => {
    const title = card.querySelector(".card-title h3, h3")?.textContent?.trim() || "";
    if (explanatoryTitles.some((keyword) => title.includes(keyword))) hideNode(card);
  });
  document.querySelectorAll(".notice, .progress-line-card, .flow-steps, .timeline, .table-scroll-hint").forEach(hideNode);
  document.querySelectorAll("tr").forEach((row) => {
    const firstCellText = row.querySelector("td, th")?.textContent?.trim() || "";
    const rowText = row.textContent || "";
    if (["后续动作", "查看规则", "操作说明", "规则说明", "状态说明"].some((keyword) => firstCellText.includes(keyword)) || rowText.includes("演示流：")) {
      hideNode(row);
    }
  });
  document.querySelectorAll(".summary-meta span, .hint, .delta, .page-head p, .demo-toolbar-label, .paragraph").forEach((node) => {
    const text = node.textContent || "";
    if (node.matches(".page-head p, .demo-toolbar-label") || explanatoryText.some((keyword) => text.includes(keyword))) {
      hideNode(node);
    }
  });
  document.querySelectorAll("table").forEach((tableNode) => {
    const headers = Array.from(tableNode.querySelectorAll("thead th"));
    headers.forEach((th, index) => {
      const label = th.textContent.trim();
      if (label === "操作说明" || label === "查看规则") {
        hideNode(th);
        tableNode.querySelectorAll("tbody tr").forEach((row) => hideNode(row.children[index]));
      }
    });
  });
  document.querySelectorAll(".grid, .split, .price-review-layout, .price-review-support, .field-grid, .dashboard-grid, .report-grid").forEach((container) => {
    const visibleChildren = Array.from(container.children).filter((child) => {
      return !child.classList.contains("prototype-hidden-explainer") && child.textContent.trim();
    });
    container.classList.toggle("layout-single-fill", visibleChildren.length === 1);
    container.classList.toggle("layout-dense-fill", visibleChildren.length > 0);
  });
  document.querySelectorAll(".card").forEach((card) => {
    if (card.classList.contains("prototype-hidden-explainer")) return;
    const visibleText = Array.from(card.childNodes).map((node) => {
      if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains("prototype-hidden-explainer")) return "";
      return node.textContent || "";
    }).join("").trim();
    if (!visibleText) hideNode(card);
  });
}

function render() {
  document.getElementById("app").innerHTML = state.authed ? appShell(renderPage()) : loginPage();
  applyPresentationMode();
  applyIconActions();
}

window.setPage = setPage;
window.setRole = setRole;
window.openModal = openModal;
window.closeModal = closeModal;
window.confirmModal = confirmModal;
window.goBack = goBack;
window.login = login;
window.logout = logout;
window.selectPr = selectPr;
window.selectRfq = selectRfq;
window.selectContract = selectContract;
window.selectPo = selectPo;
window.selectSupplier = selectSupplier;
window.setSupplierListPage = setSupplierListPage;
window.setContractStatus = setContractStatus;
window.updatePrStatus = updatePrStatus;
window.updateContractStatus = updateContractStatus;
window.updatePoStatus = updatePoStatus;
window.updateRfqStatus = updateRfqStatus;
// task 3.4: 核价页联动 / 改价记录持久化
window.chooseWinnerSupplier = chooseWinnerSupplier;
window.togglePriceCompare = togglePriceCompare;
window.openPriceAdjustModal = openPriceAdjustModal;
window.setPriceAdjustField = setPriceAdjustField;
window.submitPriceAdjust = submitPriceAdjust;
// task 3.7: 合同详情页签署方式下拉 / BPM 驳回分支
window.onSignMethodChoose = onSignMethodChoose;
window.simulateContractBpmReject = simulateContractBpmReject;
window.editContractForRepush = editContractForRepush;
// task 3.8: RFQ 流标分支与已退回供应商状态
window.simulateRfqAllNoQuote = simulateRfqAllNoQuote;
window.startNewRoundForRfq = startNewRoundForRfq;
window.closeRfqAndReturnPr = closeRfqAndReturnPr;
window.selectFieldLibrary = selectFieldLibrary;
window.selectFormTemplate = selectFormTemplate;
window.setFilter = setFilter;
window.resetFilters = resetFilters;
window.listFilterFor = listFilterFor;
window.state = state;

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("hashchange", () => {
    if (!suppressHashSync) applyHashRoute();
  });
}

if (!applyHashRoute()) render();
