// 04-buyer-supplier.js
// 采购员工作台、供应商管理、供应商详情、联系人、证件和审核中心。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function buyerTodoCounts() {
  const buyerName = roleMeta.buyer.name; // "张伟"
  const inTransitContractStatuses = [
    "外部审批推送中",
    "Worklife BPM审批中",
    "Worklife BPM审批驳回",
    "待签署",
    "电子签署中",
  ];
  return {
    // 演示用：与 reviewsPage 顶部 todo 数据保持一致（信息变更 + 证件审核 = 2 条）
    pendingCertReview: 2,
    prAwaitingRfq: allPrs().filter((p) => {
      const status = prProcessStatus(p);
      const buyer = assignedBuyerForPr(p);
      return status === "待询价" && buyer === buyerName;
    }).length,
    rfqAwaitingPriceReview: rfqs.filter((r) => {
      const status = state.rfqStatusByNo[r[0]] || r[5];
      return status === "已开标" || status === "报价截止";
    }).length,
    rfqAwaitingContract: rfqs.filter((r) => {
      const status = state.rfqStatusByNo[r[0]] || r[5];
      // 已完成核价审批且尚未创建合同的 RFQ（合同号 "-" 视为未创建）
      const hasContract = allContracts().some((c) => c[3] === r[0] && c[0] !== "-");
      return status === "已完成" && !hasContract;
    }).length,
    contractInTransit: allContracts().filter((c) => {
      const status = state.contractStatusByNo[c[0]] || c[6];
      return inTransitContractStatuses.includes(status);
    }).length,
  };
}

function buyerDashboard() {
  const counts = buyerTodoCounts();
  const cards = [
    {
      label: "待审核供应商证件",
      value: counts.pendingCertReview,
      desc: "供应商提交的证件需要审核",
      page: "reviews",
      filter: "cert-pending",
      tone: counts.pendingCertReview > 0 ? "orange" : "",
    },
    {
      label: "已分配待发起询价的 PR",
      value: counts.prAwaitingRfq,
      desc: "PR 已审批通过并分配给我，待创建 RFQ",
      page: "purchase-requests",
      filter: "awaiting-rfq",
      tone: counts.prAwaitingRfq > 0 ? "blue" : "",
    },
    {
      label: "待核价 RFQ",
      value: counts.rfqAwaitingPriceReview,
      desc: "已开标或报价截止，等待我核价",
      page: "rfqs",
      filter: "awaiting-price-review",
      tone: counts.rfqAwaitingPriceReview > 0 ? "purple" : "",
    },
    {
      label: "待创建合同的 RFQ",
      value: counts.rfqAwaitingContract,
      desc: "核价审批已通过，可创建合同",
      page: "contracts",
      filter: "awaiting-contract",
      tone: counts.rfqAwaitingContract > 0 ? "blue" : "",
    },
    {
      label: "待跟进合同",
      value: counts.contractInTransit,
      desc: "外部推送 / 审批中 / 待签署 / 电子签署中",
      page: "contracts",
      filter: "in-transit",
      tone: counts.contractInTransit > 0 ? "orange" : "",
    },
  ];
  return `
    ${pageHead("采购员工作台", "聚焦五类待办：证件审核、待询价 PR、待核价 RFQ、待建合同、跟进中合同。点击卡片直接跳转过滤后的列表。", `
      <button class="btn" onclick="setPage('supplier-create')">创建供应商</button>
      <button class="btn primary" onclick="setPage('create-rfq')">创建询价单</button>
    `)}
    <div class="grid cols-5 dashboard-todo-cards">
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
        <div class="quick-grid">
          <button class="quick-action" onclick="setPage('supplier-create')"><strong>创建供应商</strong><span>录入供应商主数据和联系人</span></button>
          <button class="quick-action" onclick="setPage('create-rfq')"><strong>创建询价单</strong><span>基于 PR 发起询价或代录报价</span></button>
          <button class="quick-action" onclick="setPage('contract-create')"><strong>创建合同申请</strong><span>选择已审批完成 RFQ</span></button>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>主流程速览</h3></div>
        <div class="timeline">
          ${timeline("接收 PR", "Worklife BPM 审批通过后回传分配采购员")}
          ${timeline("询价 / 代录报价", "询比价：在线报价 · 单一来源/定向/续约：采购员代录")}
          ${timeline("核价 + 提交审批", "改价记录持久化保留")}
          ${timeline("合同 + 签署归档", "电子签或线下归档；合同完成后供业务发 PO")}
        </div>
      </div>
    </div>
  `;
}

