-- ============================================================
-- V4: 供应商管理模块 — 入驻主流程 数据库表初始化 (PostgreSQL 16)
-- ============================================================
-- 安全敏感 + 部署后不可改（人工 review）〔plan R1〕。
-- 范围：10 张 supplier_* 表 + 1 张 shared_idempotency_record（共 11 表）
--       + supplier_code 发号序列 + supplier_dict 字典 seed
--       + 占位供应商企业(id=1) 绑定 V3 已 seed 供应商账号〔R16〕
--       + DROP 空占位表 auth_buyer_supplier_relation〔Q21〕
-- 约定：BIGSERIAL 主键、TIMESTAMP(3)、中文 COMMENT、查询列加索引、无跨表外键（沿用 V1 口径）。
--       主聚合表含审计五件套(created_at/updated_at/created_by/updated_by/version)；
--       append-only / 记录类表(change_record/mail_record/buyer_relation/dict/idempotency)按需精简审计列。
-- 字典 code 口径〔需 review〕：SERVICE_SCENE/ENTERPRISE_NATURE/SALES_MODEL 的 code 直接取中文名称
--       （与原型 serviceScenes/companyNature/salesModel 存名称一致、避免凭空发明 slug）；
--       仅 CERT_TYPE 用稳定 ASCII code（BUSINESS_LICENSE 供 FR-047 关卡判定）。
-- ============================================================

-- 供应商编码发号序列：VD + lpad(nextval,7,'0')，START 1780001 INCREMENT 1000
-- 起点衔接外部系统（外部当前编至 VD1779001，1779001+1000=1780001）；步长 1000、超 9999001 自然进位 8 位〔Q35/R22〕
CREATE SEQUENCE supplier_code_seq START WITH 1780001 INCREMENT BY 1000;
COMMENT ON SEQUENCE supplier_code_seq IS '供应商编码发号序列(VD+lpad7)，起点1780001续接外部系统VD1779001，步长1000';

