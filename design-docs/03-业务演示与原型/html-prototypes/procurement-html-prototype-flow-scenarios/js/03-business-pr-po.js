// 03-business-pr-po.js
// 业务人员工作台、采购申请创建/跟踪、合同查看、PO创建和我的PO。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function businessOwnedPrs() {
  // 数据源切换为 allPrs()（含 state.dynamicPrs）以便运行时新增 PR 立即出现在
  // 「我的采购申请」列表中。design § 3.3；Requirements 22.3, 22.4
  return allPrs().filter((p) => p[5] === roleMeta.business.name);
}

function assignedBuyerForPr(pr) {
  if (!pr) return "-";
  if (["草稿", "审批中", "审批驳回"].includes(pr[7])) return "待审批通过后分配";
  return pr[0] === "PR-202605-007" ? "李娜" : "张伟";
}

// 业务人员工作台待办计数：审批驳回待修改 PR / 待发起 PO 的合同 / PO 付款异常 / 近 7 日完成项
// design § 3.5；Requirement 1.3
function businessTodoCounts() {
  const owned = allPrs().filter((p) => p[5] === roleMeta.business.name);
  const ownedPrNos = owned.map((p) => p[0]);
  return {
    rejected: owned.filter((p) => p[7] === "审批驳回").length,
    pendingPo: allContracts().filter((c) => {
      if (!ownedPrNos.includes(c[2])) return false;
      const status = state.contractStatusByNo[c[0]] || c[6];
      const archived = status === "合同已归档" || status === "合同完成";
      const hasPo = allPos().some((po) => po[2] === c[0] && po[6] !== "已取消");
      return archived && !hasPo;
    }).length,
    paymentExceptions: allPos().filter((po) =>
      ownedPrNos.includes(po[1]) && (po[6] === "同步失败" || po[7] === "付款失败")
    ).length,
    completedRecent: 3, // 演示用 mock，可在后续报表任务接入真实数据源
  };
}

// 业务人员工作台首页：4 类待办计数卡片 + 快捷操作 + 主流程速览
// design § 5.1；Requirements 1.2, 1.3, 1.4, 1.5
function businessDashboardPage() {
  const counts = businessTodoCounts();
  const cards = [
    {
      label: "审批驳回待修改 PR",
      value: counts.rejected,
      desc: "Worklife BPM 驳回，需修改后重新提交",
      page: "business-prs",
      filter: "approval-rejected",
      tone: counts.rejected > 0 ? "red" : "",
    },
    {
      label: "待发起 PO 的合同",
      value: counts.pendingPo,
      desc: "合同已归档但尚未生成 PO",
      page: "business-contracts",
      filter: "pending-po",
      tone: counts.pendingPo > 0 ? "orange" : "",
    },
    {
      label: "PO 付款异常",
      value: counts.paymentExceptions,
      desc: "同步失败或付款失败，需要跟进",
      page: "business-pos",
      filter: "payment-exception",
      tone: counts.paymentExceptions > 0 ? "red" : "",
    },
    {
      label: "近 7 日完成项",
      value: counts.completedRecent,
      desc: "PR 已归档 / PO 付款完成",
      page: "business-prs",
      filter: "recent-completed",
      tone: "green",
    },
  ];
  return `
    ${pageHead("我的工作台", "汇总本人 PR、合同、PO 和付款的待办与近 7 日完成项；点击卡片直接跳转过滤后的列表。", `
      <button class="btn primary" onclick="startNewPr()">创建采购申请单</button>
    `)}
    <div class="grid cols-4 dashboard-todo-cards">
      ${cards.map((card) => `
        <div class="metric clickable-card${card.tone ? " tone-" + card.tone : ""}"
             role="button" tabindex="0"
             onclick="setPage('${card.page}', { filter: '${card.filter}' })"
             onkeydown="if(event.key==='Enter'){setPage('${card.page}', { filter: '${card.filter}' })}">
          <div class="label">${card.label}</div>
          <div class="value">${card.value}</div>
          <div class="delta">${card.desc}</div>
        </div>
      `).join("")}
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>快捷操作</h3></div>
        <div class="actions">
          <button class="btn primary" onclick="startNewPr()">创建采购申请单</button>
          <button class="btn" onclick="setPage('business-prs')">查看我的采购申请</button>
          <button class="btn" onclick="setPage('business-contracts')">查看我的合同</button>
          <button class="btn" onclick="setPage('business-pos')">查看我的PO</button>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>主流程速览</h3></div>
        <div class="timeline">
          ${timeline("发起采购申请", "在采购系统填写并提交，由 Worklife BPM 审批")}
          ${timeline("审批通过+分配采购员", "采购员接手询价、核价、合同")}
          ${timeline("合同签署归档", "合同完成后由本人发起 PO")}
          ${timeline("PO+付款回传", "PO 审批 → 同步台账 → 付款完成")}
        </div>
      </div>
    </div>
  `;
}

