# 后端模块地图

本文档说明当前后端模块边界、数据归属、对外接口和后续扩展位置。新增代码时先判断所属模块，避免把业务能力放入 `shared`。

## 模块总览

| 模块 | 状态 | 职责 | 表前缀 |
| --- | --- | --- | --- |
| `auth` | 已实现基础能力 | 认证、内部用户、供应商用户、密码、SSO、审计日志、采购员-供应商关系占位。 | `auth_` |
| `supplier` | 未实现 | 供应商主数据、联系人、资质、银行账号、准入审核。 | 建议 `supplier_` |
| `pr` | 未实现 | 采购申请单、PR 合集、BPM 审批状态映射。 | 建议 `pr_` |
| `rfq` | 未实现 | 询价单、报价、核价、比价、定向采购代录报价。 | 建议 `rfq_` |
| `contract` | 未实现 | 合同创建、审批、签署、归档。 | 建议 `contract_` |
| `po` | 未实现 | PO 创建、审批、台账同步。 | 建议 `po_` |
| `payment` | 未实现 | 付款计划、付款状态、台账回传。 | 建议 `payment_` |
| `report` | 未实现 | 采购报表和管理视图。 | 建议 `report_` |

## `auth` 模块

### 领域对象

| 对象 | 路径 | 说明 |
| --- | --- | --- |
| `InternalUser` | `auth/domain/model` | 内部用户聚合根，负责登录失败计数、锁定、改密、重置密码、角色变更、停启用。 |
| `SupplierUser` | `auth/domain/model` | 供应商用户聚合根，负责登录失败计数、锁定、改密、重置密码。 |
| `PasswordHistory` | `auth/domain/model` | 密码历史记录，用于防止重复使用近期密码。 |
| `PasswordResetToken` | `auth/domain/model` | 密码重置令牌。 |
| `LockoutPolicy` | `auth/domain/model` | 账号锁定策略，由配置注入后显式传入领域行为。 |

### 端口

| 端口 | 方向 | 说明 |
| --- | --- | --- |
| `InternalUserRepository` | domain -> infrastructure | 内部用户仓储。 |
| `SupplierUserRepository` | domain -> infrastructure | 供应商用户仓储。 |
| `PasswordHistoryRepository` | domain -> infrastructure | 密码历史仓储。 |
| `PasswordResetTokenRepository` | domain -> infrastructure | 密码重置令牌仓储。 |
| `TokenPort` | domain -> infrastructure | Token 生成、校验和失效。后续建议返回显式 TokenClaims，而不是 Map。 |
| `SamlPort` | domain -> infrastructure | SAML 解析与用户属性提取。生产必须使用完整协议校验。 |
| `EmailPort` | domain -> infrastructure | 邮件通知。调用应发生在事务提交后。 |
| `PasswordEncoderPort` | domain -> infrastructure | 密码哈希和匹配。 |

### 应用用例

| Handler/Service | 职责 |
| --- | --- |
| `AuthCommandHandler` | 内部登录、供应商登录、SSO 登录、登出。 |
| `UserCommandHandler` | 创建内部用户、改角色、停启用、解锁。 |
| `PasswordCommandHandler` | 修改密码、忘记密码、重置密码、管理员重置密码。 |
| `UserQueryHandler` | 查询内部用户列表。当前存在 application 依赖 JPA 的架构偏差。 |
| `AuditLogQueryHandler` | 查询审计日志。当前存在 application 依赖 JPA 的架构偏差。 |
| `AuditLogService` | 记录安全审计日志。当前存在 application 依赖 JPA 的架构偏差。 |

### REST 接口

| Controller | 路径 | 说明 |
| --- | --- | --- |
| `AuthController` | `/api/internal/auth/login` | 内部用户手机号密码登录。 |
| `AuthController` | `/api/internal/auth/sso/callback` | SSO 回调。生产安全校验未补齐前不得上线。 |
| `AuthController` | `/api/auth/logout` | 登出并清理 Cookie。 |
| `AuthController` | `/api/auth/change-password` | 当前登录用户修改密码。 |
| `AuthController` | `/api/auth/forgot-password` | 内部用户忘记密码。 |
| `AuthController` | `/api/auth/reset-password` | 使用重置令牌设置新密码。 |
| `SupplierAuthController` | `/api/supplier/auth/login` | 供应商登录。 |
| `InternalUserController` | `/api/admin/users/**` | 系统管理员账号管理。 |
| `AuditLogController` | `/api/admin/audit-logs` | 系统管理员查询审计日志。 |

### 数据表

| 表 | 归属 | 说明 |
| --- | --- | --- |
| `auth_internal_user` | `auth` | 内部用户主表。 |
| `auth_supplier_user` | `auth` | 供应商登录账号表，不是供应商企业主数据表。 |
| `auth_password_history` | `auth` | 密码历史表。 |
| `auth_password_reset_token` | `auth` | 密码重置令牌表。 |
| `auth_buyer_supplier_relation` | `auth` | 采购员-供应商关系占位表，后续需与 supplier 模块边界重新确认。 |
| `auth_audit_log` | `auth` | 安全审计日志表。 |

## 跨模块协作规则

1. 不跨模块直接查询表。
2. 不把其他模块 Entity 暴露给当前模块。
3. 跨模块调用优先通过 application service 或显式 port。
4. 涉及最终一致性的跨模块副作用使用事件或 Outbox。
5. `shared` 只放基础能力，不放供应商、PR、RFQ、合同等业务概念。

## 后续模块落位建议

### 供应商模块

建议包名：`com.cdp.ecosaas.procurement.supplier`

核心对象：

- `Supplier`
- `SupplierContact`
- `SupplierQualification`
- `SupplierBankAccount`
- `SupplierApproval`

注意：供应商企业主数据不应塞入 `auth_supplier_user`。登录账号只保存认证相关字段。

### PR/RFQ/合同/PO 模块

PR 主状态、合同状态、PO 审批状态、台账同步状态、付款状态应保持独立字段，不把全部状态压成一个 PR 状态。该规则来自仓库根目录业务说明，后端实现时必须延续。