function setSupplierListPage(page) {
  state.supplierListPage = Math.max(1, Number(page) || 1);
  render();
}

function supplierPagination(total, page, pageSize) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);
  return `
    <div class="pagination">
      <div class="pagination-summary">共 ${total} 条 · 当前 ${start}-${end} 条 · 第 ${safePage}/${totalPages} 页</div>
      <div class="pagination-actions">
        <button class="btn ghost" ${safePage <= 1 ? "disabled" : ""} onclick="setSupplierListPage(1)">首页</button>
        <button class="btn ghost" ${safePage <= 1 ? "disabled" : ""} onclick="setSupplierListPage(${safePage - 1})">上一页</button>
        <button class="btn ghost" ${safePage >= totalPages ? "disabled" : ""} onclick="setSupplierListPage(${safePage + 1})">下一页</button>
        <button class="btn ghost" ${safePage >= totalPages ? "disabled" : ""} onclick="setSupplierListPage(${totalPages})">末页</button>
      </div>
    </div>
  `;
}

function currentSupplier() {
  return suppliers.find((supplier) => supplier.id === state.selectedSupplier) || suppliers[0];
}

function selectSupplier(id, page = "supplier-detail") {
  state.selectedSupplier = id;
  setPage(page);
}

function suppliersPage() {
  const f = currentFilters();
  const rows = suppliers.filter((s) =>
    textIncludes([s.name, s.contact, s.phone], f.f0) &&
    multiMatch(s.status, f.f1) &&
    multiMatch(supplierServiceSceneList(s), f.f2)
  );
  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(Math.max(1, Number(state.supplierListPage) || 1), totalPages);
  state.supplierListPage = currentPage;
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return `
    ${pageHead("供应商管理", "维护供应商主数据、联系人、证件与合作状态。", `<button class="btn primary" onclick="setPage('supplier-create')">创建供应商</button>`)}
    ${filters([
      "关键字：供应商名称 / 主要联系人 / 手机号",
      { label: "供应商状态", options: stateOptions.supplier, multiple: true },
      { label: "服务场景", options: stateOptions.serviceScene, multiple: true },
    ])}
    ${tableWrap(["供应商ID", "企业名称", "国内外", "服务场景", "企业性质", "销售模式", "状态", "主要联系人", "联系电话", "邮箱", "证件状态", "关联采购员", "更新时间", "操作"], pageRows.map((s) => [
      s.id,
      `<button class="btn link" onclick="selectSupplier(\'${s.id}\', 'supplier-detail')">${s.name}</button>`,
      s.domestic || "-",
      serviceSceneDisplay(s),
      s.companyNature || "-",
      s.salesModel || "-",
      tag(s.status),
      s.contact || "-",
      s.phone || "-",
      s.email || "-",
      tag(s.cert),
      s.buyer,
      s.updated,
      `<button class="btn link" onclick="selectSupplier(\'${s.id}\', 'supplier-detail')">详情</button><button class="btn link" onclick="selectSupplier(\'${s.id}\', 'supplier-edit')">编辑</button><button class="btn link" onclick="selectSupplier(\'${s.id}\', 'supplier-contact-edit')">新增联系人</button><button class="btn link" onclick="openModal('supplierActivated')">设为合作中</button><button class="btn link danger-link" onclick="openModal('supplierDisabled')">停用</button>`,
    ]))}
    ${supplierPagination(rows.length, currentPage, pageSize)}
  `;
}

