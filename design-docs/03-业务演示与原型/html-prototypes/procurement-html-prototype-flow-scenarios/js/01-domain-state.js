// 01-domain-state.js
// 统一业务数据读写、金额/状态计算、PR合集、动态单据和状态流转。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function allPrs() {
  return [...state.dynamicPrs, ...prs];
}
function allPos() {
  return [...state.dynamicPos, ...poRows];
}
function allContracts() {
  return [...state.dynamicContracts, ...contracts];
}

function markDynamic(record) {
  if (!record) return record;
  // 已挂过标记则跳过（避免对冻结对象重复 defineProperty 抛错）
  if (record.__dynamic === true) return record;
  try {
    Object.defineProperty(record, "__dynamic", {
      value: true,
      enumerable: false,
      writable: false,
      configurable: false,
    });
  } catch (_) {
    // 退化路径：无法 defineProperty 时直接赋值（仍可被读取，仅无法保证非枚举）
    record.__dynamic = true;
  }
  return record;
}

function addDynamicPr(record) {
  if (!record) return;
  markDynamic(record);
  state.dynamicPrs.unshift(record);
  if (typeof render === "function") render();
}

// 生成下一个 PR 编号（格式 PR-YYYYMM-NNN，序号取当前年月已有 PR 的最大序号 + 1）。
// 业务人员在 businessPrCreatePage 提交草稿/审批时调用（design § 3.3；Requirements 2.2, 16.4）。
// 注：原型演示数据锚定在 2026-05，所以默认 yyyymm 取 "202605"，新建 PR 将顺延 PR-202605-031...，
// 与静态 prs 中 PR-202605-026 ~ 030 保持连续，避免演示中出现跨月的混乱。
function nextPrNo(yyyymm = "202605") {
  const prefix = `PR-${yyyymm}-`;
  let maxSeq = 0;
  allPrs().forEach((p) => {
    if (!p || typeof p[0] !== "string") return;
    if (!p[0].startsWith(prefix)) return;
    const seq = Number(p[0].slice(prefix.length));
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  });
  // 演示数据已用到 PR-202605-030，所以序号会从 031 起始。
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

// 构造业务人员端 PR 记录，列结构与 prs 静态数组对齐：
// [prNo, dept, summary, qty, budget(string formatted), requester, expectFinish, status, assignedBuyer]
// 同时在记录上挂 budgetLines（多币种），后续合同 / 列表均可读。
function buildBusinessPrRecord(status) {
  const pf = state.prForm;
  const lines = Array.isArray(pf.budgetLines) ? pf.budgetLines : [];
  const aggregated = aggregateBudgetByCurrency(lines);
  // 主币种取明细第一条 currency；列表展示走 main currency formatted 字符串
  const mainCurrency = (lines[0] && lines[0].currency) || "CNY";
  const mainTotal = aggregated.find((a) => a.currency === mainCurrency);
  const totalQty = lines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const budgetStr = mainTotal ? mainTotal.formatted : formatMoney(0, mainCurrency);
  const prNo = nextPrNo();
  const record = [
    prNo,
    roleMeta.business.department,
    pf.subject || "新建采购申请",
    totalQty ? String(totalQty) : "1",
    budgetStr,
    roleMeta.business.name,
    pf.expectFinish || "",
    status,
    "未创建",
  ];
  // 同步附加属性（金额数值化 + 多币种明细）
  enrichMoneyRow(record, 4);
  record.budgetLines = lines.map((l) => ({
    ...l,
    total: Number(l.total != null ? l.total : (Number(l.qty) || 0) * (Number(l.unitPrice) || 0)),
  }));
  return record;
}

// 保存草稿：状态 = 草稿，toast 文案带 PR 编号；返回业务人员 PR 列表。
// R2.5：当 prForm.editingPrNo 已设置（驳回 PR 修改流程）时，把改动同步回原 PR
// 并将状态置为「草稿」（演示态：业务人员可以暂存修改），不再新建一条记录。
function submitBusinessPrDraft() {
  const editingPrNo = state.prForm && state.prForm.editingPrNo;
  if (editingPrNo) {
    syncPrFormBackToRecord(editingPrNo);
    state.prForm.editingPrNo = "";
    updatePrStatus(editingPrNo, "草稿");
    setPage("business-prs");
    return;
  }
  const record = buildBusinessPrRecord("草稿");
  addDynamicPr(record);
  showToast(`${record[0]} 已保存为草稿`);
  setPage("business-prs");
}

// 提交审批：状态 = 审批中，toast 文案带 PR 编号；返回业务人员 PR 列表。
// R2.5：editingPrNo 已设置（来自 editPrAndResubmit 入口）时，把改动同步回原 PR
// 并调用 updatePrStatus(prNo, "审批中")，不再新建一条记录；驳回原因 / 时间清空。
function submitBusinessPrApproval() {
  const editingPrNo = state.prForm && state.prForm.editingPrNo;
  if (editingPrNo) {
    syncPrFormBackToRecord(editingPrNo);
    state.prForm.editingPrNo = "";
    updatePrStatus(editingPrNo, "审批中");
    setPage("business-prs");
    return;
  }
  const record = buildBusinessPrRecord("审批中");
  addDynamicPr(record);
  showToast(`${record[0]} 已提交审批`);
  setPage("business-prs");
}

// 把 state.prForm 当前编辑值写回指定 PR 记录（subject / expectFinish / budgetLines /
// 主币种预算字符串），并清空原驳回原因 / 驳回时间。仅用于「修改并重新提交」流程。
function syncPrFormBackToRecord(prNo) {
  const pr = allPrs().find((p) => p[0] === prNo);
  if (!pr) return;
  const pf = state.prForm || {};
  if (pf.subject) pr[2] = pf.subject;
  if (pf.expectFinish) pr[6] = pf.expectFinish;
  if (Array.isArray(pf.budgetLines) && pf.budgetLines.length) {
    pr.budgetLines = pf.budgetLines.map((l) => ({
      ...l,
      total: Number(l.total != null ? l.total : (Number(l.qty) || 0) * (Number(l.unitPrice) || 0)),
    }));
    const aggregated = aggregateBudgetByCurrency(pr.budgetLines);
    const mainCurrency = pr.budgetLines[0].currency || "CNY";
    const mainTotal = aggregated.find((a) => a.currency === mainCurrency);
    if (mainTotal) {
      pr[4] = mainTotal.formatted;
      enrichMoneyRow(pr, 4);
    }
    const totalQty = pr.budgetLines.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
    if (totalQty) pr[3] = String(totalQty);
  }
  // 清空驳回元数据，避免在新一轮审批中误展示
  pr.rejectReason = "";
  pr.rejectAt = "";
}

// R2.5：业务人员对「审批驳回」PR 点击「修改并重新提交」入口。
// - 校验 pr[7] === "审批驳回"；非驳回时 showToast 提示并阻止跳转
// - 通过后回填 state.prForm（subject / expectFinish / budgetLines）+ editingPrNo
// - 跳转 business-pr-create 页；提交后由 submitBusinessPrApproval / Draft 检测
//   editingPrNo 走更新分支而非新建分支
// _Requirements: 2.4, 2.5, 2.6_
function editPrAndResubmit(prNo) {
  const pr = allPrs().find((p) => p[0] === prNo);
  if (!pr) {
    showToast(`PR ${prNo} 不存在`);
    return;
  }
  if (pr[7] !== "审批驳回") {
    showToast("仅审批驳回 PR 可以修改并重新提交");
    return;
  }
  state.prForm = state.prForm || {};
  state.prForm.editingPrNo = prNo;
  state.prForm.subject = pr[2] || state.prForm.subject;
  state.prForm.expectFinish = pr[6] || state.prForm.expectFinish;
  if (Array.isArray(pr.budgetLines) && pr.budgetLines.length) {
    state.prForm.budgetLines = pr.budgetLines.map((l) => ({ ...l }));
  }
  state.selectedPr = prNo;
  showToast(`正在编辑 ${prNo}，提交后将重新进入审批中`);
  setPage("business-pr-create");
}

// 「创建采购申请单」入口包装：清空 editingPrNo，避免上一次未完成的修改驳回流程
// 误把新建 PR 误识别为修改重提（R2.5 backward-compat）。
function startNewPr() {
  if (state.prForm) state.prForm.editingPrNo = "";
  setPage("business-pr-create");
}

function addDynamicPo(record) {
  if (!record) return;
  markDynamic(record);
  state.dynamicPos.unshift(record);
  if (typeof render === "function") render();
}

// =====================================================================
// PO 付款失败二次处理 + 付款记录辅助函数（Requirements 20.1-20.4，design § 6.4）
// =====================================================================

// 付款记录的 action 字段中文映射（用于详情页付款记录表展示）。
function paymentActionLabel(action) {
  const map = {
    submit: "提交付款",
    sync: "同步台账",
    "sync-failed": "同步失败",
    return: "付款回传",
    paying: "付款中",
    complete: "付款完成",
    fail: "付款失败",
    retry: "修改账户重发",
    cancel: "取消PO",
  };
  return map[action] || action || "更新";
}

// ISO 时间戳格式化为 YYYY-MM-DD HH:mm（演示用展示，浏览器本地时区）。
function formatRecordTs(ts) {
  if (!ts) return "-";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return ts;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 打开「修改收款账户并重发付款」modal：清空表单并记录目标 PO 编号。
function openPayAccountModal(poNo) {
  state.payActionTarget = poNo || "";
  state.payAccountForm = {
    bankName: "",
    accountName: "",
    accountNo: "",
    branchName: "",
  };
  openModal("modifyPayAccount");
}

// 打开「取消PO」modal：清空原因并记录目标 PO 编号。
function openCancelPoModal(poNo) {
  state.payActionTarget = poNo || "";
  state.cancelPoForm = { reason: "" };
  openModal("cancelPo");
}

// 提交「修改收款账户并重发付款」：从弹窗 input 读取最新值，
// 调用 updatePoStatus 把付款状态切回「待付款」并追加一条 retry 付款记录。
function submitModifyPayAccount() {
  const poNo = state.payActionTarget;
  if (!poNo) {
    state.modal = null;
    render();
    return;
  }
  // 从 modal DOM 读取当前输入值（演示态，无真实校验）。
  const doc = typeof document !== "undefined" ? document : null;
  const readInput = (idx) => {
    if (!doc) return "";
    const inputs = doc.querySelectorAll(".modal .form-grid input.input");
    return inputs[idx] ? String(inputs[idx].value || "").trim() : "";
  };
  const accountName = readInput(0) || "新账户名";
  const bankName = readInput(1) || "新银行";
  const branchName = readInput(2) || "";
  const accountNo = readInput(3) || "******";
  state.payAccountForm = { accountName, bankName, branchName, accountNo };
  const po = allPos().find((p) => p[0] === poNo);
  const message = `已更新收款账户为「${bankName} / ${accountName} / ${accountNo.replace(/(\d{4})\d+(\d{4})/, "$1******$2")}」并重发付款`;
  state.modal = null;
  state.payActionTarget = "";
  // 状态回到原 PO 状态字段值；付款状态强制切回「待付款」。
  updatePoStatus(poNo, po ? po[6] : null, {
    paymentStatus: "待付款",
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "retry",
      amount: 0,
      message,
    },
  });
}

// 提交「取消PO」：从弹窗 textarea 读取取消原因，调用 updatePoStatus 把 PO 状态置为「已取消」。
function submitCancelPo() {
  const poNo = state.payActionTarget;
  if (!poNo) {
    state.modal = null;
    render();
    return;
  }
  const doc = typeof document !== "undefined" ? document : null;
  let reason = "";
  if (doc) {
    const ta = doc.querySelector(".modal .field textarea.textarea");
    reason = ta ? String(ta.value || "").trim() : "";
  }
  if (!reason) reason = "业务人员取消该 PO";
  state.cancelPoForm = { reason };
  state.modal = null;
  state.payActionTarget = "";
  updatePoStatus(poNo, "已取消", {
    cancelReason: reason,
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "cancel",
      amount: 0,
      message: `PO 已取消：${reason}`,
    },
  });
}