function businessPrsPage() {
  const f = currentFilters();
  // 工作台卡片携带的 listFilter（Requirements 1.4 / 17.3）：
  //   approval-rejected → 仅展示「审批驳回」状态 PR
  //   pending-po        → 仅展示有「合同已归档但未生成 PO」的 PR
  //   payment-exception → 仅展示存在 PO 同步失败 / 付款失败 的 PR
  //   recent-completed  → 仅展示已完成（采购流程完成）PR
  const cardFilter = listFilterFor("business-prs");
  const cardFilterPredicate = (p) => {
    if (!cardFilter) return true;
    if (cardFilter === "approval-rejected") return p[7] === "审批驳回";
    if (cardFilter === "recent-completed") return p[7] === "采购流程完成" || prProcessStatus(p) === "采购流程完成";
    if (cardFilter === "pending-po") {
      return allContracts().some((c) => {
        if (c[2] !== p[0]) return false;
        const status = state.contractStatusByNo[c[0]] || c[6];
        const archived = status === "合同已归档" || status === "合同完成";
        const hasPo = allPos().some((po) => po[2] === c[0] && po[6] !== "已取消");
        return archived && !hasPo;
      });
    }
    if (cardFilter === "payment-exception") {
      return allPos().some((po) => po[1] === p[0] && (po[6] === "同步失败" || po[7] === "付款失败"));
    }
    return true;
  };
  const rows = businessOwnedPrs().filter((p) =>
    cardFilterPredicate(p) &&
    textIncludes([p[0], p[2]], f.f0) &&
    exactMatch(prProcessStatus(p), f.f1) &&
    exactMatch(prContractStatus(p[0], p[8]), f.f2) &&
    exactMatch(prPaymentStatus(p[0]), f.f3)
  );
  // 工作台跳转 banner：提示当前是过滤态，并提供「清除过滤」按钮
  const filterBannerMap = {
    "approval-rejected": "已过滤：仅展示审批驳回待修改 PR",
    "pending-po": "已过滤：仅展示合同已归档但尚未生成 PO 的 PR",
    "payment-exception": "已过滤：仅展示 PO 同步失败 / 付款失败 的 PR",
    "recent-completed": "已过滤：仅展示近期采购流程完成的 PR",
  };
  const filterBanner = cardFilter && filterBannerMap[cardFilter]
    ? `<div class="notice notice-filter" style="margin-bottom:14px;">${filterBannerMap[cardFilter]} <button class="btn link" onclick="setPage('business-prs', { clearFilter: true })">清除过滤</button></div>`
    : "";
  return `
    ${pageHead("我的采购申请", "业务人员在采购系统发起 PR，并跟踪 Worklife BPM 审批、采购员分配、合同、PO 和付款进展。", `
      <button class="btn primary" onclick="startNewPr()">创建采购申请单</button>
    `)}
    ${filterBanner}
    <div class="notice" style="margin-bottom:14px;">业务人员端不展示 RFQ。PR状态只表示申请单自身和采购流程阶段；合同状态、PO状态、付款状态分别独立展示，不混入 PR 状态。</div>
    ${filters([
      "PR号 / 需求内容",
      { label: "PR状态（采购流程）", options: stateOptions.pr },
      { label: "合同状态", options: stateOptions.contract },
      { label: "付款状态", options: stateOptions.payment },
    ])}
    ${tableWrap(["PR号", "部门", "需求摘要", "预算", "希望完成时间", "PR状态", "分配采购员", "合同状态", "PO状态", "已付款总额", "操作", "演示工具"], rows.map((p) => {
      // 审批中 PR 行 Demo Toolbar：模拟审批通过并分配采购员 / 模拟审批驳回。
      // Requirements 3.1, 3.2, 3.4, 22.2
      const demoCell = p[7] === "审批中"
        ? demoToolbar([
            { label: "模拟审批通过并分配采购员", primary: true, onClick: `updatePrStatus('${p[0]}', '待询价', { assignedBuyer: '张伟' })` },
            { label: "模拟审批驳回", onClick: `updatePrStatus('${p[0]}', '审批驳回', { rejectReason: '预算明细不完整，请补充后重提', rejectAt: new Date().toISOString() })` },
          ], { compact: true, title: "Demo" })
        : "-";
      return [
        `<button class="btn link" onclick="selectPr('${p[0]}','business-pr-detail')">${p[0]}</button>${
          p.bundleNo
            ? `<div class="hint" style="margin-top:4px;font-size:12px;color:var(--purple,#7c3aed);">已并入合集 <button class="btn link" onclick="selectPr('${p.bundleNo}','business-pr-detail')">${p.bundleNo}</button></div>`
            : ""
        }`,
        p[1],
        p[2],
        formatMoney(p.amount, p.currency),
        p[6],
        tag(prProcessStatus(p)),
        assignedBuyerForPr(p),
        tag(prContractStatus(p[0], p[8])),
        aggregatedPoStatus(p[0]),
        paidTotalForPr(p[0]),
        // R2.4：审批驳回 PR 行内提供「修改并重新提交」入口；非驳回状态保持原有「跟踪详情」
        p[7] === "审批驳回"
          ? `<button class="btn link" onclick="selectPr('${p[0]}','business-pr-detail')">跟踪详情</button><button class="btn link primary-link" onclick="editPrAndResubmit('${p[0]}')">修改并重新提交</button>`
          : `<button class="btn link" onclick="selectPr('${p[0]}','business-pr-detail')">跟踪详情</button>`,
        demoCell,
      ];
    }))}
  `;
}

