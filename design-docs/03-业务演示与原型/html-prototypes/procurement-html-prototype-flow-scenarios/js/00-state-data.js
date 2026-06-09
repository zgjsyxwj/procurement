// 00-state-data.js
// 初始化状态、角色菜单、字段库、表单、供应商、PR/RFQ/合同/PO 样例数据。
// 从原 app.js 按功能拆分生成；请在本模块内维护对应页面逻辑。

const state = {
  authed: false,
  role: "buyer",
  page: "buyer-dashboard",
  supplierTab: "info",
  // 供应商企业信息状态机（Requirements 12.1-12.4）
  // "待完善信息" | "待审核信息" | "合作中"
  // 默认值与演示主角（上海博夷）当前真实业务状态保持一致：合作中。
  supplierCompanyStatus: "合作中",
  prTab: "overview",
  reviewTab: "todo",
  // 审批中心一级 tab：「业务事项审批」(business) / 「供应商资料审核」(supplier)（Requirements 8.1, 8.2）
  reviewCategory: "business",
  createStep: 1,
  rfqStatus: "报价中",
  contractStatus: "未创建",
  poStatus: "未生成",
  poApprovalStatus: "草稿",
  paymentStatus: "未付款",
  modal: null,
  toast: null,
  filters: {},
  pageHistory: [],
  selectedPr: "PR-202605-001",
  selectedRfq: "RFQ-202605-001",
  selectedContract: null,
  selectedPo: null,
  selectedSupplier: "VD 0001",
  supplierListPage: 1,
  selectedFieldLibrary: "certificate",
  selectedFormTemplate: "certificate",
  contractStatusByNo: {},
  prForm: {
    isSoleSupplier: "是",
    supplierType: "客户指定供应商",
    procurementType: "业务成本类采购",
    cdpGroupTitle: "CDP集团",
    pnlIncluded: "是",
    // 预算明细行，用于按币种聚合渲染（design § 3.2；Requirements 2.7, 15.1）。
    // 演示种子数据：CNY 双行（伴手礼 + 搭建服务），合计 ¥78,000。
    // 用户在创建页"添加行"可扩充至 USD/EUR；提交时通过 aggregateBudgetByCurrency
    // 派生汇总并写入 dynamicPr.budgetLines。
    budgetLines: [
      { item: "定制伴手礼套装", qty: 800, unit: "套", unitPrice: 65, currency: "CNY", remark: "含包装设计" },
      { item: "现场搭建服务", qty: 1, unit: "项", unitPrice: 26000, currency: "CNY", remark: "含运输与安装" },
    ],
    subject: "新品发布会物料与搭建服务",
    expectFinish: "2026-07-18",
  },

  // === 合同创建表单（design § 5.2 task 3.6；Requirements 9.1, 9.2） ===
  // 来源 PR / RFQ / 金额 / 货币 / 供应商 / 合同名 / 超预算说明等通过受控字段绑定。
  // 用户切换 PR 时通过 selectContractCreatePr() 重置默认值；金额由 setContractForm()
  // 实时校验是否超预算，决定红色 banner 与「生成合同申请并推送审批」按钮的禁用状态。
  contractForm: {
    prNo: "PR-202605-001",
    rfqNo: "RFQ-202605-001",
    contractName: "品牌活动礼品采购合同",
    contractApplyNo: "CA-202605-001",
    amount: 70914,
    currency: "CNY",
    supplier: "山西德利仁、上海博夷",
    signMethod: "电子签",
    overBudgetReason: "",
  },

  // === PO 创建表单（design § 5.2 task 2.7；Requirements 3.6, 10.1-10.4） ===
  // 业务人员从「我的合同」点击「创建PO」进入 businessPoCreatePage 时，由
  // selectPoCreateContract() 根据来源合同重置默认值；金额由 setPoForm() 实时
  // 与 availableContractAmount(contractNo) 比较，决定提交按钮上方的红色错误
  // 提示与「提交 Worklife BPM 审批」按钮的禁用状态。
  poForm: {
    contractNo: "",
    poType: "费用类PO",
    costCenter: "MKT-2026-BRAND",
    salesOrderNo: "",
    paymentTerms: "验收完成后 30 天付款",
    attachment: "验收计划.pdf",
    amount: 0,
    poNo: "", // 提交时分配
  },

  // === Dynamic Data（运行时新增记录，design § 3.3；Requirements 22.3-22.5） ===
  // 静态数据 prs / poRows / contracts 保持不动；新增条目 unshift 进对应数组，
  // 并通过 allPrs() / allPos() / allContracts() 与静态数据合并展示。
  dynamicPrs: [],
  dynamicPos: [],
  dynamicContracts: [],

  // === 列表过滤（来自工作台卡片跳转，Requirements 1.4, 5.2） ===
  // 形如 { "business-prs": "approval-rejected", "rfqs": "pending-review" }
  listFilter: {},

  // === 审批与改价持久化（Requirements 7.4-7.5, 20, 21） ===
  contractRejectReason: {}, // { contractNo: rejectReason }
  poPaymentRecords: {},     // { poNo: [{ ts, action, amount, message }] }
  priceAdjustments: {},     // { rfqNo: [{ ts, supplier, item, originalUnit, newUnit, reason, operator }] }
  rfqStatusByNo: {},        // 多 RFQ 状态扩展（流标 / 多轮等），覆盖 rfqs[i][5] 默认值

  // === 核价页（Requirements 7.1-7.5） ===
  // selectedWinner：核价页「最终中标供应商」单选（key），切换时重 render() 联动刷新。
  // priceAdjustForm：「新增改价」弹窗字段缓存，confirm 时 push 到 state.priceAdjustments[rfqNo]。
  // priceCompareCollapsed：「物料维度对比」可折叠面板的折叠态（默认展开）。
  selectedWinner: "deliren",
  priceAdjustForm: {
    supplier: "",
    item: "",
    originalUnit: "",
    originalSubtotal: "",
    newUnit: "",
    newSubtotal: "",
    reason: "",
  },
  priceCompareCollapsed: false,

  // === PR 合集创建表单 + 运行时合集明细（Requirements 6.3-6.5, 18） ===
  // bundleForm 维护「创建PR合集」弹窗的勾选状态、合集名称、原因等；
  // dynamicPrBundleItems 维护运行时新建合集的明细行，键为 PRG 编号，
  // 值为 [[原始PR号, 部门, 摘要, 预算, 申请人, 希望完成时间, 合并状态], ...]，
  // 与静态 prBundleItems 拼接后供 prDetailPage 渲染。
  bundleForm: {
    selected: {},      // { prNo: true } 勾选集合
    name: "",
    reason: "",
    expectFinish: "",
  },
  dynamicPrBundleItems: {},

  // === 供应商报价附件（Requirements 13.1-13.2，原型态 mock，无真实上传后端） ===
  // 默认带 1 份示例附件以呈现"已上传文件列表"样式；运行时可"上传"或"删除"。
  supplierQuoteAttachments: ["报价单_上海博夷.pdf"],

  // === PO 付款失败二次处理表单（Requirements 20.1-20.4） ===
  // payAccountForm：「修改收款账户并重发付款」弹窗的字段缓存；
  // cancelPoForm：「取消PO」弹窗的取消原因；
  // payActionTarget：当前正在操作的 PO 编号，confirmModal 时取用并清空。
  payAccountForm: {
    bankName: "",
    accountName: "",
    accountNo: "",
    branchName: "",
  },
  cancelPoForm: {
    reason: "",
  },
  payActionTarget: "",
};

