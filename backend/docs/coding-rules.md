# 后端编码规则

本文档是当前后端仓库的日常编码清单。`backend_spec.md` 仍是完整规范；本文档用于 PR、AI 生成代码和人工 review 的快速执行。

## 当前执行策略

暂不引入 ArchUnit。分层依赖、事务边界、命名、DTO、幂等、安全敏感代码先通过人工 review 强制检查。后续 CI 治理再补 ArchUnit、Checkstyle/Spotless、JaCoCo、依赖安全扫描。

## 新增接口流程

1. 在 `interfaces/dto` 新增显式 `Request/Response`。
2. 在 `application/command` 或 `application/query` 新增显式 Command/Query。
3. Controller 只做 HTTP 适配、认证信息读取、请求校验和调用 handler。
4. Handler 只做用例编排，不直接拼 SQL，不直接依赖 JPA Entity/JpaDao。
5. 业务规则优先放在领域对象或领域服务。
6. 持久化实现放在 infrastructure，并通过 domain repository port 暴露。
7. 写接口如果非天然幂等，必须设计 `Idempotency-Key`。
8. 补 domain 单测和 handler 单测。

## 分层依赖人工检查

提交代码前检查：

- `domain` 不出现 `org.springframework`、`jakarta.persistence`、`jakarta.servlet`、HTTP 客户端、MQ 客户端。
- `application` 不 import `infrastructure.persistence.entity` 或 `*JpaDao`。
- `interfaces` 不直接 import repository 或 JPA Entity。
- `infrastructure.persistence.entity` 不写业务行为。
- `shared` 不新增业务模块概念。

当前历史偏差不要复制：

- `UserQueryHandler` 直接依赖 JPA。
- `AuditLogService` 直接依赖 JPA。
- `AuditLogQueryHandler` 直接依赖 JPA。

## 事务与外部调用

允许：

- application handler 上使用 `@Transactional`。
- 事务内修改聚合并保存。
- 事务内写同库审计日志，前提是接受同成同败语义。

禁止：

- Controller 上加事务。
- Repository 方法嵌套复杂事务。
- 事务内发送邮件、调用 HTTP/RPC/MQ。
- 事务内大量循环处理外部副作用。

推荐：

- 邮件使用 Outbox 或 `@TransactionalEventListener(phase = AFTER_COMMIT)`。
- 需要重试的外部调用必须先确认幂等性。

## 安全规则

必须人工 review 的文件类型：

- `SecurityConfig`
- `JwtAuthenticationFilter`
- `JwtTokenProvider`
- `SamlAuthProvider`
- Cookie/CSRF 相关代码
- Flyway 迁移脚本
- 管理员、角色、权限、数据权限相关代码

硬性规则：

- 不记录明文密码、Token、密钥、身份证、手机号原文。
- 生产环境不得包含固定默认密码账号。
- SAML 必须完成签名、时效、受众、回调地址和重放校验后才能上线。
- JWT secret 必须来自 Secret 管理，不使用默认占位值。
- `/management/**` 生产暴露策略必须单独确认，不默认公网开放。

## DTO 与校验

请求 DTO 必须：

- 使用 Bean Validation。
- 字符串有长度上限。
- 邮箱使用 `@Email`。
- 手机号使用明确格式校验。
- 枚举字段使用枚举类型或白名单 validator。
- 分页参数限制 `page >= 0`、`1 <= size <= 100`。

禁止：

- `Map<String, Object>` 作为业务请求。
- `Object`、`JsonNode` 作为业务请求。
- 让 `Enum.valueOf` 成为第一道输入校验。

## 命名规则

| 场景 | 规则 |
| --- | --- |
| 创建 | `createXxx` / `CreateXxxCommand` |
| 更新 | `updateXxx` / `UpdateXxxCommand` |
| 查询 | `get/find/query` / `XxxQuery` |
| 删除 | `delete/remove` |
| 校验 | `validateXxx` |
| 转换 | `toXxx` / `convertXxx` |
| 发布事件 | `publishXxx` |

避免使用泛化动词：`process`、`execute`、`handle`。Handler 方法可以保留 `handleXxx`，但领域模型方法必须表达业务语义。

## 数据库迁移

Flyway 脚本必须人工 review。检查项：

- 主表包含 `id`、`created_at`、`updated_at`、`version`。
- 字段有注释。
- 金额使用 decimal。
- 查询条件有索引。
- 不创建生产默认密码账号。
- seed 数据按环境隔离。
- 不跨模块建外键或强耦合表结构，除非经过架构评审。

## AI 生成代码提示模板

给 AI 派发后端任务时，建议包含：

```text
请先阅读 backend/docs/glossary.md、architecture.md、module-map.md、coding-rules.md。
本次只修改 {模块}，不要引入 ArchUnit。
保持 interfaces -> application -> domain，infrastructure 实现端口。
写接口需要说明幂等策略。
安全敏感代码和 Flyway 脚本只生成草案，标注需要人工 review。
补充 domain 测试和 handler 测试。
```

## 当前优先技术债

1. SAML 安全校验未完成，不得生产上线。
2. 固定默认密码 seed 脚本需要环境隔离。
3. 邮件发送需要从事务中移出。
4. 非天然幂等写接口需要补 `Idempotency-Key`。
5. application 层直接依赖 JPA 的历史偏差需要收敛。
6. 日志、traceId、requestId、userId 和生产 JSON 日志需要补齐。
7. CI 门禁后续补 ArchUnit、格式化、覆盖率和安全扫描。

