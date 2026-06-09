# 后端架构说明

本文档描述当前后端代码的目标架构、已实现范围、依赖边界和关键技术决策。`backend_spec.md` 是总规范，本文档是落到当前仓库的架构地图。

## 当前范围

当前后端是 Spring Boot 3.5 + Java 21 的模块化单体。已实现模块只有 `auth`，提供内部用户、供应商用户、登录、SSO 回调、密码、审计日志等认证权限基础能力。

采购申请、询价、核价、合同、PO、付款、供应商主数据等业务模块尚未实现。新增这些模块时，应复用同一分层形态，但必须拥有独立表前缀、独立领域对象、独立 DTO、独立错误码。

## 架构风格

默认采用：

- Modular Monolith
- DDD Lite
- Hexagonal Architecture
- Lightweight CQRS

当前包结构：

```plaintext
com.cdp.ecosaas.procurement
├── auth
│   ├── domain
│   ├── application
│   ├── infrastructure
│   ├── interfaces
│   └── shared
└── shared
```

## 分层职责

| 层 | 当前职责 | 禁止事项 |
| --- | --- | --- |
| `domain` | 聚合根、领域服务、仓储端口、外部端口、领域事件。 | 禁止依赖 Spring、JPA、HTTP、MQ、Servlet。 |
| `application` | 用例编排、事务边界、Command/Query handler、应用服务。 | 禁止直接依赖 JPA Entity/JpaDao；禁止事务内调用 SMTP/HTTP/MQ。 |
| `infrastructure` | JPA、MapStruct、JWT、SAML、SMTP、配置绑定。 | 禁止承载业务规则；禁止让 Entity 变成领域模型。 |
| `interfaces` | REST Controller 和 HTTP DTO。 | 禁止直接操作 repository；禁止把请求参数透传成 Map/Object 动态结构。 |
| `shared` | 跨模块基础能力。 | 禁止扩张成业务 common 包。 |

## 依赖方向

目标依赖方向：

```plaintext
interfaces -> application -> domain
infrastructure -> domain
infrastructure -> application 仅限少量启动、监听、适配需要
domain -> 无外部框架依赖
```

当前已知偏差：

- `UserQueryHandler` 直接依赖 `InternalUserEntity` 与 `InternalUserJpaDao`。
- `AuditLogService` 直接依赖 `AuditLogEntity` 与 `JpaAuditLogRepository`。
- `AuditLogQueryHandler` 直接依赖 `AuditLogEntity` 与 `JpaAuditLogRepository`。

在暂不引入 ArchUnit 的前提下，以上偏差作为人工 review 必查项。新增代码不得继续复制该模式；修复时应增加 query port 或专用 read repository port。

## 事务边界

事务只允许放在 application 层的用例方法上。当前 handler 使用 `@Transactional` 的方向基本正确，但存在外部邮件发送被包在事务内的问题。

目标规则：

1. 数据库状态修改在事务内完成。
2. 邮件、消息、HTTP、RPC 等跨进程调用不在事务内执行。
3. 需要可靠投递时使用 Outbox 表或 `@TransactionalEventListener(phase = AFTER_COMMIT)`。
4. 审计日志如果必须与业务状态同成同败，可以在同事务写入；如果需要失败也留痕，应单独设计独立事务或安全事件通道。

## 安全架构

认证方式：

- 内部用户手机号密码登录：`/api/internal/auth/login`
- 内部用户 SSO：`/api/internal/auth/sso/callback`
- 供应商登录：`/api/supplier/auth/login`
- 登录态：JWT in HttpOnly Cookie
- 写请求防护：Double Submit Cookie CSRF

上线前硬性要求：

1. SAML 必须校验 XML 签名、Assertion Conditions、Destination、Audience、InResponseTo。
2. 生产环境不得执行含固定默认密码的种子账号迁移。
3. 管理接口除路径级权限外，关键方法建议增加方法级权限注解作为双保险。
4. 所有非天然幂等写接口支持 `Idempotency-Key`。
5. 管理端、审计端、供应商端后续必须补数据权限和租户/供应商隔离。

## 可观测性目标

生产日志应输出结构化 JSON，并包含：

- `traceId`
- `requestId`
- `userId`
- `path`
- `method`
- `status`
- `durationMs`

HTTP、异步任务、消息处理和外部调用需要传播 trace 上下文。当前尚未接入 OpenTelemetry 和 MDC 统一字段，属于待补基础设施能力。

## AI Coding 约束

AI 生成后端代码时必须遵循：

1. 先读 `glossary.md` 和 `module-map.md`，确认术语与模块边界。
2. 新增接口先定义显式 Request/Response/Command/Query，不使用 `Map<String, Object>`。
3. 安全敏感代码、数据库迁移、权限规则、加密密钥、SSO/JWT 变更必须人工 review。
4. 新增业务能力必须补 domain 测试和 handler 测试。
5. 暂不引入 ArchUnit 时，人工 review 必须检查分层依赖和事务外部调用。