let suppressHashSync = false;

const roleMeta = {
  admin: { label: "采购经理", name: "周敏", initial: "经", portal: "manager" },
  buyer: { label: "采购员", name: "张伟", initial: "采" },
  business: { label: "业务人员", name: "王敏", initial: "业", department: "市场部" },
  supplier: {
    label: "供应商",
    name: "沈家伟",
    initial: "供",
    company: "上海博夷信息技术有限公司",
  },
};

const navs = {
  admin: [
    ["admin-dashboard", "▦", "经理工作台"],
    ["suppliers", "◆", "供应商管理"],
    ["admin-approval", "✓", "审批中心"],
    ["purchase-requests", "☷", "采购申请单"],
    ["admin-rfqs", "≡", "询价单查询"],
    ["admin-contracts", "▤", "合同管理"],
    ["admin-pos", "▥", "履约与付款"],
    ["admin-report-executive", "▧", "采购分析"],
    ["admin-data-settings", "⚙", "数据设置"],
    ["email-logs", "✉", "邮件日志"],
  ],
  buyer: [
    ["buyer-dashboard", "▦", "工作台"],
    ["suppliers", "◆", "供应商管理"],
    ["reviews", "✓", "审批中心"],
    ["purchase-requests", "☷", "采购申请单"],
    ["rfqs", "≡", "询价单管理"],
    ["contracts", "▤", "合同管理"],
    ["pos", "▥", "履约与付款"],
    ["email-logs", "✉", "邮件日志"],
  ],
  business: [
    ["business-dashboard", "▦", "工作台"],
    ["business-prs", "☷", "我的采购申请"],
    ["business-contracts", "▤", "我的合同"],
    ["business-pos", "▥", "我的PO"],
    // business-pr-create 保留为页面级路由（从「我的采购申请」列表顶部按钮和工作台快捷区进入），不在一级菜单中展示。
  ],
  supplier: [
    // 银行信息/联系人/证件并入「企业信息」页内 tab，不再作为一级菜单。
    ["supplier-company", "◆", "企业信息"],
    ["supplier-rfqs", "≡", "我的询价单"],
    ["supplier-contracts", "▤", "合同管理"],
  ],
};

const supplierServiceSceneOptions = ["400专线", "Inbound", "IT类", "SasS 类", "VISA", "保险类", "背调", "财务类", "残保金", "翻译", "雇佣", "商务签证", "工签", "EOR", "算薪", "律所", "培训类", "人事代理", "人事外包", "认证类", "商城类", "审计类", "市场类", "体检", "行政类", "研发类", "招聘", "咨询类"];