function businessPrCreatePage() {
  const isSoleSupplier = state.prForm.isSoleSupplier === "是";
  const isBusinessCost = state.prForm.procurementType === "业务成本类采购";
  // R2.5：editingPrNo 已设置（修改并重新提交流程）时在页面顶部展示「修改驳回 PR」banner，
  // 帮助业务人员明确当前不是新建而是修改原 PR；提交后会更新原 PR 而非创建新条目。
  const editingPrNo = state.prForm.editingPrNo || "";
  const editingPr = editingPrNo ? allPrs().find((p) => p[0] === editingPrNo) : null;
  const editingBanner = editingPr ? `
    <div class="card" style="border-color:var(--orange,#f59e0b); background:#fffbeb; margin-bottom:14px;">
      <div class="card-title">
        <h3 style="color:var(--orange,#b45309);">✎ 正在修改并重新提交 PR ${editingPrNo}</h3>
        <span class="hint">${tag("审批驳回")}</span>
      </div>
      <div class="notice" style="border-left:4px solid var(--orange,#f59e0b); background:#fff; color:var(--ink);">
        <strong>原驳回原因：</strong>${editingPr.rejectReason || "预算明细不完整，请补充后重提"}
        <div style="margin-top:6px;color:var(--muted,#666);font-size:12px;">提交审批后该 PR 状态将回到「审批中」；保存草稿则置为「草稿」。</div>
      </div>
    </div>
  ` : "";
  const supplierTypeBlock = isSoleSupplier ? `
        ${controlledSelectField("供应商类型", ["市场部活动相关供应商", "客户指定供应商", "已有设备指定供应商", "其他"], state.prForm.supplierType, "supplierType")}
      ` : "";
  const businessCostBlock = isBusinessCost ? `
    <div style="height:16px"></div>
    <div class="card conditional-card">
      <div class="card-title"><h3>业务成本类采购信息</h3><span class="hint">采购类型为业务成本类采购时必填</span></div>
      <div class="form-grid">
        ${field("客户名称 Customer Name", "CDP重点客户A")}
        ${controlledSelectField("CDP公司抬头 CDP Group Title", ["CDP集团", "CDP上海公司", "CDP北京公司"], state.prForm.cdpGroupTitle, "cdpGroupTitle")}
        ${field("上传双盖章销售合同", "销售合同_双方盖章版.pdf")}
        ${field("CRM合同编号/订单编号", "CRM-ORD-202605-8891")}
        ${controlledSelectField("该采购预算是否体现在项目利润表中", ["是", "否"], state.prForm.pnlIncluded, "pnlIncluded")}
      </div>
    </div>
  ` : "";
  // 预算明细按币种聚合（design § 3.2；Requirements 2.7）
  const lines = Array.isArray(state.prForm.budgetLines) ? state.prForm.budgetLines : [];
  const lineRows = lines.map((l, idx) => {
    const total = (Number(l.qty) || 0) * (Number(l.unitPrice) || 0);
    return [
      String(idx + 1),
      l.item || "-",
      String(l.qty != null ? l.qty : "-"),
      l.unit || "-",
      String(l.unitPrice != null ? l.unitPrice : "-"),
      l.currency || "CNY",
      formatMoney(total, l.currency || "CNY"),
      l.remark || "",
      `<button class="btn link" onclick="openModal('businessBudgetLine')">编辑</button><button class="btn link" onclick="showToast('已上移')">上移</button><button class="btn link" onclick="showToast('已下移')">下移</button><button class="btn link danger-link" onclick="showToast('演示中已删除该行')">删除</button>`,
    ];
  });
  const aggregated = aggregateBudgetByCurrency(lines);
  const aggregateBlock = aggregated.length
    ? `<div class="notice" style="margin-top:14px; background:#f6f9ff;">
        <strong>预算汇总（按币种）：</strong>
        ${aggregated.map((a) => `<span class="tag blue" style="margin-left:8px;">${a.currency} 合计：${a.formatted}</span>`).join("")}
      </div>`
    : `<div class="notice" style="margin-top:14px;">尚未填写预算明细。</div>`;
  return `
    ${pageHead("创建采购申请单", "业务人员填写采购需求和预算明细，提交后进入 Worklife BPM 审批系统；审批通过后回传 PR 编号并分配采购员。")}
    ${editingBanner}
    ${summary(`新品发布会物料与搭建服务`, `${tag("草稿")} ${tag("待提交审批")}`, "演示数据：王敏 / 市场部 / 预算按币种聚合显示")}
    <div class="card">
      <div class="card-title"><h3>申请基础信息</h3><span class="hint">隐藏字段不参与提交和校验</span></div>
      <div class="form-grid">
        ${field("PR主题", "新品发布会物料与搭建服务")}
        ${field("申请日期", "2026-05-26")}
        ${field("PR编号", "提交审批后生成", true)}
        ${field("申请人", roleMeta.business.name, true)}
        ${field("申请部门", roleMeta.business.department, true)}
        ${field("Enduser", "王敏", true)}
        ${field("Department Head", "赵明", true)}
        ${field("成本中心 Cost Center", "MKT-2026-BRAND")}
        ${controlledSelectField("采购类型 Type", ["公司费用类采购", "业务成本类采购"], state.prForm.procurementType, "procurementType")}
        ${controlledSelectField("是否唯一供应商", ["否", "是"], state.prForm.isSoleSupplier, "isSoleSupplier")}
        ${supplierTypeBlock}
        ${textareaField("产品/服务需求", "新品发布会需要定制伴手礼、活动搭建物料和现场执行服务。")}
        ${field("附件", "活动方案.pdf / 设计参考图.zip")}
      </div>
      <label class="check-line" style="margin-top:12px;"><input type="checkbox" checked /> 确认采购不涉及社保挂靠或代缴</label>
    </div>
    ${businessCostBlock}
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>预估采购金额 Budget</h3><button class="btn" onclick="openModal('businessBudgetLine')">添加行</button></div>
      ${table(["序号", "产品/服务需求", "采购数量", "单位", "采购单价", "货币", "总价", "备注", "操作"], lineRows)}
      ${aggregateBlock}
      <div class="notice" style="margin-top:10px;">小计由数量 × 单价自动计算；币种默认 CNY，可按行维护（CNY / USD / EUR 各自一行汇总）。附件不允许上传可执行文件、脚本和高风险文件。</div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('business-prs')">取消</button>
      <button class="btn" onclick="submitBusinessPrDraft()">保存草稿</button>
      <button class="btn primary" onclick="submitBusinessPrApproval()">提交审批</button>
    </div>
  `;
}

