// 07-contract-po-payment.js
// 采购经理/采购员合同、履约与付款、PO详情、合同创建/详情和签署归档状态。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function adminRfqQueryPage() {
  const f = currentFilters();
  const rows = rfqs.map((r, i) => ({ r, i })).filter(({ r, i }) => {
    const status = i === 0 ? state.rfqStatus : r[5];
    return textIncludes([r[0], r[1], r[2]], f.f0) &&
      exactMatch(status, f.f1) &&
      exactMatch(r[3], f.f2) &&
      exactMatch(r[4], f.f3);
  });
  return `
    ${pageHead("询价单查询", "采购经理查看全量询价单状态，页面仅提供查询与查看，不提供采购员操作。", `
      <button class="btn primary" onclick="setPage('create-rfq')">创建询价单</button>
    `)}
    ${filters([
      "项目名称 / PR号",
      { label: "RFQ状态", options: stateOptions.rfq },
      { label: "采购策略", options: stateOptions.strategy },
      { label: "报价方式", options: stateOptions.quoteMode },
    ])}
    ${tableWrap(["RFQ编号", "项目名称", "PR号", "采购员", "采购策略", "报价方式", "状态", "核价总额", "操作"], rows.map(({ r, i }) => [
      r[0],
      r[1],
      r[2],
      i === 2 ? "李娜" : "张伟",
      r[3],
      tag(r[4]),
      tag(i === 0 ? state.rfqStatus : r[5]),
      i === 0 ? "¥70,914" : i === 1 ? "¥280,000" : "¥58,600",
      `<button class="btn link" onclick="selectRfq('${r[0]}','rfq-detail')">查看</button>`,
    ]))}
  `;
}

function adminContractsPage() {
  const f = currentFilters();
  // Requirement 11.2：「采购员」列从合同来源 PR 的真实 assignedBuyer 字段填充
  const buyerForContract = (c) => {
    const pr = allPrs().find((p) => p[0] === c[2]);
    return assignedBuyerForPr(pr);
  };
  const rows = contracts.map((c, i) => ({ c, i, buyer: buyerForContract(c) })).filter(({ c, buyer }) => c[0] !== "-" && (() => {
    return textIncludes([c[0], c[1], c[2], c[3]], f.f0) &&
      exactMatch(c[6], f.f1) &&
      textIncludes([c[4]], f.f2) &&
      textIncludes([buyer], f.f3);
  })());
  return `
    ${pageHead("合同管理", "采购经理查看合同申请、Worklife BPM 审批、签署归档、PO 发起和 PR 同步状态。")}
    <div class="notice" style="margin:12px 0 14px;">采购经理仅查看合同，由采购员创建合同。</div>
    ${metrics([["合同草稿", String(contracts.filter((c) => c[0] !== "-" && c[6] === "合同草稿").length)], ["外部审批推送中", String(contracts.filter((c) => c[6] === "外部审批推送中").length)], ["Worklife BPM审批中", String(contracts.filter((c) => c[6] === "Worklife BPM审批中").length)], ["合同完成", String(contracts.filter((c) => c[6] === "合同完成").length)]])}
    <div style="height:16px"></div>
    ${filters([
      "合同编号 / RFQ / PR",
      { label: "合同状态", options: stateOptions.contract },
      "供应商",
      "采购员",
    ])}
    ${tableWrap(["合同编号", "合同名称", "关联PR", "关联RFQ", "采购员", "中标供应商", "金额", "货币", "合同状态", "PO状态", "付款状态", "操作"], rows.map(({ c, buyer }) => [
      c[0],
      c[1],
      c[2],
      c[3],
      buyer,
      c[4],
      moneyAmountOnly(c.amount),
      c.currency,
      tag(c[6]),
      tag(poApprovalStatus(relatedPoRowsForPr(c[2])[0])),
      tag(prPaymentStatus(c[2])),
      `<button class="btn link" onclick="selectContract('${c[0]}','${c[2]}','admin-contract-detail')">查看</button>`,
    ]))}
  `;
}