-- ------------------------------------------------------------
-- 供应商主数据表（聚合根）
-- ------------------------------------------------------------
CREATE TABLE supplier_master (
    id                      BIGSERIAL PRIMARY KEY,
    supplier_code           VARCHAR(16) NOT NULL,                          -- 供应商编码 VD+7位（无空格）
    name                    VARCHAR(128) NOT NULL,                         -- 供应商名称（不加唯一索引）
    category                VARCHAR(16) NOT NULL,                          -- 分类: DOMESTIC/OVERSEAS
    status                  VARCHAR(20) NOT NULL DEFAULT 'CREATED',        -- 状态: CREATED/PENDING_ENTRY/PENDING_INFO/PENDING_REVIEW/ACTIVE
    service_scenes          JSONB,                                         -- 服务场景: dict code(名称) 数组
    legal_representative    VARCHAR(64),                                   -- 公司法人（提交准入前可空）
    registered_at           DATE,                                          -- 注册时间
    registered_capital      NUMERIC(18,2),                                 -- 注册资金
    company_address         VARCHAR(255),                                  -- 公司地址
    general_taxpayer        BOOLEAN,                                       -- 一般纳税人: 是/否
    business_scope          VARCHAR(1000),                                 -- 经营范围（选填）
    enterprise_nature_code  VARCHAR(32),                                   -- 企业性质 dict code（国营/私营/合资/外资）
    sales_model_code        VARCHAR(32),                                   -- 销售模式 dict code（代理商/经销商）
    coverage_area           VARCHAR(255),                                  -- 覆盖区域（选填）
    annual_revenue          NUMERIC(18,2),                                 -- 本年度营业额（选填）
    employee_count          INT,                                          -- 员工人数（选填）
    key_customers           VARCHAR(500),                                  -- 主力客户（选填）
    invite_status           VARCHAR(16) NOT NULL DEFAULT 'NOT_SENT',       -- 邀请状态: NOT_SENT/SENT
    last_invited_at         TIMESTAMP(3),                                  -- 最近邀请时间
    created_at              TIMESTAMP(3) NOT NULL,
    updated_at              TIMESTAMP(3) NOT NULL,
    created_by              VARCHAR(64),
    updated_by              VARCHAR(64),
    version                 INT NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX uk_supplier_master_code ON supplier_master (supplier_code);
CREATE INDEX idx_supplier_master_status ON supplier_master (status);

COMMENT ON TABLE supplier_master IS '供应商主数据表';

-- ------------------------------------------------------------
-- 供应商联系人表
-- ------------------------------------------------------------
CREATE TABLE supplier_contact (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    name            VARCHAR(64) NOT NULL,                          -- 联系人姓名
    phone           VARCHAR(20),                                   -- 手机号
    email           VARCHAR(128),                                  -- 邮箱
    is_primary      BOOLEAN NOT NULL DEFAULT FALSE,                -- 是否主要联系人
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64),
    updated_by      VARCHAR(64),
    version         INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_supplier_contact_supplier_id ON supplier_contact (supplier_id);
-- 部分唯一索引：每供应商至多一个主要联系人〔FR-015/BR-6〕（设新主要时应用层先取消旧主要）
CREATE UNIQUE INDEX uk_supplier_contact_primary ON supplier_contact (supplier_id) WHERE is_primary;

COMMENT ON TABLE supplier_contact IS '供应商联系人表';

-- ------------------------------------------------------------
-- 供应商银行账号表
-- ------------------------------------------------------------
CREATE TABLE supplier_bank_account (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    account_name    VARCHAR(128),                                  -- 户名（须等于供应商名称, FR-016）
    bank_name       VARCHAR(128),                                  -- 开户银行名称
    account_number  VARCHAR(64),                                   -- 银行账号
    currency        VARCHAR(16),                                   -- 币种
    account_status  VARCHAR(16),                                   -- 账户状态
    remark          VARCHAR(255),                                  -- 备注
    is_default      BOOLEAN NOT NULL DEFAULT FALSE,                -- 是否默认账户
    source          VARCHAR(16) NOT NULL DEFAULT 'SUPPLIER',       -- 来源: SUPPLIER/BUYER
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64),
    updated_by      VARCHAR(64),
    version         INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_supplier_bank_account_supplier_id ON supplier_bank_account (supplier_id);
-- 部分唯一索引：每供应商默认账户至多一个〔FR-042〕（设默认时应用层先取消旧默认）
CREATE UNIQUE INDEX uk_supplier_bank_default ON supplier_bank_account (supplier_id) WHERE is_default;

COMMENT ON TABLE supplier_bank_account IS '供应商银行账号表';

-- ------------------------------------------------------------
-- 供应商证件表
-- ------------------------------------------------------------
CREATE TABLE supplier_certificate (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    cert_type_code  VARCHAR(32) NOT NULL,                          -- 证件类型 dict code（如 BUSINESS_LICENSE）
    file_key        VARCHAR(255),                                  -- 对象存储 file_key
    file_name       VARCHAR(255),                                  -- 原始文件名
    content_type    VARCHAR(128),                                  -- 文件 MIME 类型
    file_size       BIGINT,                                        -- 文件大小(字节)
    valid_from      DATE,                                          -- 有效期起始
    valid_to        DATE,                                          -- 有效期截止
    review_status   VARCHAR(16) NOT NULL DEFAULT 'PENDING',        -- 审核状态: PENDING/APPROVED/REJECTED
    reject_reason   VARCHAR(512),                                  -- 驳回原因
    source          VARCHAR(16) NOT NULL DEFAULT 'SUPPLIER',       -- 来源: SUPPLIER/BUYER
    is_current      BOOLEAN NOT NULL DEFAULT TRUE,                 -- 是否当前有效件（历史件 false）
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64),
    updated_by      VARCHAR(64),
    version         INT NOT NULL DEFAULT 0                         -- 乐观锁，兼作证件结果邮件 event_key 去重维度
);

CREATE INDEX idx_supplier_certificate_supplier_id ON supplier_certificate (supplier_id);
CREATE INDEX idx_supplier_certificate_type ON supplier_certificate (supplier_id, cert_type_code);
CREATE INDEX idx_supplier_certificate_review_status ON supplier_certificate (review_status);

COMMENT ON TABLE supplier_certificate IS '供应商证件表';