// =====================================================================
// PO Demo Toolbar 模拟动作（Requirements 22.1-22.2 + 20.x）
// 这些函数都是纯演示用，从 demoToolbar 中调用。每个函数都通过 updatePoStatus 推进。
// =====================================================================

// 模拟 PO 审批通过 + 同步台账：审批通过 → 已同步 → 待付款。
function simulatePoApprovedAndSynced(poNo) {
  if (!poNo) return;
  // 兼容动态主演示流（PR-202605-001 链上的 PO-202605-010）：同步 state 标志。
  if (poNo === "PO-202605-010") {
    state.poApprovalStatus = "审批通过";
    state.poStatus = "已同步";
    state.paymentStatus = "待付款";
  }
  updatePoStatus(poNo, "已同步", {
    paymentStatus: "待付款",
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "sync",
      message: "PO 审批通过并同步台账，等待付款",
    },
  });
}

// 模拟同步失败：PO 状态置为「同步失败」，付款状态保持。
function simulatePoSyncFailed(poNo) {
  if (!poNo) return;
  if (poNo === "PO-202605-010") state.poStatus = "同步失败";
  updatePoStatus(poNo, "同步失败", {
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "sync-failed",
      message: "台账同步失败，请联系系统管理员检查供应商主数据",
    },
  });
}

// 模拟付款回传：付款状态切到「付款中」，记录一条回传消息（不切到「付款完成」，
// 完成动作由「模拟付款完成回传」按钮触发）。
function simulatePoPaymentReturn(poNo) {
  if (!poNo) return;
  if (poNo === "PO-202605-010") state.paymentStatus = "付款中";
  const po = allPos().find((p) => p[0] === poNo);
  updatePoStatus(poNo, po ? po[6] : null, {
    paymentStatus: "付款中",
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "return",
      message: "财务系统已受理付款，处于付款中",
    },
  });
}

// 模拟付款失败：付款状态切到「付款失败」并追加一条失败记录，
// 详情页随后渲染「修改账户重发」「取消PO」两个操作入口。
function simulatePoPaymentFailed(poNo) {
  if (!poNo) return;
  if (poNo === "PO-202605-010") state.paymentStatus = "付款失败";
  const po = allPos().find((p) => p[0] === poNo);
  updatePoStatus(poNo, po ? po[6] : null, {
    paymentStatus: "付款失败",
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "fail",
      message: "付款失败：收款账户信息异常，请修改账户后重发",
    },
  });
}

