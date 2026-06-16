import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Shield,
  FileCheck,
  RefreshCw,
  BarChart3,
  Settings,
  Users,
  History,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useAppStore } from '../../store';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: '仪表盘' },
  { path: '/certificates', icon: Shield, label: '证书管理' },
  { path: '/workorders', icon: FileCheck, label: '工单中心' },
  { path: '/renewal', icon: RefreshCw, label: '续期任务' },
  { path: '/reports', icon: BarChart3, label: '统计报表' },
  { path: '/logs', icon: History, label: '操作日志' },
  { path: '/users', icon: Users, label: '用户管理' },
  { path: '/settings/scan', icon: Settings, label: '系统配置' },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const { sidebarCollapsed, setSidebarCollapsed, getDashboardStats } = useAppStore();
  const stats = getDashboardStats();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-white border-r border-neutral-200 transition-all duration-300 z-40 ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="h-16 border-b border-neutral-100 flex items-center px-4 justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl card-gradient flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div className="animate-fade-in">
              <h1 className="font-bold text-neutral-800 text-sm">SSL证书管理</h1>
              <p className="text-xs text-neutral-400">Certificate Manager</p>
            </div>
          )}
        </div>
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-neutral-500" />
          )}
        </button>
      </div>

      <nav className="p-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-item ${active ? 'sidebar-item-active' : ''}`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="text-sm font-medium">{item.label}</span>}
              {!sidebarCollapsed && item.path === '/workorders' && stats.pendingWorkOrders > 0 && (
                <span className="ml-auto bg-danger-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {stats.pendingWorkOrders}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!sidebarCollapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-100">
          <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-4">
            <div className="text-xs text-primary-600 font-medium mb-1">系统运行状态</div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
              <span className="text-sm text-neutral-600">正常运行</span>
            </div>
            <div className="mt-2 text-xs text-neutral-500">
              上次扫描: 2分钟前
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