function supplierDetail() {
  const supplier = currentSupplier();
  const tabs = [
    ["info", "企业信息"],
    ["banks", "银行信息"],
    ["contacts", "联系人"],
    ["certs", "证件"],
    ["changes", "变更记录"],
    ["mails", "邀请/邮件记录"],
  ];
  return `
    ${summary(supplier.name, `${tag(supplier.status)} ${tag(supplier.cert)}`, `供应商ID：${supplier.id} · 主要联系人：${supplier.contact || "-"} / ${supplier.phone || "-"}`, `
      <button class="btn" onclick="selectSupplier(\'${supplier.id}\', 'supplier-edit')">编辑</button><button class="btn" onclick="selectSupplier(\'${supplier.id}\', 'supplier-contact-edit')">新增联系人</button><button class="btn" onclick="openModal('supplierActivated')">设为合作中</button><button class="btn danger" onclick="openModal('supplierDisabled')">停用</button>
    `)}
    <div class="card">
      <div class="tabs">
        ${tabs.map(([key, label]) => `<button class="tab-btn ${state.supplierTab === key ? "active" : ""}" onclick="state.supplierTab='${key}'; render()">${label}</button>`).join("")}
      </div>
      ${supplierTabContent()}
    </div>
  `;
}

function supplierTabContent() {
  const supplier = currentSupplier();
  const contacts = supplier.contacts && supplier.contacts.length ? supplier.contacts : [{
    name: supplier.contact || "-",
    title: supplier.contactTitle || "-",
    department: "对接人",
    phone: supplier.phone || "-",
    email: supplier.email || "-",
    primary: "是",
    remark: "主联系人",
  }];
  if (state.supplierTab === "banks") {
    const bankRows = supplier.bankAccounts && supplier.bankAccounts.length ? supplier.bankAccounts : (
      supplier.accountName || supplier.bankName || supplier.bankAccount ? [{
        accountName: supplier.accountName || "-",
        bankName: supplier.bankName || "-",
        bankAccount: supplier.bankAccount || "-",
        currency: "CNY",
        isDefault: "是",
        status: "启用",
        source: "Excel导入",
      }] : []
    );
    return `
      <div class="card-title">
        <h3>银行信息</h3>
        <button class="btn primary" onclick="selectSupplier(\'${supplier.id}\', 'supplier-bank-edit')">新增银行信息</button>
      </div>
      ${bankRows.length ? table(["户名", "开户银行名称", "银行账号", "币种", "默认账户", "状态", "来源", "操作"], bankRows.map((bank) => [
        bank.accountName || "-",
        bank.bankName || "-",
        bank.bankAccount || "-",
        bank.currency || "CNY",
        tag(bank.isDefault || "否", bank.isDefault === "是" ? "green" : "gray"),
        tag(bank.status || "启用", bank.status === "启用" ? "green" : "gray"),
        bank.source || "-",
        `<button class="btn link" onclick="selectSupplier(\'${supplier.id}\', 'supplier-bank-edit')">编辑</button><button class="btn link danger-link" onclick="showToast('该银行信息已删除')">删除</button>`,
      ])) : `<div class="empty-state"><strong>暂无银行信息</strong><span>点击右上角「新增银行信息」维护供应商收款账户。</span></div>`}
    `;
  }
  if (state.supplierTab === "contacts") {
    return `
      <div class="card-title"><h3>联系人</h3><button class="btn primary" onclick="selectSupplier(\'${supplier.id}\', 'supplier-contact-edit')">新增联系人</button></div>
      ${table(["姓名", "职务", "部门", "手机号", "邮箱", "主要联系人", "操作"], contacts.map((c) => [
        c.name || "-",
        c.title || "-",
        c.department || "-",
        c.phone || "-",
        c.email || "-",
        tag(c.primary || "否", c.primary === "是" ? "green" : "gray"),
        `<button class="btn link" onclick="selectSupplier(\'${supplier.id}\', 'supplier-contact-edit')">编辑</button><button class="btn link" onclick="openModal('inviteSent')">发送邀请邮件</button>`,
      ]))}
    `;
  }
  if (state.supplierTab === "certs") {
    return `
      <div class="card-title">
        <h3>供应商证件</h3>
        <button class="btn primary" onclick="setPage('buyer-cert-upload')">手动添加证件</button>
      </div>
      ${table(["证件类型", "文件名/附件记录", "有效期开始", "有效期截止", "审核状态", "到期状态", "来源", "维护人", "操作"], [
        ["营业执照", supplier.attachment || "待上传", supplier.registeredDate || "-", "-", tag(supplier.cert === "待上传" ? "待上传" : "已通过"), tag(supplier.cert), tag(supplier.attachment ? "Excel导入" : "待维护", supplier.attachment ? "blue" : "gray"), supplier.buyer, `<button class="btn link" onclick="setPage('buyer-cert-upload')">更新</button>`],
      ])}
    `;
  }
  if (state.supplierTab === "changes") {
    return table(["变更时间", "变更人", "字段名", "变更前", "变更后", "审核状态", "审核人"], [
      [supplier.updated + " 10:24", `采购员 ${supplier.buyer}`, "供应商主数据", "Excel历史数据", "导入采购系统供应商库", tag("已通过"), supplier.buyer],
      [supplier.updated + " 15:12", `采购员 ${supplier.buyer}`, "合作状态", "-", supplier.status, tag("已通过"), supplier.buyer],
    ]);
  }
  if (state.supplierTab === "mails") {
    const primary = contacts[0] || {};
    return table(["邮件类型", "收件人", "邮箱", "状态", "发送时间"], [
      ["邀请入驻", primary.name || "-", primary.email || "-", tag(primary.email ? "成功" : "待补充邮箱", primary.email ? "green" : "orange"), supplier.updated + " 09:10"],
      ["证件到期提醒", primary.name || "-", primary.email || "-", tag(primary.email ? "成功" : "未发送", primary.email ? "green" : "gray"), supplier.updated + " 08:00"],
    ]);
  }
  return `
    <div class="supplier-profile">
      <section class="detail-section">
        <div class="detail-section-title">基础信息</div>
        ${detailList([
          ["供应商ID号", supplier.id],
          ["国内外", supplier.domestic || "-"],
          ["供应商名称", supplier.name],
          ["服务场景", serviceSceneDisplay(supplier)],
          ["公司法人", supplier.legalPerson || "-"],
          ["注册时间", supplier.registeredDate || "-"],
          ["注册资金", supplier.registeredCapital || "-"],
          ["一般纳税人", supplier.taxpayer || "-"],
          ["企业性质", supplier.companyNature || "-"],
          ["销售模式", supplier.salesModel || "-"],
          ["覆盖区域", supplier.coverageRegion || "-"],
          ["本年度营业额", supplier.annualRevenue || "-"],
          ["员工人数", supplier.employeeCount || "-"],
          ["主力客户", supplier.mainCustomers || "-"],
        ])}
      </section>
      <section class="detail-section">
        <div class="detail-section-title">经营与维护信息</div>
        ${detailList([
          ["公司地址", supplier.address || "-"],
          ["经营范围", supplier.businessScope || "-"],
          ["数据来源", `Excel 第 ${supplier.sourceRow || "-"} 行导入`],
          ["关联采购员", supplier.buyer || "-"],
          ["最近更新", supplier.updated || "-"],
        ])}
      </section>
    </div>
  `;
}