// 模拟付款完成回传：付款状态置为「付款完成」并补一条完成记录。
function simulatePoPaymentCompleted(poNo) {
  if (!poNo) return;
  if (poNo === "PO-202605-010") state.paymentStatus = "付款完成";
  const po = allPos().find((p) => p[0] === poNo);
  updatePoStatus(poNo, po ? po[6] : null, {
    paymentStatus: "付款完成",
    paymentRecord: {
      ts: new Date().toISOString(),
      action: "complete",
      amount: po ? po.amount : 0,
      message: "付款流水回传，已写入 PR 已付款总额",
    },
  });
}

function addDynamicContract(record) {
  if (!record) return;
  markDynamic(record);
  state.dynamicContracts.unshift(record);
  if (typeof render === "function") render();
}

// =====================================================================
// Status_Vocabulary（状态字典）— 单一来源，覆盖 approval / sign / payment /
// sourcing / data / lifecycle 六域全部状态。新增状态必须在此处登记，未登记
// 状态的标签将 fallback 为 gray，禁止页面内硬编码颜色（见 design § 3.1）。
// =====================================================================
const STATUS_VOCAB = {
  // ---- 审批域 (approval) — 蓝→绿/红 ----
  审批中:                 { color: "blue",   icon: "⏳", domain: "approval", desc: "采购系统内部审批进行中" },
  "Worklife BPM审批中":   { color: "blue",   icon: "⏳", domain: "approval", desc: "已推送至 Worklife BPM，BPM 内部审批中" },
  外部审批推送中:         { color: "blue",   icon: "📤", domain: "approval", desc: "采购系统正向 Worklife BPM 推送审批请求" },
  审批通过:               { color: "green",  icon: "✓",  domain: "approval", desc: "审批通过" },
  审批驳回:               { color: "red",    icon: "✗",  domain: "approval", desc: "采购系统审批驳回" },
  "Worklife BPM审批驳回": { color: "red",    icon: "✗",  domain: "approval", desc: "Worklife BPM 审批驳回" },
  "Worklife BPM审批通过": { color: "green",  icon: "✓",  domain: "approval", desc: "Worklife BPM 审批通过" },

  // ---- 签署域 (sign) — 青→绿 ----
  待签署:       { color: "teal",   icon: "✎",  domain: "sign",     desc: "等待发起电子签或上传线下归档" },
  电子签署中:   { color: "teal",   icon: "✎",  domain: "sign",     desc: "已发起电子签，等待签署完成" },
  合同已归档:   { color: "green",  icon: "✓",  domain: "sign",     desc: "合同签署归档完成；不代表已付款（付款由 PO 触发）" },
  合同完成:     { color: "green",  icon: "✓",  domain: "sign",     desc: "合同签署归档完成的旧称，等同于「合同已归档」" }, // 兼容旧数据
  合同草稿:     { color: "blue",   icon: "✎",  domain: "sign" },

  // ---- 付款域 (payment) — 橙/紫→绿/红 ----
  待付款:   { color: "orange", icon: "$",  domain: "payment" },
  付款中:   { color: "purple", icon: "$",  domain: "payment" },
  部分付款: { color: "purple", icon: "$",  domain: "payment" },
  付款完成: { color: "green",  icon: "✓",  domain: "payment", desc: "PO 已实际付款完成（与「合同已归档」不同）" },
  付款失败: { color: "red",    icon: "!",  domain: "payment" },
  未付款:   { color: "gray",   icon: "○",  domain: "payment" },

  // ---- 询源域 (sourcing) — 灰/蓝/紫→绿/红 ----
  草稿:           { color: "gray",   icon: "✎",  domain: "sourcing" },
  报价中:         { color: "blue",   icon: "⏳", domain: "sourcing" },
  报价截止:       { color: "purple", icon: "⏸",  domain: "sourcing" },
  已开标:         { color: "purple", icon: "📊", domain: "sourcing" },
  核价中:         { color: "blue",   icon: "⏳", domain: "sourcing" },
  核价审批中:     { color: "orange", icon: "⏳", domain: "sourcing" },
  核价退回:       { color: "red",    icon: "✗",  domain: "sourcing" },
  已完成:         { color: "green",  icon: "✓",  domain: "sourcing" },
  已驳回:         { color: "red",    icon: "✗",  domain: "sourcing" },
  流标:           { color: "red",    icon: "✗",  domain: "sourcing", desc: "无供应商响应或全员未报价" },
  待报价:         { color: "orange", icon: "✎",  domain: "sourcing" },
  已报价:         { color: "green",  icon: "✓",  domain: "sourcing" },
  已退回:         { color: "red",    icon: "✗",  domain: "sourcing" },
  待询价:         { color: "blue",   icon: "⏳", domain: "sourcing" },
  询价中:         { color: "blue",   icon: "⏳", domain: "sourcing" },
  待核价:         { color: "purple", icon: "⏳", domain: "sourcing" },
  待建合同:       { color: "purple", icon: "⏳", domain: "sourcing" },
  采购流程完成:   { color: "green",  icon: "✓",  domain: "sourcing", desc: "采购流程完成的旧称，新原型推荐使用「合同已归档」+「付款完成」分别表达签署与付款节点" },

  // ---- 数据域 (data) — 绿/黄/红/橙/蓝 ----
  正常:         { color: "green",  icon: "✓",  domain: "data" },
  即将到期:     { color: "yellow", icon: "!",  domain: "data", desc: "证件或合同在 30 天内到期" },
  已过期:       { color: "red",    icon: "!",  domain: "data" },
  待审核信息:   { color: "blue",   icon: "⏳", domain: "data" },
  已通过:       { color: "green",  icon: "✓",  domain: "data" },
  待完善信息:   { color: "orange", icon: "✎",  domain: "data" },
  待上传:       { color: "orange", icon: "↑",  domain: "data" },

  // ---- 生命周期 (lifecycle) ----
  未生成:       { color: "gray",   icon: "○",  domain: "lifecycle" },
  已生成:       { color: "blue",   icon: "✓",  domain: "lifecycle" },
  待同步:       { color: "orange", icon: "⏳", domain: "lifecycle" },
  同步中:       { color: "orange", icon: "⏳", domain: "lifecycle" },
  已同步:       { color: "green",  icon: "✓",  domain: "lifecycle" },
  同步失败:     { color: "red",    icon: "!",  domain: "lifecycle" },
  已取消:       { color: "red",    icon: "✗",  domain: "lifecycle" },
  已并入合集:   { color: "purple", icon: "▦",  domain: "lifecycle" },
  创建成功:     { color: "blue",   icon: "✓",  domain: "lifecycle" },
  待进入:       { color: "gray",   icon: "○",  domain: "lifecycle" },
  启用:         { color: "green",  icon: "✓",  domain: "lifecycle" },
  合作中:       { color: "green",  icon: "✓",  domain: "lifecycle" },
  合同处理中:   { color: "blue",   icon: "⏳", domain: "lifecycle" },
  已关联:       { color: "gray",   icon: "▦",  domain: "lifecycle" },
  已关联询价:   { color: "blue",   icon: "▦",  domain: "lifecycle" },
  待审批:       { color: "orange", icon: "⏳", domain: "lifecycle" },
  待处理:       { color: "orange", icon: "⏳", domain: "lifecycle" },
  未创建:       { color: "orange", icon: "○",  domain: "lifecycle" },
  是:           { color: "green",  icon: "✓",  domain: "lifecycle" },
  否:           { color: "gray",   icon: "○",  domain: "lifecycle" },
  成功:         { color: "green",  icon: "✓",  domain: "lifecycle" },
  失败:         { color: "red",    icon: "✗",  domain: "lifecycle" },
  待发送:       { color: "orange", icon: "⏳", domain: "lifecycle" },

  // ---- 兼容性条目（被作为 tag 文案使用的非状态枚举值） ----
  采购员代录报价: { color: "purple", domain: "lifecycle" },
  供应商在线报价: { color: "blue",   domain: "lifecycle" },
  续约:           { color: "purple", domain: "lifecycle" },
  定向采购:       { color: "orange", domain: "lifecycle" },
};