function contractsPage() {
  const f = currentFilters();
  const rows = contracts.map((c, i) => ({ c, i })).filter(({ c, i }) => c[0] !== "-" && (() => {
    return textIncludes([c[0], c[1], c[2], c[3]], f.f0) &&
      exactMatch(c[6], f.f1) &&
      textIncludes([c[4]], f.f2);
  })());
  return `
    ${pageHead("合同管理", "核价审批通过后，在列表顶部点击「创建合同」，选择已审批完成的采购询价单并填写合同数据生成合同申请。", `<button class="btn primary" onclick="setPage('contract-create')">创建合同</button>`)}
    <div class="notice" style="margin-bottom:14px;">合同创建统一从本页发起：先选择状态为「已完成」的采购询价单，再录入合同信息，生成合同申请并进入 Worklife BPM 审批。</div>
    ${metrics([["合同草稿", String(contracts.filter((c) => c[0] !== "-" && c[6] === "合同草稿").length)], ["外部审批推送中", String(contracts.filter((c) => c[6] === "外部审批推送中").length)], ["Worklife BPM审批中", String(contracts.filter((c) => c[6] === "Worklife BPM审批中").length)], ["待签署", String(contracts.filter((c) => c[6] === "待签署").length)], ["合同完成", String(contracts.filter((c) => c[6] === "合同完成").length)]])}
    <div style="height:16px"></div>
    ${filters([
      "合同编号 / RFQ / PR",
      { label: "合同状态", options: stateOptions.contract },
      "供应商",
      "创建时间",
    ])}
    ${tableWrap(["合同编号", "合同名称", "关联PR", "关联RFQ", "中标供应商", "金额", "货币", "合同状态", "PR同步", "PO状态", "付款状态", "操作"], rows.map(({ c, i }) => [
      c[0],
      c[1],
      c[2],
      c[3],
      c[4],
      moneyAmountOnly(c.amount),
      c.currency,
      tag(c[6]),
      tag(c[7]),
      tag(poApprovalStatus(relatedPoRowsForPr(c[2])[0])),
      tag(prPaymentStatus(c[2])),
      `<button class="btn link" onclick="selectContract('${c[0]}','${c[2]}')">详情</button>`,
    ]))}
  `;
}

function poListPage() {
  const f = currentFilters();
  const dynamicRows = state.contractStatus === "合同完成"
    ? [enrichMoneyRow(["PO-202605-010", "PR-202605-001", "CON-202605-013", "RFQ-202605-001", "山西德利仁、上海博夷", "¥70,914", state.poStatus, state.paymentStatus, "演示流：合同归档后发起PO"], 5)]
    : [];
  const sourceRows = [...dynamicRows, ...poRows];
  const rows = sourceRows.filter((po) =>
    textIncludes([po[0], po[1], po[2], po[3]], f.f0) &&
    exactMatch(po[7], f.f1) &&
    textIncludes([po[4]], f.f2)
  );
  return `
    ${pageHead("履约与付款", "合同签署归档后由业务人员发起 PO，采购端查看 PO 与付款状态。")}
    ${metrics([["审批通过", String(sourceRows.filter((po) => poApprovalStatus(po) === "审批通过").length)], ["付款中", String(sourceRows.filter((po) => po[7] === "付款中").length)], ["付款完成", String(sourceRows.filter((po) => po[7] === "付款完成").length)]])}
    <div style="height:16px"></div>
    ${filters([
      "PO / PR / 合同 / RFQ",
      { label: "付款状态", options: stateOptions.payment },
      "供应商",
    ])}
    ${tableWrap(["PO编号", "关联PR", "合同编号", "RFQ编号", "供应商", "PO金额", "货币", "PO状态", "付款状态", "操作"], rows.map((po) => [
      `<button class="btn link" onclick="selectPo('${po[0]}')">${po[0]}</button>`, po[1], po[2], po[3], po[4], moneyAmountOnly(po.amount), po.currency, tag(poApprovalStatus(po)), tag(po[7]), `<button class="btn link" onclick="selectPo('${po[0]}')">详情</button>`,
    ]))}
  `;
}