const fieldLibraries = {
  pr: {
    name: "采购申请单创建表单字段库",
    object: "PurchaseRequest",
    updated: "2026-05-28",
    desc: "承接业务人员在采购系统发起 PR 的创建字段、条件字段、预算明细和审批回写字段，用于 PR 创建、详情、筛选、RFQ 来源和下游状态回写。",
    fields: [
      ["pr_code", "PR单号", "文本", "STRING", "提交审批时系统生成 / 不可重复", "基础信息"],
      ["topic", "PR主题", "文本", "STRING", "必填 / 支持列表搜索", "基础信息"],
      ["application_date", "申请日期", "日期", "DATE", "默认当前日期", "基础信息"],
      ["requester_name", "申请人", "人员", "STRING", "当前登录业务人员 / 只读", "申请信息"],
      ["request_department", "申请部门", "部门选择", "STRING", "来自组织部门", "申请信息"],
      ["enduser", "Enduser", "人员展示", "STRING", "1.0 外部带出 / 2.0 可配置", "申请信息"],
      ["department_head", "Department Head", "人员展示", "STRING", "1.0 外部带出 / 2.0 可配置", "申请信息"],
      ["requirement_summary", "产品/服务需求", "多行文本", "STRING", "必填 / 建议10-2000字", "需求信息"],
      ["is_sole_supplier", "是否唯一供应商", "单选", "BOOLEAN", "必填 / 是、否", "需求信息"],
      ["supplier_type", "供应商类型", "单选", "STRING", "是否唯一供应商=是时必填", "需求信息"],
      ["attachment_ids", "附件", "文件上传", "FILE", "可多文件 / 遵循PR附件安全规则", "需求信息"],
      ["cost_center", "成本中心", "选择器", "STRING", "必填 / 成本中心主数据", "财务归集"],
      ["social_security_confirm", "社保/代缴确认", "复选框", "BOOLEAN", "必填勾选", "合规确认"],
      ["procurement_type", "采购类型", "单选", "STRING", "公司费用类采购 / 业务成本类采购", "财务归集"],
      ["customer_name", "客户名称", "文本", "STRING", "业务成本类采购时必填", "业务成本"],
      ["cdp_group_title", "CDP公司抬头", "单选", "STRING", "业务成本类采购时必填 / 来自主数据", "业务成本"],
      ["stamped_sales_contract", "上传双盖章销售合同", "文件上传", "FILE", "业务成本类采购时必填", "业务成本"],
      ["crm_contract_or_order_no", "CRM合同编号/订单编号", "文本", "STRING", "业务成本类采购时必填", "业务成本"],
      ["budget_in_project_pnl", "采购预算是否体现在项目利润表中", "单选", "BOOLEAN", "业务成本类采购时必填 / 是、否", "业务成本"],
      ["budget_lines", "预算明细", "明细表", "ARRAY", "至少1行 / 自动汇总预算总额", "预算信息"],
      ["external_approval_no", "Worklife BPM审批单号", "文本", "STRING", "审批回写 / 不覆盖PR号", "系统信息"],
      ["assigned_buyer", "分配采购员", "人员", "STRING", "审批通过后回写", "系统信息"],
    ],
  },
  supplier: {
    name: "供应商企业信息表单字段库",
    object: "Supplier",
    updated: "2026-05-15",
    desc: "供应商主数据字段，用于供应商入驻、企业信息维护、采购员审核和主数据沉淀。",
    fields: [
      ["supplier_code", "供应商ID号", "文本", "STRING", "系统生成 / VD + 4位数字", "基础信息"],
      ["supplier_name", "供应商名称", "文本", "STRING", "必填 / 最大100字", "基础信息"],
      ["service_scene", "服务场景", "多选", "JSON", "来自字段数据管理：Supplier_Service_Scene，可多选", "基础信息"],
      ["legal_representative", "公司法人", "文本", "STRING", "必填", "工商信息"],
      ["registered_date", "注册时间", "日期", "DATE", "必填", "工商信息"],
      ["registered_capital", "注册资金", "金额", "DECIMAL", "必填 / 大于0", "工商信息"],
      ["company_address", "公司地址", "文本", "STRING", "必填 / 最大200字", "工商信息"],
      ["general_taxpayer", "一般纳税人", "单选", "BOOLEAN", "是/否", "税务信息"],
      ["business_scope", "经营范围", "多行文本", "STRING", "最大1000字", "经营信息"],
      ["company_nature", "企业性质", "单选", "STRING", "国营/私营/合资/外资", "经营信息"],
      ["sales_model", "销售模式", "单选", "STRING", "代理商/经销商", "经营信息"],
      ["coverage_region", "覆盖区域", "多选", "JSON", "全国/华东/华北等", "经营信息"],
      ["annual_revenue", "本年度营业额", "金额", "DECIMAL", "可选", "经营信息"],
      ["employee_count", "员工人数", "数字", "NUMBER", "整数", "经营信息"],
      ["main_customers", "主力客户", "多行文本", "STRING", "建议不少于3家", "经营信息"],
    ],
  },
  supplierBank: {
    name: "供应商银行信息表单字段库",
    object: "SupplierBankAccount",
    updated: "2026-06-07",
    desc: "供应商收款银行账号维护字段，支持一个供应商维护多组银行信息。",
    fields: [
      ["account_name", "户名", "文本", "STRING", "必填 / 必须与供应商名称一致", "银行信息"],
      ["bank_name", "开户银行名称", "文本", "STRING", "必填", "银行信息"],
      ["account_number", "银行账号", "文本", "STRING", "必填 / 数字", "银行信息"],
      ["currency", "币种", "单选", "STRING", "CNY/USD/EUR", "银行信息"],
      ["is_default", "是否默认账户", "单选", "BOOLEAN", "是/否", "银行信息"],
      ["status", "账户状态", "单选", "STRING", "启用/停用", "银行信息"],
      ["remark", "备注", "多行文本", "STRING", "选填", "银行信息"],
    ],
  },
  certificate: {
    name: "供应商证件上传表单字段库",
    object: "Certificate",
    updated: "2026-05-15",
    desc: "供应商和采购员上传证件时使用，支持按证件类型动态展示扩展字段。",
    fields: [
      ["certificate_type", "证件类型", "下拉选择", "STRING", "来自证件类型字典", "基础信息"],
      ["certificate_file", "证件文件", "附件上传", "FILE", "PDF/JPG/PNG，≤10MB", "基础信息"],
      ["valid_from", "有效期开始", "日期", "DATE", "必填", "有效期"],
      ["valid_to", "有效期截止", "日期", "DATE", "晚于有效期开始", "有效期"],
      ["unified_social_credit_code", "统一社会信用代码", "文本", "STRING", "18位社会信用代码", "营业执照扩展"],
      ["registered_address", "注册地址", "文本", "STRING", "最大200字", "营业执照扩展"],
      ["tax_period", "纳税期间", "文本", "STRING", "完税证明扩展", "完税证明扩展"],
      ["tax_authority", "税务机关", "文本", "STRING", "完税证明扩展", "完税证明扩展"],
      ["certificate_license_no", "许可证编号", "文本", "STRING", "最大50字", "许可证扩展"],
      ["issuing_authority", "发证机关", "文本", "STRING", "最大100字", "许可证扩展"],
    ],
  },
  contact: {
    name: "联系人表单字段库",
    object: "Contact",
    updated: "2026-05-12",
    desc: "供应商联系人维护字段，用于业务通知、RFQ邀请和报价提醒；联系人不区分销售/财务类型。",
    fields: [
      ["contact_remark", "联系人备注", "文本", "STRING", "选填，用于记录对接范围", "基础信息"],
      ["contact_name", "姓名", "文本", "STRING", "必填 / 最大50字", "基础信息"],
      ["mobile", "手机号", "文本", "STRING", "中国大陆手机号", "联系方式"],
      ["email", "邮箱", "文本", "STRING", "邮箱格式", "联系方式"],
      ["position", "职务", "文本", "STRING", "可选", "组织信息"],
      ["department", "部门", "文本", "STRING", "可选", "组织信息"],
      ["is_primary", "是否主要联系人", "单选", "BOOLEAN", "每个供应商至少一个主要联系人", "通知规则"],
    ],
  },
};

