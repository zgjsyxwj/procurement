// 06-admin-report-settings.js
// 采购经理工作台、审批中心、报表、字段设置和表单设置。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function approvalStatusPage() {
  const contractListPage = state.role === "admin" ? "admin-contracts" : "contracts";
  return `
    ${pageHead("核价审批状态", "采购员提交核价结果后，可在本页跟踪采购经理审批状态。", `
      <button class="btn" onclick="setPage('rfq-detail')">返回询价单</button>
      <button class="btn primary" onclick="setPage('${contractListPage}')" ${state.rfqStatus === "已完成" ? "" : "disabled"}>进入合同管理</button>
    `)}
    ${summary("RFQ-202605-001 · 2026 年品牌活动礼品采购", `${tag(state.rfqStatus === "已完成" ? "已完成" : "审批中")}`, "提交人：张伟 · 审批人：采购经理 周敏 · 核价总额：¥70,914")}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>审批流转</h3></div>
        <div class="timeline">
          ${timeline("采购员提交核价审批", "2026-05-13 14:20 · 已提交核价说明与中标建议")}
          ${timeline("等待采购经理审批", state.rfqStatus === "已完成" ? "2026-05-13 15:10 · 审批通过" : "采购经理将在独立的采购经理端处理")}
          ${state.rfqStatus === "已完成" ? timeline("进入待建合同", "采购员可在合同管理中创建合同申请") : ""}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>核价摘要</h3></div>
        ${table(["物料", "中标供应商", "最终价", "小计"], [
          ["定制帆布袋", "山西德利仁", "¥17.50", "¥52,500"],
          ["礼盒包装服务", "上海博夷", "¥4.50", "¥13,500"],
        ])}
        <div class="notice" style="margin-top:14px;">审批动作仅在采购经理端展示。采购员端只显示审批状态和后续合同入口。</div>
      </div>
    </div>
  `;
}

function adminDashboard() {
  return `
    ${pageHead("采购经理工作台", "以报表视角查看采购规模、支出、流程效率和风险事项。")}
    ${metrics([["本月采购金额", "¥1,286,000", "查看支出分析", "admin-report-spend"], ["进行中采购", "28", "查看流程效率", "admin-report-process"], ["平均核价周期", "1.8天", "查看效率报表", "admin-report-process"], ["异常风险", "6", "查看风险报表", "admin-report-risks"]])}
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card clickable-card" role="button" tabindex="0" aria-label="支出概览，点击进入支出分析" onclick="if(!event.target.closest('button,a,input,select,textarea')) setPage('admin-report-spend')" onkeydown="if((event.key==='Enter'||event.key===' ')&&!event.target.closest('button,a,input,select,textarea')){event.preventDefault(); setPage('admin-report-spend')}">
        <div class="card-title"><h3>支出概览</h3><span class="hint">点击进入支出分析</span></div>
        ${table(["品类", "本月支出", "占比", "趋势"], [
          ["市场活动", "¥420,000", "32.7%", tag("上升", "orange")],
          ["IT与服务", "¥310,000", "24.1%", tag("稳定", "green")],
          ["行政办公", "¥188,000", "14.6%", tag("下降", "green")],
        ])}
      </div>
      <div class="card clickable-card" role="button" tabindex="0" aria-label="流程健康度，点击进入流程效率" onclick="if(!event.target.closest('button,a,input,select,textarea')) setPage('admin-report-process')" onkeydown="if((event.key==='Enter'||event.key===' ')&&!event.target.closest('button,a,input,select,textarea')){event.preventDefault(); setPage('admin-report-process')}">
        <div class="card-title"><h3>流程健康度</h3><span class="hint">点击进入流程效率</span></div>
        ${table(["环节", "当前积压", "平均耗时", "风险"], [
          ["PR待创建RFQ", "3", "0.9天", tag("正常", "green")],
          ["核价审批", state.rfqStatus === "审批中" ? "1" : "0", "1.2天", tag("正常", "green")],
          ["合同BPM审批", "4", "2.6天", tag("关注", "orange")],
        ])}
      </div>
    </div>
  `;
}

function adminApprovalPage(embedded = false) {
  const approvalTag = state.rfqStatus === "已完成" ? tag("已通过", "green") : tag("待审批", "orange");
  const body = `
    <div class="card">
      <div class="tabs">
        ${[["todo", "需要我审批"], ["mine", "我发起的"], ["done", "审批完成"]].map(([key, label]) => `<button class="tab-btn ${state.reviewTab === key ? "active" : ""}" onclick="state.reviewTab='${key}'; render()">${label}</button>`).join("")}
      </div>
      ${summary("RFQ-202605-001 · 2026 年品牌活动礼品采购", `${approvalTag}`, "采购员：张伟 · 预算：¥150,000 · 核价总额：¥70,914")}
      <div class="notice" style="margin: 0 0 14px;">
        关联采购申请单：<button class="btn link" onclick="selectPr('PR-202605-001','pr-detail')">PR-202605-001 · 查看PR详情</button>
      </div>
      <div class="grid cols-2">
        <div>
          <h3>核价结果</h3>
          <div class="card-title"><h3>最终中标供应商选择</h3></div>
          ${table(["选择", "供应商", "最终核价总额", "交付周期", "付款条件"], [
            [`<input type="radio" name="adminWinnerSupplier" checked />`, `${tag("最终选择", "green")} 山西德利仁信息技术服务有限公司`, "¥70,914", "18天", "45天后结算"],
            [`<input type="radio" name="adminWinnerSupplier" />`, "上海博夷信息技术有限公司", "¥71,550", "15天", "30天后结算"],
            [`<input type="radio" name="adminWinnerSupplier" />`, "上海乐尔芙农业科技有限公司", "¥76,002", "12天", "预付"],
          ])}
          <div style="height:12px"></div>
          <div class="card-title"><h3>最终中标明细</h3><button class="btn" onclick="openModal('awardLine')">添加行</button></div>
          ${table(["供应商", "物料/服务", "数量", "单价", "小计", "服务/交货天数", "最终成交价", "操作"], [
            ["山西德利仁", "定制帆布袋", "3000", "¥17.50", "¥52,500", "18天", "¥17.50 / ¥52,500", `<button class="btn link" onclick="openModal('priceAdjust')">改价</button>`],
            ["山西德利仁", "礼盒包装服务", "3000", "¥4.80", "¥14,400", "18天", "¥4.80 / ¥14,400", `<button class="btn link" onclick="openModal('priceAdjust')">改价</button>`],
          ])}
        </div>
        <div>
          <h3>审批依据</h3>
          ${infoGrid([
            ["PR号", `<button class="btn link" onclick="selectPr('PR-202605-001','pr-detail')">PR-202605-001</button>`],
            ["申请部门", "市场部"],
            ["申请人", "王敏"],
            ["采购策略", "询比价"],
            ["参与供应商", "3 家"],
            ["采购员说明", "推荐最终选择山西德利仁信息技术服务有限公司整单中标；总价最低，交付周期满足 PR 要求。"],
          ])}
        </div>
      </div>
      <div class="sticky-actions">
        ${state.rfqStatus === "已完成" ? `<button class="btn primary" onclick="setPage('admin-rfqs')">查看询价单查询</button>` : `<button class="btn danger" onclick="openModal('rejectApproval')">审批驳回</button><button class="btn primary" onclick="state.rfqStatus='已完成'; state.contractStatus='未创建'; openModal('approved')">审批通过</button>`}
      </div>
    </div>
  `;
  return embedded ? body : pageHead("审批中心", "核价审批作为审批中心的一种事项处理，默认进入需要我审批。") + body;
}

