/**
 * 用户实体 - 前端领域模型
 * 表示系统中的用户核心信息
 */
export interface User {
  id: number;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isFirstLogin: boolean;
  createdAt: string;
}

/**
 * 用户角色枚举（与后端 UserRole 保持一致）。
 * - SYSTEM_ADMIN 系统管理员：账号管理、审计日志、系统配置；无业务数据访问权限
 * - PROCUREMENT_MANAGER 采购经理：全量业务数据；无系统管理权限
 * - BUYER 采购员：本人管理范围内的业务数据
 * - BUSINESS_USER 业务人员：发起 PR 并查看本人发起的业务进度
 * - SUPPLIER 供应商：本企业范围数据
 */
export type UserRole =
  | 'SYSTEM_ADMIN'
  | 'PROCUREMENT_MANAGER'
  | 'BUYER'
  | 'BUSINESS_USER'
  | 'SUPPLIER';

/**
 * 用户状态枚举
 */
export type UserStatus = 'ACTIVE' | 'DISABLED';

/**
 * 判断用户是否为系统管理员（仅系统管理员可执行账号管理、审计日志、系统配置）。
 */
export function isSystemAdmin(user: User): boolean {
  return user.role === 'SYSTEM_ADMIN';
}

/**
 * 判断用户是否为采购经理（拥有全量业务数据权限）。
 */
export function isProcurementManager(user: User): boolean {
  return user.role === 'PROCUREMENT_MANAGER';
}

/**
 * 判断用户是否为采购员
 */
export function isBuyer(user: User): boolean {
  return user.role === 'BUYER';
}

/**
 * 判断用户是否为业务人员
 */
export function isBusinessUser(user: User): boolean {
  return user.role === 'BUSINESS_USER';
}

/**
 * 判断用户是否为供应商
 */
export function isSupplier(user: User): boolean {
  return user.role === 'SUPPLIER';
}

/**
 * 判断用户账号是否处于活跃状态
 */
export function isActive(user: User): boolean {
  return user.status === 'ACTIVE';
}