-- ------------------------------------------------------------
-- 供应商准入审核表
-- ------------------------------------------------------------
CREATE TABLE supplier_admission_review (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    snapshot        JSONB,                                         -- 四类资料块全量快照（仅供展示/驳回追溯, Q22）
    status          VARCHAR(16) NOT NULL DEFAULT 'PENDING',        -- 状态: PENDING/APPROVED/REJECTED/CLOSED
    reviewer_id     BIGINT,                                        -- 审核人ID
    reviewer_name   VARCHAR(64),                                   -- 审核人姓名
    review_comment  VARCHAR(512),                                  -- 审核意见
    submitted_at    TIMESTAMP(3),                                  -- 提交时间
    reviewed_at     TIMESTAMP(3),                                  -- 审核时间
    reminder_sent   BOOLEAN NOT NULL DEFAULT FALSE,                -- 24h 超时提醒已发（每窗口一次, FR-025）
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64),
    updated_by      VARCHAR(64),
    version         INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_supplier_admission_review_supplier_id ON supplier_admission_review (supplier_id);
CREATE INDEX idx_supplier_admission_review_status ON supplier_admission_review (status);

COMMENT ON TABLE supplier_admission_review IS '供应商准入审核表';

-- ------------------------------------------------------------
-- 供应商变更申请表（合作中后变更, ChangeRequest）
-- ------------------------------------------------------------
CREATE TABLE supplier_change_request (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    section         VARCHAR(16) NOT NULL,                          -- 变更分类: COMPANY/BANK/CONTACT
    payload         JSONB,                                         -- 变更整包（操作类型/目标行id/新值，显式 record 反序列化）
    status          VARCHAR(16) NOT NULL DEFAULT 'PENDING',        -- 状态: PENDING/APPROVED/REJECTED/WITHDRAWN/INVALIDATED
    submitter_id    BIGINT,                                        -- 提交人(供应商用户)ID
    reviewer_id     BIGINT,                                        -- 审核人ID
    reviewer_name   VARCHAR(64),                                   -- 审核人姓名
    review_comment  VARCHAR(512),                                  -- 审核意见
    submitted_at    TIMESTAMP(3),                                  -- 提交时间
    reviewed_at     TIMESTAMP(3),                                  -- 审核时间
    terminated_at   TIMESTAMP(3),                                  -- 终结时间(撤回/作废/审核终结, FR-032)
    terminated_by   VARCHAR(64),                                   -- 终结人
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64),
    updated_by      VARCHAR(64),
    version         INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_supplier_change_request_supplier_id ON supplier_change_request (supplier_id);
-- 部分唯一索引：每供应商每 section 同时仅一个 pending〔FR-031/Q23〕
CREATE UNIQUE INDEX uk_supplier_change_pending ON supplier_change_request (supplier_id, section) WHERE status = 'PENDING';

COMMENT ON TABLE supplier_change_request IS '供应商变更申请表';

-- ------------------------------------------------------------
-- 供应商变更记录表（每字段一行, append-only, Q24）
-- ------------------------------------------------------------
CREATE TABLE supplier_change_record (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    batch_id        VARCHAR(64) NOT NULL,                          -- 同一次生效动作的批次ID
    section         VARCHAR(16) NOT NULL,                          -- 资料块: COMPANY/BANK/CONTACT
    field_name      VARCHAR(64) NOT NULL,                          -- 变更字段名
    old_value       TEXT,                                          -- 变更前值
    new_value       TEXT,                                          -- 变更后值
    changed_by_type VARCHAR(16) NOT NULL,                          -- 变更人类型: SUPPLIER/BUYER
    changed_by_id   BIGINT,                                        -- 变更人ID
    action          VARCHAR(32) NOT NULL,                          -- 动作: CHANGE_APPROVED/BUYER_EDIT/STATUS_ADJUST
    reviewer_id     BIGINT,                                        -- 审核人ID（变更审核通过时）
    reviewer_name   VARCHAR(64),                                   -- 审核人姓名
    review_comment  VARCHAR(512),                                  -- 审核意见
    created_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64)
);

CREATE INDEX idx_supplier_change_record_supplier_time ON supplier_change_record (supplier_id, created_at);
CREATE INDEX idx_supplier_change_record_batch ON supplier_change_record (batch_id);

COMMENT ON TABLE supplier_change_record IS '供应商变更记录表';