const formTemplateMeta = {
  pr: { name: "采购申请单创建表单", useSide: "业务人员端 / 采购员端 / 采购经理端", saveMode: "PR主表 + 条件字段 + 状态回写字段", previewAction: "进入PR详情" },
  supplier: { name: "供应商企业信息表单", useSide: "供应商端 + 采购员端", saveMode: "供应商主表 + 变更记录", previewAction: "进入企业信息" },
  supplierBank: { name: "供应商银行信息表单", useSide: "供应商端 + 采购员端", saveMode: "供应商银行账号表 + 变更记录", previewAction: "进入银行信息" },
  certificate: { name: "供应商证件上传表单", useSide: "供应商端 + 采购员端", saveMode: "证件主表 + 扩展字段", previewAction: "进入证件上传" },
  contact: { name: "联系人表单", useSide: "供应商端 + 采购员端", saveMode: "联系人主表", previewAction: "进入联系人管理" },
};

const suppliers = [
  {
    "id": "VD 0001",
    "sourceRow": 4,
    "domestic": "国内",
    "name": "上海博夷信息技术有限公司",
    "serviceScene": "商城类",
    "serviceScenes": ["商城类", "SasS 类", "IT类"],
    "legalPerson": "沈家伟",
    "registeredDate": "2016-01-07",
    "registeredCapital": "3,000,000",
    "address": "上海市奉贤区奉浦大道1599号第一幢第一层1-17室",
    "taxpayer": "是",
    "businessScope": "第二类增值电信业务；互联网信息服务。",
    "companyNature": "私营",
    "salesModel": "代理商",
    "coverageRegion": "全国",
    "annualRevenue": "",
    "employeeCount": "",
    "mainCustomers": "威高集团、 / 宝尊电商、 / 唯德康、万鲤商联、 / 长安金融",
    "contact": "沈家伟",
    "contactTitle": "总经理",
    "phone": "13321832330",
    "email": "jerry.shen@insee-tech.com",
    "financeContact": "邹钰",
    "financeTitle": "会计主管",
    "financePhone": "18651960886",
    "financeEmail": "",
    "accountName": "上海博夷信息技术有限公司",
    "bankName": "招商银行股份有限公司上海虹桥商务区支行",
    "bankAccount": "121919443310602",
    "attachment": "",
    "buyer": "张伟",
    "updated": "2026-05-10",
    "status": "合作中",
    "cert": "待上传",
    "contacts": [
      {
        "name": "沈家伟",
        "title": "总经理",
        "department": "对接人",
        "phone": "13321832330",
        "email": "jerry.shen@insee-tech.com",
        "primary": "是",
        "remark": "主联系人"
      },
      {
        "name": "邹钰",
        "title": "会计主管",
        "department": "对接人",
        "phone": "18651960886",
        "email": "",
        "primary": "否",
        "remark": "联系人"
      }
    ]
  },
  {
    "id": "VD 0002",
    "sourceRow": 5,
    "domestic": "国内",
    "name": "上海溪鸲科技有限公司",
    "serviceScene": "Inbound",
    "serviceScenes": ["Inbound", "400专线"],
    "legalPerson": "王志强",
    "registeredDate": "2022-09-01",
    "registeredCapital": "1,000,000",
    "address": "上海市奉贤区南桥镇南桥路377号1幢",
    "taxpayer": "是",
    "businessScope": "技术服务、技术开发、技术咨询、技术交流、技术转让、技术推广；",
    "companyNature": "私营",
    "salesModel": "经销商",
    "coverageRegion": "全国",
    "annualRevenue": "",
    "employeeCount": "",
    "mainCustomers": "",
    "contact": "王志强",
    "contactTitle": "销售",
    "phone": "18616021663",
    "email": "",
    "financeContact": "",
    "financeTitle": "",
    "financePhone": "",
    "financeEmail": "",
    "accountName": "",
    "bankName": "",
    "bankAccount": "",
    "attachment": "",
    "buyer": "李娜",
    "updated": "2026-05-11",
    "status": "待完善信息",
    "cert": "待上传",
    "contacts": [
      {
        "name": "王志强",
        "title": "销售",
        "department": "对接人",
        "phone": "18616021663",
        "email": "",
        "primary": "是",
        "remark": "主联系人"
      }
    ]
  },
  {
    "id": "VD 0003",
    "sourceRow": 6,
    "domestic": "国内",
    "name": "北京博锐恩人力资源有限公司",
    "serviceScene": "Inbound",
    "serviceScenes": ["Inbound", "人事代理", "招聘"],
    "legalPerson": "王继刚",
    "registeredDate": "2017-09-20",
    "registeredCapital": "1,000,000",
    "address": "北京市朝阳区西大望路3号院3号楼6层703",
    "taxpayer": "是",
    "businessScope": "职业中介活动；代理记账。",
    "companyNature": "私营",
    "salesModel": "代理商",
    "coverageRegion": "全国",
    "annualRevenue": "",
    "employeeCount": "",
    "mainCustomers": "",
    "contact": "Judy",
    "contactTitle": "销售",
    "phone": "13581907897",
    "email": "",
    "financeContact": "",
    "financeTitle": "",
    "financePhone": "",
    "financeEmail": "",
    "accountName": "",
    "bankName": "",
    "bankAccount": "",
    "attachment": "",
    "buyer": "王芳",
    "updated": "2026-05-12",
    "status": "待完善信息",
    "cert": "待上传",
    "contacts": [
      {
        "name": "Judy",
        "title": "销售",
        "department": "对接人",
        "phone": "13581907897",
        "email": "",
        "primary": "是",
        "remark": "主联系人"
      }
    ]
  },
  {
    "id": "VD 0004",
    "sourceRow": 7,
    "domestic": "国内",
    "name": "上海力锦信息咨询有限公司",
    "serviceScene": "Inbound",
    "serviceScenes": ["商务签证", "VISA", "工签"],
    "legalPerson": "王和平",
    "registeredDate": "2015-09-06",
    "registeredCapital": "2,000,000",
    "address": "上海市黄浦区北京东路666号C区（商场）8层815室053单元",
    "taxpayer": "是",
    "businessScope": "信息咨询服务（不含许可类信息咨询服务）",
    "companyNature": "私营",
    "salesModel": "经销商",
    "coverageRegion": "全国",
    "annualRevenue": "",
    "employeeCount": "",
    "mainCustomers": "",
    "contact": "David Chen",
    "contactTitle": "销售",
    "phone": "18516177144",
    "email": "david.chen@super-visa.com",
    "financeContact": "",
    "financeTitle": "",
    "financePhone": "",
    "financeEmail": "",
    "accountName": "",
    "bankName": "",
    "bankAccount": "",
    "attachment": "",
    "buyer": "Amy",
    "updated": "2026-05-13",
    "status": "待完善信息",
    "cert": "待上传",
    "contacts": [
      {
        "name": "David Chen",
        "title": "销售",
        "department": "对接人",
        "phone": "18516177144",
        "email": "david.chen@super-visa.com",
        "primary": "是",
        "remark": "主联系人"
      }
    ]
  },
  {
    "id": "VD 0005",
    "sourceRow": 8,
    "domestic": "国内",
    "name": "成都卓纬商务服务有限公司",
    "serviceScene": "Inbound",
    "serviceScenes": ["商务签证", "翻译", "财务类"],
    "legalPerson": "范喜云",
    "registeredDate": "2019-11-12",
    "registeredCapital": "100,000",
    "address": "四川省成都市武侯区晋吉南路59、117号1栋1单元13层1341号",
    "taxpayer": "是",
    "businessScope": "商务信息咨询、社会经济信息咨询（不含投资咨询）、财务咨询、翻译服务、企业登记代理服务、组织策划文化艺术交流活动、会议及展览展示服务、汽车租赁。",
    "companyNature": "私营",
    "salesModel": "代理商",
    "coverageRegion": "全国",
    "annualRevenue": "",
    "employeeCount": "",
    "mainCustomers": "",
    "contact": "范喜云",
    "contactTitle": "销售",
    "phone": "18628083088",
    "email": "18628083088@163.com",
    "financeContact": "",
    "financeTitle": "",
    "financePhone": "",
    "financeEmail": "",
    "accountName": "",
    "bankName": "",
    "bankAccount": "",
    "attachment": "",
    "buyer": "张伟",
    "updated": "2026-05-14",
    "status": "待完善信息",
    "cert": "待上传",
    "contacts": [
      {
        "name": "范喜云",
        "title": "销售",
        "department": "对接人",
        "phone": "18628083088",
        "email": "18628083088@163.com",
        "primary": "是",
        "remark": "主联系人"
      }
    ]
  }
];