function businessPrDetailPage() {
  const pr = findPr();
  const contract = contracts.find((c) => c[2] === pr[0]);
  const relatedPos = relatedPoRowsForPr(pr[0]);
  const canCreatePo = contract && (state.contractStatusByNo[contract[0]] || contract[6]) === "合同完成";
  // R2.4：审批驳回时在详情页顶部展示醒目的驳回原因 banner，并提供「修改并重新提交」入口。
  const isRejected = pr[7] === "审批驳回";
  const rejectReason = pr.rejectReason || "预算明细不完整，请补充后重提";
  const rejectBanner = isRejected ? `
    <div class="card" style="border-color:var(--red,#dc2626); background:#fff7f7; margin-bottom:16px;">
      <div class="card-title">
        <h3 style="color:var(--red,#dc2626);">⚠ Worklife BPM 审批驳回</h3>
        <span class="hint">${tag("审批驳回")}</span>
      </div>
      <div class="notice" style="border-left:4px solid var(--red,#dc2626); background:#fff; color:var(--ink);">
        <strong>驳回原因：</strong>${rejectReason}
        ${pr.rejectAt ? `<div style="margin-top:6px;color:var(--muted,#666);font-size:12px;">驳回时间：${pr.rejectAt}</div>` : ""}
      </div>
      <div class="actions" style="margin-top:12px;">
        <button class="btn primary" onclick="editPrAndResubmit('${pr[0]}')">修改并重新提交</button>
      </div>
    </div>
  ` : "";
  // R18.2：原始 PR 已并入合集时，详情页展示合并时间 / 合并人 / 合并原因
  const mergedIntoBundleBlock = pr.bundleNo ? `
    <div class="card">
      <div class="card-title"><h3>合集归属信息</h3><span class="hint">本 PR 已并入合集 <button class="btn link" onclick="selectPr('${pr.bundleNo}','business-pr-detail')">${pr.bundleNo}</button></span></div>
      ${infoGrid([
        ["所属合集", `<button class="btn link" onclick="selectPr('${pr.bundleNo}','business-pr-detail')">${pr.bundleNo}</button>`],
        ["合并时间", pr.bundleAt || "-"],
        ["合并人", pr.bundleOperator || "-"],
        ["合并原因", pr.bundleReason || "-"],
      ])}
    </div>
    <div style="height:16px"></div>
  ` : "";
  // R2.4：详情页操作区在驳回状态下显示「修改并重新提交」主按钮；其它状态保持原有入口。
  const detailActions = isRejected
    ? `
      <button class="btn" onclick="setPage('business-prs')">返回我的采购申请</button>
      <button class="btn primary" onclick="editPrAndResubmit('${pr[0]}')">修改并重新提交</button>
      <button class="btn" onclick="startNewPr()">创建新的PR</button>
    `
    : `
      <button class="btn" onclick="setPage('business-prs')">返回我的采购申请</button>
      <button class="btn primary" onclick="startNewPr()">创建新的PR</button>
    `;
  return `
    ${pageHead("采购申请单跟踪", "业务人员查看本人 PR 的审批、采购员分配、合同、PO 和付款闭环进展；RFQ 属于采购内部过程，本页不展示。", detailActions)}
    ${summary(`${pr[0]} · ${pr[2]}`, `${tag(prProcessStatus(pr))} ${tag(prContractStatus(pr[0], pr[8]))} ${tag(prPaymentStatus(pr[0]))}`, `申请人：${pr[5]} · 部门：${pr[1]} · 已付款总额：${paidTotalForPr(pr[0])}`)}
    ${rejectBanner}
    ${mergedIntoBundleBlock}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>PR基本信息</h3></div>
        ${infoGrid([
          ["PR编号", pr[0]],
          ["PR主题", pr[2]],
          ["申请日期", pr[0] === "PR-202605-026" ? "2026-05-26" : "2026-05-10"],
          ["申请人", pr[5]],
          ["申请部门", pr[1]],
          ["Enduser", "王敏"],
          ["Department Head", "赵明"],
          ["成本中心", "MKT-2026-BRAND"],
          ["采购类型", pr[0] === "PR-202605-026" ? "业务成本类采购" : "公司费用类采购"],
          ["是否唯一供应商", pr[0] === "PR-202605-026" ? "是" : "否"],
          ["供应商类型", pr[0] === "PR-202605-026" ? "客户指定供应商" : "-"],
          ["客户名称", pr[0] === "PR-202605-026" ? "CDP重点客户A" : "-"],
          ["CDP公司抬头", pr[0] === "PR-202605-026" ? "CDP集团" : "-"],
          ["双盖章销售合同", pr[0] === "PR-202605-026" ? "销售合同_双方盖章版.pdf" : "-"],
          ["CRM合同编号/订单编号", pr[0] === "PR-202605-026" ? "CRM-ORD-202605-8891" : "-"],
          ["项目利润表预算确认", pr[0] === "PR-202605-026" ? "是" : "-"],
          ["产品/服务需求", pr[0] === "PR-202605-026" ? "新品发布会需要定制伴手礼、活动搭建物料和现场执行服务。" : pr[2]],
          ["数量", pr[3]],
          ["预算", formatMoney(pr.amount, pr.currency)],
          ["希望完成时间", pr[6]],
          ["审批单号", pr[7] === "审批中" ? "AP-PR-202605-026" : "AP-PR-202605-001"],
          ["分配采购员", assignedBuyerForPr(pr)],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>下游单据</h3></div>
        ${table(["单据类型", "单据编号", "状态", "操作"], [
          ["合同", contract ? contract[0] : "-", tag(prContractStatus(pr[0], pr[8])), contract ? `<button class="btn link" onclick="selectContract('${contract[0]}','${pr[0]}')">查看合同</button>` : "-"],
          ["PO", relatedPos.length ? `${relatedPos.length} 个PO` : "-", tag(poApprovalStatus(relatedPos[0])), relatedPos.length ? `<button class="btn link" onclick="setPage('business-pos')">查看PO</button>` : `<button class="btn link" ${canCreatePo ? "" : "disabled"} onclick="setPage('business-po-create')">创建PO</button>`],
          ["付款", paidTotalForPr(pr[0]), tag(prPaymentStatus(pr[0])), relatedPos.length ? `<button class="btn link" onclick="setPage('business-pos')">查看付款</button>` : "-"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>预算明细</h3><span class="hint">已付款总额：${paidTotalForPr(pr[0])}</span></div>
        ${table(["产品/服务", "数量", "单位", "单价", "货币", "总价", "备注"], [
          ["定制伴手礼套装", "800", "套", "65", "CNY", "¥52,000", "含包装设计"],
          ["现场搭建服务", "1", "项", "26000", "CNY", "¥26,000", "含运输与安装"],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>审批信息</h3></div>
        ${infoGrid([
          ["外部审批编号", pr[7] === "审批中" ? "AP-PR-202605-026" : "AP-PR-202605-001"],
          ["审批状态", tag(pr[7] === "审批中" ? "审批中" : pr[7] === "审批驳回" ? "审批驳回" : "审批通过")],
          ["审批完成时间", pr[7] === "审批中" ? "待完成" : pr[7] === "审批驳回" ? (pr.rejectAt || "-") : "2026-05-10 14:30"],
          ["分配采购员", assignedBuyerForPr(pr)],
          ["驳回原因", pr[7] === "审批驳回" ? (pr.rejectReason || "预算明细不完整，请补充后重提") : "-"],
        ])}
      </div>
    </div>
  `;
}

