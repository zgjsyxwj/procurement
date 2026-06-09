// 08-supplier-portal-extra.js
// 供应商门户、企业信息、供应商报价、供应商合同，以及部分详情/邮件/辅助页面。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

function supplierDashboard() {
  return `
    ${pageHead("供应商工作台", "维护企业资料，处理询价与报价待办。")}
    ${metrics([["企业信息", "100%"], ["银行信息", "1条"], ["联系人", "100%"], ["证件", "80%"], ["待报价", "1"]])}
    <div style="height:16px"></div>
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>待处理事项</h3></div>
        ${table(["事项", "状态", "操作"], [
          ["完税证明待审核", tag("待审核信息"), `<button class="btn link" onclick="setPage('supplier-certs')">查看</button>`],
          ["营业执照 30 天后到期", tag("即将到期"), `<button class="btn link" onclick="setPage('supplier-certs')">更新</button>`],
          ["2026 年品牌活动礼品采购待报价", tag("待报价"), `<button class="btn link" onclick="setPage('supplier-quote')">去报价</button>`],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>快捷入口</h3></div>
        <div class="actions">
          <button class="btn" onclick="state.supplierTab='info'; setPage('supplier-company')">查看企业信息</button>
          <button class="btn" onclick="state.supplierTab='banks'; setPage('supplier-company')">管理银行信息</button>
          <button class="btn" onclick="state.supplierTab='certs'; setPage('supplier-company')">管理证件</button>
          <button class="btn" onclick="state.supplierTab='contacts'; setPage('supplier-company')">管理联系人</button>
          <button class="btn primary" onclick="setPage('supplier-rfqs')">查看询价单</button>
        </div>
      </div>
    </div>
  `;
}

// 供应商资料完整度定义（单一来源，notice 与 steps 渲染共用）
const SUPPLIER_COMPANY_STEPS = ["企业信息", "银行信息", "联系人", "证件资料"];

// 派生函数：根据企业信息状态机推导 notice 文案与 steps 进度位置
// Requirements 12.1-12.4：notice 与 steps 必须由同一份状态映射驱动；
// 「合作中」位于最后一步，「待完善信息」位于第 1 步；状态直接从「待完善信息」
// 跳到「合作中」时 steps 直接跳到最后一步，不强制顺序经过中间步骤。
function supplierCompanyView(status) {
  const total = SUPPLIER_COMPANY_STEPS.length;
  const STATE_MAP = {
    "待完善信息": { notice: "请补充企业信息、银行信息、联系人和证件资料", step: 1 },
    "待审核信息": { notice: "已提交审核，等待采购员审核结果", step: total },
    "合作中":     { notice: "企业信息已审核通过，可在此页面修改后重新提交审核", step: total },
  };
  const entry = STATE_MAP[status] || STATE_MAP["合作中"];
  const step = Math.max(1, Math.min(total, entry.step));
  return { status, notice: entry.notice, step, totalSteps: total };
}

function supplierCompanyPage() {
  const status = state.supplierCompanyStatus || "合作中";
  const view = supplierCompanyView(status);

  // Tab 切换：企业信息 / 银行信息 / 联系人 / 证件。
  // 银行信息、联系人和证件不再作为一级菜单，统一并入企业信息页内 tab。
  // state.supplierTab 在采购员端「供应商详情」也被复用，这里把未识别的值规范为 "info"。
  const supplierTabs = ["info", "banks", "contacts", "certs"];
  const activeTab = supplierTabs.includes(state.supplierTab) ? state.supplierTab : "info";
  const tabBtn = (key, label) =>
    `<button class="tab-btn ${activeTab === key ? "active" : ""}" onclick="state.supplierTab='${key}'; render()">${label}</button>`;

  return `
    ${pageHead("企业信息", "供应商先查看本企业信息，需要修改时进入对应编辑页面。")}
    <div class="notice">当前状态：${tag(status)} · ${view.notice}</div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="tabs">
        ${tabBtn("info", "企业信息")}
        ${tabBtn("banks", "银行信息")}
        ${tabBtn("contacts", "联系人")}
        ${tabBtn("certs", "证件")}
      </div>
      ${supplierCompanyTabContent(activeTab)}
    </div>
  `;
}