// 从 STATUS_VOCAB 派生颜色 / 图标 / tooltip。`override` 用于强制指定颜色
// （例如 `tag("是", "green")` 或 `tag("17天", "orange")` 这类场景），优先级
// 高于字典中的颜色配置；若 override 与 entry 都缺省，则 fallback 为 gray。
function tag(text, override) {
  const entry = STATUS_VOCAB[text];
  const color = override || (entry && entry.color) || "gray";
  const icon = entry && entry.icon ? `<i class="tag-icon" aria-hidden="true">${entry.icon}</i>` : "";
  const title = entry && entry.desc ? ` title="${entry.desc}"` : "";
  return `<span class="tag ${color}"${title}>${icon}${text}</span>`;
}

// === Money Format (统一金额格式化入口) ===
// 金额格式化单一来源：CNY -> "¥1,234.00"，USD/EUR -> "USD 1,234.00" / "EUR 1,234.00"
// design.md § 3.2；Requirements 15.1, 15.2
function formatMoney(amount, currency = "CNY") {
  const n = Number(amount);
  if (!Number.isFinite(n)) {
    return currency === "CNY" ? "¥0.00" : `${currency} 0.00`;
  }
  const formatted = n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === "CNY") return `¥${formatted}`;
  return `${currency} ${formatted}`;
}

// 解析合并字符串（"¥70,914" / "USD 1,234.00" / "EUR 50000"）为数字金额。
// 用于把静态数据中遗留的合并金额字符串迁移到 {amount, currency} 结构。
// design.md § 6.2；Requirements 15.1, 15.2
function parseAmount(value) {
  if (value == null) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value)
    .replace(/[¥￥,\s]/g, "")
    .replace(/^(USD|EUR|CNY|RMB)/i, "")
    .trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

// 解析合并字符串提取币种。¥/￥/RMB/CNY 前缀或纯数字均视为 CNY。
// design.md § 6.2；Requirements 15.1, 15.2
function parseCurrency(value) {
  if (value == null || value === "") return "CNY";
  const raw = String(value).trim().toUpperCase();
  if (raw.startsWith("USD")) return "USD";
  if (raw.startsWith("EUR")) return "EUR";
  return "CNY";
}