function poDetailPage() {
  let po = findPo();
  const isDynamicPrimary = !po && state.selectedPr === "PR-202605-001";
  if (isDynamicPrimary) {
    po = ["PO-202605-010", "PR-202605-001", "CON-202605-013", "RFQ-202605-001", "山西德利仁、上海博夷", "¥70,914", state.poStatus, state.paymentStatus, "演示流：合同归档后发起PO"];
    enrichMoneyRow(po, 5);
  }
  po = po || poRows[0];
  const poStatus = isDynamicPrimary ? state.poStatus : po[6];
  const ledgerStatus = poLedgerStatus(po, isDynamicPrimary);
  const approvalStatus = poApprovalStatus(po, isDynamicPrimary);
  const paymentStatus = isDynamicPrimary ? state.paymentStatus : po[7];
  const canInitiatePo = isDynamicPrimary && state.contractStatus === "合同完成" && poStatus === "未生成";
  const canPay = approvalStatus === "审批通过" && paymentStatus !== "付款完成";
  const poBackPage = state.role === "admin" ? "admin-pos" : state.role === "business" ? "business-pos" : "pos";
  const poNo = po[0];
  const poStatusForRetry = poStatus || "已同步";

  // === Demo Toolbar：驱动 PO 各状态分支演示（Requirements 22.1-22.2, 20.x） ===
  // 三个演示按钮覆盖：同步失败 / 付款回传(进入付款中→付款完成) / 付款失败。
  // 同步流程主线按钮（模拟PO审批通过并同步台账 / 模拟付款完成回传）也收纳到此处，
  // 保证所有以「模拟」开头的按钮都位于 demoToolbar 容器内（design Property 5）。
  const demoButtons = [
    {
      label: "模拟PO审批通过并同步台账",
      disabled: !(canInitiatePo || state.role === "business"),
      onClick: `simulatePoApprovedAndSynced('${poNo}')`,
    },
    {
      label: "模拟同步失败",
      onClick: `simulatePoSyncFailed('${poNo}')`,
    },
    {
      label: "模拟付款回传",
      onClick: `simulatePoPaymentReturn('${poNo}')`,
    },
    {
      label: "模拟付款失败",
      onClick: `simulatePoPaymentFailed('${poNo}')`,
    },
    {
      label: "模拟付款完成回传",
      primary: true,
      disabled: !canPay,
      onClick: `simulatePoPaymentCompleted('${poNo}')`,
    },
  ];

  // === 付款失败操作入口（Requirements 20.1-20.3） ===
  // 业务人员端 + 付款状态 = 付款失败 → 渲染两个操作按钮：
  //   - 修改收款账户并重发付款 → 弹出 modifyPayAccount modal
  //   - 取消PO → 弹出 cancelPo modal（确认后状态置为「已取消」；未确认前 PO 状态保持原值）
  const showFailureActions = paymentStatus === "付款失败" && state.role === "business";
  const failureActionsHtml = showFailureActions ? `
    <div style="height:16px"></div>
    <div class="card" style="border-left: 3px solid var(--red, #dc2626);">
      <div class="card-title">
        <h3>付款失败处理</h3>
        <span class="hint">请选择处理方式：修改账户后重发付款，或取消本次 PO</span>
      </div>
      <div class="actions" style="gap:12px;">
        <button class="btn primary" onclick="openPayAccountModal('${poNo}')">修改收款账户并重发付款</button>
        <button class="btn danger" onclick="openCancelPoModal('${poNo}')">取消PO</button>
      </div>
    </div>
  ` : "";

  // === 付款记录区（Requirements 20.4） ===
  // 取自 state.poPaymentRecords[poNo]（更新优先）或 po.paymentRecords，按时间倒序展示。
  const records = (state.poPaymentRecords[poNo] && state.poPaymentRecords[poNo].length)
    ? state.poPaymentRecords[poNo]
    : (po.paymentRecords || []);
  const recordsSorted = [...records].sort((a, b) => String(b.ts || "").localeCompare(String(a.ts || "")));
  const recordRows = recordsSorted.map((r) => [
    formatRecordTs(r.ts),
    paymentActionLabel(r.action),
    r.amount ? formatMoney(r.amount, po.currency) : "-",
    r.message || "-",
  ]);
  const paymentRecordsCard = `
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>付款记录</h3><span class="hint">按时间倒序展示历次付款尝试与回传结果</span></div>
      ${recordRows.length
        ? table(["时间", "动作", "金额", "说明"], recordRows)
        : `<div class="empty">暂无付款记录。点击演示工具栏中的「模拟付款回传」「模拟付款失败」可生成记录。</div>`}
    </div>
  `;

  return `
    ${pageHead("PO详情", "查看合同归档后由业务人员发起的 PO，以及付款状态和付款回传。", `
      <button class="btn" onclick="setPage('${poBackPage}')">返回PO列表</button>
    `)}
    ${demoToolbar(demoButtons, { title: "PO 演示工具" })}
    ${summary(`${po[0]} · ${findPr(po[1])?.[2] || "采购订单"}`, `${tag(approvalStatus)} ${tag(paymentStatus)}`, `关联 ${po[1]} · ${po[2]} · ${po[3]}`)}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>PO主信息</h3></div>
        ${infoGrid([
          ["PO编号", po[0]],
          ["关联PR", `<button class="btn link" onclick="selectPr('${po[1]}','${state.role === "business" ? "business-pr-detail" : "pr-detail"}')">${po[1]}</button>`],
          ["合同编号", po[2]],
          ["RFQ编号", po[3]],
          ["供应商", po[4]],
          ["PO类型", "费用类PO"],
          ["归集方式", "成本中心"],
          ["成本中心", "MKT-2026-BRAND"],
          ["销售订单", "-"],
          ["PO金额", moneyAmountOnly(po.amount)],
          ["货币", po.currency],
          ["付款条款", "验收完成后 30 天付款"],
          ["发票类型", "增值税专用发票"],
          ["PO状态", tag(approvalStatus)],
          ["付款状态", tag(paymentStatus)],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>付款回传</h3></div>
        ${table(["付款节点", "状态", "金额", "说明"], [
          ["PO审批", tag(approvalStatus), formatMoney(po.amount, po.currency), approvalStatus === "审批通过" ? "Worklife BPM 审批已通过" : "等待 Worklife BPM 审批"],
          ["付款执行", tag(paymentStatus), paymentStatus === "付款完成" ? formatMoney(po.amount, po.currency) : paymentStatus === "部分付款" ? formatMoney(60000, po.currency) : formatMoney(0, po.currency), paymentStatus === "付款完成" ? `付款流水 PAY-${po[0].replace("PO-", "")} 已回写` : "等待付款结果回传"],
          ["PR回写", tag(paymentStatus === "付款完成" ? "已回写" : "待回写"), paymentStatus === "付款完成" ? formatMoney(po.amount, po.currency) : formatMoney(0, po.currency), "付款状态和已付款金额展示在 PR 列表"],
        ])}
      </div>
    </div>
    ${failureActionsHtml}
    ${paymentRecordsCard}
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>PO明细</h3></div>
      ${table(["供应商", "物料/服务", "数量", "成本中心/销售订单", "最终单价", "小计", "税率", "含税小计"], [
        ["山西德利仁", "定制帆布袋", "3000", "MKT-2026-BRAND", "¥17.50", "¥52,500", "6%", "¥55,650"],
        ["上海博夷", "礼盒包装服务", "3000", "MKT-2026-BRAND", "¥4.50", "¥13,500", "6%", "¥14,310"],
      ])}
    </div>
  `;
}

