-- ============================================================
-- V3: 各角色初始化账号 (PostgreSQL 16)
-- ============================================================
-- 默认密码统一为: Pass@1234
-- bcrypt hash (cost=10): $2a$10$1N7qPnkC/kieDTcBCl8KhO40xKWEWucTm8gP6CU0bcF5oKhqTTwju
--
-- 初始化账号一览：
--   采购经理 PROCUREMENT_MANAGER  manager@ecosaas.com   13800000001
--   采购员   BUYER                buyer@ecosaas.com     13800000002
--   业务人员 BUSINESS_USER        business@ecosaas.com  13800000003
--   供应商   SUPPLIER             supplier@ecosaas.com  13800000004 (supplier_id=1)
-- ============================================================

-- 采购经理
INSERT INTO auth_internal_user (
    name, phone, email, password_hash, role, status,
    is_super_admin, is_first_login, failed_attempts,
    created_at, updated_at, created_by, updated_by, version
) VALUES (
    '采购经理',
    '13800000001',
    'manager@ecosaas.com',
    '$2a$10$1N7qPnkC/kieDTcBCl8KhO40xKWEWucTm8gP6CU0bcF5oKhqTTwju',
    'PROCUREMENT_MANAGER',
    'ACTIVE',
    FALSE, TRUE, 0,
    NOW(), NOW(), 'SYSTEM', 'SYSTEM', 0
);

-- 采购员
INSERT INTO auth_internal_user (
    name, phone, email, password_hash, role, status,
    is_super_admin, is_first_login, failed_attempts,
    created_at, updated_at, created_by, updated_by, version
) VALUES (
    '采购员',
    '13800000002',
    'buyer@ecosaas.com',
    '$2a$10$1N7qPnkC/kieDTcBCl8KhO40xKWEWucTm8gP6CU0bcF5oKhqTTwju',
    'BUYER',
    'ACTIVE',
    FALSE, TRUE, 0,
    NOW(), NOW(), 'SYSTEM', 'SYSTEM', 0
);

-- 业务人员
INSERT INTO auth_internal_user (
    name, phone, email, password_hash, role, status,
    is_super_admin, is_first_login, failed_attempts,
    created_at, updated_at, created_by, updated_by, version
) VALUES (
    '业务人员',
    '13800000003',
    'business@ecosaas.com',
    '$2a$10$1N7qPnkC/kieDTcBCl8KhO40xKWEWucTm8gP6CU0bcF5oKhqTTwju',
    'BUSINESS_USER',
    'ACTIVE',
    FALSE, TRUE, 0,
    NOW(), NOW(), 'SYSTEM', 'SYSTEM', 0
);

-- 供应商用户（关联占位 supplier_id=1，待供应商管理模块上线后替换）
INSERT INTO auth_supplier_user (
    name, phone, email, password_hash, supplier_id, status,
    is_first_login, failed_attempts,
    created_at, updated_at, created_by, updated_by, version
) VALUES (
    '供应商',
    '13800000004',
    'supplier@ecosaas.com',
    '$2a$10$1N7qPnkC/kieDTcBCl8KhO40xKWEWucTm8gP6CU0bcF5oKhqTTwju',
    1,
    'ACTIVE',
    TRUE, 0,
    NOW(), NOW(), 'SYSTEM', 'SYSTEM', 0
);