function adminDataSettingsPage() {
  return `
    ${pageHead("数据设置", "集中维护采购员账号、字段库、表单模板与字段数据字典。")}
    <div class="grid cols-3">
      <div class="card clickable-card" role="button" tabindex="0" onclick="setPage('admin-buyers')">
        <div class="card-title"><h3>采购员账号</h3></div>
        <p class="paragraph">维护采购员账号、启停状态、角色权限和所属组织。</p>
        <button class="btn primary">进入管理</button>
      </div>
      <div class="card clickable-card" role="button" tabindex="0" onclick="setPage('admin-data-change-review')">
        <div class="card-title"><h3>数据变更审批</h3></div>
        <p class="paragraph">采购员账号变更等数据类变更在此处统一通过 / 驳回，不与业务事项审批混用。</p>
        <button class="btn primary">进入审批</button>
      </div>
      <div class="card clickable-card" role="button" tabindex="0" onclick="setPage('admin-field-settings')">
        <div class="card-title"><h3>字段设置</h3></div>
        <p class="paragraph">管理 PR、供应商、证件、联系人等业务对象字段库。</p>
        <button class="btn primary">进入设置</button>
      </div>
      <div class="card clickable-card" role="button" tabindex="0" onclick="setPage('admin-form-settings')">
        <div class="card-title"><h3>表单设置</h3></div>
        <p class="paragraph">配置表单字段、分组、必填、显示条件和校验规则。</p>
        <button class="btn primary">进入配置</button>
      </div>
      <div class="card clickable-card" role="button" tabindex="0" onclick="setPage('admin-dictionary-settings')">
        <div class="card-title"><h3>字段数据管理</h3></div>
        <p class="paragraph">维护服务场景等多选字段的选项值，保存后供供应商创建和管理表单使用。</p>
        <button class="btn primary">进入维护</button>
      </div>
    </div>
  `;
}


function dictionarySettingsPage() {
  const rows = stateOptions.serviceScene.map((name, index) => [
    `SSC-${String(index + 1).padStart(3, "0")}`,
    name,
    "Supplier_Service_Scene",
    String(index + 1),
    tag("启用", "green"),
    `<button class="btn link" onclick="openModal('dictionaryOption')">编辑</button><button class="btn link danger-link" onclick="showToast('该选项已停用，新建供应商不再展示')">停用</button>`,
  ]);
  return `
    ${pageHead("字段数据管理", "维护供应商服务场景等字段选项，供字段设置中的多选字段引用。", `
      <button class="btn" onclick="setPage('admin-data-settings')">返回数据设置</button>
      <button class="btn primary" onclick="openModal('dictionaryOption')">新增选项</button>
    `)}
    <div class="card">
      <div class="card-title"><h3>Supplier_Service_Scene 服务场景选项</h3><span class="hint">供应商创建、编辑、详情和列表筛选共用</span></div>
      ${table(["选项编码", "选项名称", "字典编码", "排序", "状态", "操作"], rows)}
    </div>
  `;
}

// 采购员账号变更等数据类变更的审批中心子页（Requirements 8.3, 8.4, 11.4）。
// 同时供采购经理（admin）与采购员（buyer）使用：通过 / 驳回操作完全一致。
function adminDataChangeReviewPage() {
  const f = currentFilters();
  const rows = [
    ["采购员账号变更", "李娜 · 权限范围调整", "周敏", "2026-05-12 16:20", "待审批", "未超时"],
    ["采购员账号变更", "张伟 · 新增华东分组授权", "周敏", "2026-05-10 09:40", "待审批", "未超时"],
    ["采购员账号变更", "陈静 · 启用账号", "周敏", "2026-05-08 14:00", "已通过", "未超时"],
    ["采购员账号变更", "高阳阳 · 调整组织部门", "周敏", "2026-05-04 11:15", "已驳回", "已超时"],
  ].filter((r) =>
    textIncludes([r[1], r[2]], f.f0) &&
    exactMatch(r[0], f.f1) &&
    textIncludes([r[3]], f.f2) &&
    exactMatch(r[4], f.f3)
  );
  const opCell = (r) => r[4] === "待审批"
    ? `<button class="btn primary" onclick="showToast('${r[1].split(' · ')[0]} 数据变更已通过')">通过</button>
       <button class="btn danger" onclick="showToast('${r[1].split(' · ')[0]} 数据变更已驳回')">驳回</button>
       <button class="btn link" onclick="setPage('admin-buyers')">查看明细</button>`
    : `<button class="btn link" onclick="setPage('admin-buyers')">查看明细</button>`;
  return `
    ${pageHead("数据变更审批", "采购员账号变更等数据类变更在此处审批；与「业务事项审批」分流避免误处理。")}
    <div class="notice" style="margin-bottom:14px;">本页操作（通过 / 驳回）在采购经理端和采购员端完全一致；处理结果会同步至「采购员账号管理」。</div>
    ${filters([
      "对象 / 提交人",
      { label: "变更类型", options: ["采购员账号变更"] },
      "提交时间",
      { label: "审批状态", options: ["待审批", "已通过", "已驳回"] },
    ])}
    ${tableWrap(["变更类型", "对象 / 内容", "提交人", "提交时间", "当前状态", "超时标识", "操作"], rows.map((r) => [
      r[0], r[1], r[2], r[3], tag(r[4]), tag(r[5], r[5] === "已超时" ? "red" : "green"), opCell(r),
    ]))}
  `;
}