// 仅金额（带千位分隔与两位小数，不含币种符号）。
// 用于"金额"+"货币"双列布局：金额列展示 1,234.00，货币列展示 CNY/USD/EUR。
// design.md § 3.2；Requirements 15.1
function moneyAmountOnly(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// 在数组形态记录上挂 {amount, currency} 派生属性，供新代码读取。
// 原 row[idx] 字符串保持不变以兼容既有读取。
function enrichMoneyRow(row, idx) {
  if (!row) return row;
  row.amount = parseAmount(row[idx]);
  row.currency = parseCurrency(row[idx]);
  return row;
}

// 预算明细按币种聚合：lines = [{currency, total}] 或 [{currency, qty, unitPrice}]
// 返回 [{currency, total, formatted}] 数组，formatted 走 formatMoney
// design.md § 3.2；Requirements 2.7, 15.1
function aggregateBudgetByCurrency(lines) {
  const map = {};
  (lines || []).forEach((l) => {
    if (!l) return;
    const c = l.currency || "CNY";
    const total = Number(
      l.total != null ? l.total : (Number(l.qty) || 0) * (Number(l.unitPrice) || 0)
    );
    if (!Number.isFinite(total)) return;
    map[c] = (map[c] || 0) + total;
  });
  return Object.entries(map).map(([currency, total]) => ({
    currency,
    total,
    formatted: formatMoney(total, currency),
  }));
}

/**
 * @deprecated 请改用 formatMoney(value, "CNY")。本函数仅为兼容现有调用保留，
 * 后续任务（1.3 迁移合同金额数据结构与全站金额渲染）将逐步替换全部调用点。
 */
function money(value) {
  return `<strong>${value}</strong>`;
}

/**
 * @deprecated 请改用 formatMoney(amount, currency) 单一调用，amount/currency 走数据结构迁移后的 c.amount / c.currency。
 * 任务 1.3 完成后本函数将被移除。
 */
function contractAmount(value) {
  if (!value) return "-";
  const raw = String(value).trim();
  return raw.replace(/^(¥|￥|USD|EUR|CNY)\s*/i, "").trim();
}

/**
 * @deprecated 请改用 formatMoney(amount, currency) 单一调用。币种解析迁移到静态数据加载阶段一次性映射。
 * 任务 1.3 完成后本函数将被移除。
 */
function contractCurrency(value) {
  if (!value) return "CNY";
  const raw = String(value).trim().toUpperCase();
  if (raw.startsWith("USD")) return "USD";
  if (raw.startsWith("EUR")) return "EUR";
  if (raw.startsWith("CNY")) return "CNY";
  if (raw.startsWith("¥") || raw.startsWith("￥")) return "CNY";
  return "CNY";
}

function prContractStatus(prNo, fallback = "未创建") {
  if (prNo !== "PR-202605-001") return fallback;
  if (state.contractStatus === "合同完成") return "合同完成";
  if (state.contractStatus === "未创建" && state.rfqStatus === "已完成") return "待建合同";
  if (state.contractStatus !== "未创建") return "合同处理中";
  return fallback;
}

function prProcessStatus(pr) {
  if (!pr) return "待询价";
  const status = pr[7];
  if (pr[0] === "PR-202605-001" && state.contractStatus === "合同完成") return "采购流程完成";
  if (pr[0] === "PR-202605-001" && state.rfqStatus === "已完成") return "待建合同";
  const map = {
    待处理: "待询价",
    已关联询价: "询价中",
    合同处理中: "待建合同",
    合同完成: "采购流程完成",
    已关联询价: "询价中",
    待处理: "待询价",
  };
  return map[status] || status;
}

function prPoStatus(prNo, fallback = "未生成") {
  if (prNo !== "PR-202605-001") {
    const row = poRows.find((po) => po[1] === prNo);
    return row ? row[6] : fallback;
  }
  if (state.contractStatus !== "合同完成") return "未生成";
  return state.poStatus;
}

function prPaymentStatus(prNo, fallback = "未付款") {
  if (prNo !== "PR-202605-001") {
    const row = poRows.find((po) => po[1] === prNo);
    return row ? row[7] : fallback;
  }
  if (state.contractStatus !== "合同完成") return "未付款";
  return state.paymentStatus;
}

function parseCny(value) {
  return Number(String(value || "0").replace(/[¥,]/g, "")) || 0;
}

/**
 * @deprecated 请改用 formatMoney(value, "CNY")。本函数仅为兼容现有调用保留。
 * 任务 1.3 完成后本函数将被移除。
 */
function formatCny(value) {
  return `¥${Number(value || 0).toLocaleString("zh-CN")}`;
}

function paidAmountForPo(po) {
  if (!po) return 0;
  if (po[7] === "付款完成") return parseCny(po[5]);
  if (po[7] === "部分付款") return 60000;
  return 0;
}

function poApprovalStatus(po, isDynamic = false) {
  if (isDynamic) return state.poApprovalStatus || (state.poStatus === "未生成" ? "草稿" : "审批通过");
  if (!po) return "草稿";
  if (po[6] === "已取消") return "审批驳回";
  return "审批通过";
}

function poLedgerStatus(po, isDynamic = false) {
  const status = isDynamic ? state.poStatus : po?.[6];
  if (!status || status === "未生成") return "未生成";
  if (["已生成", "审批通过"].includes(status)) return "待同步";
  return status;
}

function poCurrency(value) {
  return contractCurrency(value);
}

function relatedPoRowsForPr(prNo) {
  const dynamicPrimaryPo = prNo === "PR-202605-001" && state.contractStatus === "合同完成"
    ? [enrichMoneyRow(["PO-202605-010", "PR-202605-001", "CON-202605-013", "RFQ-202605-001", "山西德利仁、上海博夷", "¥70,914", state.poStatus, state.paymentStatus, "演示流：合同归档后发起PO"], 5)]
    : [];
  return [...dynamicPrimaryPo, ...poRows.filter((po) => po[1] === prNo)];
}

// 计算 PR 关联的已付款总额：排除已取消 PO（po[6] === "已取消"），
// 已取消 PO 不计入付款累计。Requirement 4.3 / 10.4。
function paidTotalForPr(prNo) {
  return formatMoney(
    relatedPoRowsForPr(prNo)
      .filter((po) => po[6] !== "已取消")
      .reduce((sum, po) => sum + paidAmountForPo(po), 0),
    "CNY"
  );
}

// 多 PO 状态聚合排序优先级：异常状态总是优先可见。
// 已取消 > 付款失败 > 同步失败 > 付款中 > 部分付款 > 待付款 > 已生成 > 已同步 > 付款完成
// design § 4.2；Requirement 4.2
const PO_STATUS_PRIORITY = [
  "已取消",
  "付款失败",
  "同步失败",
  "付款中",
  "部分付款",
  "待付款",
  "已生成",
  "已同步",
  "付款完成",
];

// 取 PO 的"有效"状态用于聚合标签：异常优先（取消/失败），其次走付款流转
// （付款流转一旦进入有效状态则覆盖 ledger 态），最后才回退到 ledger/po[6]。
function effectivePoStatus(po) {
  if (!po) return "未生成";
  if (po[6] === "已取消") return "已取消";
  if (po[6] === "同步失败") return "同步失败";
  // 付款流转一旦推进，应覆盖 po[6] 的「已同步」/「已生成」展示
  const payment = po[7];
  if (
    payment === "付款失败" ||
    payment === "付款完成" ||
    payment === "付款中" ||
    payment === "部分付款" ||
    payment === "待付款"
  ) {
    return payment;
  }
  // 回退到 ledger / PO 状态
  return po[6] || "未生成";
}

// PR 行多 PO 状态聚合标签：从 allPos() 取所有关联 PO，按优先级排序后输出
// 小标签组，每个标签带 PO 编号 hover 提示和 onclick 跳转 selectPo。
// design § 5.1；Requirements 4.1, 4.2, 4.4
function aggregatedPoStatus(prNo) {
  // 复用 relatedPoRowsForPr 包含 PR-202605-001 演示流的合成动态 PO，
  // 同时叠加 state.dynamicPos 中用户运行时新增的 PO（来自 allPos()）。
  const dynamicPrimaryPo = (prNo === "PR-202605-001" && state.contractStatus === "合同完成")
    ? [enrichMoneyRow(["PO-202605-010", "PR-202605-001", "CON-202605-013", "RFQ-202605-001", "山西德利仁、上海博夷", "¥70,914", state.poStatus, state.paymentStatus, "演示流：合同归档后发起PO"], 5)]
    : [];
  const merged = [...dynamicPrimaryPo, ...allPos().filter((po) => po[1] === prNo)];
  if (!merged.length) return tag("未生成");
  const ranked = merged
    .map((po) => ({ po, status: effectivePoStatus(po) }))
    .sort((a, b) => {
      const ia = PO_STATUS_PRIORITY.indexOf(a.status);
      const ib = PO_STATUS_PRIORITY.indexOf(b.status);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  return `<span class="po-status-group">${ranked
    .map(({ po, status }) =>
      `<span class="po-status-chip" title="${po[0]}" onclick="selectPo('${po[0]}')" role="button" tabindex="0">${tag(status)}<span class="po-status-chip-no">${po[0]}</span></span>`
    )
    .join("")}</span>`;
}

function findPr(prNo = state.selectedPr) {
  // 包含动态 PR（含 PRG 合集）以便选中后能在详情页 / 关联页找到记录
  return allPrs().find((p) => p[0] === prNo) || prs[0];
}

function findRfq(rfqNo = state.selectedRfq) {
  return rfqs.find((r) => r[0] === rfqNo) || rfqs.find((r) => r[2] === state.selectedPr) || rfqs[0];
}

function findContract(contractNo = state.selectedContract) {
  if (contractNo) return contracts.find((c) => c[0] === contractNo) || contracts.find((c) => c[2] === state.selectedPr);
  return contracts.find((c) => c[2] === state.selectedPr) || null;
}

function findPo(poNo = state.selectedPo) {
  // 包含动态 PO 以便从 businessPosPage（数据源 allPos()）跳转 po-detail 时能找到记录。
  // Requirements 22.4 / 2.8。
  const list = allPos();
  if (poNo) return list.find((po) => po[0] === poNo) || list.find((po) => po[1] === state.selectedPr);
  return list.find((po) => po[1] === state.selectedPr) || null;
}

function prType(pr) {
  return pr && pr[9] === "PR合集" ? "PR合集" : "普通PR";
}

function isPrBundle(pr) {
  return prType(pr) === "PR合集";
}

function hasGeneratedRfq(prNo) {
  return rfqs.some((r) => r[2] === prNo);
}

// =====================================================================
// PR 合集（PR Bundle）— design § 6.1, Requirements 6.3-6.5, 18.1-18.4
// 静态 prBundleItems 与运行时 state.dynamicPrBundleItems 拼接，作为合集明细
// 的唯一来源。RFQ 是否已生成通过 hasGeneratedRfq(bundleNo) 判断，决定移除入口
// 是否禁用（R18.4）。
// =====================================================================
function getBundleItems(bundleNo) {
  if (!bundleNo) return [];
  const dyn = state.dynamicPrBundleItems[bundleNo] || [];
  const stat = prBundleItems[bundleNo] || [];
  return [...dyn, ...stat];
}

// 生成下一个 PRG 编号，按已存在 PRG-YYYYMM-### 顺延
function nextBundleNo(yyyymm = "202605") {
  const prefix = `PRG-${yyyymm}-`;
  let maxSeq = 0;
  allPrs().forEach((p) => {
    if (!p || typeof p[0] !== "string" || !p[0].startsWith(prefix)) return;
    const seq = Number(p[0].slice(prefix.length));
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  });
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

// 「创建PR合集」候选 PR：状态为「待询价」、未被并入合集、且本身非合集（PRG-）
function bundleCandidatePrs() {
  return allPrs().filter((p) => {
    if (!p || isPrBundle(p)) return false;
    if (p.bundleNo) return false; // 已并入其他合集
    return prProcessStatus(p) === "待询价";
  });
}

function setBundleSelection(prNo, checked) {
  if (!state.bundleForm.selected) state.bundleForm.selected = {};
  if (checked) state.bundleForm.selected[prNo] = true;
  else delete state.bundleForm.selected[prNo];
  render();
}

function setBundleField(key, value) {
  state.bundleForm[key] = value;
  // 不立即 render，避免每次输入抖动；用户提交时再读
}

function openMergePrBundleModal() {
  // 重置勾选与字段；默认勾选所有候选 PR
  const candidates = bundleCandidatePrs();
  const sel = {};
  candidates.forEach((p) => { sel[p[0]] = true; });
  state.bundleForm = {
    selected: sel,
    name: "",
    reason: "",
    expectFinish: "",
  };
  openModal("mergePrBundle");
}

// 提交合集：创建 PRG dynamicPr，写入 dynamicPrBundleItems，并把每张原始 PR 的
// bundleNo / bundleAt / bundleReason 填上（不改变其状态，待询价仍为待询价，
// 合集生成 RFQ 后由 RFQ 状态推导）。
function submitMergePrBundle() {
  const sel = state.bundleForm.selected || {};
  const selectedPrs = bundleCandidatePrs().filter((p) => sel[p[0]]);
  if (selectedPrs.length < 2) {
    showToast("请至少勾选 2 张待询价 PR 后再创建合集");
    return;
  }
  const bundleNo = nextBundleNo();
  const ts = new Date().toISOString().slice(0, 16).replace("T", " ");
  const operator = "张伟"; // 当前采购员，演示锚定
  const reason = state.bundleForm.reason || "物料品类相近，集中询价";
  const bundleName = state.bundleForm.name || "采购合集";
  const expectFinish = state.bundleForm.expectFinish || selectedPrs[0][6] || "";
  // 计算合集预算（按主币种聚合简单求和；多币种则用第一个币种主导）
  const mainCurrency = selectedPrs[0].currency || "CNY";
  const totalAmount = selectedPrs.reduce(
    (sum, p) => sum + (p.currency === mainCurrency ? Number(p.amount) || 0 : 0),
    0
  );
  // 部门：多于一个则填「多部门」，否则取第一张 PR 的部门
  const depts = Array.from(new Set(selectedPrs.map((p) => p[1])));
  const dept = depts.length > 1 ? "多部门" : depts[0];

  // 1) 创建 PRG 记录并加入 dynamicPrs
  const bundleRecord = [
    bundleNo,
    dept,
    bundleName,
    `${selectedPrs.length}张PR`,
    formatMoney(totalAmount, mainCurrency),
    operator,
    expectFinish,
    "待询价",
    "未创建",
    "PR合集",
  ];
  enrichMoneyRow(bundleRecord, 4);
  bundleRecord.bundleAt = ts;
  bundleRecord.bundleReason = reason;
  bundleRecord.bundleOperator = operator;

  // 2) 写入合集明细 dynamicPrBundleItems
  state.dynamicPrBundleItems[bundleNo] = selectedPrs.map((p) => [
    p[0], p[1], p[2], formatMoney(p.amount, p.currency), p[5], p[6], "已合并",
  ]);

  // 3) 将 bundleNo / bundleAt / bundleReason / bundleOperator 写入每张原始 PR
  selectedPrs.forEach((p) => {
    p.bundleNo = bundleNo;
    p.bundleAt = ts;
    p.bundleReason = reason;
    p.bundleOperator = operator;
  });

  // 4) 关闭弹窗并写入 PRG（addDynamicPr 内部会触发 render）
  state.modal = null;
  addDynamicPr(bundleRecord);
  showToast(`${bundleNo} 合集已创建，包含 ${selectedPrs.length} 张原始 PR`);
}

// 从合集中移除原始 PR：仅当合集未生成 RFQ 时允许；否则按钮禁用，逻辑层面再次拒绝
function removePrFromBundle(prNo) {
  const pr = allPrs().find((p) => p[0] === prNo);
  if (!pr || !pr.bundleNo) return;
  const bundleNo = pr.bundleNo;
  // 已生成 RFQ 时不允许
  const rfq = rfqs.find((r) => r[2] === bundleNo) || allPrs().find((p) => p[0] === bundleNo)?.rfqNo;
  if (rfq) {
    showToast(`合集 ${bundleNo} 已生成 RFQ，无法移除原始 PR`);
    return;
  }
  // 从 dynamicPrBundleItems 移除该行
  const items = state.dynamicPrBundleItems[bundleNo];
  if (items) {
    state.dynamicPrBundleItems[bundleNo] = items.filter((row) => row[0] !== prNo);
  }
  // 清空原始 PR 的 bundleNo 字段，状态恢复「待询价」
  delete pr.bundleNo;
  delete pr.bundleAt;
  delete pr.bundleReason;
  delete pr.bundleOperator;
  if (pr[7] !== "待询价") pr[7] = "待询价";
  showToast(`${prNo} 已从合集 ${bundleNo} 移除，状态恢复「待询价」`);
  if (typeof render === "function") render();
}

// 打开「移除合集明细」二次确认弹窗，记录目标 PR 号供 confirmModal 使用
function openRemoveBundlePrModal(prNo) {
  state.bundleRemoveTarget = prNo;
  openModal("removeBundlePr");
}

// 「创建PR合集」弹窗 body 渲染：动态读取 bundleCandidatePrs() + state.bundleForm
function mergePrBundleModalBody() {
  const candidates = bundleCandidatePrs();
  const sel = state.bundleForm.selected || {};
  const selectedPrs = candidates.filter((p) => sel[p[0]]);
  const mainCurrency = (selectedPrs[0] && selectedPrs[0].currency) || "CNY";
  const totalAmount = selectedPrs.reduce(
    (sum, p) => sum + (p.currency === mainCurrency ? Number(p.amount) || 0 : 0),
    0
  );
  const budgetSummary = formatMoney(totalAmount, mainCurrency);
  const tableRows = candidates.length
    ? candidates.map((p) => [
        `<input type="checkbox" ${sel[p[0]] ? "checked" : ""} onchange="setBundleSelection('${p[0]}', this.checked)" />`,
        p[0],
        p[1],
        p[2],
        formatMoney(p.amount, p.currency),
        p[6] || "-",
      ])
    : [];
  const emptyHint = candidates.length
    ? ""
    : `<div class="notice" style="margin-top:12px;">当前没有「待询价」状态的可合并 PR。请先让业务人员提交并通过审批。</div>`;
  const selectedHint = selectedPrs.length >= 2
    ? `<div class="notice" style="margin-top:12px;">已选中 ${selectedPrs.length} 张 PR，合集预算（主币种 ${mainCurrency}）合计 ${budgetSummary}。</div>`
    : `<div class="notice" style="margin-top:12px;color:var(--red);">至少选中 2 张 PR 才能创建合集。</div>`;
  return `
    <div class="notice">将多张已审批通过且尚未进入下游流程的 PR 合并为一张 PR 合集。合集创建后可像普通 PR 一样创建 RFQ，原始 PR 保留在合集明细中用于追溯。</div>
    <div style="height:14px"></div>
    ${candidates.length ? table(["选择", "PR号", "部门", "内容摘要", "预算", "希望完成时间"], tableRows) : ""}
    ${emptyHint}
    ${selectedHint}
    <div class="form-grid" style="margin-top:14px;">
      <div class="field"><label>合集名称</label><input class="input" value="${state.bundleForm.name || ""}" placeholder="如：办公与活动物料采购合集" onchange="setBundleField('name', this.value)" /></div>
      ${field("合集预算（主币种汇总）", budgetSummary, true)}
      ${field("采购员", "张伟", true)}
      <div class="field"><label>希望完成时间</label><input class="input" value="${state.bundleForm.expectFinish || (selectedPrs[0] && selectedPrs[0][6]) || ""}" onchange="setBundleField('expectFinish', this.value)" /></div>
      <div class="field full"><label>合并原因</label><textarea class="textarea" placeholder="物料品类相近，可集中询价以提升供应商报价效率并统一后续核价审批。" onchange="setBundleField('reason', this.value)">${state.bundleForm.reason || ""}</textarea></div>
    </div>
  `;
}

// 「移除合集明细」弹窗 body 渲染：基于 state.bundleRemoveTarget 显示目标 PR 信息
function removeBundlePrModalBody() {
  const prNo = state.bundleRemoveTarget;
  const pr = prNo ? allPrs().find((p) => p[0] === prNo) : null;
  if (!pr) {
    return `<div class="notice">未指定要移除的原始 PR。请关闭弹窗并从合集详情重新发起。</div>`;
  }
  const bundleNo = pr.bundleNo || "-";
  const bundleItems = getBundleItems(bundleNo);
  const remaining = bundleItems.filter((row) => row[0] !== prNo);
  const mainCurrency = pr.currency || "CNY";
  const remainingTotal = remaining.reduce((sum, row) => sum + parseAmount(row[3]), 0);
  return `
    <div class="notice">仅当 PR 合集尚未生成采购询价单时，才允许从合集详情中移除某条原始 PR。</div>
    <div class="form-grid" style="margin-top:14px;">
      ${field("移除PR", `${pr[0]} / ${pr[2]}`, true)}
      ${field("所在合集", bundleNo, true)}
      ${field("移除后合集预算", formatMoney(remainingTotal, mainCurrency), true)}
      ${textareaField("移除原因", "该采购需求需要单独处理，不再参与本次合集询价。")}
    </div>
  `;
}

// 「新增改价」弹窗 body 渲染（R7.4）：受控表单，从 state.priceAdjustForm 读取预填值，
// onchange/oninput 通过 setPriceAdjustField 写回。提交（confirmModal）走 submitPriceAdjust。
function priceAdjustModalBody() {
  const f = state.priceAdjustForm || {};
  const supplierOptions = ["山西德利仁", "上海博夷", "上海乐尔芙"];
  const itemOptions = ["定制帆布袋 / 3000", "礼盒包装服务 / 3000", "新增服务项"];
  return `
    <div class="notice">采购员在核价中、采购经理在核价审批待处理时均可在最终中标明细中改价。改价只调整最终成交价快照，不覆盖供应商原始报价，也不是发起新一轮报价。</div>
    <div class="form-grid" style="margin-top:14px;">
      <div class="field"><label>供应商</label><select class="select" onchange="setPriceAdjustField('supplier', this.value)">
        ${supplierOptions.map((o) => `<option ${f.supplier === o ? "selected" : ""}>${o}</option>`).join("")}
      </select></div>
      <div class="field"><label>报价明细</label><select class="select" onchange="setPriceAdjustField('item', this.value)">
        ${itemOptions.map((o) => `<option ${f.item && f.item.indexOf(o.split(' / ')[0]) >= 0 ? "selected" : ""}>${o}</option>`).join("")}
      </select></div>
      <div class="field"><label>原单价</label><input class="input" value="${f.originalUnit || "¥17.50"}" disabled /></div>
      <div class="field"><label>原小计</label><input class="input" value="${f.originalSubtotal || "¥52,500"}" disabled /></div>
      <div class="field"><label>调整后最终成交价</label><input class="input" value="${f.newUnit || "17.20"}" oninput="setPriceAdjustField('newUnit', this.value)" /></div>
      <div class="field"><label>调整后最终小计</label><input class="input" value="${f.newSubtotal || "51,600.00"}" oninput="setPriceAdjustField('newSubtotal', this.value)" /></div>
      <div class="field full"><label>改价原因</label><textarea class="textarea" oninput="setPriceAdjustField('reason', this.value)">${f.reason || "谈判后供应商确认下调单价，交付周期和付款条件不变。"}</textarea></div>
    </div>
    <div class="notice" style="margin-top:14px;">保存后系统记录原价、新价、原因、操作人和时间；审批与合同使用调整后的最终成交价。</div>
  `;
}

function selectPr(prNo, target = "pr-detail") {
  const pr = findPr(prNo);
  const rfq = rfqs.find((r) => r[2] === pr[0]);
  const contract = contracts.find((c) => c[2] === pr[0]);
  const po = poRows.find((p) => p[1] === pr[0]);
  state.selectedPr = pr[0];
  state.selectedRfq = rfq ? rfq[0] : null;
  state.selectedContract = contract ? contract[0] : null;
  state.selectedPo = po ? po[0] : null;
  if (contract) state.contractStatus = state.contractStatusByNo[contract[0]] || contract[6];
  state.prTab = "overview";
  setPage(target);
}

function selectRfq(rfqNo, target = "rfq-detail") {
  const rfq = findRfq(rfqNo);
  const contract = contracts.find((c) => c[3] === rfq[0]);
  const po = poRows.find((p) => p[3] === rfq[0]);
  state.selectedRfq = rfq[0];
  state.selectedPr = rfq[2];
  state.selectedContract = contract ? contract[0] : null;
  state.selectedPo = po ? po[0] : null;
  if (contract) state.contractStatus = state.contractStatusByNo[contract[0]] || contract[6];
  setPage(target);
}

function selectContract(contractNo, prNo, target = "contract-detail") {
  const contract = contracts.find((c) => c[0] === contractNo && c[2] === prNo) || contracts.find((c) => c[2] === prNo);
  if (contract) {
    state.selectedContract = contract[0];
    state.selectedPr = contract[2];
    state.selectedRfq = contract[3];
    const po = poRows.find((p) => p[2] === contract[0] || p[1] === contract[2]);
    state.selectedPo = po ? po[0] : null;
    state.contractStatus = state.contractStatusByNo[contract[0]] || contract[6];
  }
  setPage(target);
}

function selectPo(poNo, target = "po-detail") {
  const po = findPo(poNo);
  if (po) {
    state.selectedPo = po[0];
    state.selectedPr = po[1];
    state.selectedContract = po[2];
    state.selectedRfq = po[3];
    const contract = contracts.find((c) => c[0] === po[2]);
    if (contract) state.contractStatus = state.contractStatusByNo[contract[0]] || contract[6];
  }
  setPage(target);
}

function setContractStatus(status) {
  // 状态推进的旧入口；新代码请走 updateContractStatus()。
  // 当 selectedContract 存在时委托给 updateContractStatus 走单一入口；否则保留
  // 旧版 demo flow 行为（没有具体合同号，仅维护 state.contractStatus 演示链）。
  if (state.selectedContract) {
    updateContractStatus(state.selectedContract, status);
  } else {
    state.contractStatus = status;
    if (status === "合同完成" || status === "合同已归档") {
      state.poStatus = "未生成";
      state.paymentStatus = "未付款";
    }
    if (typeof render === "function") render();
  }
  setPage("contract-detail");
}

// =====================================================================
// State Machine Advancement（状态机推进）— 单一入口推进 PR / 合同 / PO / RFQ
// 状态。所有页面状态修改必须通过这四个函数，禁止页面渲染函数内直接改 pr[7] /
// contract[6] / po[6] / state.contractStatus 等字段。
// design § 3.4；Requirements 3.2, 7.4-7.5, 19, 20, 21 (CP-4)
// =====================================================================
function updatePrStatus(prNo, nextStatus, payload = {}) {
  const pr = allPrs().find((p) => p[0] === prNo);
  if (!pr) return false;
  pr[7] = nextStatus;
  if (payload.assignedBuyer != null) pr[8] = payload.assignedBuyer;
  if (payload.rejectReason != null) pr.rejectReason = payload.rejectReason;
  if (payload.rejectAt != null) pr.rejectAt = payload.rejectAt;
  if (payload.bundleNo != null) pr.bundleNo = payload.bundleNo;
  if (payload.bundleAt != null) pr.bundleAt = payload.bundleAt;
  if (payload.bundleReason != null) pr.bundleReason = payload.bundleReason;
  showToast(`${prNo} → ${nextStatus}`);
  if (typeof render === "function") render();
  return true;
}

function updateContractStatus(contractNo, nextStatus, payload = {}) {
  const c = allContracts().find((x) => x[0] === contractNo);
  if (!c) return false;
  c[6] = nextStatus;
  state.contractStatusByNo[contractNo] = nextStatus;
  // 若当前操作的就是 selectedContract，同步 state.contractStatus 用于既有渲染逻辑
  if (state.selectedContract === contractNo) state.contractStatus = nextStatus;
  if (payload.rejectReason != null) {
    state.contractRejectReason[contractNo] = payload.rejectReason;
    c.rejectReason = payload.rejectReason;
  }
  // 合同归档触发后续 PO 演示状态重置（与既有 setContractStatus 对齐）
  if (nextStatus === "合同已归档" || nextStatus === "合同完成") {
    if (state.selectedContract === contractNo) {
      state.poStatus = "未生成";
      state.paymentStatus = "未付款";
    }
  }
  showToast(`合同 ${contractNo} → ${nextStatus}`);
  if (typeof render === "function") render();
  return true;
}

function updatePoStatus(poNo, nextStatus, payload = {}) {
  const po = allPos().find((x) => x[0] === poNo);
  if (!po) return false;
  if (nextStatus != null) po[6] = nextStatus;
  if (payload.paymentStatus != null) po[7] = payload.paymentStatus;
  if (payload.paymentRecord) {
    if (!state.poPaymentRecords[poNo]) state.poPaymentRecords[poNo] = [];
    const record = {
      ts: payload.paymentRecord.ts || new Date().toISOString(),
      action: payload.paymentRecord.action || "update",
      amount: payload.paymentRecord.amount || 0,
      message: payload.paymentRecord.message || "",
    };
    state.poPaymentRecords[poNo].unshift(record);
    if (!po.paymentRecords) po.paymentRecords = [];
    po.paymentRecords.unshift(record);
  }
  if (payload.cancelReason != null) po.cancelReason = payload.cancelReason;
  // 兼容动态主演示流：若 poNo 为 PR-202605-001 链上动态 PO，同步 state 标志
  if (poNo === "PO-202605-010") {
    if (nextStatus != null) state.poStatus = nextStatus;
    if (payload.paymentStatus != null) state.paymentStatus = payload.paymentStatus;
  }
  showToast(`PO ${poNo} → ${nextStatus || payload.paymentStatus || "已更新"}`);
  if (typeof render === "function") render();
  return true;
}

function updateRfqStatus(rfqNo, nextStatus, payload = {}) {
  const rfq = rfqs.find((r) => r[0] === rfqNo);
  if (!rfq) return false;
  rfq[5] = nextStatus;
  state.rfqStatusByNo[rfqNo] = nextStatus;
  // 兼容主演示流：若 rfqNo 是当前 selectedRfq 或 RFQ-202605-001（demo flow），同步 state.rfqStatus
  if (state.selectedRfq === rfqNo || rfqNo === "RFQ-202605-001") {
    state.rfqStatus = nextStatus;
  }
  if (payload.priceAdjustments) {
    state.priceAdjustments[rfqNo] = payload.priceAdjustments;
    rfq.priceAdjustments = payload.priceAdjustments;
  }
  if (payload.failedAt != null) rfq.failedAt = payload.failedAt;
  showToast(`RFQ ${rfqNo} → ${nextStatus}`);
  if (typeof render === "function") render();
  return true;
}

function selectFieldLibrary(key) {
  state.selectedFieldLibrary = fieldLibraries[key] ? key : "certificate";
  setPage("admin-field-library-detail");
}

function selectFormTemplate(key) {
  state.selectedFormTemplate = fieldLibraries[key] ? key : "certificate";
  state.selectedFieldLibrary = state.selectedFormTemplate;
  setPage("admin-form-detail");
}

function groupedFieldSummary(fields) {
  const groups = {};
  fields.forEach((item) => {
    const group = item[5] || "未分组";
    if (!groups[group]) groups[group] = [];
    groups[group].push(item[1]);
  });
  return Object.entries(groups).map(([group, names]) => [
    group,
    names.slice(0, 4).join("、"),
    group.includes("财务") || group.includes("预算") || group.includes("银行") ? "用于成本归集、付款和财务校验" :
      group.includes("联系方式") || group.includes("通知") ? "用于邮件通知、RFQ邀请和业务沟通" :
      group.includes("证件") || group.includes("有效期") || group.includes("许可证") ? "用于资质审核、动态字段和到期提醒" :
      "用于表单填写、列表展示和审核追溯",
  ]);
}
