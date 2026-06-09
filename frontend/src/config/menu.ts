import { h } from 'vue';
import {
  DashboardOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  FileTextOutlined,
  ShoppingOutlined,
  AuditOutlined,
  DollarOutlined,
  BarChartOutlined,
  SettingOutlined,
  MailOutlined,
  UserOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons-vue';

export interface MenuItem {
  key: string;
  label: string;
  icon?: ReturnType<typeof h>;
  children?: MenuItem[];
}

/**
 * 根据用户角色返回对应的菜单配置。
 * 菜单 key 即为路由 path，点击后直接 router.push(key)。
 *
 * 角色与菜单映射（参见 01-auth-permission Requirement 2 AC #12）：
 * - SYSTEM_ADMIN 系统管理员：仅展示系统管理菜单（账号管理、审计日志、数据字典、字段设置等），不展示业务功能
 * - PROCUREMENT_MANAGER 采购经理：展示全部业务功能菜单，数据范围为全量；不展示系统管理菜单
 * - BUYER 采购员：展示业务功能菜单（数据范围由后端按归属过滤）；不展示系统管理菜单
 * - BUSINESS_USER 业务人员：仅展示与本人 PR/合同/PO 相关的菜单
 * - SUPPLIER 供应商：仅展示本企业范围菜单
 */
export function getMenuItems(role: string): MenuItem[] {
  switch (role) {
    case 'SYSTEM_ADMIN':
      return systemAdminMenu;
    case 'PROCUREMENT_MANAGER':
      return procurementManagerMenu;
    case 'BUYER':
      return buyerMenu;
    case 'BUSINESS_USER':
      return businessMenu;
    case 'SUPPLIER':
      return supplierMenu;
    default:
      return [];
  }
}

// ==================== 系统管理员菜单 ====================
// 仅展示账号管理、审计日志和系统配置；不可访问任何业务数据
const systemAdminMenu: MenuItem[] = [
  {
    key: '/admin/users',
    label: '账号管理',
    icon: h(UserOutlined),
  },
  {
    key: '/admin/audit-logs',
    label: '审计日志',
    icon: h(AuditOutlined),
  },
  {
    key: '/settings',
    label: '系统设置',
    icon: h(SettingOutlined),
    children: [
      { key: '/settings/fields', label: '字段设置' },
      { key: '/settings/forms', label: '表单设置' },
    ],
  },
];

// ==================== 采购经理菜单 ====================
// 拥有采购员全部业务权限，数据范围为全量
const procurementManagerMenu: MenuItem[] = [
  {
    key: '/dashboard',
    label: '经理工作台',
    icon: h(DashboardOutlined),
  },
  {
    key: '/suppliers',
    label: '供应商管理',
    icon: h(TeamOutlined),
  },
  {
    key: '/approval',
    label: '审批中心',
    icon: h(CheckCircleOutlined),
  },
  {
    key: '/purchase-requests',
    label: '采购申请单',
    icon: h(FileTextOutlined),
  },
  {
    key: '/rfqs',
    label: '询价单查询',
    icon: h(ShoppingOutlined),
  },
  {
    key: '/contracts',
    label: '合同管理',
    icon: h(AuditOutlined),
  },
  {
    key: '/pos',
    label: '履约与付款',
    icon: h(DollarOutlined),
  },
  {
    key: '/reports',
    label: '采购分析',
    icon: h(BarChartOutlined),
  },
  {
    key: '/email-logs',
    label: '邮件日志',
    icon: h(MailOutlined),
  },
];

// ==================== 采购员菜单 ====================
const buyerMenu: MenuItem[] = [
  {
    key: '/dashboard',
    label: '工作台',
    icon: h(DashboardOutlined),
  },
  {
    key: '/suppliers',
    label: '供应商管理',
    icon: h(TeamOutlined),
  },
  {
    key: '/approval',
    label: '审批中心',
    icon: h(CheckCircleOutlined),
  },
  {
    key: '/purchase-requests',
    label: '采购申请单',
    icon: h(FileTextOutlined),
  },
  {
    key: '/rfqs',
    label: '询价单管理',
    icon: h(ShoppingOutlined),
  },
  {
    key: '/contracts',
    label: '合同管理',
    icon: h(AuditOutlined),
  },
  {
    key: '/pos',
    label: '履约与付款',
    icon: h(DollarOutlined),
  },
  {
    key: '/email-logs',
    label: '邮件日志',
    icon: h(MailOutlined),
  },
];

// ==================== 业务人员菜单 ====================
const businessMenu: MenuItem[] = [
  {
    key: '/my-purchase-requests',
    label: '我的采购申请',
    icon: h(FileTextOutlined),
  },
  {
    key: '/my-purchase-requests/create',
    label: '创建采购申请',
    icon: h(PlusCircleOutlined),
  },
  {
    key: '/my-contracts',
    label: '我的合同',
    icon: h(AuditOutlined),
  },
  {
    key: '/my-pos',
    label: '我的PO',
    icon: h(DollarOutlined),
  },
];

// ==================== 供应商菜单 ====================
const supplierMenu: MenuItem[] = [
  {
    key: '/company-info',
    label: '企业信息',
    icon: h(TeamOutlined),
  },
  {
    key: '/contacts',
    label: '联系人管理',
    icon: h(UserOutlined),
  },
  {
    key: '/my-rfqs',
    label: '我的询价单',
    icon: h(ShoppingOutlined),
  },
  {
    key: '/supplier-contracts',
    label: '合同管理',
    icon: h(AuditOutlined),
  },
];