function reportNav(active) {
  const items = [
    ["admin-report-executive", "经营总览"],
    ["admin-report-spend", "支出分析"],
    ["admin-report-process", "流程效率"],
    ["admin-report-suppliers", "供应商分析"],
    ["admin-report-risks", "异常与风险"],
  ];
  return `<div class="tabs report-tabs">${items.map(([page, label]) => `<button class="tab-btn ${active === page ? "active" : ""}" onclick="setPage('${page}')">${label}</button>`).join("")}</div>`;
}

function reportFilters(extra = []) {
  return filters([
    { label: "时间范围", options: ["本月", "本季度", "本年", "自定义"] },
    "部门",
    { label: "金额口径", options: ["合同金额", "PO金额", "已付款金额", "核价金额", "PR预算"] },
    ...extra,
  ]);
}

function barList(items, page = "") {
  const max = Math.max(...items.map((item) => item[1]));
  return `<div class="bar-list">${items.map(([label, value, desc, color]) => {
    const width = Math.round((value / max) * 100);
    const action = page ? ` onclick="setPage('${page}')" role="button" tabindex="0"` : "";
    return `<div class="bar-row"${action}>
      <div class="bar-row-top"><strong>${label}</strong><span>${desc}</span></div>
      <div class="bar-track"><span class="${color || ""}" style="width:${width}%"></span></div>
    </div>`;
  }).join("")}</div>`;
}

function trendBars(items) {
  const max = Math.max(...items.map((item) => item[1]));
  return `<div class="trend-bars">${items.map(([label, value]) => {
    const height = Math.max(18, Math.round((value / max) * 150));
    return `<div class="trend-bar"><div class="trend-col" style="height:${height}px"></div><strong>${label}</strong><span>${value}</span></div>`;
  }).join("")}</div>`;
}

function progressLine(label, value, desc, type = "") {
  return `<div class="progress-line-card">
    <div class="bar-row-top"><strong>${label}</strong><span>${value}%</span></div>
    <div class="bar-track"><span class="${type}" style="width:${value}%"></span></div>
    <div class="hint">${desc}</div>
  </div>`;
}

const reportSpendRows = [
  ["PR-202605-008", "RFQ-202605-008", "-", "-", "运营部", "仓储标签打印设备", "南京云杉办公用品有限公司", "¥72,000", "¥72,000", "¥0", "¥0", "¥0", "¥0", "0%", "待建合同", "未生成", "未付款"],
  ["PR-202605-010", "RFQ-202605-010", "CON-202605-002", "-", "行政部", "办公室保洁外包", "上海办公伙伴有限公司", "¥120,000", "¥120,000", "¥120,000", "¥0", "¥0", "¥0", "0%", "Worklife BPM审批中", "未生成", "未付款"],
  ["PR-202605-016", "RFQ-202605-016", "CON-202605-008", "PO-202605-003", "运营部", "仓库打包耗材", "山西德利仁信息技术服务有限公司", "¥48,000", "¥48,000", "¥48,000", "¥48,000", "¥0", "¥0", "0%", "合同完成", "同步失败", "未付款"],
  ["PR-202605-018", "RFQ-202605-018", "CON-202605-010", "PO-202605-005", "品牌部", "品牌视觉设计服务", "北京远景会务服务有限公司", "¥110,000", "¥110,000", "¥110,000", "¥110,000", "¥0", "¥0", "0%", "合同完成", "已同步", "付款中"],
  ["PR-202605-013", "RFQ-202605-013", "CON-202605-005", "PO-202605-007", "行政部", "会议室设备采购", "南京云杉办公用品有限公司", "¥85,000", "¥85,000", "¥85,000", "¥85,000", "¥85,000", "¥0", "0%", "合同完成", "已同步", "付款完成"],
];

const reportRiskRows = [
  ["高", "PO同步失败", "PO-202605-003", "审计辅助服务", "财务部", "上海博夷信息技术有限公司", "张伟", "¥180,000", "同步失败", "2天", "补充供应商税号后重试", "po-detail"],
  ["高", "付款失败", "PO-202605-008", "候选人测评服务", "人力部", "上海博夷信息技术有限公司", "张伟", "¥38,000", "付款失败", "1天", "联系财务核对失败原因", "admin-pos"],
  ["中", "待建合同超期", "RFQ-202605-008", "仓储标签打印设备", "运营部", "南京云杉办公用品有限公司", "张伟", "¥72,000", "待建合同", "3天", "尽快创建合同申请", "admin-contracts"],
  ["中", "证件即将到期", "VD 0003", "供应商证件", "行政部", "厦门玉树陶朱文化发展有限公司", "李娜", "-", "即将到期", "15天", "通知供应商更新证件", "suppliers"],
  ["低", "审批临近SLA", "RFQ-202605-006", "客户答谢会物料", "销售部", "山西德利仁信息技术服务有限公司", "张伟", "¥88,000", "审批中", "20小时", "采购经理确认审批", "admin-approval"],
];