function reviewsPage() {
  const f = currentFilters();
  // 工作台卡片携带的 listFilter（如 buyerDashboard 的 "cert-pending"）映射到一级 tab：
  // 涉及供应商证件 / 信息变更 → 供应商资料审核；其余默认业务事项审批。
  // 应用一次后清掉，避免后续点击 tab 切换时被强制覆盖。
  const incomingFilter = listFilterFor("reviews") || listFilterFor("admin-approval");
  if (incomingFilter === "cert-pending" || incomingFilter === "supplier-info-change") {
    state.reviewCategory = "supplier";
    delete state.listFilter.reviews;
    delete state.listFilter["admin-approval"];
  } else if (incomingFilter === "business-pending") {
    state.reviewCategory = "business";
    delete state.listFilter.reviews;
    delete state.listFilter["admin-approval"];
  }
  // 一级 tab：业务事项审批 / 供应商资料审核（Requirements 8.1, 8.2）
  // - 业务：核价 / 合同 / PO 等业务事项（采购员账号变更暂时归入此处，
  //   task 4.8 会进一步归入「数据设置 > 数据变更审批」子页）
  // - 供应商：供应商信息变更 / 证件审核
  const category = state.reviewCategory || "business";
  const businessTypes = new Set([
    "核价审批",
    "合同申请审批",
    "PO审批",
    "采购员账号变更",
  ]);
  const supplierTypes = new Set([
    "供应商信息变更",
    "供应商证件审核",
  ]);
  const businessTypeOptions = ["核价审批", "合同申请审批", "PO审批", "采购员账号变更"];
  const supplierTypeOptions = ["供应商信息变更", "供应商证件审核"];

  // 数据源：保持原有 todo/mine/done 三类记录，再按一级 tab 过滤业务/供应商类型。
  const fullSource = {
    todo: state.role === "admin" ? [
      ["核价审批", "RFQ-202605-001 · 2026 年品牌活动礼品采购", "张伟", "2026-05-13 14:20", state.rfqStatus === "已完成" ? "已通过" : "待审批", "未超时", "admin-approval-detail"],
      ["合同申请审批", "CON-202605-002 · 办公室保洁外包合同", "李娜", "2026-05-14 10:00", "外部审批推送中", "未超时", "admin-contract-detail"],
      ["供应商信息变更", "山西德利仁信息技术服务有限公司", "高阳阳", "2026-05-05 09:30", "待审核信息", "未超时", "review-info-detail"],
      ["供应商证件审核", "上海博夷信息技术有限公司", "沈家伟", "2026-05-05 10:20", "待审核信息", "未超时", "review-cert-detail"],
    ] : [
      ["供应商信息变更", "山西德利仁信息技术服务有限公司", "高阳阳", "2026-05-05 09:30", "待审核信息", "未超时", "review-info-detail"],
      ["供应商证件审核", "上海博夷信息技术有限公司", "沈家伟", "2026-05-05 10:20", "待审核信息", "未超时", "review-cert-detail"],
    ],
    mine: state.role === "admin" ? [
      ["合同申请审批", "CON-202605-003 · 活动直播服务合同", "周敏", "2026-05-13 11:30", "Worklife BPM审批中", "未超时", "admin-contract-detail"],
      ["采购员账号变更", "李娜 · 权限范围调整", "周敏", "2026-05-12 16:20", "已完成", "未超时", "admin-buyers"],
    ] : [
      ["核价审批", "RFQ-202605-001 · 品牌活动礼品采购", "张伟", "2026-05-13 14:20", state.rfqStatus === "审批中" ? "审批中" : "已完成", "未超时", "approval-status"],
      ["合同申请审批", "CON-202605-002 · IT外包服务合同", "张伟", "2026-05-12 11:30", "Worklife BPM审批中", "未超时", "contract-detail"],
    ],
    done: [
      ["供应商证件审核", "上海乐尔芙农业科技有限公司", "程琳", "2026-05-04 08:10", "已驳回", "已超时", "review-cert-detail"],
      ["供应商信息变更", "上海博夷信息技术有限公司", "沈家伟", "2026-04-26 10:24", "已通过", "未超时", "review-info-detail"],
    ],
  };

  // 按一级 tab 切片，确保业务事项 tab 不出现供应商资料、反之亦然。
  const sliceByCategory = (rows) => rows.filter((r) => (
    category === "business" ? businessTypes.has(r[0]) : supplierTypes.has(r[0])
  ));
  const source = {
    todo: sliceByCategory(fullSource.todo),
    mine: sliceByCategory(fullSource.mine),
    done: sliceByCategory(fullSource.done),
  };
  const counts = {
    business: fullSource.todo.filter((r) => businessTypes.has(r[0])).length
      + fullSource.mine.filter((r) => businessTypes.has(r[0])).length
      + fullSource.done.filter((r) => businessTypes.has(r[0])).length,
    supplier: fullSource.todo.filter((r) => supplierTypes.has(r[0])).length
      + fullSource.mine.filter((r) => supplierTypes.has(r[0])).length
      + fullSource.done.filter((r) => supplierTypes.has(r[0])).length,
  };
  const rows = source[state.reviewTab] || source.todo;
  const filteredRows = rows.filter((r) =>
    textIncludes([r[1], r[2]], f.f0) &&
    exactMatch(r[0], f.f1) &&
    textIncludes([r[3]], f.f2) &&
    exactMatch(r[4], f.f3)
  );
  const typeOptions = category === "business" ? businessTypeOptions : supplierTypeOptions;
  const desc = category === "business"
    ? "业务事项审批包含核价 / 合同 / PO 等待办与已完成；供应商资料审核请切到右侧 tab。"
    : "供应商资料审核仅包含信息变更与证件审核；业务事项审批请切到左侧 tab。";
  return `
    ${pageHead("审批中心", "按业务事项与供应商资料拆分两个一级 tab；每个 tab 内仍按需要我审批 / 我发起的 / 审批完成三类追踪。")}
    <div class="tabs tabs-primary" role="tablist" aria-label="审批中心一级分类">
      <button class="tab-btn ${category === "business" ? "active" : ""}" onclick="state.reviewCategory='business'; state.reviewTab='todo'; render()">业务事项审批<span class="tab-count">${counts.business}</span></button>
      <button class="tab-btn ${category === "supplier" ? "active" : ""}" onclick="state.reviewCategory='supplier'; state.reviewTab='todo'; render()">供应商资料审核<span class="tab-count">${counts.supplier}</span></button>
    </div>
    <div class="notice" style="margin-bottom:14px;">${desc}</div>
    <div class="tabs">
      ${[["todo", "需要我审批"], ["mine", "我发起的"], ["done", "审批完成"]].map(([key, label]) => `<button class="tab-btn ${state.reviewTab === key ? "active" : ""}" onclick="state.reviewTab='${key}'; render()">${label}</button>`).join("")}
    </div>
    ${filters([
      "单据 / 供应商 / 提交人",
      { label: "审批类型", options: typeOptions },
      "提交时间",
      { label: "审批状态", options: stateOptions.reviewStatus.concat(["审批中", "Worklife BPM审批中"]) },
    ])}
    ${tableWrap(["审批类型", "单据/对象", "提交人", "提交时间", "当前状态", "超时标识", "操作"], filteredRows.map((r) => [
      r[0], r[1], r[2], r[3], tag(r[4]), tag(r[5], r[5] === "已超时" ? "red" : "green"), `<button class="btn link" onclick="setPage('${r[6]}')">查看</button>`,
    ]))}
  `;
}