function businessContractsPage() {
  // 数据源切换为 allContracts()，按业务人员相关 PR 过滤（design § 3.3；Requirements 3.5, 22.4）
  const rows = allContracts().filter((c) => {
    const pr = allPrs().find((p) => p[0] === c[2]);
    return pr && pr[5] === roleMeta.business.name;
  });
  return `
    ${pageHead("我的合同", "查看本人 PR 产生的合同；合同已归档后可在行内直接创建 PO。")}
    ${tableWrap(["合同编号", "合同名称", "关联PR", "供应商", "金额", "货币", "合同状态", "操作"], rows.map((c) => {
      const status = state.contractStatusByNo[c[0]] || c[6];
      // 「合同已归档」状态（含旧称「合同完成」）行内追加「创建PO」按钮（Requirement 3.5）
      const archived = status === "合同已归档" || status === "合同完成";
      const createPoBtn = archived
        ? `<button class="btn link primary-link" onclick="state.selectedPr='${c[2]}'; state.selectedContract='${c[0]}'; setPage('business-po-create')">创建PO</button>`
        : "";
      return [
        `<button class="btn link" onclick="selectContract('${c[0]}','${c[2]}')">${c[0]}</button>`,
        c[1],
        `<button class="btn link" onclick="selectPr('${c[2]}','business-pr-detail')">${c[2]}</button>`,
        c[4],
        moneyAmountOnly(c.amount),
        c.currency,
        tag(status),
        `<button class="btn link" onclick="selectContract('${c[0]}','${c[2]}')">查看详情</button>${createPoBtn}`,
      ];
    }))}
  `;
}