function adminReportExecutivePage() {
  return `
    ${pageHead("采购分析 · 经营总览", "面向高管和采购经理查看采购支出、预算占用、节省效果和风险概览。", `<button class="btn">导出看板</button>`)}
    ${reportNav("admin-report-executive")}
    ${reportFilters([{ label: "采购策略", options: stateOptions.strategy }, "供应商"])}
    ${metrics([
      ["总采购预算", "¥1,245,000", "PR 预算合计", "purchase-requests"],
      ["核价总额", "¥1,086,800", "中标核价明细含税金额", "admin-rfqs"],
      ["预计节省", "¥158,200", "节省率 12.7%", "admin-rfqs"],
      ["合同金额", "¥986,000", "合同处理中/已完成", "admin-contracts"],
      ["已付款金额", "¥260,000", "付款完成率 35.0%", "admin-pos"],
    ])}
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>月度采购支出趋势</h3><span class="hint">金额口径：合同金额</span></div>
        ${trendBars([["1月", 82], ["2月", 96], ["3月", 110], ["4月", 138], ["5月", 124], ["6月", 152]])}
      </div>
      <div class="card">
        <div class="card-title"><h3>预算与付款进度</h3></div>
        ${progressLine("预算占用率", 87, "核价总额 / PR预算", "blue")}
        ${progressLine("付款完成率", 35, "已付款金额 / PO金额", "green")}
        ${progressLine("风险事项处理率", 62, "已关闭风险 / 全部风险", "orange")}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-3">
      <div class="card">
        <div class="card-title"><h3>部门支出排行</h3></div>
        ${barList([["IT部", 280, "¥280,000"], ["市场部", 150, "¥150,000"], ["财务部", 180, "¥180,000"], ["行政部", 120, "¥120,000"], ["人力部", 96, "¥96,000"]], "admin-report-spend")}
      </div>
      <div class="card">
        <div class="card-title"><h3>供应商支出排行</h3></div>
        ${barList([["上海博夷", 180, "¥180,000"], ["上海办公伙伴", 165, "¥165,000"], ["北京远景", 96, "¥96,000"], ["南京云杉", 72, "¥72,000"], ["山西德利仁", 53, "¥52,500"]], "admin-report-suppliers")}
      </div>
      <div class="card">
        <div class="card-title"><h3>高风险事项</h3></div>
        ${table(["等级", "风险", "单据", "操作"], reportRiskRows.slice(0, 4).map((r) => [tag(r[0], r[0] === "高" ? "red" : "orange"), r[1], r[2], `<button class="btn link" onclick="setPage('${r[11]}')">处理</button>`]))}
      </div>
    </div>
  `;
}

function adminReportSpendPage() {
  const f = currentFilters();
  const rows = reportSpendRows.filter((r) =>
    textIncludes([r[4]], f.f1) &&
    textIncludes([r[6], r[5], r[0], r[1], r[2], r[3]], f.f3) &&
    exactMatch(r[16], f.f4)
  );
  return `
    ${pageHead("采购分析 · 支出分析", "按部门、供应商、采购类型和金额口径分析采购支出结构。", `<button class="btn">导出明细</button>`)}
    ${reportNav("admin-report-spend")}
    ${reportFilters(["供应商 / 项目 / 单据", { label: "付款状态", options: stateOptions.payment }])}
    <div class="grid cols-3">
      <div class="card">
        <div class="card-title"><h3>金额口径对比</h3></div>
        ${barList([["PR预算", 1245, "¥1,245,000"], ["核价金额", 1087, "¥1,086,800"], ["合同金额", 986, "¥986,000"], ["PO金额", 743, "¥742,914"], ["已付款", 260, "¥260,000"]])}
      </div>
      <div class="card">
        <div class="card-title"><h3>采购类型占比</h3></div>
        ${barList([["询比价", 68, "68%"], ["定向采购", 12, "12%", "orange"], ["单一来源", 10, "10%", "purple"], ["续约", 10, "10%", "green"]])}
      </div>
      <div class="card">
        <div class="card-title"><h3>节省表现</h3></div>
        ${infoGrid([
          ["预计节省", "¥158,200"],
          ["平均节省率", "12.7%"],
          ["非最低价中标", "2 单需说明理由"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    ${tableWrap(["PR号", "RFQ", "合同", "PO", "部门", "项目", "供应商", "PR预算", "核价金额", "合同金额", "PO金额", "已付款", "节省率", "合同", "PO", "付款", "操作"], rows.map((r) => [
      r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[13], tag(r[14]), tag(r[15]), tag(r[16]), `<button class="btn link" onclick="setPage('purchase-requests')">下钻</button>`,
    ]))}
  `;
}

function adminReportProcessPage() {
  return `
    ${pageHead("采购分析 · 流程效率", "查看 PR、RFQ、核价、合同、PO、付款各阶段耗时和堵点。", `<button class="btn">导出耗时明细</button>`)}
    ${reportNav("admin-report-process")}
    ${reportFilters([{ label: "采购员", options: ["张伟", "李娜", "全部"] }, { label: "RFQ状态", options: stateOptions.rfq }])}
    ${metrics([
      ["PR处理平均耗时", "1.6天", "创建RFQ - PR接收"],
      ["核价平均耗时", "2.4天", "提交审批 - 开标"],
      ["审批平均耗时", "0.8天", "审批完成 - 提交审批"],
      ["合同完成平均耗时", "4.3天", "合同完成 - 创建合同"],
      ["付款平均耗时", "8.2天", "付款完成 - PO同步"],
    ])}
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>采购流程漏斗</h3><span class="hint">点击异常阶段进入对应列表</span></div>
      <div class="report-funnel">
        ${[
          ["PR接收", "42", "超时 3"],
          ["创建RFQ", "36", "未处理 6"],
          ["报价完成", "31", "未报价 8"],
          ["核价提交", "22", "待核价 5"],
          ["审批通过", "19", "驳回 2"],
          ["合同完成", "14", "处理中 5"],
          ["PO已同步", "12", "失败 1"],
          ["付款完成", "7", "待付 5"],
        ].map(([name, count, hint]) => `<button class="funnel-step" onclick="setPage('admin-report-risks')"><strong>${count}</strong><span>${name}</span><em>${hint}</em></button>`).join("")}
      </div>
    </div>
    <div style="height:16px"></div>
    ${tableWrap(["采购员", "处理PR数", "创建RFQ数", "完成核价数", "平均核价耗时", "审批通过率", "合同完成数", "PO同步失败", "付款异常"], [
      ["张伟", "24", "18", "11", "2.1天", "92%", "8", "1", "1"],
      ["李娜", "18", "14", "8", "2.9天", "86%", "6", "0", "1"],
      ["王强", "9", "7", "5", "1.8天", "100%", "4", "0", "0"],
    ])}
  `;
}