const prs = [
  ["PRG-202605-001", "多部门", "办公与活动物料采购合集", "3张PR", "¥204,000", "张伟", "2026-06-12", "询价中", "未创建", "PR合集"],
  ["PRG-202605-002", "行政部", "办公室低值易耗品合集", "2张PR", "¥38,000", "张伟", "2026-06-18", "待询价", "未创建", "PR合集"],
  ["PR-202605-026", "市场部", "新品发布会物料与搭建服务", "1500", "¥78,000", "王敏", "2026-07-18", "审批中", "未创建"],
  ["PR-202605-027", "市场部", "活动现场摄影摄像服务", "1", "¥12,000", "王敏", "2026-07-20", "待询价", "未创建"],
  ["PR-202605-028", "IT部", "信息安全测评服务", "1", "¥58,000", "陈磊", "2026-07-22", "待询价", "未创建"],
  ["PR-202605-029", "行政部", "员工年度体检服务", "260", "¥104,000", "刘珊", "2026-07-25", "询价中", "未创建"],
  ["PR-202605-030", "销售部", "客户维系礼品采购", "200", "¥36,000", "何雨", "2026-07-28", "待询价", "未创建"],
  ["PR-202605-001", "市场部", "2026 年品牌活动礼品采购", "3000", "¥150,000", "王敏", "2026-05-30", "询价中", "未创建"],
  ["PR-202605-002", "IT部", "客服系统短信通道服务", "1", "¥280,000", "陈磊", "2026-06-10", "询价中", "未创建"],
  ["PR-202605-003", "行政部", "上海办公室绿植租摆服务", "12", "¥60,000", "刘珊", "2026-05-25", "待核价", "未创建"],
  ["PR-202605-004", "人力部", "年度培训场地服务", "1", "¥96,000", "周婷", "2026-06-20", "待核价", "未创建"],
  ["PR-202605-005", "财务部", "审计辅助服务", "1", "¥180,000", "孙浩", "2026-06-30", "待核价", "未创建"],
  ["PR-202605-006", "销售部", "客户答谢会物料", "800", "¥88,000", "何雨", "2026-06-05", "核价审批中", "未创建"],
  ["PR-202605-007", "品牌部", "线下活动摄影服务", "3", "¥36,000", "王敏", "2026-05-28", "核价退回", "未创建"],
  ["PR-202605-008", "运营部", "仓储标签打印设备", "6", "¥72,000", "林杰", "2026-06-12", "待建合同", "待建合同"],
  ["PR-202605-009", "法务部", "合同归档服务", "1", "¥45,000", "唐欣", "2026-07-01", "待建合同", "合同处理中"],
  ["PR-202605-010", "行政部", "办公室保洁外包", "12", "¥120,000", "刘珊", "2026-06-01", "待建合同", "合同处理中"],
  ["PR-202605-011", "市场部", "活动直播服务", "1", "¥90,000", "王敏", "2026-06-15", "待建合同", "合同处理中"],
  ["PR-202605-012", "IT部", "云监控订阅服务", "1", "¥64,000", "陈磊", "2026-06-18", "待建合同", "合同处理中"],
  ["PR-202605-013", "行政部", "会议室设备采购", "5", "¥85,000", "刘珊", "2026-06-25", "采购流程完成", "合同完成"],
  ["PR-202605-014", "客服部", "客服耳机采购", "40", "¥32,000", "赵阳", "2026-06-26", "采购流程完成", "合同完成"],
  ["PR-202605-015", "财务部", "税务咨询服务", "1", "¥55,000", "孙浩", "2026-06-28", "采购流程完成", "合同完成"],
  ["PR-202605-016", "运营部", "仓库打包耗材", "1000", "¥48,000", "林杰", "2026-06-30", "采购流程完成", "合同完成"],
  ["PR-202605-017", "销售部", "客户沙龙礼品", "500", "¥66,000", "何雨", "2026-07-05", "采购流程完成", "合同完成"],
  ["PR-202605-018", "品牌部", "品牌视觉设计服务", "1", "¥110,000", "王敏", "2026-07-08", "采购流程完成", "合同完成"],
  ["PR-202605-019", "行政部", "办公室保洁外包续签", "12", "¥120,000", "刘珊", "2026-07-10", "采购流程完成", "合同完成"],
  ["PR-202605-020", "人力部", "候选人测评服务", "1", "¥38,000", "周婷", "2026-07-12", "采购流程完成", "合同完成"],
];

