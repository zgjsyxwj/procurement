// 05-pr-rfq-price-review.js
// 采购申请单列表、RFQ 创建/详情、线下寻源、开标汇总、核价和核价审批状态。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function purchaseRequestsPage() {
  const f = currentFilters();
  // 数据源切换为 allPrs()（含 dynamicPrs 与 PRG 合集），保持采购员端列表实时反映新建合集（R6.4, R22.4）
  const rows = allPrs().map((p, i) => ({ p, i })).filter(({ p, i }) => {
    const prStatus = prProcessStatus(p);
    return textIncludes([p[0]], f.f0) &&
      textIncludes([p[2]], f.f1) &&
      textIncludes([p[5]], f.f2) &&
      textIncludes([p[1]], f.f3) &&
      exactMatch(prStatus, f.f4);
  });
  return `
    ${pageHead("采购申请单", "业务人员在采购系统发起 PR，Worklife BPM 审批通过并分配采购员后进入采购流程；多张 PR 可合并为 PR 合集后进入询价流程。", `
      <button class="btn" onclick="setPage('create-rfq')">创建询价管理单</button>
      <button class="btn primary" onclick="openMergePrBundleModal()">创建PR合集</button>
    `)}
    <div class="notice" style="margin-bottom:14px;">当前列表字段来自「表单设置 / 采购申请单表单」。搜索栏仅查询 PR 本身字段；合同状态、PO状态、付款状态保留在列表展示和详情页中，不作为本页搜索项。</div>
    ${filters([
      "采购申请单号",
      "主题",
      "申请人",
      "申请部门",
      { label: "PR单状态", options: stateOptions.pr },
    ])}
    ${tableWrap(["PR号", "PR类型", "部门", "内容摘要", "预算", "希望完成时间", "PR状态", "合同状态", "PO状态", "付款状态", "已付款总额", "操作"], rows.map(({ p, i }) => {
      // R18.1：原始 PR 已并入合集时在 PR 号下方展示「已并入合集 PRG-XXX」指引
      const bundleHint = p.bundleNo
        ? `<div class="hint" style="margin-top:4px;font-size:12px;color:var(--purple,#7c3aed);">已并入合集 <button class="btn link" onclick="selectPr('${p.bundleNo}')">${p.bundleNo}</button></div>`
        : "";
      return [
        `<button class="btn link" onclick="selectPr('${p[0]}')">${p[0]}</button>${bundleHint}`,
        tag(prType(p), isPrBundle(p) ? "purple" : "gray"),
        p[1], p[2], formatMoney(p.amount, p.currency), p[6],
        tag(prProcessStatus(p)), tag(prContractStatus(p[0], p[8])),
        tag(poApprovalStatus(relatedPoRowsForPr(p[0])[0])), tag(prPaymentStatus(p[0])),
        paidTotalForPr(p[0]),
        `<button class="btn link" onclick="selectPr('${p[0]}')">查看详情</button><button class="btn link" onclick="selectPr('${p[0]}','create-rfq')">创建询价管理单</button>`,
      ];
    }))}
  `;
}

function rfqsPage() {
  const f = currentFilters();
  const rows = rfqs.map((r, i) => ({ r, i })).filter(({ r, i }) => {
    // task 3.8 / R19.1：列表状态以 state.rfqStatusByNo 覆盖（含「流标」），未覆盖回落到 r[5]；主演示 RFQ 仍走 state.rfqStatus
    const status = r[0] === "RFQ-202605-001" ? state.rfqStatus : (state.rfqStatusByNo[r[0]] || r[5]);
    return textIncludes([r[0], r[1], r[2]], f.f0) &&
      exactMatch(status, f.f1) &&
      exactMatch(r[3], f.f2) &&
      exactMatch(r[4], f.f3);
  });
  return `
    ${pageHead("询价单管理", "管理从 RFQ 创建、报价、开标、核价到审批完成的全流程。", `
      <button class="btn primary" onclick="setPage('create-rfq')">创建询价单</button>
    `)}
    <div class="notice" style="margin-bottom:14px;">线下寻源独立入口已删除。请统一点击「创建询价单」，通过采购策略区分询比价、单一来源、定向采购和续约。</div>
    ${filters([
      "项目名称 / PR号",
      { label: "RFQ状态", options: stateOptions.rfq },
      { label: "采购策略", options: stateOptions.strategy },
      { label: "报价方式", options: stateOptions.quoteMode },
    ])}
    ${tableWrap(["RFQ编号", "项目名称", "PR号", "采购策略", "报价方式", "状态", "轮次", "供应商数", "操作"], rows.map(({ r, i }) => {
      const status = r[0] === "RFQ-202605-001" ? state.rfqStatus : (state.rfqStatusByNo[r[0]] || r[5]);
      return [
        r[0], `<button class="btn link" onclick="selectRfq('${r[0]}')">${r[1]}</button>`, r[2], r[3], tag(r[4]), tag(status), r[6], r[7], `<button class="btn link" onclick="selectRfq('${r[0]}')">查看</button><button class="btn link" onclick="selectRfq('${r[0]}','rfq-edit')">编辑</button>`,
      ];
    }))}
  `;
}