function adminReportSuppliersPage() {
  return `
    ${pageHead("采购分析 · 供应商分析", "查看供应商支出贡献、响应表现、中标率和证件风险。", `<button class="btn">导出供应商分析</button>`)}
    ${reportNav("admin-report-suppliers")}
    ${reportFilters([{ label: "供应商状态", options: stateOptions.supplier }, { label: "证件状态", options: stateOptions.certExpiry }])}
    ${metrics([
      ["合作中供应商", "32", "可参与询价", "suppliers"],
      ["有交易供应商", "18", "近 90 天有报价/合同"],
      ["Top10支出占比", "64%", "供应商集中度"],
      ["平均响应率", "82%", "已报价 / 被邀请"],
      ["证件风险", "6", "即将到期/已过期", "suppliers"],
    ])}
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>供应商支出与中标贡献</h3></div>
        ${barList([["上海博夷信息技术有限公司", 180, "中标 3 次 · ¥180,000"], ["上海办公伙伴有限公司", 165, "中标 2 次 · ¥165,000"], ["北京远景会务服务有限公司", 96, "中标 1 次 · ¥96,000"], ["南京云杉办公用品有限公司", 72, "中标 1 次 · ¥72,000"], ["山西德利仁信息技术服务有限公司", 53, "中标 1 次 · ¥52,500"]], "suppliers")}
      </div>
      <div class="card">
        <div class="card-title"><h3>供应商风险分布</h3></div>
        ${barList([["证件即将到期", 4, "4 家", "orange"], ["证件已过期", 2, "2 家", "red"], ["报价响应低", 5, "5 家", "purple"], ["单一供应商依赖", 2, "2 家", "blue"], ["付款异常", 1, "1 家", "red"]])}
      </div>
    </div>
    <div style="height:16px"></div>
    ${tableWrap(["供应商ID", "供应商名称", "状态", "参与RFQ", "报价次数", "中标次数", "中标率", "合同金额", "PO金额", "已付款", "响应率", "证件状态", "操作"], [
      ["VD 0001", "上海博夷信息技术有限公司", tag("合作中"), "8", "7", "3", "42.9%", "¥180,000", "¥180,000", "¥0", "87.5%", tag("正常"), `<button class="btn link" onclick="setPage('supplier-detail')">详情</button>`],
      ["VD 0002", "山西德利仁信息技术服务有限公司", tag("待审核信息"), "5", "5", "1", "20.0%", "¥52,500", "¥70,914", "¥0", "100%", tag("正常"), `<button class="btn link" onclick="setPage('supplier-detail')">详情</button>`],
      ["VD 0003", "厦门玉树陶朱文化发展有限公司", tag("待完善信息"), "3", "2", "0", "0%", "¥36,000", "¥0", "¥0", "66.7%", tag("即将到期"), `<button class="btn link" onclick="setPage('supplier-detail')">详情</button>`],
      ["VD 0004", "上海乐尔芙农业科技有限公司", tag("合作中"), "2", "1", "0", "0%", "¥0", "¥0", "¥0", "50.0%", tag("已过期"), `<button class="btn link" onclick="setPage('supplier-detail')">详情</button>`],
    ])}
  `;
}

function adminReportRisksPage() {
  const f = currentFilters();
  const rows = reportRiskRows.filter((r) =>
    textIncludes([r[4]], f.f1) &&
    textIncludes([r[1], r[2], r[3], r[5], r[6]], f.f3) &&
    exactMatch(r[0], f.f4)
  );
  return `
    ${pageHead("采购分析 · 异常与风险", "集中查看超预算、超期、PO同步失败、付款异常和证件风险。", `<button class="btn">导出风险清单</button>`)}
    ${reportNav("admin-report-risks")}
    ${reportFilters(["风险 / 单据 / 供应商", { label: "风险等级", options: ["高", "中", "低"] }])}
    ${metrics([
      ["高风险", "2", "需当天处理"],
      ["中风险", "2", "需本周处理"],
      ["低风险", "1", "持续跟踪"],
      ["PO同步失败", "1", "接口或主数据异常", "admin-pos"],
      ["付款异常", "1", "台账回传失败", "admin-pos"],
    ])}
    <div style="height:16px"></div>
    ${tableWrap(["风险等级", "风险类型", "关联单据", "项目", "部门", "供应商", "采购员", "金额", "当前状态", "停留时长", "建议动作", "操作"], rows.map((r) => [
      tag(r[0], r[0] === "高" ? "red" : r[0] === "中" ? "orange" : "gray"), r[1], r[2], r[3], r[4], r[5], r[6], r[7], tag(r[8]), r[9], r[10], `<button class="btn link" onclick="setPage('${r[11]}')">处理</button>`,
    ]))}
  `;
}

function adminListPage(title) {
  return `
    ${pageHead(title, "管理基础数据与系统记录。")}
    ${tableWrap(["名称", "状态", "创建时间", "操作"], [
      ["张伟 / 13800010001 / zhangwei@company.com", tag("启用", "green"), "2026-04-01", `<button class="btn link">编辑</button>`],
      ["李娜 / 13800010002 / lina@company.com", tag("启用", "green"), "2026-04-01", `<button class="btn link">编辑</button>`],
      ["营业执照", tag("启用", "green"), "2026-04-01", `<button class="btn link">编辑</button>`],
      ["完税证明", tag("启用", "green"), "2026-04-01", `<button class="btn link">编辑</button>`],
    ])}
  `;
}

function fieldSettingsPage() {
  const rows = Object.entries(fieldLibraries).map(([key, library]) => [
    library.name,
    library.object,
    String(library.fields.length),
    library.updated,
    `<button class="btn link" onclick="selectFieldLibrary('${key}')">查看字段</button>`,
  ]);
  return `
    <div class="card">
      <div class="card-title"><h3>表单字段库</h3><span class="hint">先选择表单，再维护字段</span></div>
      ${table(["字段库", "业务对象", "字段数", "最近更新", "操作"], rows)}
    </div>
  `;
}