const prBundleItems = {
  "PRG-202605-001": [
    ["PR-202605-021", "行政部", "办公文具补充采购", "¥42,000", "刘珊", "2026-06-08", "已合并"],
    ["PR-202605-022", "市场部", "线下活动易耗品", "¥86,000", "王敏", "2026-06-10", "已合并"],
    ["PR-202605-023", "运营部", "仓库包装辅助物料", "¥76,000", "林杰", "2026-06-12", "已合并"],
  ],
  "PRG-202605-002": [
    ["PR-202605-024", "行政部", "办公区清洁用品", "¥18,000", "刘珊", "2026-06-15", "已合并"],
    ["PR-202605-025", "行政部", "茶水间补充物资", "¥20,000", "刘珊", "2026-06-18", "已合并"],
  ],
};

const rfqs = [
  ["RFQ-202605-021", "办公与活动物料采购合集询价", "PRG-202605-001", "询比价", "供应商在线报价", "报价中", "第1轮", "4"],
  ["RFQ-202605-001", "2026 年品牌活动礼品采购", "PR-202605-001", "询比价", "供应商在线报价", "报价中", "第1轮", "3"],
  ["RFQ-202605-002", "短信通道服务采购", "PR-202605-002", "单一来源", "采购员代录报价", "草稿", "第1轮", "1"],
  ["RFQ-202605-003", "办公室绿植租摆服务", "PR-202605-003", "定向采购", "采购员代录报价", "核价中", "第1轮", "1"],
  ["RFQ-202605-004", "年度培训场地服务", "PR-202605-004", "询比价", "供应商在线报价", "报价截止", "第1轮", "4"],
  ["RFQ-202605-005", "审计辅助服务", "PR-202605-005", "单一来源", "采购员代录报价", "已开标", "第1轮", "1"],
  ["RFQ-202605-006", "客户答谢会物料", "PR-202605-006", "询比价", "供应商在线报价", "审批中", "第2轮", "3"],
  ["RFQ-202605-007", "活动摄影服务", "PR-202605-007", "询比价", "供应商在线报价", "已驳回", "第1轮", "3"],
  ["RFQ-202605-008", "仓储标签打印设备", "PR-202605-008", "定向采购", "采购员代录报价", "已完成", "第1轮", "1"],
  ["RFQ-202605-009", "合同归档服务", "PR-202605-009", "询比价", "供应商在线报价", "已完成", "第1轮", "3"],
  ["RFQ-202605-010", "办公室保洁外包", "PR-202605-010", "询比价", "供应商在线报价", "已完成", "第1轮", "3"],
  ["RFQ-202605-011", "活动直播服务", "PR-202605-011", "询比价", "供应商在线报价", "已完成", "第1轮", "3"],
  ["RFQ-202605-012", "云监控订阅服务", "PR-202605-012", "续约", "采购员代录报价", "已完成", "第1轮", "1"],
  ["RFQ-202605-013", "会议室设备采购", "PR-202605-013", "询比价", "供应商在线报价", "已完成", "第1轮", "3"],
  ["RFQ-202605-014", "客服耳机采购", "PR-202605-014", "询比价", "供应商在线报价", "已完成", "第1轮", "2"],
  ["RFQ-202605-015", "税务咨询服务", "PR-202605-015", "单一来源", "采购员代录报价", "已完成", "第1轮", "1"],
  ["RFQ-202605-016", "仓库打包耗材", "PR-202605-016", "定向采购", "采购员代录报价", "已完成", "第1轮", "1"],
  ["RFQ-202605-017", "客户沙龙礼品", "PR-202605-017", "询比价", "供应商在线报价", "已完成", "第2轮", "3"],
  ["RFQ-202605-018", "品牌视觉设计服务", "PR-202605-018", "询比价", "供应商在线报价", "已完成", "第1轮", "3"],
  ["RFQ-202605-019", "办公室保洁外包续签", "PR-202605-019", "续约", "采购员代录报价", "已完成", "第1轮", "1"],
  ["RFQ-202605-020", "候选人测评服务", "PR-202605-020", "单一来源", "采购员代录报价", "已完成", "第1轮", "1"],
];