function businessPosPage() {
  const ownedPrNos = businessOwnedPrs().map((p) => p[0]);
  // 数据源切换为 allPos()，包含 dynamicPos + 静态 poRows（Requirements 22.4, 2.8）
  const rows = allPos().filter((po) => ownedPrNos.includes(po[1]));
  const completedContracts = allContracts().filter((c) => {
    const status = state.contractStatusByNo[c[0]] || c[6];
    return ownedPrNos.includes(c[2]) && (status === "合同已归档" || status === "合同完成");
  });
  return `
    ${pageHead("我的PO", "合同签署归档后，业务人员可在合同上创建 PO；PO 审批通过后同步台账系统并回传付款结果。")}
    <div class="card">
      <div class="card-title"><h3>可创建PO的合同</h3><span class="hint">仅合同完成后开放</span></div>
      ${table(["合同编号", "关联PR", "供应商", "合同金额", "付款状态", "操作"], completedContracts.map((c) => [
        c[0],
        `<button class="btn link" onclick="selectPr('${c[2]}','business-pr-detail')">${c[2]}</button>`,
        c[4],
        formatMoney(c.amount, c.currency),
        tag(prPaymentStatus(c[2])),
        `<button class="btn primary" onclick="state.selectedPr='${c[2]}'; state.selectedContract='${c[0]}'; setPage('business-po-create')">创建PO</button>`,
      ]))}
      ${completedContracts.length ? "" : `<div class="empty">暂无可创建 PO 的已完成合同。</div>`}
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>PO跟踪列表</h3></div>
      ${tableWrap(["PO编号", "关联PR", "合同编号", "供应商", "PO金额", "货币", "PO状态", "付款状态", "已付款金额", "操作"], rows.map((po) => [
        `<button class="btn link" onclick="selectPo('${po[0]}')">${po[0]}</button>`,
        `<button class="btn link" onclick="selectPr('${po[1]}','business-pr-detail')">${po[1]}</button>`,
        po[2],
        po[4],
        moneyAmountOnly(po.amount),
        po.currency,
        tag(poApprovalStatus(po)),
        tag(po[7]),
        formatMoney(paidAmountForPo(po), po.currency),
        `<button class="btn link" onclick="selectPo('${po[0]}')">查看详情</button>`,
      ]))}
      ${rows.length ? "" : `<div class="empty">暂无已创建的 PO。</div>`}
    </div>
  `;
}