function fieldLibraryDetailPage() {
  const library = fieldLibraries[state.selectedFieldLibrary] || fieldLibraries.certificate;
  const fieldRows = library.fields.map((item) => [
    item[0],
    item[1],
    item[2],
    item[3],
    item[4],
    item[5],
    tag("启用", "green"),
    `<button class="btn link" onclick="setPage('admin-field-detail')">编辑</button>`,
  ]);
  const isCertificate = state.selectedFieldLibrary === "certificate";
  return `
    ${pageHead("字段库详情", `${library.name}。${library.desc}`, `
      <button class="btn" onclick="setPage('admin-field-settings')">返回字段库列表</button>
      <button class="btn primary" onclick="setPage('admin-field-create')">新增字段</button>
    `)}
    <div class="grid cols-1">
      <div class="card">
        <div class="card-title"><h3>${library.name}</h3><span class="hint">字段只归属当前表单</span></div>
        ${table(["字段编码", "字段名称", "控件类型", "数据类型", "校验规则", "字段分组", "状态", "操作"], fieldRows)}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>${isCertificate ? "证件类型字段绑定" : "字段分组"}</h3>${isCertificate ? `<button class="btn" onclick="openModal('certTypeFieldConfig')">配置证件字段</button>` : ""}</div>
        ${isCertificate ? table(["证件类型", "基础字段", "扩展字段", "供应商可见", "状态"], [
          ["营业执照", "证件类型、证件文件、有效期开始、有效期截止", "统一社会信用代码、注册地址", tag("是", "green"), tag("启用", "green")],
          ["完税证明", "证件类型、证件文件、有效期开始、有效期截止", "纳税期间、税务机关", tag("是", "green"), tag("启用", "green")],
          ["食品经营许可证", "证件类型、证件文件、有效期开始、有效期截止", "许可证编号、经营项目、发证机关", tag("是", "green"), tag("启用", "green")],
          ["医疗机构执业许可证", "证件类型、证件文件、有效期开始、有效期截止", "机构登记号、诊疗科目", tag("是", "green"), tag("启用", "green")],
        ]) : table(["字段分组", "示例字段", "业务用途"], groupedFieldSummary(library.fields))}
      </div>
      <div class="card">
        <div class="card-title"><h3>字段使用关系</h3></div>
        <div class="timeline">
          ${timeline("当前字段库", `${library.name} / ${library.object}`)}
          ${timeline("字段维护", "字段编码在所属表单内唯一，字段变更只影响当前表单")}
          ${timeline("表单呈现", "表单设置页面使用当前字段库中的字段进行排序、分组和条件显示")}
        </div>
      </div>
    </div>
  `;
}

function fieldCreatePage() {
  const library = fieldLibraries[state.selectedFieldLibrary] || fieldLibraries.certificate;
  return `
    ${pageHead("创建字段", "在指定表单字段库中创建字段。字段仅归属当前表单，不跨表单复用。", `
      <button class="btn" onclick="setPage('admin-field-settings')">返回字段设置</button>
      <button class="btn primary" onclick="setPage('admin-field-detail')">保存字段</button>
    `)}
    ${steps(["选择表单字段库", "字段基础信息", "控件与校验", "保存生效"], 2)}
    <div style="height:16px"></div>
    <div class="grid cols-3">
      <div class="card" style="grid-column: span 2;">
        <div class="card-title"><h3>字段基础信息</h3><span class="hint">字段编码在所属表单字段库内唯一</span></div>
        <div class="form-grid">
          ${field("所属表单字段库", library.name, true)}
          ${field("字段编码", "certificate_license_no")}
          ${field("字段名称", "许可证编号")}
          ${selectField("控件类型", ["文本", "多行文本", "数字", "金额", "日期", "下拉选择", "附件上传"])}
          ${selectField("数据类型", ["STRING", "DECIMAL", "DATE", "FILE", "BOOLEAN"])}
          ${selectField("默认是否必填", ["是", "否"])}
          ${selectField("是否敏感字段", ["否", "是，列表和导出脱敏"])}
          ${field("字段说明", "用于食品经营许可证等证件的许可证编号录入")}
          ${field("占位提示", "请输入许可证编号")}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>保存后流转</h3></div>
        <div class="timeline">
          ${timeline("1. 进入所属字段库", `字段以启用状态进入${library.name}`)}
          ${timeline("2. 配置当前表单", "管理员在表单设置中对当前表单字段排序、分组和配置条件显示")}
          ${timeline("3. 业务页面生效", `${library.object}业务页面按当前表单配置渲染字段`)}
        </div>
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>校验规则</h3></div>
        <div class="form-grid">
          ${selectField("格式校验", ["无", "统一社会信用代码", "手机号", "邮箱", "金额大于0", "自定义正则"])}
          ${field("最大长度", "50")}
          ${field("文件类型", "适用于附件上传：PDF,JPG,PNG")}
          ${field("文件大小上限", "适用于附件上传：10MB")}
        </div>
        <div class="notice" style="margin-top:14px;">表单设置可在所属表单字段默认校验基础上做覆盖，但不能放宽系统级安全校验，例如文件大小和敏感字段脱敏。</div>
      </div>
      <div class="card">
        <div class="card-title"><h3>所属字段库</h3></div>
        ${table(["表单字段库", "业务对象", "是否当前字段库"], Object.values(fieldLibraries).map((item) => [
          item.name,
          item.object,
          item.name === library.name ? tag("是", "green") : tag("否", "gray"),
        ]))}
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('admin-field-settings')">取消</button>
      <button class="btn" onclick="showToast('已保存并继续在当前表单字段库新增')">保存并继续新增</button>
      <button class="btn primary" onclick="setPage('admin-field-detail')">保存字段</button>
    </div>
  `;
}