function createRfqPage() {
  const stepHtml = [
    createStepPr,
    createStepBase,
    createStepSchedule,
    createStepSuppliers,
    createStepConfirm,
  ][state.createStep - 1]();
  return `
    ${pageHead("创建询价单", "统一从 PR 或 PR 合集创建 RFQ；删除 RFQ 类型，通过采购策略决定供应商在线报价或采购员代录报价。")}
    <div class="card">
      ${steps(["选择采购申请单", "项目基本信息", "报价安排", "参与供应商", "确认发布"], state.createStep)}
      ${stepHtml}
      <div class="sticky-actions">
        <button class="btn" onclick="setPage('purchase-requests')">取消</button>
        <button class="btn" ${state.createStep === 1 ? "disabled" : ""} onclick="state.createStep=Math.max(1,state.createStep-1); render()">上一步</button>
        ${state.createStep < 5 ? `<button class="btn primary" onclick="state.createStep=Math.min(5,state.createStep+1); render()">下一步</button>` : `
          <button class="btn" onclick="state.rfqStatus='草稿'; setPage('rfq-detail')">保存草稿</button>
          <button class="btn primary" onclick="state.rfqStatus='报价中'; setPage('rfq-detail')">询比价发布并通知</button>
          <button class="btn" onclick="state.rfqStatus='报价中'; setPage('offline-sourcing')">保存并进入代录报价</button>
        `}
      </div>
    </div>
  `;
}