const contracts = [
  ["-", "仓储标签打印设备合同", "PR-202605-008", "RFQ-202605-008", "南京云杉办公用品有限公司", "¥72,000", "待建合同", "待建合同"],
  ["CON-202605-001", "合同归档服务合同", "PR-202605-009", "RFQ-202605-009", "上海办公伙伴有限公司", "¥45,000", "合同草稿", "合同处理中"],
  ["CON-202605-002", "办公室保洁外包合同", "PR-202605-010", "RFQ-202605-010", "上海办公伙伴有限公司", "¥120,000", "外部审批推送中", "合同处理中"],
  ["CON-202605-003", "活动直播服务合同", "PR-202605-011", "RFQ-202605-011", "北京远景会务服务有限公司", "¥90,000", "Worklife BPM审批中", "合同处理中"],
  ["CON-202605-004", "云监控订阅服务合同", "PR-202605-012", "RFQ-202605-012", "上海博夷信息技术有限公司", "¥64,000", "待签署", "合同处理中"],
  ["CON-202605-005", "会议室设备采购合同", "PR-202605-013", "RFQ-202605-013", "南京云杉办公用品有限公司", "¥85,000", "电子签署中", "合同处理中"],
  ["CON-202605-006", "客服耳机采购合同", "PR-202605-014", "RFQ-202605-014", "上海办公伙伴有限公司", "¥32,000", "合同完成", "合同完成"],
  ["CON-202605-007", "税务咨询服务合同", "PR-202605-015", "RFQ-202605-015", "上海博夷信息技术有限公司", "¥55,000", "合同完成", "合同完成"],
  ["CON-202605-008", "仓库打包耗材合同", "PR-202605-016", "RFQ-202605-016", "山西德利仁信息技术服务有限公司", "¥48,000", "合同完成", "合同完成"],
  ["CON-202605-009", "客户沙龙礼品合同", "PR-202605-017", "RFQ-202605-017", "山西德利仁信息技术服务有限公司", "¥66,000", "合同完成", "合同完成"],
  ["CON-202605-010", "品牌视觉设计服务合同", "PR-202605-018", "RFQ-202605-018", "北京远景会务服务有限公司", "¥110,000", "合同完成", "合同完成"],
  ["CON-202605-011", "办公室保洁外包续签合同", "PR-202605-019", "RFQ-202605-019", "上海办公伙伴有限公司", "¥120,000", "合同完成", "合同完成"],
  ["CON-202605-012", "候选人测评服务合同", "PR-202605-020", "RFQ-202605-020", "上海博夷信息技术有限公司", "¥38,000", "合同完成", "合同完成"],
];

const supplierRfqRows = [
  ["RFQ-202605-001", "2026 年品牌活动礼品采购", "CDP集团", "2026-05-12 18:00", "报价中", "待报价"],
  ["RFQ-202605-002", "短信通道服务采购", "CDP集团", "2026-05-13 18:00", "报价中", "已报价"],
  ["RFQ-202605-003", "办公室绿植租摆服务", "CDP集团", "2026-05-10 18:00", "报价中", "已退回"],
  ["RFQ-202605-013", "会议室设备采购", "CDP集团", "2026-05-20 18:00", "已完成", "已完成"],
];