function fieldDetailPage() {
  const library = fieldLibraries[state.selectedFieldLibrary] || fieldLibraries.certificate;
  const sample = state.selectedFieldLibrary === "certificate"
    ? library.fields.find((item) => item[0] === "certificate_license_no") || library.fields[0]
    : library.fields[0];
  const libraryRows = Object.values(fieldLibraries).map((item) => [
    item.name,
    item.object,
    item.name === library.name ? tag("是", "green") : tag("否", "gray"),
  ]);
  return `
    ${pageHead("字段详情", "编辑当前表单字段库中的字段。保存后只影响所属表单。", `
      <button class="btn" onclick="setPage('admin-field-settings')">返回字段设置</button>
      <button class="btn primary" onclick="showToast('字段已保存，${library.name}将读取最新配置')">保存修改</button>
    `)}
    <div class="detail-hero">
      <div>
        <div class="hero-kicker">所属字段库：${library.name} / 字段编码：${sample[0]}</div>
        <h2>${sample[1]}</h2>
        <p>控件类型：${sample[2]} · 数据类型：${sample[3]} · 字段分组：${sample[5]} · 仅用于当前表单</p>
      </div>
      <div class="hero-status">${tag("启用", "green")}</div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>字段定义</h3><span class="hint">字段编码已被当前表单使用，不建议修改</span></div>
        <div class="form-grid">
          ${field("所属表单字段库", library.name, true)}
          ${field("字段编码", sample[0], true)}
          ${field("字段名称", sample[1])}
          ${selectField("控件类型", ["文本", "多行文本", "数字", "金额", "日期", "下拉选择", "附件上传"])}
          ${selectField("数据类型", ["STRING", "DECIMAL", "DATE", "FILE", "BOOLEAN"])}
          ${selectField("默认是否必填", ["是", "否"])}
          ${selectField("是否敏感字段", ["否", "是，列表和导出脱敏"])}
          ${field("占位提示", `请输入${sample[1]}`)}
          ${field("字段说明", `${library.desc} / ${sample[4]}`)}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>校验与状态</h3></div>
        <div class="form-grid">
          ${selectField("字段状态", ["启用", "停用"])}
          ${selectField("格式校验", ["最大长度", "无", "统一社会信用代码", "手机号", "邮箱", "金额大于0", "自定义正则"])}
          ${field("最大长度", "50")}
          ${field("自定义正则", "")}
          ${field("选项来源", "不适用")}
          ${field("错误提示", "请输入正确的许可证编号")}
        </div>
        <div class="notice" style="margin-top:14px;">当前表单已有历史提交记录时不建议修改字段编码。若停用字段，历史提交记录保留字段快照，业务页面不再展示该字段。</div>
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>所属字段库</h3></div>
        ${table(["表单字段库", "业务对象", "是否可编辑当前字段"], libraryRows)}
      </div>
      <div class="card">
        <div class="card-title"><h3>表单内使用位置</h3><button class="btn" onclick="setPage('admin-form-config')">进入表单配置</button></div>
        ${table(["使用表单", "分组", "显示条件", "使用页面"], [
          [library.name.replace("字段库", ""), sample[5], state.selectedFieldLibrary === "certificate" ? "按证件类型动态显示" : "始终显示", `${library.object}业务页面`],
          [library.name.replace("字段库", ""), sample[5], "详情页/审核页读取字段快照", "详情、审核、报表取数"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>变更影响</h3></div>
      <div class="timeline">
        ${timeline("表单渲染", `保存后，${library.name.replace("字段库", "")}会读取最新字段名称、控件提示和默认校验`)}
        ${timeline("历史记录", "历史提交记录保留提交时字段快照，不被本次变更覆盖")}
        ${timeline("删除限制", "当前表单已有历史提交记录时不可物理删除字段，只能停用或复制后调整")}
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('admin-field-settings')">返回字段设置</button>
      <button class="btn" onclick="showToast('已保存字段修改')">保存</button>
      <button class="btn primary" onclick="showToast('字段已保存，所属表单将读取最新配置')">保存并生效</button>
    </div>
  `;
}

function formSettingsPage() {
  const rows = Object.entries(fieldLibraries).map(([key, library]) => {
    const meta = formTemplateMeta[key];
    return [
      meta.name,
      library.object,
      meta.useSide,
      String(library.fields.length),
      library.updated,
      `<button class="btn link" onclick="selectFormTemplate('${key}')">查看配置</button>`,
    ];
  });
  return `
    <div class="card">
      <div class="card-title"><h3>表单列表</h3><span class="hint">先选择表单，再维护配置</span></div>
      ${table(["表单名称", "业务对象", "使用端", "字段数", "最近更新", "操作"], rows)}
    </div>
  `;
}

function formDetailPage() {
  const key = state.selectedFormTemplate || "certificate";
  const library = fieldLibraries[key] || fieldLibraries.certificate;
  const meta = formTemplateMeta[key] || formTemplateMeta.certificate;
  const fieldRows = library.fields.slice(0, 8).map((item, index) => [
    String(index + 1),
    item[5],
    item[1],
    item[2],
    index < 4 ? tag("是", "green") : tag("否", "gray"),
    key === "certificate" && index >= 4 ? "按证件类型显示" : "始终显示",
  ]);
  return `
    ${pageHead("表单详情", `${meta.name}。表单配置、字段排序、预览和流转说明都在具体表单内维护。`, `
      <button class="btn" onclick="setPage('admin-form-settings')">返回表单列表</button>
      <button class="btn" onclick="setPage('admin-form-preview')">预览</button>
      <button class="btn primary" onclick="setPage('admin-form-config')">配置字段</button>
    `)}
    <div class="card">
      <div class="card-title"><h3>当前表单字段</h3><span class="hint">${library.name}</span></div>
      ${table(["排序", "分组", "字段", "控件", "必填", "显示条件"], fieldRows)}
    </div>
  `;
}

function formCreatePage() {
  return `
    ${pageHead("创建表单", "选择业务对象并创建表单，系统同步生成该表单独立字段库。", `
      <button class="btn" onclick="setPage('admin-form-settings')">返回表单列表</button>
      <button class="btn primary" onclick="setPage('admin-form-config')">下一步：配置字段</button>
    `)}
    ${steps(["表单基础信息", "配置字段", "预览验证", "保存生效"], 1)}
    <div style="height:16px"></div>
    <div class="grid cols-3">
      <div class="card" style="grid-column: span 2;">
        <div class="card-title"><h3>表单基础信息</h3></div>
        <div class="form-grid">
          ${field("表单名称", "供应商证件上传表单")}
          ${selectField("业务对象", ["Certificate 供应商证件", "Supplier 供应商企业信息", "PurchaseRequest 采购申请单", "Contact 联系人"])}
          ${selectField("使用端", ["供应商端 + 采购员端", "采购员端", "采购经理端", "供应商端"])}
          ${field("表单说明", "用于供应商或采购员上传证件，并按证件类型动态展示扩展字段")}
          ${selectField("数据保存方式", ["主表字段 + 扩展字段", "仅主表字段", "仅扩展字段"])}
          ${selectField("历史快照", ["提交时保存字段快照", "不保存快照"])}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>创建后流程</h3></div>
        <div class="timeline">
          ${timeline("1. 创建表单", "确定业务对象和使用端")}
          ${timeline("2. 配置字段", "在该表单自己的字段库中创建字段，并设置分组、排序、必填和显示条件")}
          ${timeline("3. 预览验证", "模拟业务页面填写，检查校验和动态显示")}
          ${timeline("4. 保存生效", "不区分发布/草稿，保存后当前配置直接生效")}
        </div>
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('admin-form-settings')">取消</button>
      <button class="btn primary" onclick="setPage('admin-form-config')">下一步：配置字段</button>
    </div>
  `;
}