// 供应商「企业信息」页 tab 内容渲染（Requirements 12.5）
// - "info"     企业信息：只读查看基础资料，点击编辑进入独立页面
// - "banks"    银行信息：独立列表，多条账号新增/编辑进入独立页面
// - "contacts" 联系人：复用与 supplierSimpleList("supplier-contacts") 一致的列表数据
// - "certs"    证件：复用证件资料表格
function supplierCompanyTabContent(activeTab) {
  const supplier = currentSupplier();
  if (activeTab === "banks") {
    const banks = supplier.bankAccounts && supplier.bankAccounts.length ? supplier.bankAccounts : [{
      accountName: supplier.accountName || supplier.name,
      bankName: supplier.bankName || "招商银行股份有限公司上海虹桥商务区支行",
      bankAccount: supplier.bankAccount || "121919443310602",
      currency: "CNY",
      isDefault: "是",
      status: "启用",
      source: "供应商维护",
    }];
    return `
      <div class="card-title">
        <h3>银行信息</h3>
        <button class="btn primary" onclick="setPage('supplier-bank-edit')">新增银行信息</button>
      </div>
      ${table(["户名", "开户银行名称", "银行账号", "币种", "默认账户", "状态", "来源", "操作"], banks.map((bank) => [
        bank.accountName || "-",
        bank.bankName || "-",
        bank.bankAccount || "-",
        bank.currency || "CNY",
        tag(bank.isDefault || "否"),
        tag(bank.status || "启用"),
        bank.source || "供应商维护",
        `<button class="btn link" onclick="setPage('supplier-bank-edit')">编辑</button>`,
      ]))}
      <div class="notice" style="margin-top:14px;">银行信息支持维护多条记录。新增或编辑后需提交审核，审核通过后正式生效。</div>
    `;
  }
  if (activeTab === "contacts") {
    return `
      <div class="card-title">
        <h3>联系人</h3>
        <button class="btn primary" onclick="setPage('supplier-contact-edit')">新增联系人</button>
      </div>
      ${table(["姓名", "职务", "手机号", "邮箱", "主要联系人", "操作"], [
        ["沈家伟", "总经理", "13321832330", "jerry.shen@iboye.com", tag("是", "green"), `<button class="btn link" onclick="setPage('supplier-contact-edit')">编辑</button>`],
        ["邹钰", "会计主管", "18651960886", "zoe.zou@insee-tech.com", tag("否", "gray"), `<button class="btn link" onclick="setPage('supplier-contact-edit')">编辑</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">至少保留一个主要联系人。新增/编辑联系人无需审批，发送邀请邮件由采购员侧操作。</div>
    `;
  }
  if (activeTab === "certs") {
    return `
      <div class="card-title">
        <h3>证件资料</h3>
        <button class="btn primary" onclick="setPage('supplier-cert-upload')">上传/更新证件</button>
      </div>
      ${table(["证件类型", "文件名", "有效期截止", "审核状态", "到期状态", "操作"], [
        ["营业执照", "营业执照_上海博夷.pdf", "2036-01-06", tag("已通过"), tag("正常"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">更新</button>`],
        ["完税证明", "完税证明_2025.pdf", "2026-05-20", tag("待审核信息"), tag("即将到期"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">查看</button>`],
        ["食品经营许可证", "-", "-", tag("待上传"), tag("待上传"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">上传</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">支持 PDF、JPG、PNG，单个文件不超过 10MB。提交后证件状态为待审核。</div>
    `;
  }
  // 默认：企业信息 tab，只读展示基础资料，编辑进入独立页面。
  return `
    <div class="card-title">
      <h3>企业基础信息</h3>
      <button class="btn primary" onclick="setPage('supplier-edit')">编辑企业信息</button>
    </div>
    ${table(["字段", "内容"], [
      ["供应商ID号", supplier.id || "VD 0001"],
      ["供应商名称", supplier.name || "上海博夷信息技术有限公司"],
      ["公司法人", supplier.legalPerson || "沈家伟"],
      ["注册时间", supplier.registeredDate || "2016-01-07"],
      ["注册资金", supplier.registeredCapital || "3,000,000"],
      ["一般纳税人", supplier.taxpayer || "是"],
      ["企业性质", supplier.companyNature || "私营"],
      ["销售模式", supplier.salesModel || "代理商"],
      ["覆盖区域", supplier.coverageRegion || "全国"],
      ["公司地址", supplier.address || "上海市奉贤区奉浦大道1599号第一幢第一层1-17室"],
      ["主力客户", supplier.mainCustomers || "威高集团、宝尊电商、唯德康、万鲤商联、长安金融"],
    ])}
  `;
}

function supplierSimpleList(type) {
  const map = {
    "supplier-certs": ["证件管理", ["证件类型", "文件名", "有效期截止", "审核状态", "到期状态", "操作"], [
      ["营业执照", "营业执照_上海博夷.pdf", "2036-01-06", tag("已通过"), tag("正常"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">更新</button>`],
      ["完税证明", "完税证明_2025.pdf", "2026-05-20", tag("待审核信息"), tag("即将到期"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">查看</button>`],
      ["食品经营许可证", "食品经营许可证.pdf", "2025-12-31", tag("已驳回"), tag("正常"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">重新上传</button>`],
      ["医疗机构执业许可证", "-", "-", tag("待上传"), tag("待上传"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">上传</button>`],
      ["完税证明", "完税证明_2024.pdf", "2026-05-05", tag("已通过"), tag("已过期"), `<button class="btn link" onclick="setPage('supplier-cert-upload')">更新</button>`],
    ]],
    "supplier-contacts": ["联系人管理", ["姓名", "职务", "手机号", "邮箱", "主要联系人", "操作"], [
      ["沈家伟", "总经理", "13321832330", "jerry.shen@iboye.com", tag("是", "green"), `<button class="btn link" onclick="setPage('supplier-contact-edit')">编辑</button>`],
      ["邹钰", "会计主管", "18651960886", "zoe.zou@insee-tech.com", tag("否", "gray"), `<button class="btn link" onclick="setPage('supplier-contact-edit')">编辑</button>`],
    ]],
    // Requirements 12.6 / 14.5: 合并原「RFQ状态」「我的报价」两列为单列
    // 「我的报价进度」，从供应商视角只展示 r[5]（覆盖待报价/已报价/已退回/已完成），
    // 标签由统一的 tag() 从 STATUS_VOCAB 派生颜色与图标。
    "supplier-rfqs": ["我的询价单", ["RFQ编号", "项目名称", "采购公司", "报价截止", "我的报价进度", "操作"], supplierRfqRows.map((r) => [
      r[0], r[1], r[2], r[3], tag(r[5]), r[5] === "待报价" ? `<button class="btn link" onclick="setPage('supplier-rfq-detail')">详情</button><button class="btn link" onclick="setPage('supplier-quote')">去报价</button>` : `<button class="btn link" onclick="setPage('supplier-rfq-detail')">查看</button>`,
    ])],
  };
  const [title, heads, rows] = map[type];
  const action = type === "supplier-certs"
    ? `<button class="btn primary" onclick="setPage('supplier-cert-upload')">上传证件</button>`
    : type === "supplier-contacts"
      ? `<button class="btn primary" onclick="setPage('supplier-contact-edit')">新增联系人</button>`
      : "";
  const filterHtml = type === "supplier-certs"
    ? filters(["证件类型", { label: "审核状态", options: stateOptions.reviewStatus.concat(["待上传"]) }, { label: "到期状态", options: stateOptions.certExpiry }])
    : type === "supplier-rfqs"
      ? filters(["RFQ编号 / 项目名称", { label: "我的报价进度", options: stateOptions.quote }])
      : filters(["联系人姓名", { label: "是否主要联系人", options: ["是", "否"] }]);
  const f = currentFilters();
  const filteredRows = rows.filter((row) =>
    textIncludes(row.map(stripHtml), f.f0) &&
    (!f.f1 || row.some((cell) => stripHtml(cell).includes(f.f1))) &&
    (!f.f2 || row.some((cell) => stripHtml(cell).includes(f.f2)))
  );
  const gateNotice = type === "supplier-rfqs" ? `<div class="notice" style="margin-bottom:14px;">企业信息维护与询价报价流程相互独立：本页只处理询价查看和报价操作，企业信息请从左侧「企业信息」菜单进入维护。</div>` : "";
  return pageHead(title, "供应商仅可查看本企业相关数据。", action) + gateNotice + filterHtml + tableWrap(heads, filteredRows);
}

function supplierQuotePage() {
  return `
    ${pageHead("报价 - 2026 年品牌活动礼品采购", "按照固定供应商报价单模板填写税务信息、付款条件和报价明细。")}
    ${summary("RFQ-202605-001", `${tag("报价中")} ${tag("距离截止 3天04小时", "orange")}`, "可报价时间：2026-05-06 09:00 ~ 2026-05-12 18:00 · 项目预算：不展示")}
    <div class="notice" style="margin-bottom:14px;">企业信息维护与询价报价流程相互独立；本页只处理报价字段、附件和提交记录。</div>
    <div class="notice" style="margin-bottom:14px;">报价规则：供应商在报价截止前仅可提交一次报价，提交后不可自行修改；仅当采购员主动驳回报价后，供应商才可重新提交。线上字段与线下「供应商报价单模版.xlsx」保持一致。</div>
    <div class="grid cols-2" style="margin-bottom:14px;">
      <div class="notice"><strong>采购信息</strong><br/>项目名称：2026 年品牌活动礼品采购<br/>PR号：PR-202605-001<br/>采购公司：CDP集团<br/>采购员：张伟</div>
      <div class="notice"><strong>供应商信息</strong><br/>供应商名称：上海博夷信息技术有限公司<br/>联系人：沈家伟<br/>电话：13321832330<br/>邮箱：jerry.shen@iboye.com</div>
    </div>
    <div class="card">
      <div class="form-grid">
        ${field("税率", "6%")}
        ${field("询价币别", "CNY/人民币")}
        ${field("可接受账期（天）", "30")}
        ${selectField("付款方式", ["后结算", "预付", "充值"])}
        ${selectField("发票类型", ["增值税专用发票", "普通发票", "形式发票"])}
      </div>
      <div style="height:16px"></div>
      <div class="card-title"><h3>报价明细</h3><button class="btn" onclick="openModal('quoteLine')">添加报价明细行</button></div>
      <div class="notice" style="margin-bottom:14px;">下方默认带出采购员设置的报价内容。供应商可直接修改单价和交货天数，也可以点击「添加报价明细行」补充运费、安装费、折扣或其他服务项。</div>
      ${table(["序号", "物料/服务名称", "数量", "单价", "小计", "服务/交货天数", "操作"], [
        ["1", `<input class="input" value="定制帆布袋" />`, `<input class="input" value="3000" />`, `<input class="input" value="17.50" />`, `<input class="input" value="52,500.00" readonly />`, `<input class="input" value="18天" />`, `<button class="btn link" onclick="openModal('quoteLine')">编辑</button><button class="btn link danger" onclick="showToast('已删除该报价明细行')">删除</button>`],
        ["2", `<input class="input" value="礼盒包装服务" />`, `<input class="input" value="3000" />`, `<input class="input" value="5.00" />`, `<input class="input" value="15,000.00" readonly />`, `<input class="input" value="15天" />`, `<button class="btn link" onclick="openModal('quoteLine')">编辑</button><button class="btn link danger" onclick="showToast('已删除该报价明细行')">删除</button>`],
        ["3", `<input class="input" value="上海市内配送费" />`, `<input class="input" value="1" />`, `<input class="input" value="0.00" />`, `<input class="input" value="0.00" readonly />`, `<input class="input" value="随货交付" />`, `<button class="btn link" onclick="openModal('quoteLine')">编辑</button><button class="btn link danger" onclick="showToast('已删除该报价明细行')">删除</button>`],
      ])}
      <div class="notice" style="margin-top:14px;">合计未税：<strong>${formatMoney(67500, "CNY")}</strong> · 税率：6% · 合计含税：<strong>${formatMoney(71550, "CNY")}</strong></div>
      <div class="field" style="margin-top:14px;"><label>备注</label><textarea class="textarea">报价有效期 30 天，含配送至上海办公室。</textarea></div>
      ${quoteAttachmentUpload()}
      <label class="check-row"><input type="checkbox" checked /> 供应商对其所提供的上述报价保证真实、准确且有效，并承诺承担因报价不实或错误所引发的责任后果。</label>
      <div class="sticky-actions"><button class="btn" onclick="setPage('supplier-rfq-detail')">取消</button><button class="btn primary" onclick="openModal('quoteSubmitConfirm')">确认提交报价</button></div>
    </div>
  `;
}

function supplierCreatePage() {
  return `
    ${suppliersPage()}
    <div class="drawer-backdrop" onclick="setPage('suppliers')">
      <aside class="drawer supplier-create-drawer" onclick="event.stopPropagation()" role="dialog" aria-modal="true" aria-label="创建供应商">
        <div class="drawer-header">
          <div>
            <h2>创建供应商</h2>
            <p>录入企业基础信息和主要联系人</p>
          </div>
          <button class="icon-action-btn drawer-close" title="关闭" aria-label="关闭" onclick="setPage('suppliers')">${actionIcon("x")}</button>
        </div>
        <div class="drawer-body">
          <section class="drawer-section">
            <div class="drawer-section-title">企业基础信息</div>
            <div class="form-grid">
              ${field("供应商企业名称", "上海示例供应商有限公司")}
              ${selectField("分类", ["国内", "国外"], "国内")}
              ${selectField("企业性质", ["国营", "私营", "合资", "外资"], "私营")}
              ${selectField("销售模式", ["代理商", "经销商"], "代理商")}
              ${multiSelectField("服务场景", stateOptions.serviceScene, ["市场类", "商城类"])}
              ${field("关联采购员", "张伟", true)}
            </div>
          </section>
          <section class="drawer-section">
            <div class="drawer-section-title">主要联系人</div>
            <div class="form-grid">
              ${field("联系人姓名", "王强")}
              ${field("联系人手机号", "13900000000")}
              ${field("联系人邮箱", "wangqiang@example.com")}
              ${field("联系人备注", "报价、合同、付款沟通")}
            </div>
          </section>
        </div>
        <div class="drawer-footer">
          <button class="btn" onclick="setPage('suppliers')">取消</button>
          <button class="btn" onclick="showToast('供应商已创建成功'); setPage('suppliers')">仅保存</button>
          <button class="btn primary" onclick="showToast('供应商已保存并发送邀请邮件'); setPage('suppliers')">保存并发送邀请</button>
        </div>
      </aside>
    </div>
  `;
}

function supplierEditPage() {
  const supplier = currentSupplier();
  const isSupplierRole = state.role === "supplier";
  const title = isSupplierRole ? "编辑企业信息" : "编辑供应商";
  const desc = isSupplierRole ? "供应商修改企业基础信息后提交审核，审核通过后正式生效。" : "采购员编辑供应商信息会直接生效，并写入变更记录。";
  const cancelAction = isSupplierRole ? "state.supplierTab='info'; setPage('supplier-company')" : `selectSupplier('${supplier.id}', 'supplier-detail')`;
  const saveAction = isSupplierRole
    ? "state.supplierTab='info'; state.supplierCompanyStatus='待审核信息'; showToast('企业信息已提交审核'); setPage('supplier-company')"
    : `selectSupplier('${supplier.id}', 'supplier-detail')`;
  return `
    ${pageHead(title, desc)}
    <div class="card">
      <div class="form-grid">
        ${field("供应商ID号", supplier.id, true)}
        ${field("供应商名称", supplier.name)}
        ${selectField("国内外", ["国内", "国外"], supplier.domestic || "国内")}
        ${multiSelectField("服务场景", stateOptions.serviceScene, supplier)}
        ${field("公司法人", supplier.legalPerson || "")}
        ${field("注册时间", supplier.registeredDate || "")}
        ${field("注册资金", supplier.registeredCapital || "")}
        ${selectField("一般纳税人", ["是", "否"], supplier.taxpayer || "是")}
        ${textareaField("公司地址", supplier.address || "")}
        ${textareaField("经营范围", supplier.businessScope || "")}
        ${selectField("企业性质", ["国营", "私营", "合资", "外资"], supplier.companyNature || "私营")}
        ${selectField("销售模式", ["代理商", "经销商"], supplier.salesModel || "代理商")}
        ${field("覆盖区域", supplier.coverageRegion || "")}
        ${textareaField("主力客户", supplier.mainCustomers || "")}
      </div>
      <div class="sticky-actions"><button class="btn" onclick="${cancelAction}">取消</button><button class="btn primary" onclick="${saveAction}">${isSupplierRole ? "提交审核" : "保存修改"}</button></div>
    </div>
  `;
}

function supplierBankEditPage() {
  const supplier = currentSupplier();
  const isSupplierRole = state.role === "supplier";
  const cancelAction = isSupplierRole
    ? "state.supplierTab='banks'; setPage('supplier-company')"
    : `state.supplierTab='banks'; selectSupplier('${supplier.id}', 'supplier-detail')`;
  const saveAction = isSupplierRole
    ? "state.supplierTab='banks'; state.supplierCompanyStatus='待审核信息'; showToast('银行信息已提交审核'); setPage('supplier-company')"
    : `state.supplierTab='banks'; showToast('银行信息已保存'); selectSupplier('${supplier.id}', 'supplier-detail')`;
  const existingBank = supplier.bankAccounts && supplier.bankAccounts.length ? supplier.bankAccounts[0] : {
    accountName: supplier.accountName || supplier.name,
    bankName: supplier.bankName || "",
    bankAccount: supplier.bankAccount || "",
    currency: "CNY",
    isDefault: "是",
    status: "启用",
  };
  return `
    ${pageHead("新增/编辑银行信息", isSupplierRole ? "维护本企业收款银行账户，提交后等待采购员审核。" : "维护供应商收款银行账户，保存后回到供应商详情的银行信息页。")}
    <div class="card">
      <div class="form-grid">
        ${field("所属供应商", supplier.name, true)}
        ${field("户名", existingBank.accountName || "")}
        ${field("开户银行名称", existingBank.bankName || "")}
        ${field("银行账号", existingBank.bankAccount || "")}
        ${selectField("币种", ["CNY", "USD", "EUR"])}
        ${selectField("是否默认账户", ["是", "否"])}
        ${selectField("账户状态", ["启用", "停用"])}
        ${textareaField("备注", "用于合同付款和PO付款账户校验")}
      </div>
      <div class="sticky-actions"><button class="btn" onclick="${cancelAction}">取消</button><button class="btn primary" onclick="${saveAction}">${isSupplierRole ? "提交审核" : "保存银行信息"}</button></div>
    </div>
  `;
}

function buyerCertUploadPage() {
  return `
    ${pageHead("手动添加供应商证件", "采购员代供应商维护证件主数据，保存后直接生效为已通过。")}
    ${summary("上海博夷信息技术有限公司", `${tag("合作中")} ${tag("采购员维护", "blue")}`, "供应商ID：VD 0001 · 当前证件状态：正常")}
    <div class="notice" style="margin-bottom:14px;">证件字段来自「表单设置 / 供应商证件上传表单」。不同证件类型可显示不同扩展字段。</div>
    <div class="split">
      <div class="card">
        <div class="card-title"><h3>证件信息</h3></div>
        <div class="form-grid">
          ${selectField("证件类型", ["营业执照", "完税证明", "医疗机构执业许可证", "食品经营许可证"])}
          ${field("证件文件", "完税证明_2026.pdf")}
          ${field("有效期开始", "2026-01-01")}
          ${field("有效期截止", "2026-12-31")}
          ${selectField("处理方式", ["更新当前有效证件", "新增一份历史证件"])}
          ${field("来源", "采购员手动添加", true)}
          ${textareaField("备注", "供应商已通过邮件提供证件扫描件，由采购员代为上传维护。")}
        </div>
        <div class="notice" style="margin-top:14px;">保存后审核状态为已通过，不进入审核中心；系统记录维护人张伟和维护时间，并纳入证件到期提醒。</div>
        <div class="sticky-actions">
          <button class="btn" onclick="setPage('supplier-detail')">取消</button>
          <button class="btn">保存并继续添加</button>
          <button class="btn primary" onclick="state.supplierTab='certs'; setPage('supplier-detail')">保存证件</button>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>文件预览</h3></div>
        <div class="file-preview">
          <div class="file-icon">PDF</div>
          <strong>完税证明_2026.pdf</strong>
          <span>支持 PDF、JPG、PNG，单个文件不超过 10MB。</span>
        </div>
      </div>
    </div>
  `;
}

function reviewInfoDetailPage() {
  const backPage = state.role === "admin" ? "admin-approval" : "reviews";
  return `
    ${pageHead("信息变更审核详情", "采购员审核供应商提交的企业信息变更。")}
    ${summary("山西德利仁信息技术服务有限公司", `${tag("待审核信息")}`, "提交人：高阳阳 · 提交时间：2026-05-05 09:30")}
    <div class="split">
      <div class="card">
        <div class="card-title"><h3>字段变更对比</h3></div>
        ${table(["字段", "变更前", "变更后", "差异"], [
          ["开户银行", "中国建设银行股份有限公司朔州支行", "中国建设银行股份有限公司朔州鄯阳街支行", tag("已修改", "orange")],
          ["银行账号", "14050166510800000001", "14050166510800000781", tag("已修改", "orange")],
          ["主力客户", "中国人寿、恒生银行", "中国人寿、恒生银行、中国民生银行", tag("已新增", "blue")],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>审核操作</h3></div>
        <div class="field"><label>审核意见</label><textarea class="textarea" placeholder="通过可不填，驳回时建议说明原因"></textarea></div>
        <div class="notice">通过后变更内容将正式写入供应商主数据；驳回后供应商可修改后重新提交。</div>
        <div class="sticky-actions"><button class="btn" onclick="setPage('${backPage}')">返回</button><button class="btn danger" onclick="openModal('reviewRejected')">驳回</button><button class="btn primary" onclick="openModal('reviewApproved')">通过</button></div>
      </div>
    </div>
  `;
}

function reviewCertDetailPage() {
  const backPage = state.role === "admin" ? "admin-approval" : "reviews";
  return `
    ${pageHead("证件审核详情", "查看证件文件、有效期和供应商信息后进行审核。")}
    ${summary("上海博夷信息技术有限公司 · 完税证明", `${tag("待审核信息")} ${tag("即将到期")}`, "上传人：沈家伟 · 上传时间：2026-05-05 10:20")}
    <div class="split">
      <div class="card">
        <div class="card-title"><h3>文件预览</h3><button class="btn">下载原件</button></div>
        <div class="file-preview">
          <div class="file-icon">PDF</div>
          <strong>完税证明_2025.pdf</strong>
          <span>这里是证件文件预览占位。真实系统中可嵌入 PDF/JPG 预览。</span>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>证件信息</h3></div>
        ${infoGrid([
          ["证件类型", "完税证明"],
          ["有效期开始", "2025-01-01"],
          ["有效期截止", "2026-05-20"],
          ["文件大小", "2.4 MB"],
          ["文件格式", "PDF"],
          ["供应商状态", "合作中"],
        ])}
        <div class="field" style="margin-top:14px;"><label>审核意见</label><textarea class="textarea" placeholder="驳回时填写原因"></textarea></div>
        <div class="sticky-actions"><button class="btn" onclick="setPage('${backPage}')">返回</button><button class="btn danger" onclick="openModal('reviewRejected')">驳回</button><button class="btn primary" onclick="openModal('reviewApproved')">通过</button></div>
      </div>
    </div>
  `;
}

function prDetailTabButton(key, label) {
  return `<button class="tab-btn ${state.prTab === key ? "active" : ""}" onclick="state.prTab='${key}'; render()">${label}</button>`;
}

function prDetailPage() {
  const pr = findPr();
  const contractListPage = state.role === "admin" ? "admin-contracts" : "contracts";
  const rfq = rfqs.find((r) => r[2] === pr[0]);
  const contract = contracts.find((c) => c[2] === pr[0]);
  const relatedPos = relatedPoRowsForPr(pr[0]);
  const paidTotal = paidTotalForPr(pr[0]);
  // R6.4, R18：合集明细从静态 + 动态拼接，已生成 RFQ 时锁定移除入口
  const bundleRows = getBundleItems(pr[0]);
  const bundleLocked = hasGeneratedRfq(pr[0]);
  // 原型挂在合集 PR 自身（dynamic record）上的合并 RFQ 编号；用于禁用提示文案
  const generatedRfqNo = (rfqs.find((r) => r[2] === pr[0]) || {})[0] || "";
  const action = `<button class="btn" onclick="setPage('purchase-requests')">返回列表</button><button class="btn primary" onclick="selectPr('${pr[0]}','create-rfq')">创建询价管理单</button>`;
  // R18.2：原始 PR 在合集中的合并时间 / 合并人 / 合并原因（pr.bundleNo 存在时）
  const mergedIntoBundlePanel = pr.bundleNo ? `
    <div class="card">
      <div class="card-title"><h3>合集归属信息</h3><span class="hint">本 PR 已并入合集 <button class="btn link" onclick="selectPr('${pr.bundleNo}')">${pr.bundleNo}</button></span></div>
      ${infoGrid([
        ["所属合集", `<button class="btn link" onclick="selectPr('${pr.bundleNo}')">${pr.bundleNo}</button>`],
        ["合并时间", pr.bundleAt || "-"],
        ["合并人", pr.bundleOperator || "-"],
        ["合并原因", pr.bundleReason || "-"],
      ])}
    </div>
  ` : "";
  const overviewPanel = `
    ${mergedIntoBundlePanel}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>PR 基本信息</h3></div>
        ${infoGrid([
          ["PR类型", tag(prType(pr), isPrBundle(pr) ? "purple" : "gray")],
          ["申请部门", pr[1]],
          ["申请人", pr[5]],
          ["数量", pr[3]],
          ["预算", formatMoney(pr.amount, pr.currency)],
          ["希望完成时间", pr[6]],
          ["PR状态", tag(prProcessStatus(pr))],
          ["合同状态", tag(prContractStatus(pr[0], pr[8]))],
          ["PO状态", tag(poApprovalStatus(relatedPos[0]))],
          ["付款状态", tag(prPaymentStatus(pr[0]))],
          ["需求内容", `${pr[2]}，数量 ${pr[3]}，预算 ${formatMoney(pr.amount, pr.currency)}`],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>需求内容</h3></div>
        <p class="paragraph">${pr[2]}，数量 ${pr[3]}，预算 ${formatMoney(pr.amount, pr.currency)}。需求由业务人员在采购系统发起，Worklife BPM 审批通过并分配采购员后，作为合同、PO 和付款回传的业务来源；RFQ 为采购内部处理过程。</p>
      </div>
    </div>
  `;
  const bundlePanel = bundleRows.length ? `
    <div class="card">
      <div class="card-title"><h3>合集包含的采购申请单</h3><span class="hint">${bundleLocked ? `已生成 ${generatedRfqNo || "RFQ"}，合集明细已冻结` : "未生成RFQ，可移除明细"}</span></div>
      ${table(
        ["原始PR号", "部门", "内容摘要", "预算", "申请人", "希望完成时间", "合并状态", "操作"],
        bundleRows.map((row) => [
          row[0], row[1], row[2], row[3], row[4], row[5], tag(row[6] || "已并入合集", "purple"),
          bundleLocked
            ? `<button class="btn link" disabled title="合集已生成 ${generatedRfqNo || "RFQ"}，无法移除">移除</button>`
            : `<button class="btn link danger-link" onclick="openRemoveBundlePrModal('${row[0]}')">移除</button>`,
        ])
      )}
      <div class="notice" style="margin-top:14px;">${bundleLocked ? `该 PR 合集已经生成采购询价单 ${generatedRfqNo || "RFQ"}，因此不允许移除合集内的原始 PR。` : "该 PR 合集尚未生成采购询价单，可在详情中移除某条原始 PR；移除后合集预算将重新计算，原始 PR 状态恢复「待询价」并可重新作为可选来源。"}</div>
    </div>
  ` : `
    <div class="card">
      <div class="card-title"><h3>包含PR</h3></div>
      <div class="empty">当前为普通 PR，不包含下级采购申请单。</div>
    </div>
  `;
  const rfqPanel = rfq ? `
    <div class="card">
      <div class="card-title"><h3>RFQ 信息</h3><button class="btn primary" onclick="selectRfq('${rfq[0]}')">查看RFQ</button></div>
      ${infoGrid([
        ["RFQ编号", rfq[0]],
        ["项目名称", rfq[1]],
        ["采购策略", rfq[3]],
        ["报价方式", tag(rfq[4])],
        ["RFQ状态", tag(pr[0] === "PR-202605-001" ? state.rfqStatus : rfq[5])],
        ["参与供应商", rfq[7]],
      ])}
    </div>
  ` : `
    <div class="card">
      <div class="card-title"><h3>RFQ 信息</h3><button class="btn primary" onclick="selectPr('${pr[0]}','create-rfq')">创建询价管理单</button></div>
      <div class="empty">当前 PR 尚未创建 RFQ。点击创建询价单后进入询价单创建流程。</div>
    </div>
  `;
  const contractPanel = contract ? `
    <div class="card">
      <div class="card-title"><h3>合同信息</h3>${contract[0] === "-" ? `<button class="btn primary" onclick="selectContract('${contract[0]}','${pr[0]}','contract-create')">创建合同</button>` : `<button class="btn primary" onclick="selectContract('${contract[0]}','${pr[0]}')">查看合同</button>`}</div>
      ${infoGrid([
        ["合同编号", contract[0]],
        ["合同名称", contract[1]],
        ["关联RFQ", contract[3]],
        ["供应商", contract[4]],
        ["金额", moneyAmountOnly(contract.amount)],
        ["货币", contract.currency],
        ["合同状态", tag(contract[6])],
      ])}
    </div>
  ` : `
    <div class="card">
      <div class="card-title"><h3>合同信息</h3><button class="btn" onclick="setPage('${contractListPage}')">进入合同管理</button></div>
      <div class="empty">当前 PR 尚未生成合同。核价审批通过后，可在合同管理中创建合同申请。</div>
    </div>
  `;
  const poPanel = relatedPos.length ? `
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>关联PO列表</h3><span class="hint">一个 PR 可关联多个 PO</span></div>
        ${table(["PO编号", "关联合同", "关联RFQ", "供应商", "PO金额", "PO状态", "付款状态", "已付款金额", "操作"], relatedPos.map((p) => [
          `<button class="btn link" onclick="selectPo('${p[0]}')">${p[0]}</button>`,
          p[2],
          p[3],
          p[4],
          formatMoney(p.amount, p.currency),
          tag(poApprovalStatus(p)),
          tag(p[7]),
          formatMoney(paidAmountForPo(p), p.currency),
          `<button class="btn link" onclick="selectPo('${p[0]}')">查看PO</button>`,
        ]))}
      </div>
      <div class="card">
        <div class="card-title"><h3>付款汇总</h3></div>
        ${infoGrid([
          ["关联PO数量", String(relatedPos.length)],
          ["PO状态", tag(poApprovalStatus(relatedPos[0]))],
          ["付款状态", tag(prPaymentStatus(pr[0]))],
          ["已付款金额", paidTotal],
          ["查看规则", "点击左侧任一 PO 编号进入 PO 详情"],
        ])}
      </div>
    </div>
  ` : `
    <div class="card">
      <div class="card-title"><h3>PO 与付款</h3></div>
      <div class="empty">合同签署归档后，由业务基于 PR、合同和最终中标结果发起 PO；付款结果由台账系统回传。</div>
    </div>
  `;
  const panels = {
    overview: overviewPanel,
    bundle: bundlePanel,
    rfq: rfqPanel,
    contract: contractPanel,
    po: poPanel,
  };
  return `
    ${pageHead("采购申请单详情", "查看业务人员发起并审批通过的采购需求，并追踪 RFQ、合同、PO 和付款闭环。", action)}
    ${summary(`${pr[0]} · ${pr[2]}`, `${tag(prProcessStatus(pr))}`, "来源：业务人员发起 · Worklife BPM 审批通过并分配采购员")}
    <div class="tabs pr-tabs">
      ${prDetailTabButton("overview", "PR概览")}
      ${prDetailTabButton("bundle", "包含PR")}
      ${prDetailTabButton("rfq", "RFQ")}
      ${prDetailTabButton("contract", "合同")}
      ${prDetailTabButton("po", "PO与付款")}
    </div>
    ${panels[state.prTab] || overviewPanel}
  `;
}

function rfqEditPage() {
  return `
    ${pageHead("编辑询价单", "草稿可编辑全部内容；报价中若已有供应商报价，核心报价口径需开启新轮或退回报价后再调整。")}
    <div class="notice">当前状态：${tag(state.rfqStatus)}。报价中若尚无供应商提交报价，可编辑并通知所有通知人；已有报价时核心字段锁定，只允许开启新轮或退回受影响报价后处理。</div>
    <div style="height:16px"></div>
    <div class="card">
      ${createStepBase()}
      <div style="height:12px"></div>
      ${createStepSchedule()}
      <div class="sticky-actions"><button class="btn" onclick="setPage('rfq-detail')">取消</button><button class="btn">保存草稿</button><button class="btn primary" onclick="setPage('rfq-detail')">保存并按规则通知</button></div>
    </div>
  `;
}

function quoteDetailPage() {
  return `
    ${pageHead("报价详情", "采购员查看单个供应商报价。开标前真实系统应屏蔽金额，本原型用于开标后详情展示。")}
    ${summary("上海博夷信息技术有限公司 · RFQ-202605-001", `${tag("已报价")} ${tag("非代询价", "gray")}`, "提交时间：2026-05-08 14:20 · 通知人：沈家伟")}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>报价条件</h3></div>
        ${infoGrid([
          ["税率", "6%"],
          ["币别", "CNY"],
          ["账期", "30 天"],
          ["付款方式", "后结算"],
          ["发票类型", "增值税专用发票"],
          ["附件", "报价单_上海博夷.pdf"],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>备注</h3></div>
        <p class="paragraph">报价有效期 30 天，含配送至上海办公室。打样周期 3 天，确认后开始批量生产。</p>
      </div>
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>报价明细</h3><button class="btn" onclick="openModal('returnQuote')">退回报价</button></div>
      ${table(["物料/服务", "数量", "单位", "单价未税", "小计未税", "交货/服务天数"], quoteRows)}
      <div class="notice" style="margin-top:14px;">合计未税：<strong>${formatMoney(67500, "CNY")}</strong> · 合计含税：<strong>${formatMoney(71550, "CNY")}</strong></div>
    </div>
  `;
}

function proxyQuotePage() {
  return `
    ${pageHead("代询价", "采购员代替供应商填写报价，必须上传供应商报价附件作为证据。")}
    ${summary("山西德利仁信息技术服务有限公司", `${tag("待报价")} ${tag("代询价", "blue")}`, "RFQ-202605-001 · 当前状态：报价中")}
    <div class="card">
      <div class="notice">代询价提交后，与供应商自行提交报价一样进入“已报价”状态，并记录代询价操作人。</div>
      <div style="height:16px"></div>
      <div class="form-grid">
        ${field("税率", "6%")}
        ${field("币别", "CNY")}
        ${field("账期", "45 天")}
        ${selectField("付款方式", ["后结算", "预付", "充值"])}
        ${selectField("发票类型", ["增值税专用发票", "普通发票", "形式发票"])}
        ${field("供应商报价附件", "山西德利仁_报价邮件.pdf")}
      </div>
      <div style="height:16px"></div>
      ${table(["物料/服务", "数量", "单位", "单价未税", "小计未税", "交货/服务天数"], [
        ["定制帆布袋", "3000", "个", `<input class="input" value="17.50" />`, "¥52,500", `<input class="input" value="18天" />`],
        ["礼盒包装服务", "3000", "套", `<input class="input" value="4.80" />`, "¥14,400", `<input class="input" value="18天" />`],
      ])}
      <div class="sticky-actions"><button class="btn" onclick="setPage('rfq-detail')">取消</button><button class="btn primary" onclick="setPage('rfq-detail')">提交代询价</button></div>
    </div>
  `;
}

function newRoundPage() {
  return `
    ${pageHead("开启新一轮报价", "基于已开标结果开启下一轮议价，保留历史轮次记录。")}
    ${summary("RFQ-202605-001 · 第2轮", `${tag("新轮次")}`, "上一轮：第1轮已开标 · 参与供应商：3 家")}
    <div class="card">
      <div class="form-grid">
        ${field("新报价开始时间", "2026-05-14 09:00")}
        ${field("新报价结束时间", "2026-05-16 18:00")}
        ${field("新开标时间", "2026-05-17 10:00")}
        ${textareaField("本轮说明", "请各供应商基于第一轮报价结果提交最终报价。")}
      </div>
      <div style="height:16px"></div>
      ${createStepSuppliers()}
      <div class="sticky-actions"><button class="btn" onclick="setPage('bid-summary')">取消</button><button class="btn primary" onclick="state.rfqStatus='报价中'; setPage('rfq-detail')">开启并通知供应商</button></div>
    </div>
  `;
}

function supplierRfqDetailPage() {
  return `
    ${pageHead("询价单详情", "供应商仅能查看发给本企业的询价单和本方报价。", `<button class="btn" onclick="setPage('supplier-rfqs')">返回我的询价单</button><button class="btn primary" onclick="setPage('supplier-quote')">去报价</button>`)}
    ${summary("RFQ-202605-001 · 2026 年品牌活动礼品采购", `${tag("报价中")} ${tag("我的报价：已退回", "orange")}`, "采购公司：CDP集团 · 截止时间：2026-05-12 18:00")}
    <div class="notice" style="margin-bottom:14px;">上一次报价被采购员退回，退回原因：报价明细缺少交货周期说明，请补充后重新提交。企业信息维护请在「企业信息」菜单独立处理，本页不再提供完善企业信息入口。</div>
    <div class="card">
      ${infoGrid([
        ["PR号", "PR-202605-001"],
        ["采购公司", "CDP集团"],
        ["可报价时间", "2026-05-06 09:00 ~ 2026-05-12 18:00"],
        ["开标时间", "2026-05-13 10:00"],
        ["项目预算", "不展示"],
        ["采购需求", "采购定制帆布袋与礼盒包装服务，用于 2026 年品牌活动。"],
      ])}
    </div>
    <div style="height:16px"></div>
    <div class="card">
      <div class="card-title"><h3>我的报价记录</h3></div>
      ${table(["提交时间", "报价金额", "状态", "退回原因", "操作"], [
        ["2026-05-10 15:30", "¥71,550", tag("已退回", "orange"), "报价明细缺少交货周期说明，请补充后重新提交。", `<button class="btn link" onclick="setPage('supplier-quote')">重新报价</button>`],
      ])}
    </div>
  `;
}

function supplierContractsPage() {
  const rows = [
    ["CON-202605-013", "品牌活动礼品采购合同", "RFQ-202605-001", "CDP集团", "¥70,914", "待签署", "2026-05-15"],
    ["CON-202605-004", "上海办公室绿植租摆服务合同", "RFQ-202605-003", "CDP集团", "¥58,512", "已签署", "2026-05-02"],
  ].map((r) => {
    r.amount = parseAmount(r[4]);
    r.currency = parseCurrency(r[4]);
    return r;
  });
  return `
    ${pageHead("合同管理", "展示当前供应商需要签署和已经签署的合同。")}
    ${filters(["合同编号 / 合同名称 / RFQ", { label: "合同状态", options: ["待签署", "电子签署中", "已签署"] }])}
    ${tableWrap(["合同编号", "合同名称", "关联RFQ", "采购公司", "金额", "货币", "状态", "更新时间", "操作"], rows.map((r) => [
      `<button class="btn link" onclick="state.selectedContract='${r[0]}'; setPage('supplier-contract-detail')">${r[0]}</button>`, r[1], r[2], r[3], moneyAmountOnly(r.amount), r.currency, tag(r[5] === "已签署" ? "合同完成" : r[5]), r[6], `<button class="btn link" onclick="state.selectedContract='${r[0]}'; setPage('supplier-contract-detail')">查看详情</button>`,
    ]))}
  `;
}

// 供应商端合同详情演示数据：按合同号映射明细行 + 合同金额（含税合计）。
// design.md § 5.2、Requirements 13.3-13.6
function supplierContractDemoData(contractNo) {
  const map = {
    "CON-202605-013": {
      title: "品牌活动礼品采购合同",
      relatedRfq: "RFQ-202605-001",
      buyerCompany: "CDP集团",
      supplier: "上海博夷信息技术有限公司",
      amount: 70914,
      currency: "CNY",
      defaultStatus: "待签署",
      signMethod: "电子签",
      // 含税合计 14,310 + 37,100 + 19,504 = 70,914，与合同金额一致
      lines: [
        { name: "礼盒包装服务",   qty: 3000, unit: 4.50,    subtotal: 13500, taxRate: "6%", taxedSubtotal: 14310 },
        { name: "节日定制礼盒",   qty: 1000, unit: 35.00,   subtotal: 35000, taxRate: "6%", taxedSubtotal: 37100 },
        { name: "物流配送服务",   qty: 1,    unit: 18400.00,subtotal: 18400, taxRate: "6%", taxedSubtotal: 19504 },
      ],
    },
    "CON-202605-004": {
      title: "上海办公室绿植租摆服务合同",
      relatedRfq: "RFQ-202605-003",
      buyerCompany: "CDP集团",
      supplier: "上海博夷信息技术有限公司",
      amount: 58512,
      currency: "CNY",
      defaultStatus: "合同已归档",
      signMethod: "电子签",
      // 含税合计 21,200 + 21,200 + 16,112 = 58,512
      lines: [
        { name: "前台区绿植租摆", qty: 12, unit: 1666.67, subtotal: 20000, taxRate: "6%", taxedSubtotal: 21200 },
        { name: "工位区绿植租摆", qty: 12, unit: 1666.67, subtotal: 20000, taxRate: "6%", taxedSubtotal: 21200 },
        { name: "会议室绿植造景", qty: 1,  unit: 15200,   subtotal: 15200, taxRate: "6%", taxedSubtotal: 16112 },
      ],
    },
  };
  return map[contractNo] || map["CON-202605-013"];
}

// 供应商端合同详情：按状态切换签署按钮 + 明细金额合计校验
// Requirements 13.3, 13.4, 13.5, 13.6（design.md § 5.2 supplierContractDetailPage 改造点）
function supplierContractDetailPage() {
  const contractNo = state.selectedContract || "CON-202605-013";
  const demo = supplierContractDemoData(contractNo);

  // 状态优先级：state 推进结果 > 静态数据 > demo 默认。
  // 静态数据中「已签署」是供应商端的旧称，等同于「合同已归档」/「合同完成」。
  const staticContract = contracts.find((c) => c[0] === contractNo);
  let rawStatus = state.contractStatusByNo[contractNo]
    || (staticContract && staticContract[6])
    || demo.defaultStatus;
  if (rawStatus === "已签署") rawStatus = "合同已归档";
  if (rawStatus === "合同完成") rawStatus = "合同已归档"; // 旧称归一
  const status = rawStatus;

  const isArchived = status === "合同已归档";
  const isSigning = status === "待签署" || status === "电子签署中";

  // 「合同已签署归档」状态文案区。R13.3 要求与按钮"二者必须同时渲染成功"，
  // 若状态文案区无法渲染，按钮保持可见以避免空白。这里对渲染做容错：捕获异常并校验输出非空。
  let archivedNoticeHtml = "";
  let archivedNoticeOk = false;
  if (isArchived) {
    try {
      const html = `<div class="contract-archived-notice" data-archive-notice="1" role="status">
          <span class="archived-icon">✓</span>
          <div class="archived-text">
            <strong>合同已签署归档</strong>
            <span class="archived-desc">合同已完成签署并归档，无需再次签署。</span>
          </div>
        </div>`;
      if (typeof html === "string" && html.trim().length > 0) {
        archivedNoticeHtml = html;
        archivedNoticeOk = true;
      }
    } catch (_e) {
      archivedNoticeOk = false;
      archivedNoticeHtml = "";
    }
  }

  // 签署按钮显示规则（R13.3-13.5）：
  // - 待签署 / 电子签署中：渲染按钮
  // - 合同已归档 + 状态文案渲染成功：永久隐藏按钮（R13.5 不为重新签署场景重新展示）
  // - 合同已归档 + 状态文案区无法渲染：fallback 让按钮保持可见以避免空白（R13.3）
  const showSignBtn = isSigning || (isArchived && !archivedNoticeOk);
  const signBtnHtml = showSignBtn
    ? `<button class="btn primary" onclick="showToast('已进入电子签署流程', { entity: '${contractNo}' })">进入电子签署</button>`
    : "";
  const headActions = `<button class="btn" onclick="setPage('supplier-contracts')">返回合同列表</button>${signBtnHtml}`;

  // 合同明细金额合计校验（R13.6）：表头合计行展示总额，差异时高亮。
  const lines = demo.lines || [];
  const subtotalSum = lines.reduce((s, l) => s + (Number(l.subtotal) || 0), 0);
  const taxedSubtotalSum = lines.reduce((s, l) => s + (Number(l.taxedSubtotal) || 0), 0);
  const diff = taxedSubtotalSum - demo.amount;
  const hasDiff = Math.abs(diff) >= 0.01;
  const diffSign = diff > 0 ? "+" : "";

  const detailHeaderRow = `<tr>${["物料/服务", "数量", "最终单价", "小计", "税率", "含税小计"].map((h) => `<th>${h}</th>`).join("")}</tr>`;
  const totalRowClass = hasDiff ? "amount-mismatch" : "amount-match";
  const totalCell = hasDiff
    ? `<strong>合计</strong><span class="diff-warn"> · 差异：${diffSign}${formatMoney(diff, demo.currency)}（合计 ≠ 合同金额 ${formatMoney(demo.amount, demo.currency)}）</span>`
    : `<strong>合计</strong><span class="diff-ok"> · 与合同金额一致</span>`;
  const totalRow = `<tr class="contract-detail-total ${totalRowClass}">
      <th colspan="3" class="total-label">${totalCell}</th>
      <th class="total-num">${formatMoney(subtotalSum, demo.currency)}</th>
      <th>—</th>
      <th class="total-num">${formatMoney(taxedSubtotalSum, demo.currency)}</th>
    </tr>`;

  const dataRows = lines.map((l) => `<tr>
      <td>${l.name}</td>
      <td>${l.qty}</td>
      <td>${formatMoney(l.unit, demo.currency)}</td>
      <td>${formatMoney(l.subtotal, demo.currency)}</td>
      <td>${l.taxRate}</td>
      <td>${formatMoney(l.taxedSubtotal, demo.currency)}</td>
    </tr>`).join("");

  const detailTable = `<div class="table-wrap"><div class="table-scroll-hint">左右滑动查看更多字段</div><table>
      <thead>${detailHeaderRow}${totalRow}</thead>
      <tbody>${dataRows || `<tr><td colspan="6" class="empty">暂无明细</td></tr>`}</tbody>
    </table></div>`;

  const detailTitleExtra = hasDiff
    ? `<span class="hint hint-warn">合计与合同金额存在差异，详见表头合计行</span>`
    : "";

  return `
    ${pageHead("合同详情", "供应商查看合同信息、签署状态和归档文件。", headActions)}
    ${summary(`${contractNo} · ${demo.title}`, `${tag(status)}`, `采购公司：${demo.buyerCompany} · 金额：${formatMoney(demo.amount, demo.currency)}`)}
    ${archivedNoticeHtml}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>合同信息</h3></div>
        ${infoGrid([
          ["合同编号", contractNo],
          ["关联RFQ", demo.relatedRfq],
          ["采购方", demo.buyerCompany],
          ["供应商", demo.supplier],
          ["金额", formatMoney(demo.amount, demo.currency)],
          ["货币", demo.currency],
          ["签署方式", demo.signMethod],
          ["当前状态", tag(status)],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>合同明细</h3>${detailTitleExtra}</div>
        ${detailTable}
      </div>
    </div>
  `;
}

function supplierCertUploadPage() {
  return `
    ${pageHead("上传/更新证件", "供应商上传证件后进入采购员审核流程。")}
    <div class="notice" style="margin-bottom:14px;">当前表单由「表单设置 / 供应商证件上传表单」渲染。选择不同证件类型后，系统可按证件类型字段绑定显示扩展字段。</div>
    <div class="card">
      <div class="form-grid">
        ${selectField("证件类型", ["营业执照", "完税证明", "医疗机构执业许可证"])}
        ${field("证件文件", "完税证明_2025.pdf")}
        ${field("有效期开始", "2025-01-01")}
        ${field("有效期截止", "2026-05-20")}
      </div>
      <div class="notice" style="margin-top:14px;">支持 PDF、JPG、PNG，单个文件不超过 10MB。提交后证件状态为待审核。</div>
      <div class="sticky-actions"><button class="btn" onclick="setPage('supplier-company')">取消</button><button class="btn primary" onclick="setPage('supplier-company')">提交审核</button></div>
    </div>
  `;
}

function supplierContactEditPage() {
  const supplier = currentSupplier();
  const contact = supplier.contacts && supplier.contacts.length ? supplier.contacts[0] : {};
  return `
    ${pageHead("新增/编辑联系人", "维护供应商联系人，联系人不区分销售/财务类型，至少保留一个主要联系人。")}
    <div class="card">
      <div class="form-grid">
        ${field("所属供应商", supplier.name, true)}
        ${field("联系人备注", contact.remark || "可填写对接范围，例如报价、合同、付款沟通")}
        ${field("姓名", contact.name || "")}
        ${field("职务", contact.title || "")}
        ${field("部门", contact.department || "")}
        ${field("手机号", contact.phone || "")}
        ${field("邮箱", contact.email || "")}
        ${selectField("是否主要联系人", ["是", "否"], contact.primary || "否")}
      </div>
      <div class="sticky-actions"><button class="btn" onclick="state.supplierTab='contacts'; setPage(state.role === 'supplier' ? 'supplier-company' : 'supplier-detail')">取消</button><button class="btn primary" onclick="state.supplierTab='contacts'; setPage(state.role === 'supplier' ? 'supplier-company' : 'supplier-detail')">保存联系人</button></div>
    </div>
  `;
}

function emailDetailPage() {
  return `
    ${pageHead("邮件详情", "查看邮件发送内容、状态和失败原因，支持失败重发。")}
    ${summary("报价截止提醒 · RFQ-202605-001", `${tag("失败", "red")}`, "收件人：高阳阳 / 1542533389@qq.com · 发送时间：2026-05-11 18:00")}
    <div class="grid cols-2">
      <div class="card">
        <div class="card-title"><h3>发送信息</h3></div>
        ${infoGrid([
          ["邮件类型", "QUOTE_DEADLINE_REMINDER"],
          ["关联 RFQ", "RFQ-202605-001"],
          ["供应商", "山西德利仁信息技术服务有限公司"],
          ["状态", tag("失败", "red")],
          ["失败原因", "SMTP 连接超时"],
          ["重试次数", "0"],
        ])}
      </div>
      <div class="card">
        <div class="card-title"><h3>邮件内容预览</h3></div>
        <p class="paragraph">【报价截止提醒】2026 年品牌活动礼品采购将于 2026-05-12 18:00 截止报价，请尽快登录采购管理平台提交报价。</p>
        <div class="sticky-actions"><button class="btn" onclick="setPage('email-logs')">返回</button><button class="btn primary">重新发送</button></div>
      </div>
    </div>
  `;
}

function emailLogsPage() {
  const f = currentFilters();
  const rows = [
    ["RFQ发布", "沈家伟", "jerry.shen@iboye.com", "RFQ-202605-001", "成功", "2026-05-06 09:01"],
    ["报价截止提醒", "高阳阳", "1542533389@qq.com", "RFQ-202605-001", "失败", "2026-05-11 18:00"],
    ["合同签署提醒", "程琳", "chenglin@example.com", "CON-202605-005", "待发送", "2026-05-12 09:00"],
  ].filter((r) =>
    textIncludes([r[0], r[3]], f.f0) &&
    exactMatch(r[4], f.f1) &&
    textIncludes([r[1], r[2]], f.f2) &&
    textIncludes([r[5]], f.f3)
  );
  return pageHead("邮件日志", "记录邀请、审核、询价、报价、审批等邮件发送状态。") + filters([
    "邮件类型 / 关联单据",
    { label: "发送状态", options: stateOptions.email },
    "收件人",
    "发送时间",
  ]) + tableWrap(["邮件类型", "收件人", "邮箱", "关联单据", "状态", "发送时间", "操作"], rows.map((r) => [
    r[0], r[1], r[2], r[3], tag(r[4]), r[5], r[4] === "失败" ? `<button class="btn link" onclick="setPage('email-detail')">查看</button><button class="btn link">重发</button>` : `<button class="btn link" onclick="setPage('email-detail')">查看</button>`,
  ]));
}