-- ------------------------------------------------------------
-- 采购员-供应商管理关系表（迁自 auth 占位表, Q21）
-- ------------------------------------------------------------
CREATE TABLE supplier_buyer_relation (
    id              BIGSERIAL PRIMARY KEY,
    buyer_id        BIGINT NOT NULL,                               -- 采购员用户ID
    supplier_id     BIGINT NOT NULL,                               -- 供应商企业ID
    source          VARCHAR(32) NOT NULL,                          -- 关系来源: CREATED/PR_ASSIGNED/MANUAL
    created_at      TIMESTAMP(3) NOT NULL,
    created_by      VARCHAR(64)
);

CREATE UNIQUE INDEX uk_supplier_buyer_relation ON supplier_buyer_relation (buyer_id, supplier_id);
CREATE INDEX idx_supplier_buyer_relation_supplier_id ON supplier_buyer_relation (supplier_id);

COMMENT ON TABLE supplier_buyer_relation IS '采购员-供应商管理关系表';

-- ------------------------------------------------------------
-- 供应商邮件发送记录表（Q25）
-- ------------------------------------------------------------
CREATE TABLE supplier_mail_record (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT,                                        -- 关联供应商企业ID（提醒类可空）
    mail_type       VARCHAR(32) NOT NULL,                          -- 类型: INVITE/ADMISSION_RESULT/CHANGE_SUBMITTED/CHANGE_RESULT/CERT_RESULT/ADMISSION_REMINDER
    event_key       VARCHAR(128),                                  -- 去重键（自动通知类有值；邀请/提醒类 NULL）
    recipient       VARCHAR(128) NOT NULL,                         -- 收件人
    subject         VARCHAR(255),                                  -- 邮件主题
    status          VARCHAR(16) NOT NULL DEFAULT 'PENDING',        -- 状态: PENDING/SUCCESS/FAILED
    error_detail    VARCHAR(512),                                  -- 失败详情
    sent_at         TIMESTAMP(3),                                  -- 真实投递时间
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL
);

-- 部分唯一索引：自动通知按 event_key 去重〔Q25〕（邀请/提醒类 event_key=NULL 不参与去重）
CREATE UNIQUE INDEX uk_supplier_mail_event_key ON supplier_mail_record (event_key) WHERE event_key IS NOT NULL;
CREATE INDEX idx_supplier_mail_record_supplier_id ON supplier_mail_record (supplier_id);
CREATE INDEX idx_supplier_mail_record_status ON supplier_mail_record (status);

COMMENT ON TABLE supplier_mail_record IS '供应商邮件发送记录表';