const poRows = [
  ["PO-202605-001", "PR-202605-014", "CON-202605-006", "RFQ-202605-014", "上海办公伙伴有限公司", "¥32,000", "已生成", "未付款", "PO已生成，待付款处理"],
  ["PO-202605-002", "PR-202605-015", "CON-202605-007", "RFQ-202605-015", "上海博夷信息技术有限公司", "¥55,000", "同步中", "未付款", "推送台账中"],
  ["PO-202605-003", "PR-202605-016", "CON-202605-008", "RFQ-202605-016", "山西德利仁信息技术服务有限公司", "¥48,000", "同步失败", "未付款", "供应商税号缺失"],
  ["PO-202605-004", "PR-202605-017", "CON-202605-009", "RFQ-202605-017", "山西德利仁信息技术服务有限公司", "¥66,000", "已同步", "待付款", "台账同步成功，待财务付款"],
  ["PO-202605-005", "PR-202605-018", "CON-202605-010", "RFQ-202605-018", "北京远景会务服务有限公司", "¥110,000", "已同步", "付款中", "财务已选择PO"],
  ["PO-202605-006", "PR-202605-019", "CON-202605-011", "RFQ-202605-019", "上海办公伙伴有限公司", "¥120,000", "已同步", "部分付款", "已付 ¥60,000"],
  ["PO-202605-007", "PR-202605-013", "CON-202605-005", "RFQ-202605-013", "南京云杉办公用品有限公司", "¥85,000", "已同步", "付款完成", "台账已回传 PAY-202605-007"],
  ["PO-202605-008", "PR-202605-020", "CON-202605-012", "RFQ-202605-020", "上海博夷信息技术有限公司", "¥38,000", "已同步", "付款失败", "台账回传失败：收款账户异常"],
  ["PO-202605-009", "PR-202605-014", "CON-202605-006", "RFQ-202605-014", "上海办公伙伴有限公司", "¥0", "已取消", "未付款", "重复创建后取消，保留审计记录"],
];

const stateOptions = {
  supplier: ["创建成功", "待进入", "待完善信息", "待审核信息", "合作中", "已停用"],
  serviceScene: supplierServiceSceneOptions,
  certExpiry: ["正常", "即将到期", "已过期", "待上传"],
  reviewType: ["信息变更", "证件审核"],
  reviewStatus: ["待审核信息", "已通过", "已驳回"],
  // PR 状态颜色由 STATUS_VOCAB 按域分配（审批中=blue, 待询价=blue, 待核价=purple,
  // 核价审批中=orange, 待建合同=purple），不再使用「等待类全 orange」的旧约定。
  pr: ["草稿", "审批中", "审批驳回", "待询价", "询价中", "待核价", "核价审批中", "核价退回", "待建合同", "采购流程完成", "已取消"],
  prType: ["普通PR", "PR合集"],
  // "合同完成" 是旧称，与"合同已归档"等同；后续静态数据迁移完成后可移除。
  // 同时保留两者以兼容既有读取（contracts[i][6] 仍为 "合同完成"）。
  contract: ["未创建", "合同草稿", "外部审批推送中", "Worklife BPM审批中", "Worklife BPM审批驳回", "Worklife BPM审批通过", "待签署", "电子签署中", "合同已归档", "合同完成", "已取消"],
  poApproval: ["草稿", "审批中", "审批通过", "审批驳回", "已取消"],
  ledger: ["未生成", "待同步", "同步中", "已同步", "同步失败", "已取消"],
  po: ["未生成", "待同步", "同步中", "已同步", "同步失败", "已取消"],
  payment: ["未付款", "待付款", "付款中", "部分付款", "付款完成", "付款失败"],
  rfq: ["草稿", "报价中", "报价截止", "已开标", "核价中", "审批中", "已完成", "已驳回", "流标", "已取消"],
  strategy: ["询比价", "单一来源", "定向采购", "续约"],
  quoteMode: ["供应商在线报价", "采购员代录报价"],
  quote: ["待报价", "已报价", "已退回", "已完成"],
  email: ["成功", "失败", "待发送"],
};

const quoteRows = [
  ["定制帆布袋", "3000", "个", "¥18.00", "¥54,000", "15天"],
  ["礼盒包装服务", "3000", "套", "¥4.50", "¥13,500", "15天"],
];

const winningSuppliers = [
  ["山西德利仁信息技术服务有限公司", "定制帆布袋", "3000", "¥17.50", "¥52,500"],
  ["上海博夷信息技术有限公司", "礼盒包装服务", "3000", "¥4.50", "¥13,500"],
];

// =====================================================================
// Money Migration（合同 / PO / PR 金额合并字符串迁移）
// 静态数据加载后做一次性映射：把 row[idx] 形如 "¥70,914" / "USD 1,234"
// 拆为 { amount: 70914, currency: "CNY" } 并挂在记录对象上。row[idx]
// 字符串保留不变以兼容既有读取（filters / 旧渲染 / parseCny 等），新代码
// 通过 record.amount / record.currency 配合 formatMoney() 渲染。
// design § 6.2, § 9.5；Requirements 15.1, 15.2
// =====================================================================
contracts.forEach((c) => enrichMoneyRow(c, 5)); // contract amount column = c[5]
poRows.forEach((p) => enrichMoneyRow(p, 5));    // PO amount column      = p[5]
prs.forEach((p) => enrichMoneyRow(p, 4));       // PR budget column      = p[4]

// =====================================================================
// Dynamic Data Merging（动态数据合并）— 列表渲染统一从 allPrs() / allPos() /
// allContracts() 取数，按「动态条目优先 + 静态条目兜底」的顺序拼接。动态条目
// 上挂 `__dynamic = true` 非枚举标记，便于列表渲染时附「新建」徽标，又不污染
// JSON.stringify / Object.keys 等迭代场景。
// design § 3.3；Requirements 22.3, 22.4, 22.5
// =====================================================================
