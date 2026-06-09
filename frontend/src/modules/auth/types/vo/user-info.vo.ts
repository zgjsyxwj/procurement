/**
 * 当前用户信息值对象
 */
export interface UserInfo {
  id: number;
  name: string;
  role:
    | 'SYSTEM_ADMIN'
    | 'PROCUREMENT_MANAGER'
    | 'BUYER'
    | 'BUSINESS_USER'
    | 'SUPPLIER';
  isFirstLogin: boolean;
}