function offlineSourcingPage() {
  const backPage = state.role === "admin" ? "admin-rfqs" : "rfqs";
  const finishAction = state.role === "admin"
    ? `state.rfqStatus='已开标'; setPage('bid-summary')`
    : `state.rfqStatus='已开标'; setPage('bid-summary')`;
  return `
    ${pageHead("采购员代录报价", "用于单一来源、定向采购、续约策略；不通知供应商，由采购员录入供应商报价并上传附件。", `
      <button class="btn" onclick="setPage('${backPage}')">返回询价单查询</button>
      <button class="btn primary" onclick="${finishAction}">关闭报价</button>
    `)}
    ${summary("代录供应商报价", `${tag("采购员代录报价")} ${tag("报价中")}`, "适用于单一来源、定向采购、续约等不开放供应商端报价的采购场景")}
    <div class="card">
      ${steps(["关联采购申请单", "录入线下报价", "关闭报价"], 2)}
      <div class="form-grid">
        ${selectField("关联采购申请单", ["PRG-202605-001 / 办公与活动物料采购合集", "PR-202605-003 / 上海办公室绿植租摆服务", "PR-202605-008 / 仓储标签打印设备", "PR-202605-007 / 线下活动摄影服务"])}
        ${field("RFQ编号", "系统保存后自动生成", true)}
        ${field("项目名称", "上海办公室绿植租摆服务")}
        ${selectField("采购策略", ["单一来源", "定向采购", "续约"])}
        ${field("采购员", "张伟")}
        ${field("采购公司", "CDP集团")}
        ${textareaField("代录说明", "供应商通过邮件提供报价，采购员在系统内代录报价明细并上传报价附件，用于后续核价审批和合同流程。")}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>供应商报价</h3><div class="btn-row"><a class="btn" href="file:///Users/qing/Documents/caigou/供应商报价单模版.xlsx">下载模板</a><button class="btn primary" onclick="openModal('offlineQuote')">代录供应商报价</button></div></div>
      ${table(["供应商", "联系人", "电话/邮箱", "报价附件", "物料/服务", "数量", "单位", "未税单价", "税率", "含税小计", "状态", "操作"], [
        ["上海博夷信息技术有限公司", "沈家伟", "13321832330 / jerry.shen@iboye.com", "上海博夷_报价邮件.pdf", "云监控订阅服务", "12", "月", "¥5,030", "6%", "¥64,000", tag("已代录", "green"), `<button class="btn link" onclick="openModal('offlineQuote')">编辑</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">代录报价必须上传供应商报价附件。保存后系统不发送供应商在线报价待办，也不触发 RFQ 发布邮件；点击「关闭报价」后，系统记录报价截止流水并立即进入已开标流程。</div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('${backPage}')">取消</button>
      <button class="btn">保存草稿</button>
      <button class="btn primary" onclick="${finishAction}">关闭报价</button>
    </div>
  `;
}

function createStepPr() {
  const f = currentFilters();
  // Requirement 6.1, 6.2：数据源切换为 allPrs()，过滤 prProcessStatus 为「待询价」或「询价中」
  // R18.1：原始 PR 已并入合集（pr.bundleNo 存在）则不再作为可选来源出现，由 PRG 合集代表
  const sourcePrs = allPrs().filter((p) => {
    if (p.bundleNo) return false;
    const status = prProcessStatus(p);
    return status === "待询价" || status === "询价中";
  });
  const allRows = sourcePrs.map((p) => {
    const isBundle = String(p[0]).startsWith("PRG-") || p[9] === "PR合集";
    const prType = isBundle ? "PR合集" : "普通PR";
    const typeColor = isBundle ? "purple" : "gray";
    const checked = p[0] === "PR-202605-001";
    const radio = `<input type="radio" name="create-rfq-pr" ${checked ? "checked" : ""} />`;
    return {
      prNo: p[0],
      dept: p[1],
      summary: p[2],
      budget: formatMoney(p.amount, p.currency),
      requester: p[5],
      expect: p[6],
      prType,
      cells: [radio, p[0], tag(prType, typeColor), p[1], p[2], formatMoney(p.amount, p.currency), p[5], p[6]],
    };
  });
  const rows = allRows.filter((row) =>
    textIncludes([row.prNo], f.f0) &&
    textIncludes([row.summary], f.f1) &&
    textIncludes([row.dept], f.f2) &&
    exactMatch(row.prType, f.f3)
  );
  const tableRows = rows.map((row) => row.cells);
  return `
    <div class="notice">选择已审批通过并分配给当前采购员的采购申请单或采购申请单合集，系统会自动带出预算、部门、申请人和需求内容；业务成本类 PR 同时带出 CDP 公司抬头。PR 合集与普通 PR 一样可以作为 RFQ 来源。</div>
    <div style="height:14px"></div>
    ${filters([
      "PR号",
      "需求摘要",
      "部门",
      { label: "PR类型", options: ["普通PR", "PR合集"] },
    ])}
    ${table(["选择", "PR号", "类型", "部门", "内容", "预算", "申请人", "希望完成时间"], tableRows)}
    ${rows.length === 0 ? `<div class="notice" style="margin-top:12px;">没有符合筛选条件的采购申请单，请调整筛选条件或返回工作台等待新的 PR 分配。</div>` : ""}
  `;
}

function createStepBase() {
  return `
    <div class="form-grid">
      ${field("项目名称", "2026 年品牌活动礼品采购")}
      ${field("PR号", "PR-202605-001", true)}
      ${field("项目预算", "150000")}
      ${selectField("是否向供应商展示预算", ["否", "是"])}
      ${selectField("CDP公司抬头", ["CDP China Holding", "CDP Shanghai", "CDP Beijing"])}
      ${field("采购员", "张伟", true)}
      ${textareaField("项目需求概述", "采购定制帆布袋与礼盒包装服务，用于 2026 年品牌活动。")}
    </div>
    <div style="height:14px"></div>
    ${buyerQuoteContentSettings()}
  `;
}

function createStepSchedule() {
  return `
    <div class="form-grid">
      ${selectField("采购策略", ["询比价", "单一来源", "定向采购", "续约"])}
      ${field("可报价开始时间", "2026-05-06 09:00")}
      ${field("可报价结束时间", "2026-05-12 18:00")}
      ${field("开标时间", "2026-05-13 10:00")}
      <div class="notice full">校验规则：开标时间必须晚于报价结束时间；单一来源、定向采购、续约只能选择一家供应商，且不通知供应商、不生成供应商端报价待办。</div>
    </div>
  `;
}

function buyerQuoteContentSettings() {
  return `
    <div class="card soft">
      <div class="card-title"><h3>报价内容设置</h3><button class="btn" onclick="openModal('buyerQuoteLine')">添加报价明细行</button></div>
      <div class="notice" style="margin-bottom:14px;">采购员在询价单中先设置本次希望供应商报价的标准明细行。供应商报价时默认带出这些行，同时允许供应商新增自由报价行；核价时可将供应商自由报价行映射回标准明细行进行比价。</div>
      ${table(["序号", "物料/服务名称", "数量", "单价", "小计", "服务/交货天数", "备注", "操作"], [
        ["1", `<input class="input" value="定制帆布袋" />`, `<input class="input" value="3000" />`, `<input class="input" value="18.00" />`, `<input class="input" value="54,000.00" readonly />`, `<input class="input" value="18天" />`, `<input class="input" value="带品牌 LOGO，含打样" />`, `<button class="btn link" onclick="openModal('buyerQuoteLine')">编辑</button><button class="btn link danger" onclick="showToast('已删除该报价明细行')">删除</button>`],
        ["2", `<input class="input" value="礼盒包装服务" />`, `<input class="input" value="3000" />`, `<input class="input" value="4.50" />`, `<input class="input" value="13,500.00" readonly />`, `<input class="input" value="15天" />`, `<input class="input" value="含包装设计与装箱" />`, `<button class="btn link" onclick="openModal('buyerQuoteLine')">编辑</button><button class="btn link danger" onclick="showToast('已删除该报价明细行')">删除</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">控制规则：至少保留 1 行报价明细；小计 = 数量 × 单价，页面自动计算；删除行需二次确认，已经发布的 RFQ 不允许直接删除已报价明细，只能开启变更记录或新一轮报价。</div>
    </div>
  `;
}

function createStepSuppliers() {
  return `
    <div class="card">
      <div class="card-title"><h3>参与供应商</h3><span class="hint">仅展示合作中且证件状态可参与询价的供应商</span></div>
      <div class="filters compact">
        <div class="filter-fields">
          <input class="input" placeholder="按供应商名称搜索" />
          <select class="select">
            <option>销售模式</option>
            <option>全部</option>
            <option>代理商</option>
            <option>经销商</option>
          </select>
          <select class="select">
            <option>证件状态</option>
            <option>全部</option>
            <option>正常</option>
            <option>即将到期</option>
          </select>
        </div>
        <div class="filter-actions">
          <button class="btn primary">筛选</button>
          <button class="btn ghost reset-btn">重置</button>
        </div>
      </div>
      ${table(["选择", "供应商名称", "销售模式", "证件状态", "通知联系人"], [
          [`<input type="checkbox" checked />`, "上海博夷信息技术有限公司", "代理商", tag("正常"), `<select class="select"><option>沈家伟 / jerry.shen@iboye.com</option><option>邹钰 / zoe.zou@insee-tech.com</option></select>`],
          [`<input type="checkbox" checked />`, "山西德利仁信息技术服务有限公司", "经销商", tag("正常"), `<select class="select"><option>高阳阳 / 1542533389@qq.com</option><option>王宁 / finance@deliren.com</option></select>`],
          [`<input type="checkbox" checked />`, "上海乐尔芙农业科技有限公司", "代理商", tag("正常"), `<select class="select"><option>程琳 / chenglin@example.com</option><option>陆佳 / finance@leerfu.com</option></select>`],
          [`<input type="checkbox" />`, "厦门玉树陶朱文化发展有限公司", "经销商", tag("即将到期"), `<select class="select"><option>沈荣峰 / shenrf@example.com</option><option>陈佳 / chen.jia@example.com</option></select>`],
        ])}
      <div class="notice" style="margin-top:14px;">询比价：可选择多家供应商，必须指定通知联系人并发送询价邮件。单一来源/定向采购/续约：仅允许保留一家供应商，不发送邮件，保存后进入「报价中」，由采购员代录报价。</div>
    </div>
  `;
}

function createStepConfirm() {
  return `
    <div class="grid cols-2">
      <div class="notice"><strong>RFQ 摘要</strong><br/>项目：2026 年品牌活动礼品采购<br/>PR：PR-202605-001<br/>预算：¥150,000<br/>CDP公司抬头：CDP China Holding<br/>策略：询比价</div>
      <div class="notice"><strong>报价安排</strong><br/>报价时间：2026-05-06 09:00 ~ 2026-05-12 18:00<br/>开标时间：2026-05-13 10:00<br/>参与供应商：3 家<br/>报价方式：供应商在线报价</div>
    </div>
    <div style="height:14px"></div>
    ${createStepSuppliers()}
  `;
}

function rfqDetailPage() {
  const rfq = findRfq();
  const pr = findPr(rfq[2]);
  const status = rfq[0] === "RFQ-202605-001" ? state.rfqStatus : (state.rfqStatusByNo[rfq[0]] || rfq[5]);
  // R6.6 / R19：供应商列表新增「已退回」状态行示例（红色按 STATUS_VOCAB 配置）。
  const supplierRows = [
    ["上海博夷信息技术有限公司", "沈家伟", "13321832330", "已报价", "2026-05-08 14:20", "否", `<button class="btn link" onclick="setPage('quote-detail')">报价详情</button><button class="btn link" onclick="openModal('returnQuote')">退回</button>`],
    ["山西德利仁信息技术服务有限公司", "高阳阳", "13301126143", "待报价", "-", "否", `<button class="btn link" onclick="setPage('proxy-quote')">代询价</button>`],
    ["上海乐尔芙农业科技有限公司", "程琳", "13901621696", "已报价", "2026-05-08 16:10", "是", `<button class="btn link" onclick="setPage('quote-detail')">报价详情</button>`],
    ["厦门玉树陶朱文化发展有限公司", "沈荣峰", "13601199087", "已退回", "2026-05-09 11:05", "否", `<button class="btn link" onclick="setPage('quote-detail')">查看退回原因</button>`],
  ];
  // task 3.8 Demo Toolbar：模拟全员未报价（推进 RFQ 至「流标」）。
  // 流标态隐藏「模拟全员未报价」，避免重复触发；流标态下保留按钮但置灰（R22.1, R22.2, R19.1）。
  const demoBar = demoToolbar([
    {
      label: "模拟全员未报价",
      onClick: `simulateRfqAllNoQuote('${rfq[0]}')`,
      disabled: status === "流标" || status === "已取消",
    },
  ], { title: "演示工具 · RFQ 流标分支" });
  return `
    ${summary(`${rfq[0]} · ${rfq[1]}`, `${tag(status)} ${tag(rfq[4])} ${tag(rfq[6], "outline")}`, `${rfq[2]} · 采购策略：${rfq[3]} · 供应商数：${rfq[7]}`, rfqActions(status))}
    ${demoBar}
    <div class="card">
      ${rfqProgress(status)}
      <div style="height:16px"></div>
      ${infoGrid([
        ["项目预算", formatMoney(pr.amount, pr.currency)],
        ["是否展示预算", "否"],
        ["采购公司", "CDP集团"],
        ["采购员", "张伟"],
        ["可报价时间", "2026-05-06 09:00 ~ 2026-05-12 18:00"],
        ["开标时间", "2026-05-13 10:00"],
        ["项目需求概述", `${rfq[1]}，来源 ${rfq[2]}，业务申请人 ${pr[5]}。`],
      ])}
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>参与供应商</h3></div>
        ${table(["供应商名称", "通知人", "联系电话", "报价状态", "提交时间", "代询价", "操作"], supplierRows.map((r) => [r[0], r[1], r[2], tag(r[3]), r[4], r[5] === "是" ? tag("代询价", "blue") : tag("否", "gray"), r[6]]))}
      </div>
      <div class="card">
        <div class="card-title"><h3>轮次与邮件记录</h3></div>
        <div class="timeline">
          ${timeline("第1轮报价已发布", "2026-05-06 09:00，通知 3 家供应商")}
          ${timeline("上海博夷已提交报价", "2026-05-08 14:20，邮件通知采购员")}
          ${timeline("上海乐尔芙由采购员代询价", "2026-05-08 16:10，已上传供应商报价附件")}
        </div>
      </div>
    </div>
  `;
}

function rfqActions(status = state.rfqStatus) {
  const contractListPage = state.role === "admin" ? "admin-contracts" : "contracts";
  const rfqNo = state.selectedRfq || "";
  // R19.3：「开启新一轮询价」入口在任意状态下都可由采购员主动触发，不强制必须先「流标」
  const newRoundBtn = `<button class="btn" onclick="startNewRoundForRfq('${rfqNo}')">开启新一轮询价</button>`;
  // R19.1, R19.2, R19.4：流标态下展示两个操作
  if (status === "流标") {
    return `${newRoundBtn}<button class="btn primary" onclick="closeRfqAndReturnPr('${rfqNo}')">关闭RFQ并退回PR</button>`;
  }
  if (status === "报价中") {
    return `<button class="btn" onclick="setPage('rfq-edit')">编辑询价内容</button><button class="btn primary" onclick="state.rfqStatus='已开标'; setPage('bid-summary')">关闭报价</button>${newRoundBtn}<button class="btn danger" onclick="state.rfqStatus='已取消'; render()">取消询价单</button>`;
  }
  if (status === "报价截止") {
    return `<button class="btn primary" onclick="state.rfqStatus='已开标'; setPage('bid-summary')">开标并进入待核价</button>${newRoundBtn}<button class="btn danger">取消询价单</button>`;
  }
  if (status === "已开标") {
    return `<button class="btn primary" onclick="setPage('price-review')">进入核价流程</button><button class="btn" onclick="setPage('bid-summary')">查看开标汇总</button>${newRoundBtn}`;
  }
  if (status === "核价中") {
    return `<button class="btn primary" onclick="setPage('price-review')">进入核价</button>${newRoundBtn}`;
  }
  if (status === "审批中") {
    return `<button class="btn" onclick="setPage('approval-status')">查看审批状态</button>${newRoundBtn}`;
  }
  if (status === "已完成") {
    return `<button class="btn primary" onclick="setPage('${contractListPage}')">进入合同管理创建合同</button>`;
  }
  return `<button class="btn">查看记录</button>${newRoundBtn}`;
}

function rfqProgress(status = state.rfqStatus) {
  const steps = ["草稿", "报价中", "报价截止", "已开标", "核价中", "审批中", "已完成"];
  const idx = Math.max(0, steps.indexOf(status));
  return `<div class="progress">${steps
    .map((x, i) => `<div class="progress-item ${i < idx ? "done" : i === idx ? "active" : ""}"><span class="progress-dot"></span>${x}</div>${i < steps.length - 1 ? '<span class="progress-line"></span>' : ""}`)
    .join("")}</div>`;
}

function bidSummaryPage() {
  state.rfqStatus = state.rfqStatus === "报价截止" ? "已开标" : state.rfqStatus;
  return `
    ${pageHead("已开标 · 开标汇总", "已开标后先查看报价对比，再进入核价流程确定最终中标价。", `
      <button class="btn primary" onclick="state.rfqStatus='核价中'; setPage('price-review')">进入核价流程</button>
      <button class="btn" onclick="setPage('new-round')">开启新一轮报价</button>
      <button class="btn">导出报价对比表</button>
    `)}
    ${summary("RFQ-202605-001 · 第1轮", `${tag("已开标")} ${tag("待核价")} ${tag("已报价供应商 3 家", "green")}`, "项目：2026 年品牌活动礼品采购 · 未报价供应商 0 家")}
    <div class="card">
      <div class="card-title"><h3>物料维度报价对比</h3></div>
      <div class="table-wrap">
        <table class="quote-matrix">
          <thead><tr><th>物料/服务</th><th>上海博夷</th><th>山西德利仁</th><th>上海乐尔芙</th></tr></thead>
          <tbody>
            <tr><td>定制帆布袋</td><td>¥18.00 / ¥54,000 / 15天</td><td class="lowest">¥17.50 / ¥52,500 / 18天 最低价</td><td>¥19.20 / ¥57,600 / 12天</td></tr>
            <tr><td>礼盒包装服务</td><td class="lowest">¥4.50 / ¥13,500 / 15天 最低价</td><td>¥4.80 / ¥14,400 / 18天</td><td>¥4.70 / ¥14,100 / 12天</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>供应商维度汇总</h3></div>
      ${table(["供应商", "未税总额", "含税总额", "税率", "账期", "付款方式", "发票类型", "附件"], [
        ["上海博夷信息技术有限公司", "¥67,500", "¥71,550", "6%", "30天", "后结算", "增值税专用发票", "报价单.pdf"],
        ["山西德利仁信息技术服务有限公司", "¥66,900", "¥70,914", "6%", "45天", "后结算", "增值税专用发票", "报价单.xlsx"],
        ["上海乐尔芙农业科技有限公司", "¥71,700", "¥76,002", "6%", "30天", "预付", "普通发票", "供应商报价附件.pdf"],
      ])}
    </div>
  `;
}

function priceReviewMetricCards() {
  const cards = [
    ["项目预算", "¥150,000", "来自 PR 预算"],
    ["最低报价含税", "¥70,914", "山西德利仁方案"],
    ["最终核价总额", "¥70,914", "已按中标明细汇总"],
    ["预计节省", "¥79,086", "节省率 52.7%"],
  ];
  return `<div class="price-review-metrics">${cards.map(([label, value, rule]) => `
    <div class="metric">
      <div class="label">${label}</div>
      <div class="value">${value}</div>
      <div class="delta">${rule}</div>
    </div>
  `).join("")}</div>`;
}

// === 核价页数据源（Requirements 7.1-7.3） ===
// 三家候选供应商的报价明细 + 中标摘要，统一从 priceReviewSuppliers() 派生。
// 「最终中标供应商」单选切换时，priceReviewPage() 通过 state.selectedWinner 读取
// 当前供应商的明细行，重 render() 后实时刷新右侧明细数据区。
// 物料维度对比面板按 priceReviewItems() 分组展示，避免「需返回上一页才能看到物料对比」。
function priceReviewSuppliers() {
  return {
    deliren: {
      key: "deliren",
      name: "山西德利仁信息技术服务有限公司",
      shortName: "山西德利仁",
      totalUntaxed: 66900,
      totalTaxed: 70914,
      taxRate: "6%",
      delivery: "18天",
      paymentTerms: "45天后结算",
      summary: "总价最低，交付满足 PR 希望完成时间",
      lines: [
        { item: "定制帆布袋", qty: "3000", unit: "¥17.50", subtotal: "¥52,500", taxed: "¥55,650", delivery: "18天", finalPrice: "¥17.50 / ¥52,500" },
        { item: "礼盒包装服务", qty: "3000", unit: "¥4.80", subtotal: "¥14,400", taxed: "¥15,264", delivery: "18天", finalPrice: "¥4.80 / ¥14,400" },
      ],
    },
    boyi: {
      key: "boyi",
      name: "上海博夷信息技术有限公司",
      shortName: "上海博夷",
      totalUntaxed: 67500,
      totalTaxed: 71550,
      taxRate: "6%",
      delivery: "15天",
      paymentTerms: "30天后结算",
      summary: "交付较快，价格略高",
      lines: [
        { item: "定制帆布袋", qty: "3000", unit: "¥18.00", subtotal: "¥54,000", taxed: "¥57,240", delivery: "15天", finalPrice: "¥18.00 / ¥54,000" },
        { item: "礼盒包装服务", qty: "3000", unit: "¥4.50", subtotal: "¥13,500", taxed: "¥14,310", delivery: "15天", finalPrice: "¥4.50 / ¥13,500" },
      ],
    },
    leerfu: {
      key: "leerfu",
      name: "上海乐尔芙农业科技有限公司",
      shortName: "上海乐尔芙",
      totalUntaxed: 71700,
      totalTaxed: 76002,
      taxRate: "6%",
      delivery: "12天",
      paymentTerms: "预付",
      summary: "交付最快，但价格和付款条件不优",
      lines: [
        { item: "定制帆布袋", qty: "3000", unit: "¥19.20", subtotal: "¥57,600", taxed: "¥61,056", delivery: "12天", finalPrice: "¥19.20 / ¥57,600" },
        { item: "礼盒包装服务", qty: "3000", unit: "¥4.70", subtotal: "¥14,100", taxed: "¥14,946", delivery: "12天", finalPrice: "¥4.70 / ¥14,100" },
      ],
    },
  };
}

// 「物料维度对比」面板数据：按物料分组，每组列出各供应商单价 / 小计 / 交期。
// 高亮该物料各供应商中的最低单价行（按 lineLowestSupplier）。
function priceReviewItems() {
  const suppliers = priceReviewSuppliers();
  const itemNames = Array.from(
    new Set(
      Object.values(suppliers).flatMap((s) => s.lines.map((l) => l.item))
    )
  );
  return itemNames.map((item) => {
    const rows = Object.values(suppliers).map((s) => {
      const line = s.lines.find((l) => l.item === item);
      return { supplierKey: s.key, supplierName: s.shortName, line };
    }).filter((r) => r.line);
    const lowestKey = rows.reduce((min, r) => {
      const cur = parseFloat(r.line.unit.replace(/[^0-9.]/g, ""));
      const prev = min ? parseFloat(min.line.unit.replace(/[^0-9.]/g, "")) : Infinity;
      return cur < prev ? r : min;
    }, null);
    return { item, rows, lowestKey: lowestKey ? lowestKey.supplierKey : null };
  });
}

// 选择最终中标供应商：写入 state.selectedWinner，触发 render() 联动刷新明细数据区（R7.1）。
function chooseWinnerSupplier(key) {
  if (!key) return;
  state.selectedWinner = key;
  if (typeof render === "function") render();
}

// 切换「物料维度对比」可折叠面板（R7.2）。
function togglePriceCompare() {
  state.priceCompareCollapsed = !state.priceCompareCollapsed;
  if (typeof render === "function") render();
}

function priceReviewPage() {
  // 状态联动：「核价中」「审批中」「已驳回」三种均允许停留在核价页编辑（R7.5）。
  // 已驳回时不复位为「核价中」，以保留驳回展示态；其余状态归一为「核价中」。
  if (state.rfqStatus !== "审批中" && state.rfqStatus !== "已驳回") {
    state.rfqStatus = "核价中";
  }
  const rfqNo = state.selectedRfq || "RFQ-202605-001";
  const suppliers = priceReviewSuppliers();
  const winnerKey = suppliers[state.selectedWinner] ? state.selectedWinner : "deliren";
  const winner = suppliers[winnerKey];
  const adjustments = state.priceAdjustments[rfqNo] || [];
  const isRejected = state.rfqStatus === "已驳回";
  const submitDisabled = state.rfqStatus === "审批中" ? "disabled" : "";
  const submitLabel = isRejected ? "重新提交采购经理审批" : "提交采购经理审批";

  // 驳回提示 banner（R7.5）：显示先前改价记录作为「调整记录」并允许进一步编辑。
  const rejectBanner = isRejected
    ? `<div class="card" style="border-color:var(--red,#dc2626);background:#fff7f7;margin-bottom:16px;">
        <div class="card-title">
          <h3 style="color:var(--red,#dc2626);">⚠ 核价审批已驳回</h3>
          <span class="hint">${tag("已驳回")}</span>
        </div>
        <div class="notice" style="border-left:4px solid var(--red,#dc2626);background:#fff;color:var(--ink);">
          <strong>驳回原因：</strong>请补充供应商选择理由和拆分中标依据。
        </div>
        <div class="hint" style="margin-top:8px;">先前的改价记录已保留为下方「调整记录」，可继续编辑后重新提交。</div>
      </div>`
    : "";

  // 物料维度对比面板（R7.2, R7.3）：内嵌可折叠 details，无需返回上一页。
  const items = priceReviewItems();
  const compareOpen = state.priceCompareCollapsed ? "" : "open";
  const compareTable = `
    <table class="quote-matrix">
      <thead><tr><th>物料/服务</th>${Object.values(suppliers).map((s) => `<th>${s.shortName}</th>`).join("")}</tr></thead>
      <tbody>
        ${items.map((it) => `
          <tr>
            <td>${it.item}</td>
            ${Object.values(suppliers).map((s) => {
              const row = it.rows.find((r) => r.supplierKey === s.key);
              if (!row) return `<td class="empty">-</td>`;
              const cls = it.lowestKey === s.key ? "lowest" : "";
              const tail = it.lowestKey === s.key ? " 最低价" : "";
              return `<td class="${cls}">${row.line.unit} / ${row.line.subtotal} / ${row.line.delivery}${tail}</td>`;
            }).join("")}
          </tr>
        `).join("")}
      </tbody>
    </table>`;
  const comparePanel = `
    <details class="card price-review-compare" ${compareOpen} ontoggle="state.priceCompareCollapsed = !this.open;">
      <summary>
        <span class="card-title-inline"><strong>物料维度对比</strong><span class="hint">按物料分组对比各供应商单价 / 小计 / 交期</span></span>
        <span class="hint">点击展开 / 收起</span>
      </summary>
      <div class="table-wrap" style="margin-top:12px;">${compareTable}</div>
    </details>`;

  // 改价记录 / 调整记录展示（R7.4-7.5）：
  // 「核价中」展示「改价记录」（演示中或新增改价的累计结果）；
  // 「已驳回」复用同一记录展示为「调整记录」并提供继续编辑提示。
  const adjustHeading = isRejected ? "调整记录（先前改价记录已保留，可继续编辑）" : "改价记录";
  const adjustHtml = adjustments.length === 0
    ? `<div class="empty">暂无改价记录。</div>`
    : `${table(["供应商", "报价明细", "原单价", "原小计", "新单价", "新小计", "原因", "操作人 / 时间"],
        adjustments.map((a) => [
          a.supplier || "-",
          a.item || "-",
          a.originalUnit || "-",
          a.originalSubtotal || "-",
          a.newUnit || "-",
          a.newSubtotal || "-",
          a.reason || "-",
          `${a.operator || "采购员 张伟"} / ${(a.ts || "").replace("T", " ").slice(0, 16)}`,
        ])
      )}`;

  // 中标供应商单选选项（R7.1）：onchange 立即调用 chooseWinnerSupplier，重 render 后联动刷新右侧。
  const winnerOptions = Object.values(suppliers).map((s) => `
    <label class="winner-option ${winnerKey === s.key ? "selected" : ""}">
      <input type="radio" name="winnerSupplier" value="${s.key}" ${winnerKey === s.key ? "checked" : ""}
        onchange="chooseWinnerSupplier('${s.key}')" />
      <span>
        <strong>${s.name}</strong>
        <em>${formatMoney(s.totalTaxed)} · ${s.delivery} · ${s.paymentTerms}</em>
        <small>${s.summary}</small>
      </span>
    </label>
  `).join("");

  // 中标明细：根据当前 selectedWinner 实时刷新（R7.1）。
  const detailRows = winner.lines.map((l) => [
    winner.shortName, l.item, l.qty, l.unit, l.subtotal, winner.taxRate, l.taxed, l.delivery, l.finalPrice,
    `<button class="btn link" onclick="openPriceAdjustModal('${winner.shortName}', '${l.item} / ${l.qty}', '${l.unit}', '${l.subtotal}')">改价</button>`,
  ]);

  return `
    ${pageHead("核价总览", "集中查看报价明细、核价金额和审批信息。", `
      <button class="btn" onclick="setPage('bid-summary')">返回开标汇总</button>
      <button class="btn primary" onclick="openModal('priceReviewConfirm')" ${submitDisabled}>${submitLabel}</button>
    `)}
    ${rejectBanner}
    <div class="price-review-hero">
      <div>
        <div class="card-title"><h3>${rfqNo} · 2026 年品牌活动礼品采购</h3>${tag(state.rfqStatus)}</div>
        <div class="price-review-meta">
          <span>${state.selectedPr || "PR-202605-001"}</span>
          <span>采购员：张伟</span>
          <span>参与供应商：${Object.keys(suppliers).length} 家</span>
          <span>最终选择供应商：${winner.shortName}</span>
        </div>
        <div class="price-review-checks">
          ${tag("预算内", "green")}
          ${tag("附件完整", "green")}
          ${isRejected ? tag("驳回需重提", "red") : tag("待提交审批", "orange")}
        </div>
      </div>
      <div class="price-review-amount">
        <span>最终核价总额</span>
        <strong>${formatMoney(winner.totalTaxed)}</strong>
        <em>预算占用 ${(winner.totalTaxed / 150000 * 100).toFixed(1)}%</em>
      </div>
    </div>
    ${priceReviewMetricCards()}
    ${comparePanel}
    <div style="height:16px"></div>
    <div class="price-review-layout">
      <div class="card price-review-main-card price-review-detail-card">
        <div class="card-title">
          <h3>最终中标明细</h3>
          <div class="btn-row"><span class="hint">来源：${winner.name}报价</span><button class="btn primary" onclick="openModal('awardLine')">添加行</button></div>
        </div>
        <div class="price-review-table">
        ${table(["供应商", "物料/服务", "数量", "单价", "小计", "税率", "含税小计", "服务/交货天数", "最终成交价", "操作"], detailRows)}
        </div>
      </div>
      <div class="price-review-support">
        <div class="card price-review-supplier-card">
          <div class="card-title"><h3>最终中标供应商选择</h3></div>
          <div class="winner-options compact">
            ${winnerOptions}
          </div>
        </div>
        <div class="card">
          <div class="card-title"><h3>核价结论</h3></div>
          <div class="price-review-decision">
            <div><span>最终中标供应商</span><strong>${winner.shortName}</strong></div>
            <div><span>最终含税总额</span><strong>${formatMoney(winner.totalTaxed)}</strong></div>
            <div><span>PR预算</span><strong>¥150,000</strong></div>
            <div><span>预算占用</span><strong>${(winner.totalTaxed / 150000 * 100).toFixed(1)}%</strong></div>
          </div>
          <div class="field price-review-comment">
            <label>核价结论 / 审批说明</label>
            <textarea class="textarea">最终选择${winner.name}整单中标；总价最低，交付周期满足 PR 要求。</textarea>
          </div>
        </div>
        <div class="card soft">
          <div class="card-title"><h3>${adjustHeading}</h3>${isRejected ? `<button class="btn link" onclick="openPriceAdjustModal()">继续编辑改价</button>` : ""}</div>
          ${adjustHtml}
        </div>
      </div>
    </div>
  `;
}

function priceReviewQuotesPage() {
  return priceReviewPage();
}

// 打开「新增改价」弹窗（R7.4）：携带当前明细行的供应商、报价明细、原单价、原小计预填表单。
// 不传参数时（例如「继续编辑改价」按钮），表单留空由用户自行填写。
function openPriceAdjustModal(supplier, item, originalUnit, originalSubtotal) {
  state.priceAdjustForm = {
    supplier: supplier || "",
    item: item || "",
    originalUnit: originalUnit || "",
    originalSubtotal: originalSubtotal || "",
    newUnit: "",
    newSubtotal: "",
    reason: "",
  };
  openModal("priceAdjust");
}

// 设置改价弹窗字段（受控表单）。
function setPriceAdjustField(key, value) {
  state.priceAdjustForm = state.priceAdjustForm || {};
  state.priceAdjustForm[key] = value;
}

// 提交改价：把当前 state.priceAdjustForm 推入 state.priceAdjustments[rfqNo]（R7.4）。
// 提交后保留为「调整记录」基础数据，提交核价审批时通过 updateRfqStatus 二次写入 rfq.priceAdjustments。
function submitPriceAdjust() {
  const rfqNo = state.selectedRfq || "RFQ-202605-001";
  const form = state.priceAdjustForm || {};
  if (!state.priceAdjustments[rfqNo]) state.priceAdjustments[rfqNo] = [];
  state.priceAdjustments[rfqNo].push({
    ts: new Date().toISOString(),
    supplier: form.supplier || "山西德利仁",
    item: form.item || "定制帆布袋 / 3000",
    originalUnit: form.originalUnit || "¥17.50",
    originalSubtotal: form.originalSubtotal || "¥52,500",
    newUnit: form.newUnit || "¥17.20",
    newSubtotal: form.newSubtotal || "¥51,600",
    reason: form.reason || "谈判后供应商确认下调单价",
    operator: "采购员 张伟",
  });
  // 重置表单缓存避免下次再次打开时残留。
  state.priceAdjustForm = {
    supplier: "", item: "", originalUnit: "", originalSubtotal: "",
    newUnit: "", newSubtotal: "", reason: "",
  };
  showToast(`改价记录已保存（${rfqNo}）`);
  if (typeof render === "function") render();
}