function contractCreatePage() {
  const contractListPage = state.role === "admin" ? "admin-contracts" : "contracts";
  const cf = state.contractForm;
  const info = contractOverBudgetInfo();
  const reasonFilled = String(cf.overBudgetReason || "").trim().length > 0;
  // 超预算独立的禁用：未填超预算说明 → 禁用；填写后解除（其它字段校验仍可独立决定按钮最终可用性）。
  const submitDisabled = info.isOver && !reasonFilled;
  // 候选 PR 选项（演示用三档 + 当前选中的 prNo 兜底）。
  const prOptions = ["PR-202605-001", "PR-202605-008", "PR-202605-012"];
  if (cf.prNo && !prOptions.includes(cf.prNo)) prOptions.unshift(cf.prNo);
  const prRows = [
    { pr: "PR-202605-001", rfq: "RFQ-202605-001", name: "2026 年品牌活动礼品采购", strategy: "询比价",   mode: "供应商在线报价",   amount: 70914,  supplier: "山西德利仁、上海博夷" },
    { pr: "PR-202605-008", rfq: "RFQ-202605-008", name: "仓储标签打印设备",         strategy: "定向采购", mode: "采购员代录报价",   amount: 72000,  supplier: "南京云杉办公用品有限公司" },
    { pr: "PR-202605-012", rfq: "RFQ-202605-012", name: "云监控订阅服务",             strategy: "续约",     mode: "采购员代录报价",   amount: 64000,  supplier: "上海博夷信息技术有限公司" },
  ];
  const overBudgetBanner = info.isOver ? `
    <div class="over-budget-banner" role="alert">
      <strong>⚠ 合同金额超出 PR 预算</strong>
      合同金额 <strong>${formatMoney(info.amount, info.currency)}</strong> 超出 PR 预算 <strong>${formatMoney(info.budget, info.currency)}</strong>，差额 <strong>${formatMoney(info.diff, info.currency)}</strong>。请在下方「超预算说明」字段填写理由后再推送审批。
    </div>
  ` : "";
  const overBudgetReasonField = `
    <div class="field full ${info.isOver && !reasonFilled ? "field-error" : ""}">
      <label>超预算说明${info.isOver ? ' <span class="required-mark">*</span>' : ' <span class="hint">（仅在超预算时必填）</span>'}</label>
      <textarea
        class="textarea"
        placeholder="${info.isOver ? "请说明合同金额超出 PR 预算的原因（例如：物料市场价上涨、新增定制服务等）" : "未超预算无需填写"}"
        onchange="setContractForm('overBudgetReason', this.value)">${cf.overBudgetReason || ""}</textarea>
      ${info.isOver && !reasonFilled ? '<span class="field-error-msg">超预算说明必填，填写后才能推送审批。</span>' : ""}
    </div>
  `;
  return `
    ${pageHead("创建合同", "优先选择 PR 或 PR 合集；如该 PR 关联多个已审批完成 RFQ，再选择对应 RFQ。")}
    ${summary("合同申请创建", `${tag("待选择PR")} ${tag("待填写合同")}`, "入口：合同管理列表顶部「创建合同」")}
    ${overBudgetBanner}
    <div class="card">
      <div class="card-title"><h3>选择 PR / PR 合集和已完成 RFQ</h3><span class="hint">合同创建以 PR 为优先入口</span></div>
      ${table(["选择", "PR/合集", "RFQ编号", "项目名称", "采购策略", "报价方式", "核价总额", "审批状态", "供应商"], prRows.map((r) => [
        `<input type="radio" name="approvedRfq" ${cf.prNo === r.pr ? "checked" : ""} onchange="selectContractCreatePr('${r.pr}')" />`,
        r.pr,
        r.rfq,
        r.name,
        r.strategy,
        tag(r.mode),
        formatMoney(r.amount, "CNY"),
        tag("已完成"),
        r.supplier,
      ]))}
      <div class="notice" style="margin-top:14px;">选择 PR 后，系统自动带出已完成 RFQ、核价结果、供应商、物料明细、金额和货币。合同金额超过 PR 预算时顶部展示红色 banner 并要求填写超预算说明。</div>
    </div>
    <div style="height:16px"></div>
    <div class="split">
      <div class="card">
        <div class="card-title"><h3>合同申请信息</h3></div>
        <div class="form-grid">
          <div class="field"><label>合同名称</label><input class="input" value="${cf.contractName || ""}" onchange="setContractForm('contractName', this.value)" /></div>
          ${field("合同申请编号", cf.contractApplyNo)}
          ${field("采购方", "CDP集团")}
          ${selectField("合同类型 Agreement Type", ["框架合同", "非框架合同"])}
          <div class="field${info.isOver ? " field-error" : ""}"><label>金额</label><input class="input" type="number" value="${cf.amount}" onchange="setContractForm('amount', this.value)" /></div>
          <div class="field"><label>货币</label><select class="select" onchange="setContractForm('currency', this.value)">${["CNY", "USD", "EUR"].map((o) => `<option ${cf.currency === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          ${field("PR预算上限", formatMoney(info.budget, info.currency), true)}
          ${field("合同开始日期", "2026-05-20")}
          ${field("合同结束日期", "2026-06-30")}
          <div class="field"><label>签署方式</label><select class="select" onchange="setContractForm('signMethod', this.value)">${["电子签", "线下签署"].map((o) => `<option ${cf.signMethod === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          ${selectField("审批路径", ["Worklife BPM审批", "Worklife BPM（目标方案，待IT评估）"])}
          ${field("TNC附件", "TNC_采购通用条款_v2026.pdf")}
          ${textareaField("付款条款", "按物料验收完成后 30 天内付款，供应商需开具增值税专用发票。")}
          ${textareaField("合同申请说明", "由 RFQ 核价审批结果生成，带出最终中标供应商和最终中标明细。提交后发起 Worklife BPM 合同审批。")}
          ${overBudgetReasonField}
        </div>
        <div class="notice">合同金额超过 PR 预算时，顶部红色 banner 提醒并要求填写「超预算说明」；填写后「生成合同申请并推送审批」按钮即可点击。其它字段校验仍可独立决定按钮最终可用性。</div>
      </div>
      <div class="card">
        <div class="card-title"><h3>核价结果带出</h3></div>
        ${table(["选择", "中标供应商", "中标物料", "数量", "货币", "最终价", "小计"], winningSuppliers.map((r) => [`<input type="checkbox" checked />`, r[0], r[1], r[2], "CNY", r[3], r[4]]))}
        <div style="height:14px"></div>
        <div class="notice">MVP 中 TNC 作为合同附件上传，不做模块化条款库。若同一合同涉及多币种，建议按币种拆分为多份合同，以避免固定电子签模板无法动态展示多币种行项目。</div>
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('${contractListPage}')">取消</button>
      <button class="btn" onclick="setContractStatus('合同草稿')">保存合同草稿</button>
      <button class="btn primary" ${submitDisabled ? "disabled" : ""} onclick="submitContractCreate()" title="${submitDisabled ? "请先填写超预算说明" : ""}">生成合同申请并推送审批</button>
    </div>
  `;
}

function contractDetailPage() {
  let contract = findContract();
  const isDynamicPrimary = !contract && state.selectedPr === "PR-202605-001";
  if (isDynamicPrimary) {
    contract = ["CON-202605-013", "品牌活动礼品采购合同", "PR-202605-001", "RFQ-202605-001", "山西德利仁、上海博夷", "¥70,914", state.contractStatus === "未创建" ? "合同草稿" : state.contractStatus, prContractStatus("PR-202605-001")];
    enrichMoneyRow(contract, 5);
  }
  contract = contract || contracts[1];
  const status = isDynamicPrimary
    ? (state.contractStatus === "未创建" ? "合同草稿" : state.contractStatus)
    : (state.contractStatusByNo[contract[0]] || contract[6]);
  const actions = state.role === "admin"
    ? `<button class="btn" onclick="setPage('admin-contracts')">返回合同管理</button><button class="btn">下载归档件</button>`
    : state.role === "business"
      ? `<button class="btn" onclick="setPage('business-contracts')">返回我的合同</button><button class="btn primary" ${status === "合同完成" ? "" : "disabled"} onclick="state.selectedPr='${contract[2]}'; state.selectedContract='${contract[0]}'; setPage('business-po-create')">创建PO</button>`
      : contractActions(status);
  const desc = state.role === "admin" ? "采购经理查看合同申请、Worklife BPM 审批、电子签署和 PR 状态同步。" : state.role === "business" ? "业务人员查看合同签署和后续 PO 创建条件。" : "跟踪合同申请、Worklife BPM 审批、电子签署和 PR 状态同步。";
  const pr = findPr(contract[2]);
  // BPM 驳回原因展示 + 重提按钮容错渲染（R21.3）。
  // BPM 审批中专用 Demo Toolbar（R21.2, R22.2）。
  const isBuyer = state.role !== "admin" && state.role !== "business";
  const bpmDemoToolbarHtml = isBuyer && status === "Worklife BPM审批中"
    ? `<div style="height:12px"></div>${contractBpmDemoToolbar(contract[0])}`
    : "";
  const rejectBlockHtml = isBuyer && status === "Worklife BPM审批驳回"
    ? `<div style="height:12px"></div>${contractRejectBlock(contract[0])}`
    : "";
  return `
    ${pageHead("合同详情", desc, actions)}
    ${summary(`${contract[0]} · ${contract[1]}`, `${tag(status)} ${helpTip(contractStatusHelp(status))} ${tag(contract[2], "outline")}`, `关联 RFQ：${contract[3]} · 金额：${formatMoney(contract.amount, contract.currency)}`)}
    ${bpmDemoToolbarHtml}
    ${rejectBlockHtml}
    <div class="notice" style="margin-bottom:14px;">合同金额超过 PR 预算时展示红色风险提醒，但不阻断提交。签署方式支持电子签和线下签署归档；合同审批路径当前统一对接 Worklife BPM；历史审批接口仅作为数据兼容和迁移说明。</div>
    <div class="card">
      <div class="card-title"><h3>合同流程</h3><span>${tag(status)} ${helpTip(contractStatusHelp(status))}</span></div>
      ${contractFlow(status)}
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>合同申请信息</h3></div>
        ${infoGrid([
          ["合同编号", contract[0]],
          ["合同名称", contract[1]],
          ["来源RFQ", contract[3]],
          ["PR预算", formatMoney(pr.amount, pr.currency)],
          ["采购方", "CDP集团"],
          ["合同类型", "框架合同 / 非框架合同"],
          ["金额", moneyAmountOnly(contract.amount)],
          ["货币", contract.currency],
          ["当前合同状态", `${tag(status)} ${helpTip(contractStatusHelp(status))}`],
          ["签署方式", "电子签 / 线下签署可选"],
          ["TNC附件", "TNC_采购通用条款_v2026.pdf"],
          ["合同周期", "2026-05-20 至 2026-06-30"],
          ["PR同步状态", tag(prContractStatus(contract[2], contract[7]))],
          ["付款状态", tag(prPaymentStatus(contract[2]))],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>签署与归档</h3></div>
        ${table(["事项", "当前结果", "操作说明"], [
          ["Worklife BPM审批单", status === "合同草稿" ? "-" : "BPM-CON-202605-001", status === "外部审批推送中" ? "等待 Worklife BPM 接收" : "审批结果由 Worklife BPM 回传"],
          ["签署方式", "电子签 / 线下签署", "电子签由系统调用；线下签署由采购员上传归档并录入线下合同编号"],
          ["合同编号", status === "合同完成" ? "ESIGN-202605-001" : "待生成", "电子签合同完成后回传；线下合同由采购员录入"],
          ["后续动作", status === "合同完成" ? tag("可发起PO") : tag("待签署"), status === "合同完成" ? "可进入履约与付款发起 PO" : "等待合同完成归档"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>中标供应商与合同明细</h3></div>
      ${table(["供应商", "物料/服务", "数量", "货币", "最终单价", "小计", "合同签署方"], winningSuppliers.map((r) => [r[0], r[1], r[2], "CNY", r[3], r[4], r[0]]))}
      <div class="notice" style="margin-top:14px;">合同签署归档后，系统将合同状态回写到采购申请单列表；随后由业务人员基于合同发起 PO，PO 可按成本中心或销售订单拆分，并经 Worklife BPM 审批后同步台账。</div>
    </div>
  `;
}

// 采购员合同详情操作区按钮（按状态分支）
// design § 3.6 / Requirements 9.3, 9.4, 21.2, 21.3, 21.5
//
// 改造点（task 3.7）:
// - 「待签署」: 将「发起电子签」「改为线下签署」收纳为同一下拉菜单（contractSignMethodDropdown），删除并列按钮（R9.3）。
// - 「Worklife BPM审批中」: 移除「模拟…通过」单按钮，模拟通过 / 驳回两个按钮统一进入 Demo Toolbar（contractBpmDemoToolbar），
//   操作区保留真实业务按钮（查看Worklife BPM审批 + 修改后重新推送审批）（R21.2, R21.5, R22.2）。
// - 「Worklife BPM审批驳回」: 操作区提供「修改后重新推送审批」按钮，详情页另渲染 contractRejectBlock 展示驳回原因（R21.3, R21.5）。
function contractActions(status) {
  const contractNo = state.selectedContract || "";
  if (status === "合同草稿") {
    return `<button class="btn" onclick="setPage('contract-create')">编辑申请</button><button class="btn primary" onclick="setContractStatus('外部审批推送中')">推送Worklife BPM审批</button>`;
  }
  if (status === "外部审批推送中") {
    return `<button class="btn" onclick="openModal('oaPending')">查看推送任务</button><button class="btn primary" onclick="setContractStatus('Worklife BPM审批中')">模拟Worklife BPM接收成功</button>`;
  }
  if (status === "Worklife BPM审批中") {
    // 模拟通过/驳回放入 Demo Toolbar；此处仅保留真实业务按钮（查看 + 修改后重新推送审批）。
    return `<button class="btn" onclick="openModal('oaPending')">查看Worklife BPM审批</button><button class="btn primary" onclick="editContractForRepush('${contractNo}')">修改后重新推送审批</button>`;
  }
  if (status === "Worklife BPM审批驳回") {
    // 驳回后允许查看详情并修改重提；驳回原因展示由 contractRejectBlock 在页面体内渲染。
    return `<button class="btn" onclick="openModal('oaPending')">查看驳回详情</button><button class="btn primary" onclick="editContractForRepush('${contractNo}')">修改后重新推送审批</button>`;
  }
  if (status === "Worklife BPM审批通过") {
    return `<button class="btn primary" onclick="setContractStatus('待签署')">选择电子签</button><button class="btn" onclick="openModal('offlineArchive')">上传线下签署文档并归档</button>`;
  }
  if (status === "待签署") {
    return contractSignMethodDropdown(contractNo);
  }
  if (status === "电子签署中") {
    return `<button class="btn" onclick="openModal('esignPending')">查看签署进度</button><button class="btn primary" onclick="setContractStatus('合同完成')">模拟签署完成并归档</button>`;
  }
  return `<button class="btn" onclick="setPage('purchase-requests')">查看PR同步结果</button><button class="btn primary" onclick="setPage('po-detail')">查看PO</button><button class="btn">下载合同归档件</button>`;
}

// 「待签署」状态下的签署方式下拉菜单（R9.3, R9.4）。
// 用 <details> 实现，无需新增脚本：summary 作为按钮触发，dropdown-menu 内列出两个选项。
// - 选择「发起电子签」: 立即推进 → 电子签署中。
// - 选择「改为线下签署」: 打开 offlineArchive modal 二次确认；确认后由 confirmModal() → updateContractStatus('合同完成')。
function contractSignMethodDropdown(contractNo) {
  return `
    <details class="sign-method-dropdown">
      <summary class="btn primary">选择签署方式 ▾</summary>
      <div class="dropdown-menu" role="menu">
        <button class="btn link" role="menuitem" onclick="onSignMethodChoose('esign', '${contractNo}')">发起电子签</button>
        <button class="btn link" role="menuitem" onclick="onSignMethodChoose('offline', '${contractNo}')">改为线下签署</button>
      </div>
    </details>
  `;
}

// 签署方式下拉菜单选项处理。
// - esign: 直接推进合同状态到「电子签署中」（与原「发起电子签署」按钮等价）。
// - offline: 打开 offlineArchive modal 做二次确认；确认后才进入归档归档（confirmModal 已处理）。
function onSignMethodChoose(method, contractNo) {
  if (contractNo) state.selectedContract = contractNo;
  if (method === "esign") {
    if (state.selectedContract) {
      updateContractStatus(state.selectedContract, "电子签署中");
    } else {
      setContractStatus("电子签署中");
    }
  } else if (method === "offline") {
    // offlineArchive modal 自带「取消 / 确认」按钮 → 二次确认（R9.4）。
    openModal("offlineArchive");
  }
}

// 合同 Worklife BPM 审批驳回展示块（R21.3）。
// 容错：驳回原因展示区与「修改后重新推送审批」按钮独立 try/catch；
// 即便其中之一渲染失败，已渲染元素仍保留可见，避免页面整体不可操作。
function contractRejectBlock(contractNo) {
  let reasonHtml = "";
  let actionHtml = "";
  try {
    const reason =
      state.contractRejectReason[contractNo] ||
      "（Worklife BPM 已驳回，但暂未回传具体驳回原因。请采购员根据沟通记录补充说明后再提交。）";
    reasonHtml = `
      <div class="card" style="border-color:var(--red);background:#fff7f7;">
        <div class="card-title"><h3 style="color:var(--red);">⚠ Worklife BPM 审批驳回</h3><span class="hint">${tag("Worklife BPM审批驳回")}</span></div>
        <div class="notice" style="border-left:4px solid var(--red);background:#fff;color:var(--ink);">
          <strong>驳回原因：</strong>${reason}
        </div>
        <div class="hint" style="margin-top:8px;">改价记录已保留在 RFQ 上下文中，不会因合同驳回而清空，可在重提前继续调整。</div>
      </div>
    `;
  } catch (err) {
    reasonHtml = "";
  }
  try {
    actionHtml = `
      <div class="card">
        <div class="card-title"><h3>处理操作</h3></div>
        <div class="actions">
          <button class="btn primary" onclick="editContractForRepush('${contractNo}')">修改后重新推送审批</button>
          <span class="hint">提交后状态回到「外部审批推送中」</span>
        </div>
      </div>
    `;
  } catch (err) {
    actionHtml = "";
  }
  // 任一段渲染失败时，另一段仍然可见（R21.3 容错要求）。
  return `${reasonHtml}<div style="height:12px"></div>${actionHtml}`;
}

// Demo Toolbar - 「Worklife BPM审批中」状态下专用（R21.2, R22.2）。
// 「模拟Worklife BPM审批通过」「模拟Worklife BPM审批驳回」两按钮统一收纳，与真实业务按钮分离。
function contractBpmDemoToolbar(contractNo) {
  return demoToolbar(
    [
      {
        label: "模拟Worklife BPM审批通过",
        onClick: `updateContractStatus('${contractNo}', 'Worklife BPM审批通过')`,
        primary: true,
      },
      {
        label: "模拟Worklife BPM审批驳回",
        onClick: `simulateContractBpmReject('${contractNo}')`,
      },
    ],
    { compact: true }
  );
}

// 模拟 Worklife BPM 驳回：写入演示用驳回原因并推进合同状态（R21.2, R21.3）。
// 驳回不清空 state.priceAdjustments[rfqNo] —— 改价记录持久保留（R21.4）。
function simulateContractBpmReject(contractNo) {
  const reason =
    "合同金额超出年度预算池，请补充审批材料、确认超预算说明后重新推送审批。";
  updateContractStatus(contractNo, "Worklife BPM审批驳回", { rejectReason: reason });
}

// 进入合同编辑：将合同记录回填到 state.contractForm，跳转到 contract-create 页面。
// 入口在「Worklife BPM审批中」「Worklife BPM审批驳回」均可用（R21.5）。
// 提交后由 submitContractCreate() → updateContractStatus(contractNo, '外部审批推送中') 推进状态。
function editContractForRepush(contractNo) {
  if (!contractNo) {
    showToast("无法识别合同编号");
    return;
  }
  const c = allContracts().find((x) => x[0] === contractNo);
  if (!c) {
    showToast(`合同 ${contractNo} 不存在`);
    return;
  }
  state.selectedContract = contractNo;
  state.selectedPr = c[2];
  state.selectedRfq = c[3];
  state.contractForm = state.contractForm || {};
  const cf = state.contractForm;
  cf.prNo = c[2];
  cf.rfqNo = c[3];
  cf.contractName = c[1] || cf.contractName;
  cf.amount = Number(c.amount) || cf.amount || 0;
  cf.currency = c.currency || cf.currency || "CNY";
  cf.supplier = c[4] || cf.supplier;
  cf.contractApplyNo = `CA-${contractNo.replace("CON-", "")}`;
  showToast(`正在编辑合同 ${contractNo}，提交后将重新推送审批`);
  setPage("contract-create");
}

// =====================================================================
// task 3.8 helpers: RFQ 流标分支与开启新一轮 / 关闭并退回 PR
// design § Error Handling 6.2; Requirements 6.6, 19.1, 19.2, 19.3, 19.4
// =====================================================================

// 模拟全员未报价：将 RFQ 推进到「流标」状态（R19.1, R22.2）。
function simulateRfqAllNoQuote(rfqNo) {
  if (!rfqNo) { showToast("无法识别询价单编号"); return; }
  updateRfqStatus(rfqNo, "流标", { failedAt: new Date().toISOString() });
}

// 开启新一轮询价：直接进入新一轮配置页（R19.3 - 任意状态可由采购员主动触发）。
function startNewRoundForRfq(rfqNo) {
  if (rfqNo) state.selectedRfq = rfqNo;
  setPage("new-round");
}

// 关闭 RFQ 并退回 PR：RFQ → 已取消，关联 PR 状态回到「待询价」（R19.4）。
function closeRfqAndReturnPr(rfqNo) {
  if (!rfqNo) { showToast("无法识别询价单编号"); return; }
  const rfq = rfqs.find((r) => r[0] === rfqNo);
  if (!rfq) { showToast(`RFQ ${rfqNo} 不存在`); return; }
  const prNo = rfq[2];
  // 推进 RFQ 至已取消（updateRfqStatus 内部会触发 toast + render）
  updateRfqStatus(rfqNo, "已取消");
  // 同步将关联 PR 状态恢复为「待询价」（R19.4）
  if (prNo) {
    updatePrStatus(prNo, "待询价");
    showToast(`已关闭 ${rfqNo} 并将 ${prNo} 退回至「待询价」`);
  }
}

function contractFlow(status) {
  const steps = [
    ["合同草稿", "选择已审批完成 RFQ 并填写合同申请"],
    ["外部审批推送中", "将合同申请推送至 Worklife BPM"],
    ["Worklife BPM审批中", "Worklife BPM 合同审批中，等待审批结果回传"],
    ["Worklife BPM审批通过", "Worklife BPM审批通过，进入待签署"],
    ["待签署", "选择电子签或上传线下签署归档"],
    ["电子签署中", "采购方与供应商电子签署"],
    ["合同完成", "合同归档并同步 PR 状态"],
  ];
  const order = ["合同草稿", "外部审批推送中", "Worklife BPM审批中", "Worklife BPM审批通过", "待签署", "电子签署中", "合同完成"];
  const current = order.indexOf(status);
  return `<div class="flow-steps">${steps.map(([name, desc], index) => {
    const stepIndex = order.indexOf(name);
    const cls = current > stepIndex ? "done" : current === stepIndex ? "active" : "";
    return `<div class="flow-step ${cls}"><strong>${index + 1}. ${name}</strong><span>${desc}</span></div>`;
  }).join("")}</div>`;
}
