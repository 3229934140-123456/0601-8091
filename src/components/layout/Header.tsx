import React, { useState } from 'react';
import {
  Bell,
  Search,
  User,
  LogOut,
  Settings,
  ChevronDown,
  Scan,
  Upload,
  FilePlus,
  Download,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store';
import { Dropdown, MenuProps, message } from 'antd';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, logout, sidebarCollapsed, getDashboardStats } = useAppStore();
  const [searchValue, setSearchValue] = useState('');
  const stats = getDashboardStats();

  const handleLogout = () => {
    logout();
    navigate('/login');
    message.success('已退出登录');
  };

  const handleScan = () => {
    message.info('已触发证书扫描任务');
  };

  const handleUpload = () => {
    navigate('/certificates/apply');
  };

  const handleExportReport = () => {
    message.info('报告生成中...');
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <User className="w-4 h-4" />,
      label: '个人信息',
    },
    {
      key: 'settings',
      icon: <Settings className="w-4 h-4" />,
      label: '系统设置',
      onClick: () => navigate('/settings/scan'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogOut className="w-4 h-4" />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  const quickActions: MenuProps['items'] = [
    {
      key: 'scan',
      icon: <Scan className="w-4 h-4" />,
      label: '立即扫描',
      onClick: handleScan,
    },
    {
      key: 'upload',
      icon: <Upload className="w-4 h-4" />,
      label: '上传证书',
      onClick: handleUpload,
    },
    {
      key: 'apply',
      icon: <FilePlus className="w-4 h-4" />,
      label: '申请证书',
      onClick: handleUpload,
    },
    {
      key: 'export',
      icon: <Download className="w-4 h-4" />,
      label: '导出报告',
      onClick: handleExportReport,
    },
  ];

  return (
    <header
      className={`fixed top-0 right-0 h-16 bg-white border-b border-neutral-200 z-30 transition-all duration-300 ${
        sidebarCollapsed ? 'left-20' : 'left-64'
      }`}
    >
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="搜索域名、服务器IP..."
              className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Dropdown menu={{ items: quickActions }} placement="bottomRight">
            <button className="btn-primary flex items-center gap-2 text-sm">
              <FilePlus className="w-4 h-4" />
              快速操作
              <ChevronDown className="w-4 h-4" />
            </button>
          </Dropdown>

          <button className="relative p-2 hover:bg-neutral-100 rounded-lg transition-colors">
            <Bell className="w-5 h-5 text-neutral-600" />
            {stats.pendingWorkOrders > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-danger-500 text-white text-xs rounded-full flex items-center justify-center">
                {stats.pendingWorkOrders}
              </span>
            )}
          </button>

          <div className="w-px h-8 bg-neutral-200" />

          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <div className="flex items-center gap-3 cursor-pointer hover:bg-neutral-50 px-3 py-1.5 rounded-lg transition-colors">
              <div className="w-8 h-8 rounded-full card-gradient flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="hidden md:block">
                <div className="text-sm font-medium text-neutral-700">
                  {currentUser?.realName || '管理员'}
                </div>
                <div className="text-xs text-neutral-400">
                  {currentUser?.role === 'super_admin'
                    ? '超级管理员'
                    : currentUser?.role === 'security_admin'
                    ? '安全管理员'
                    : '普通管理员'}
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-neutral-400 hidden md:block" />
            </div>
          </Dropdown>
        </div>
      </div>
    </header>
  );
};
