import React from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { NavTab, Role } from '../types/domain';
import { ALL_ROLES, ROLE_DESCRIPTIONS, canAccessTab } from '../utils/rbac';

interface TopNavProps {
  activeRole: Role;
  onRoleChange: (role: Role) => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  escalatedCount: number;
  pendingTaskCount: number;
  onOpenTasks: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Executive Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'products', label: 'Product Master', icon: <Package className="h-4 w-4" /> },
  { id: 'sop-studio', label: 'SOP Studio', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'clients', label: 'Clients & Intake', icon: <Users className="h-4 w-4" /> },
  { id: 'sales', label: 'Master Sales', icon: <Briefcase className="h-4 w-4" /> },
  { id: 'production', label: 'Manufacturing', icon: <ClipboardList className="h-4 w-4" /> },
  { id: 'admin-config', label: 'System Schema', icon: <Settings className="h-4 w-4" /> },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeRole,
  onRoleChange,
  activeTab,
  onTabChange,
  escalatedCount,
  pendingTaskCount,
  onOpenTasks,
}) => {
  return (
    <header className="navbar sticky top-0 z-30 bg-[#f6f6f6]/95 backdrop-blur-md shadow-[0_2px_12px_rgba(2,32,33,0.05)]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          <div className="flex items-baseline gap-3">
            <span className="heading text-2xl tracking-tight text-[#022021]">
              Atelier<span className="text-[#15586f]">OS</span>
            </span>
            <span className="hidden border-l border-[#15586f]/20 pl-3 text-xs font-medium text-[#15586f] sm:inline">
              Bespoke Couture &amp; B2B Operations
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Demo Role Switcher */}
            <div className="flex h-9 items-center gap-2 rounded-full border border-[#75b1bd] bg-[#f6f6f6] px-3.5">
              <span className="label text-[13px] text-[#15586f]">
                Demo Role
              </span>
              <select
                aria-label="Demo Role Switcher"
                value={activeRole}
                onChange={(e) => onRoleChange(e.target.value as Role)}
                className="h-8 border-none bg-transparent p-0 text-sm font-semibold text-[#022021] focus:outline-none focus:ring-0 cursor-pointer"
              >
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            {/* Active Role Policy Pill */}
            <div className="font-instruction hidden xl:flex h-8 items-center gap-1.5 rounded-full border border-[#75b1bd]/70 bg-[#75b1bd]/20 px-3.5 text-[13px] font-medium text-[#022021]">
              {activeRole === 'Admin' && (
                <ShieldAlert className="h-3.5 w-3.5 text-[#15586f]" />
              )}
              <span>{ROLE_DESCRIPTIONS[activeRole]}</span>
            </div>

            {/* Daily Tasks & Escalation Drawer Trigger */}
            <button
              type="button"
              onClick={onOpenTasks}
              className="btn btn-primary relative shadow-xs"
            >
              {escalatedCount > 0 ? (
                <Bell className="h-4 w-4 animate-pulse text-[#f6f6f6]" />
              ) : (
                <CheckSquare className="h-4 w-4 text-[#f6f6f6]" />
              )}
              <span className="text-[#f6f6f6]">Daily Tasks</span>
              <span className="tabular-nums rounded-full bg-[#f6f6f6]/20 px-2 py-0.5 text-xs font-semibold text-[#f6f6f6]">
                {pendingTaskCount}
              </span>
              {escalatedCount > 0 && (
                <span className="tabular-nums rounded-full bg-[#E81123] px-2 py-0.5 text-[13px] font-bold text-[#f6f6f6]">
                  {escalatedCount} ESCALATED
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Role-Filtered Navigation Tabs */}
        <nav className="flex items-center gap-2 overflow-x-auto border-t border-[#15586f]/15 py-2">
          {NAV_ITEMS.filter((item) => canAccessTab(activeRole, item.id)).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`tab-item font-display text-sm ${
                  isActive
                    ? 'active bg-[#15586f] !text-[#f6f6f6] [&_svg]:!text-[#f6f6f6] font-semibold'
                    : 'text-[#022021] [&_svg]:text-[#022021] hover:bg-[#75b1bd]/20'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