function legacyReviewsPage() {
  const f = currentFilters();
  const rows = [
    ["信息变更", "山西德利仁信息技术服务有限公司", "高阳阳", "2026-05-05 09:30", "待审核信息", "未超时", "review-info-detail"],
    ["证件审核", "上海博夷信息技术有限公司", "沈家伟", "2026-05-05 10:20", "已通过", "未超时", "review-cert-detail"],
    ["证件审核", "上海乐尔芙农业科技有限公司", "程琳", "2026-05-04 08:10", "已驳回", "已超时", "review-cert-detail"],
  ].filter((r) =>
    textIncludes([r[1], r[2]], f.f0) &&
    exactMatch(r[0], f.f1) &&
    textIncludes([r[3]], f.f2) &&
    exactMatch(r[4], f.f3)
  );
  return `
    ${pageHead("审核中心", "统一处理供应商信息变更和证件审核。")}
    ${metrics([["待审核总数", "5"], ["信息变更", "2"], ["证件审核", "3"], ["超 24 小时未审", "1"]])}
    <div style="height:16px"></div>
    ${filters([
      "供应商名称",
      { label: "审核类型", options: stateOptions.reviewType },
      "提交时间",
      { label: "审核状态", options: stateOptions.reviewStatus },
    ])}
    ${tableWrap(["审核类型", "供应商名称", "提交人", "提交时间", "当前状态", "超时标识", "操作"], rows.map((r) => [
      r[0], r[1], r[2], r[3], tag(r[4]), tag(r[5], r[5] === "已超时" ? "red" : "green"), `<button class="btn link" onclick="setPage('${r[6]}')">查看</button>`,
    ]))}
  `;
}