function formConfigPage() {
  const key = state.selectedFormTemplate || "certificate";
  const library = fieldLibraries[key] || fieldLibraries.certificate;
  const meta = formTemplateMeta[key] || formTemplateMeta.certificate;
  const allRows = library.fields.map((item, index) => [
    item[1],
    item[0],
    item[2],
    item[4],
    index < 5 ? tag("已在表单中", "green") : tag("可配置", "orange"),
    `<button class="btn link" onclick="setPage('admin-field-detail')">编辑字段</button>`,
  ]);
  const configuredRows = library.fields.slice(0, 6).map((item, index) => [
    String(index + 1),
    item[5],
    item[1],
    index < 4 ? tag("是", "green") : tag("否", "gray"),
    key === "certificate" && index >= 4 ? "按证件类型显示" : "始终显示",
    `<button class="btn link">上移</button><button class="btn link">移除</button>`,
  ]);
  return `
    ${pageHead("配置表单字段", `维护${meta.name}的字段库、字段顺序、分组、必填、只读、默认值和显示条件。`, `
      <button class="btn" onclick="setPage('admin-form-detail')">返回表单详情</button>
      <button class="btn primary" onclick="setPage('admin-form-preview')">预览表单</button>
    `)}
    ${steps(["表单基础信息", "配置字段", "预览验证", "保存生效"], 2)}
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>当前表单字段库</h3><button class="btn" onclick="setPage('admin-field-create')">新增字段</button></div>
        ${table(["字段名称", "字段编码", "控件", "默认校验", "状态", "操作"], allRows)}
      </div>
      <div class="card">
        <div class="card-title"><h3>当前表单字段</h3><span class="hint">${meta.name}</span></div>
        ${table(["排序", "分组", "字段", "必填", "显示条件", "操作"], configuredRows)}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>字段覆盖规则</h3></div>
        <div class="form-grid">
          ${selectField("当前字段", library.fields.slice(0, 6).map((item) => item[1]))}
          ${selectField("必填覆盖", ["跟随字段默认", "本表单必填", "本表单非必填"])}
          ${field("显示条件", key === "certificate" ? "certificate_type = 食品经营许可证" : "始终显示")}
          ${field("错误提示", `请输入正确的${library.fields[0][1]}`)}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>保存说明</h3></div>
        <div class="notice">表单配置不区分发布或草稿。点击保存后，${meta.name}业务页面会读取当前配置；历史记录仍保留提交时字段快照。</div>
        <div class="timeline" style="margin-top:14px;">
          ${timeline("读取当前表单字段库", `字段名称、控件类型和默认校验只来自${library.name}`)}
          ${timeline("读取表单规则", "分组、排序、必填覆盖和显示条件来自表单设置")}
          ${timeline("业务提交", "提交后保存主表字段、扩展字段值和字段快照")}
        </div>
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('admin-form-detail')">返回详情</button>
      <button class="btn" onclick="showToast('当前字段配置已保存')">保存当前配置</button>
      <button class="btn primary" onclick="setPage('admin-form-preview')">预览表单</button>
    </div>
  `;
}

function formPreviewPage() {
  const key = state.selectedFormTemplate || "certificate";
  const library = fieldLibraries[key] || fieldLibraries.certificate;
  const meta = formTemplateMeta[key] || formTemplateMeta.certificate;
  const previewValues = {
    pr: ["PR-202605-001", "普通PR", "王芳", "市场部", "线下活动礼品采购", "市场物料"],
    supplier: ["VD 0001", "上海博夷信息技术有限公司", "沈家伟", "2016-01-07", "5000000", "上海市奉贤区奉浦大道1599号"],
    certificate: ["食品经营许可证", "食品经营许可证_上海博夷.pdf", "2024-01-01", "2029-12-31", "JY13101200000000", "上海市市场监督管理局"],
    contact: ["沈家伟", "13321832330", "shen@example.com", "业务经理", "业务部"],
  };
  const values = previewValues[key] || previewValues.certificate;
  const previewFields = library.fields.slice(0, 6).map((item, index) => {
    const value = values[index] || item[1];
    if (item[2].includes("下拉") || item[2] === "SELECT") return selectField(item[1], [value, "选项二", "选项三"]);
    return field(item[1], value);
  }).join("");
  return `
    ${pageHead("表单预览", `模拟${meta.name}读取当前表单配置后的填写效果。`, `
      <button class="btn" onclick="setPage('admin-form-config')">返回配置字段</button>
      <button class="btn primary" onclick="showToast('${meta.previewAction}')">查看业务页面</button>
    `)}
    ${steps(["表单基础信息", "配置字段", "预览验证", "保存生效"], 3)}
    <div style="height:16px"></div>
    <div class="grid cols-3">
      <div class="card" style="grid-column: span 2;">
        <div class="card-title"><h3>预览：${meta.name}</h3><span class="hint">${library.object}</span></div>
        <div class="form-grid">
          ${previewFields}
        </div>
        <div class="notice" style="margin-top:14px;">预览内容来自${library.name}。保存表单配置后，业务页面会读取当前字段顺序、分组、必填和显示条件。</div>
      </div>
      <div class="card">
        <div class="card-title"><h3>校验结果</h3></div>
        ${table(["校验项", "结果", "说明"], [
          ["必填字段", tag("通过", "green"), "当前表单必填字段均已填写"],
          ["格式规则", tag("通过", "green"), "字段格式符合当前表单字段库校验规则"],
          ["条件显示", tag("通过", "green"), key === "certificate" ? "证件类型扩展字段正常显示" : "当前字段均按配置显示"],
        ])}
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>业务闭环</h3></div>
      <div class="timeline">
        ${timeline("表单设置保存", "管理员保存当前字段组合、顺序和显示条件")}
        ${timeline("业务页面读取", `${meta.name}业务页面读取当前表单配置`)}
        ${timeline("提交校验", "提交时执行必填、格式、附件和条件显示校验")}
        ${timeline("结构化沉淀", "字段值和字段快照保存到业务记录，用于详情、审核和报表")}
      </div>
    </div>
    <div class="sticky-actions">
      <button class="btn" onclick="setPage('admin-form-config')">返回配置</button>
      <button class="btn" onclick="setPage('admin-form-settings')">完成并回列表</button>
      <button class="btn primary" onclick="showToast('${meta.previewAction}')">查看业务页面</button>
    </div>
  `;
}
