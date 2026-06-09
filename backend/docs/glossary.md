# 后端术语表

本文档定义后端代码、接口、数据库和测试中必须保持一致的业务术语。AI 或人工新增代码时，优先使用本文档中的命名，不自行创造同义词。

## 业务角色

| 术语 | 代码枚举/标识 | 含义 |
| --- | --- | --- |
| 系统管理员 | `SYSTEM_ADMIN` | 管理内部账号、角色、状态、审计日志和系统级配置。当前 `/api/admin/**` 仅允许此角色访问。 |
| 采购经理 | `PROCUREMENT_MANAGER` | 目标系统中拥有采购管理审批和全量数据视角；当前后端仅完成认证模块，业务权限尚未实现。 |
| 采购员 | `BUYER` | 目标系统中处理供应商、询价、核价、合同等采购动作；当前后端仅作为内部用户角色存在。 |
| 业务人员 | `BUSINESS_USER` | 目标系统中发起 PR/PO；SSO 首次登录 JIT Provisioning 默认创建为该角色。 |
| 供应商用户 | `SUPPLIER` | 外部供应商门户账号，使用独立表和登录入口，不与内部用户共表。 |

## 用户类型

| 术语 | 代码标识 | 数据归属 | 说明 |
| --- | --- | --- | --- |
| 内部用户 | `INTERNAL` | `auth_internal_user` | 公司内部角色，支持手机号密码登录和 SSO 登录。 |
| 供应商用户 | `SUPPLIER` | `auth_supplier_user` | 外部供应商账号，仅支持供应商登录入口。 |

内部用户和供应商用户不能混用仓储、DTO 或登录入口。新增功能需要显式传递 `userType` 或使用不同 Command/Query 表达边界。

## 账号状态

| 术语 | 代码枚举 | 含义 |
| --- | --- | --- |
| 启用 | `ACTIVE` | 允许认证和正常访问。 |
| 停用 | `DISABLED` | 禁止认证和访问，需要管理员启用。 |
| 锁定 | `lockedUntil > now` | 登录失败达到阈值后的临时安全状态，不是 `UserStatus` 枚举。 |
| 首次登录 | `isFirstLogin = true` | 用户需要在首次登录后修改初始密码。认证成功或密码重置流程会更新此标记。 |

## 认证与安全

| 术语 | 含义 | 当前实现注意点 |
| --- | --- | --- |
| JWT | 登录成功后写入 HttpOnly Cookie 的身份令牌。 | Token 中包含 `sub`、`type`、`role`、`name`。后续应避免放入敏感或高频变化字段。 |
| CSRF Double Submit Cookie | 写请求必须同时携带 CSRF Cookie 和请求头，二者一致才放行。 | Spring Security 内置 CSRF 已关闭，由 `JwtAuthenticationFilter` 手动校验。 |
| SAML SSO | 内部用户的单点登录协议。 | 生产必须校验签名、Conditions、Destination、InResponseTo；未完成前不得上线 SSO。 |
| JIT Provisioning | 首次 SSO 登录时自动创建内部用户。 | 当前默认创建为 `BUSINESS_USER`。如需按组织/部门映射角色，必须显式设计规则。 |
| 审计日志 | 安全相关动作的可追溯记录。 | 写入 `auth_audit_log`，不得记录明文密码、Token 或敏感证件信息。 |

## 工程术语

| 术语 | 含义 | 使用规则 |
| --- | --- | --- |
| Module | 模块化单体中的业务能力边界，如 `auth`。 | 模块之间通过 application 层或显式端口协作，不直接跨模块查表。 |
| Domain Model | 领域对象/聚合根。 | 不依赖 Spring、JPA、HTTP、MQ。业务行为优先写在聚合根方法中。 |
| Port | 领域或应用层声明的接口。 | 外部服务、Token、邮件、仓储等通过端口表达。 |
| Adapter | 基础设施实现。 | JPA、SMTP、JWT、SAML 等实现放在 infrastructure。 |
| Command | 有副作用的用例入参。 | 写操作使用 `XxxCommand`，由 handler 编排。 |
| Query | 查询用例入参。 | 读操作使用 `XxxQuery`，查询结果返回 DTO 或专用结果对象。 |
| Outbox | 事务提交后可靠投递外部副作用的表/机制。 | 邮件、消息等外部调用应优先采用 Outbox 或 AFTER_COMMIT 事件。 |
| Idempotency-Key | 客户端提供的写请求幂等键。 | 非天然幂等写接口必须支持，避免重试导致重复副作用。 |

## 采购业务缩写

| 缩写 | 中文 | 说明 |
| --- | --- | --- |
| PR | 采购申请单 | 业务人员发起，审批后进入采购流程。 |
| RFQ | 询价单 | 采购员基于 PR 创建，供应商报价或采购员代录。 |
| QT | 报价单 | 供应商报价记录。 |
| CA | 核价/比价 | 采购员核价、采购经理审批的价格确认环节。 |
| CT | 合同 | 由已完成 RFQ 创建，经审批签署归档。 |
| PO | 采购订单 | 合同归档后由 PR 原始申请人发起。 |
| AP | 应付/付款 | 台账同步和付款回传相关状态。 |