-- ------------------------------------------------------------
-- 供应商字典表（seed 固定清单, Q28）
-- ------------------------------------------------------------
CREATE TABLE supplier_dict (
    id              BIGSERIAL PRIMARY KEY,
    dict_type       VARCHAR(32) NOT NULL,                          -- 字典类型: SERVICE_SCENE/CERT_TYPE/ENTERPRISE_NATURE/SALES_MODEL
    code            VARCHAR(64) NOT NULL,                          -- 选项 code
    name            VARCHAR(128) NOT NULL,                         -- 选项显示名
    sort            INT NOT NULL DEFAULT 0,                        -- 排序
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,                 -- 是否启用
    created_at      TIMESTAMP(3) NOT NULL,
    updated_at      TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX uk_supplier_dict_type_code ON supplier_dict (dict_type, code);
CREATE INDEX idx_supplier_dict_type ON supplier_dict (dict_type);

COMMENT ON TABLE supplier_dict IS '供应商字典表';

-- ------------------------------------------------------------
-- 通用幂等记录表（shared, Q27/FR-026）
-- ------------------------------------------------------------
CREATE TABLE shared_idempotency_record (
    id              BIGSERIAL PRIMARY KEY,
    idem_key        VARCHAR(128) NOT NULL,                         -- 幂等键
    request_hash    VARCHAR(128),                                  -- 请求指纹
    response_json   TEXT,                                          -- 首次响应（重放返回）
    expires_at      TIMESTAMP(3) NOT NULL,                         -- 过期时间
    created_at      TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX uk_shared_idempotency_key ON shared_idempotency_record (idem_key);
CREATE INDEX idx_shared_idempotency_expires ON shared_idempotency_record (expires_at);

COMMENT ON TABLE shared_idempotency_record IS '通用幂等记录表';

-- ============================================================
-- Seed: supplier_dict（服务场景 28 + 企业性质 4 + 销售模式 2 + 证件类型 2 = 36）
-- ============================================================

-- 服务场景 SERVICE_SCENE（code=中文名；「SasS 类」修正为「SaaS 类」, Q28）
INSERT INTO supplier_dict (dict_type, code, name, sort, enabled, created_at, updated_at) VALUES
    ('SERVICE_SCENE', '400专线',   '400专线',   1,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', 'Inbound',   'Inbound',   2,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', 'IT类',      'IT类',      3,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', 'SaaS 类',   'SaaS 类',   4,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', 'VISA',      'VISA',      5,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '保险类',    '保险类',    6,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '背调',      '背调',      7,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '财务类',    '财务类',    8,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '残保金',    '残保金',    9,  TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '翻译',      '翻译',      10, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '雇佣',      '雇佣',      11, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '商务签证',  '商务签证',  12, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '工签',      '工签',      13, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', 'EOR',       'EOR',       14, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '算薪',      '算薪',      15, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '律所',      '律所',      16, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '培训类',    '培训类',    17, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '人事代理',  '人事代理',  18, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '人事外包',  '人事外包',  19, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '认证类',    '认证类',    20, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '商城类',    '商城类',    21, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '审计类',    '审计类',    22, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '市场类',    '市场类',    23, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '体检',      '体检',      24, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '行政类',    '行政类',    25, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '研发类',    '研发类',    26, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '招聘',      '招聘',      27, TRUE, NOW(), NOW()),
    ('SERVICE_SCENE', '咨询类',    '咨询类',    28, TRUE, NOW(), NOW());

-- 企业性质 ENTERPRISE_NATURE（单选, FR-040: 国营/私营/合资/外资）
INSERT INTO supplier_dict (dict_type, code, name, sort, enabled, created_at, updated_at) VALUES
    ('ENTERPRISE_NATURE', '国营', '国营', 1, TRUE, NOW(), NOW()),
    ('ENTERPRISE_NATURE', '私营', '私营', 2, TRUE, NOW(), NOW()),
    ('ENTERPRISE_NATURE', '合资', '合资', 3, TRUE, NOW(), NOW()),
    ('ENTERPRISE_NATURE', '外资', '外资', 4, TRUE, NOW(), NOW());

-- 销售模式 SALES_MODEL（单选, FR-040: 代理商/经销商）
INSERT INTO supplier_dict (dict_type, code, name, sort, enabled, created_at, updated_at) VALUES
    ('SALES_MODEL', '代理商', '代理商', 1, TRUE, NOW(), NOW()),
    ('SALES_MODEL', '经销商', '经销商', 2, TRUE, NOW(), NOW());

-- 证件类型 CERT_TYPE（稳定 ASCII code；BUSINESS_LICENSE 供 FR-047 关卡判定, Q28）
INSERT INTO supplier_dict (dict_type, code, name, sort, enabled, created_at, updated_at) VALUES
    ('CERT_TYPE', 'BUSINESS_LICENSE', '营业执照',       1, TRUE, NOW(), NOW()),
    ('CERT_TYPE', 'FOOD_LICENSE',     '食品经营许可证', 2, TRUE, NOW(), NOW());

-- ============================================================
-- Seed: 占位供应商企业（id=1，绑定 V3 已 seed 的 auth_supplier_user.supplier_id=1）〔R16〕
-- 作为 supplier_master 首行由 BIGSERIAL 取得 id=1；序列随之进位，首个真实供应商从 id=2 起。
-- supplier_code 用 'VD0000000' 占位，不消耗 supplier_code_seq。
-- ============================================================
INSERT INTO supplier_master (
    supplier_code, name, category, status, invite_status,
    created_at, updated_at, created_by, updated_by, version
) VALUES (
    'VD0000000', '占位演示供应商', 'DOMESTIC', 'ACTIVE', 'NOT_SENT',
    NOW(), NOW(), 'SYSTEM', 'SYSTEM', 0
);

-- ============================================================
-- 清理：DROP 空占位表 auth_buyer_supplier_relation（无数据无写入方, 迁入 supplier_buyer_relation）〔Q21/R9〕
-- ============================================================
DROP TABLE IF EXISTS auth_buyer_supplier_relation;