function businessPoCreatePage() {
  // 来源合同：优先 selectedContract → 业务人员相关已归档合同 → 兜底 contracts[6]。
  const ownedPrNos = businessOwnedPrs().map((p) => p[0]);
  const archivedContracts = allContracts().filter((c) => {
    const status = state.contractStatusByNo[c[0]] || c[6];
    return ownedPrNos.includes(c[2]) && (status === "合同已归档" || status === "合同完成");
  });
  const contract = findContract() || archivedContracts[0] || contracts[6];
  const pr = findPr(contract[2]);

  // 同步 poForm.contractNo（首次进入或切换合同时重置默认值）。
  if (state.poForm.contractNo !== contract[0]) {
    selectPoCreateContract(contract[0]);
  }

  // === 合同摘要：合同金额 / 已用金额 / 可用金额（Requirements 10.1） ===
  const summaryAmount = contractAmountForSummary(contract);
  const usedAmount = usedContractAmount(contract[0]);
  const availableAmount = availableContractAmount(contract[0]);
  const currency = contract.currency || "CNY";

  // === 实时校验：当前 PO 金额是否超过可用余额（Requirements 10.2, 10.3） ===
  const inputAmount = Number(state.poForm.amount) || 0;
  const isOverAvailable = inputAmount > availableAmount;
  const overflowDiff = isOverAvailable ? inputAmount - availableAmount : 0;

  const overflowBanner = isOverAvailable ? `
    <div class="over-budget-banner" role="alert">
      <strong>⚠ PO金额超出合同可用余额</strong>
      当前PO金额 <strong>${formatMoney(inputAmount, currency)}</strong> 超出合同可用余额 <strong>${formatMoney(availableAmount, currency)}</strong>，差额 <strong>${formatMoney(overflowDiff, currency)}</strong>。请下调PO金额至可用范围内再提交。
    </div>
  ` : "";

  return `
    ${pageHead("创建PO", "业务人员基于已归档合同创建 PO，提交 Worklife BPM 审批；审批通过后同步台账系统。", `
      <button class="btn" onclick="setPage('business-pos')">返回我的PO</button>
    `)}
    ${summary(`来源合同：${contract[0]} · ${contract[1]}`, `${tag("合同已归档")} ${tag("PO草稿")}`, `关联 PR：${contract[2]} · 供应商：${contract[4]}`)}
    <div class="card">
      <div class="card-title"><h3>合同摘要</h3><span class="hint">PO 金额合计不得超过合同可用金额（已审批未取消 PO 累计扣减）</span></div>
      ${infoGrid([
        ["合同金额", formatMoney(summaryAmount, currency)],
        ["已用金额", formatMoney(usedAmount, currency)],
        ["可用金额", `<strong style="color:${availableAmount > 0 ? "var(--green, #15803d)" : "var(--red, #dc2626)"};">${formatMoney(availableAmount, currency)}</strong>`],
      ])}
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>PO基本信息</h3></div>
        <div class="form-grid">
          ${field("来源合同", contract[0], true)}
          ${field("关联PR", pr[0], true)}
          ${field("供应商", contract[4], true)}
          ${field("合同金额", moneyAmountOnly(summaryAmount), true)}
          ${field("货币", currency, true)}
          <div class="field${isOverAvailable ? " field-error" : ""}">
            <label>PO金额 <span class="hint">（不得超过可用金额 ${formatMoney(availableAmount, currency)}）</span></label>
            <input class="input" type="number" min="0" value="${state.poForm.amount}" onchange="setPoForm('amount', this.value)" />
          </div>
          <div class="field"><label>PO类型</label><select class="select" onchange="setPoForm('poType', this.value)">${["费用类PO", "业务类PO"].map((o) => `<option ${state.poForm.poType === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          <div class="field"><label>成本中心</label><input class="input" value="${state.poForm.costCenter || ""}" onchange="setPoForm('costCenter', this.value)" /></div>
          <div class="field"><label>销售订单号 <span class="hint">（业务类PO时必填）</span></label><input class="input" value="${state.poForm.salesOrderNo || ""}" onchange="setPoForm('salesOrderNo', this.value)" /></div>
          ${field("付款条款", state.poForm.paymentTerms || "验收完成后 30 天付款", true)}
          <div class="field"><label>PO支撑附件</label><input class="input" value="${state.poForm.attachment || ""}" onchange="setPoForm('attachment', this.value)" /></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>审批与付款信息</h3></div>
        ${infoGrid([
          ["PO状态", tag("草稿")],
          ["付款状态", tag("未付款")],
          ["创建人", roleMeta.business.name],
          ["审批系统", "Worklife BPM 审批系统"],
          ["台账系统", "审批通过后自动同步"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>PO明细</h3><button class="btn" onclick="openModal('businessPoLine')">添加明细</button></div>
      ${table(["项目", "数量", "单位", "单价", "金额", "币种", "归集对象", "操作"], [
        ["定制伴手礼套装", "800", "套", "65", formatMoney(52000, currency), currency, state.poForm.costCenter || "MKT-2026-BRAND", `<button class="btn link" onclick="openModal('businessPoLine')">编辑</button><button class="btn link danger-link" onclick="showToast('已删除该PO明细')">删除</button>`],
        ["现场搭建服务", "1", "项", "26000", formatMoney(26000, currency), currency, state.poForm.costCenter || "MKT-2026-BRAND", `<button class="btn link" onclick="openModal('businessPoLine')">编辑</button><button class="btn link danger-link" onclick="showToast('已删除该PO明细')">删除</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">费用类 PO 必须填写成本中心；业务类 PO 必须关联销售订单。PO 可拆分创建，金额合计不得超过合同可用金额。</div>
    </div>
    ${overflowBanner}
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('business-pos')">取消</button>
      <button class="btn" ${isOverAvailable ? "disabled" : ""} onclick="submitBusinessPoDraft()">保存草稿</button>
      <button class="btn primary" ${isOverAvailable ? "disabled" : ""} onclick="submitBusinessPoApproval()">提交 Worklife BPM 审批</button>
    </div>
  `;
}

// =====================================================================
// PO Create Form Helpers（PO 创建表单 — 受控字段 + 合同可用余额校验）
// design § 5.2 task 2.7；Requirements 3.6, 10.1, 10.2, 10.3, 10.4
// =====================================================================

// 受控字段写入：保持表单状态在 state.poForm 上，render() 后输入框回填值。
// 数值字段做容错：金额输入空字符串 / NaN 时回退为 0，避免 banner 计算抛错。
function setPoForm(key, value) {
  if (key === "amount") {
    const n = Number(String(value).replace(/[¥,\s]/g, ""));
    state.poForm.amount = Number.isFinite(n) && n >= 0 ? n : 0;
  } else {
    state.poForm[key] = value;
  }
  if (typeof render === "function") render();
}

// 切换来源合同时同步带出默认 PO 金额（默认设为合同可用金额，便于演示一次性
// 创建覆盖合同剩余额度的 PO；用户可手动下调）。
function selectPoCreateContract(contractNo) {
  state.poForm.contractNo = contractNo;
  state.poForm.amount = availableContractAmount(contractNo);
  state.poForm.poNo = "";
}

// 合同金额：优先取派生属性 c.amount（enrichMoneyRow 已挂），否则解析 c[5]。
function contractAmountForSummary(contract) {
  if (!contract) return 0;
  if (Number.isFinite(contract.amount) && contract.amount > 0) return contract.amount;
  return parseAmount(contract[5]);
}

// 已用金额：从 allPos() 取该合同下「未取消」且「已审批」的 PO 金额合计。
// 「已审批」语义：PO 状态不在 ["草稿", "审批中", "审批驳回"] 之列；其余审批
// 后状态（已生成 / 同步中 / 已同步 / 同步失败 / 待付款 / 付款中 / 部分付款 /
// 付款完成 / 付款失败）均计入已用。已取消 PO 不计入（Requirements 10.4）。
function usedContractAmount(contractNo) {
  if (!contractNo) return 0;
  const pendingApprovalStates = new Set(["草稿", "审批中", "审批驳回"]);
  return allPos()
    .filter((po) => po && po[2] === contractNo)
    .filter((po) => po[6] !== "已取消" && !pendingApprovalStates.has(po[6]))
    .reduce((sum, po) => {
      const amt = Number.isFinite(po.amount) ? po.amount : parseAmount(po[5]);
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0);
}

// 可用余额 = 合同金额 - 已用金额（最低不小于 0）。
// design § 5.1；Requirements 10.1, 10.2, 10.3, 10.4
function availableContractAmount(contractNo) {
  const contract = allContracts().find((c) => c[0] === contractNo);
  if (!contract) return 0;
  const total = contractAmountForSummary(contract);
  const used = usedContractAmount(contractNo);
  const remaining = total - used;
  return remaining > 0 ? remaining : 0;
}

// 生成下一个 PO 编号：基于 allPos() 中 PO-yyyymm-NNN 序号顺延。
// 演示数据已用到 PO-202605-009 / PO-202605-010，所以新建会从下一序号起。
function nextPoNo(yyyymm = "202605") {
  const prefix = `PO-${yyyymm}-`;
  let maxSeq = 0;
  allPos().forEach((p) => {
    if (!p || typeof p[0] !== "string") return;
    if (!p[0].startsWith(prefix)) return;
    const seq = Number(p[0].slice(prefix.length));
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  });
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

// 构造业务人员端 PO 记录，列结构与 poRows 静态数组对齐：
// [poNo, prNo, contractNo, rfqNo, supplier, amount(formatted string), status, paymentStatus, remark]
function buildBusinessPoRecord(status) {
  const pf = state.poForm;
  const contract = allContracts().find((c) => c[0] === pf.contractNo);
  const currency = contract?.currency || "CNY";
  const amount = Number(pf.amount) || 0;
  const poNo = nextPoNo();
  const record = [
    poNo,
    contract ? contract[2] : "-",       // 关联 PR
    contract ? contract[0] : pf.contractNo,
    contract ? contract[3] : "-",       // 关联 RFQ
    contract ? contract[4] : "-",       // 供应商
    formatMoney(amount, currency),       // 金额（带货币符号字符串，与既有列对齐）
    status,                              // PO 状态
    "未付款",                           // 付款状态
    pf.poType === "业务类PO" ? `业务类PO · 销售订单 ${pf.salesOrderNo || "-"}` : `费用类PO · 成本中心 ${pf.costCenter || "-"}`,
  ];
  enrichMoneyRow(record, 5);
  return record;
}

// 保存草稿：状态 = 草稿。toast 文案带 PO 编号；返回业务人员 PO 列表。
// Requirements 16.3, 16.4
function submitBusinessPoDraft() {
  const pf = state.poForm;
  if (!pf.contractNo) {
    showToast("未选择来源合同，无法创建PO");
    return;
  }
  if (Number(pf.amount) <= 0) {
    showToast("请填写大于 0 的 PO 金额");
    return;
  }
  if (Number(pf.amount) > availableContractAmount(pf.contractNo)) {
    showToast("PO 金额超过合同可用余额，请下调后再保存");
    return;
  }
  const record = buildBusinessPoRecord("草稿");
  addDynamicPo(record);
  showToast(`${record[0]} 已保存为草稿`);
  state.poForm.amount = 0;
  state.poForm.poNo = "";
  setPage("business-pos");
}

// 提交审批：状态 = 审批中。toast 文案带 PO 编号；返回业务人员 PO 列表。
// Requirements 3.6, 16.3, 16.4
function submitBusinessPoApproval() {
  const pf = state.poForm;
  if (!pf.contractNo) {
    showToast("未选择来源合同，无法创建PO");
    return;
  }
  if (Number(pf.amount) <= 0) {
    showToast("请填写大于 0 的 PO 金额");
    return;
  }
  if (Number(pf.amount) > availableContractAmount(pf.contractNo)) {
    showToast("PO 金额超过合同可用余额，请下调后再提交");
    return;
  }
  const record = buildBusinessPoRecord("审批中");
  addDynamicPo(record);
  showToast(`${record[0]} 已提交 Worklife BPM 审批`);
  state.poForm.amount = 0;
  state.poForm.poNo = "";
  setPage("business-pos");
}

// 采购员工作台五类待办计数（design § 3.5；Requirement 5.1）
// 注：当前合同数据中「合同已归档」尚以原称「合同完成」存储（task 1.7 才会做术语统一），
// 所以这里以「在途」状态做交集，而不是用「已归档」做反向过滤。
