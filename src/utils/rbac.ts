import { NavTab, Role, TaskItem } from '../types/domain';

export const ALL_ROLES: Role[] = [
  'Owner',
  'Brand Head',
  'Admin',
  'Sales Manager',
  'Sales Rep',
  'Operations Rep',
];

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  Owner: 'Full access: financials, SOP/BOQ approvals & dispatch overrides',
  'Brand Head': 'Product Master, SOP & BOQ Studio (approvals) & operations',
  Admin: 'System config, SOP templates & field schemas — zero business data access',
  'Sales Manager': 'Team pipelines, conversion, collections & dispatch overrides',
  'Sales Rep': 'Assigned clients/deals only, intake form & personal tasks',
  'Operations Rep': 'Production floor, BOQ/BOM drafting & personal tasks — pricing hidden',
};

export const ACTIVE_SALES_REP_ID = 'rep-1'; // Aanya Kapoor

export function getActiveUserId(role: Role): string {
  switch (role) {
    case 'Owner':
      return 'owner-1';
    case 'Brand Head':
      return 'bh-1';
    case 'Admin':
      return 'admin-1';
    case 'Sales Manager':
      return 'sm-1';
    case 'Sales Rep':
      return ACTIVE_SALES_REP_ID;
    case 'Operations Rep':
      return 'ops-1';
  }
}

export function canAccessTab(role: Role, tab: NavTab): boolean {
  if (tab === 'transactions') {
    return role !== 'Operations Rep' && role !== 'Admin';
  }
  if (tab === 'sop-studio') {
    return (
      role === 'Owner' ||
      role === 'Brand Head' ||
      role === 'Admin' ||
      role === 'Operations Rep'
    );
  }
  if (role === 'Admin') {
    return tab === 'admin-config' || tab === 'dashboard' || tab === 'products';
  }
  if (role === 'Operations Rep') {
    return tab === 'production' || tab === 'dashboard' || tab === 'products';
  }
  if (role === 'Sales Rep') {
    return (
      tab === 'dashboard' ||
      tab === 'products' ||
      tab === 'clients' ||
      tab === 'sales' ||
      tab === 'production'
    );
  }
  if (tab === 'admin-config') {
    return role === 'Owner';
  }
  return true;
}

export function getDefaultTabForRole(role: Role): NavTab {
  switch (role) {
    case 'Admin':
      return 'admin-config';
    case 'Operations Rep':
      return 'production';
    default:
      return 'dashboard';
  }
}

export function canViewBoqTab(role: Role): boolean {
  return role === 'Owner' || role === 'Brand Head' || role === 'Operations Rep';
}

export function canApproveBoq(role: Role): boolean {
  return role === 'Owner' || role === 'Brand Head';
}

export function canViewAutomatedStageView(role: Role): boolean {
  return (
    role === 'Owner' ||
    role === 'Brand Head' ||
    role === 'Operations Rep' ||
    role === 'Admin' ||
    role === 'Sales Manager'
  );
}

export function canViewTask(role: Role, task: TaskItem, nowMs: number): boolean {
  const userId = getActiveUserId(role);
  const isEscalated = !task.completed && new Date(task.dueAt).getTime() < nowMs;

  if (role === 'Sales Rep' || role === 'Operations Rep' || role === 'Admin') {
    return task.assignedRole === role && task.assignedUserId === userId;
  }
  if (role === 'Sales Manager') {
    return (
      (task.assignedRole === 'Sales Manager' && task.assignedUserId === userId) ||
      task.assignedRole === 'Sales Rep'
    );
  }
  if (role === 'Brand Head') {
    return (
      task.assignedRole === 'Brand Head' ||
      task.assignedRole === 'Operations Rep' ||
      isEscalated
    );
  }
  return task.assignedRole === 'Owner' || isEscalated || task.priority === 'Urgent';
}

export function isBusinessDataMasked(role: Role): boolean {
  return role === 'Admin';
}

export function isContactHidden(role: Role): boolean {
  return role === 'Admin' || role === 'Operations Rep';
}

export function isFinancialHidden(role: Role): boolean {
  return role === 'Admin' || role === 'Operations Rep';
}

export function canOverrideDispatchLock(role: Role): boolean {
  return role === 'Owner' || role === 'Sales Manager';
}

export function canApproveSop(role: Role): boolean {
  return role === 'Owner';
}

export function canEditProducts(role: Role): boolean {
  return role === 'Owner' || role === 'Brand Head';
}

export function canCreateClientOrOrder(role: Role): boolean {
  return (
    role === 'Owner' ||
    role === 'Brand Head' ||
    role === 'Sales Manager' ||
    role === 'Sales Rep'
  );
}

export function maskClientName(role: Role, name: string): string {
  if (role === 'Admin') return '***MASKED***';
  return name;
}

export function maskContact(role: Role, value: string): string {
  if (role === 'Admin') return '***MASKED***';
  if (role === 'Operations Rep') return 'Hidden (Ops Policy)';
  return value;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function maskFinancial(role: Role, amount: number): string {
  if (role === 'Admin') return '***MASKED***';
  if (role === 'Operations Rep') return '— Restricted —';
  return formatINR(amount);
}
