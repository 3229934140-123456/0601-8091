import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Row,
  Col,
  Popconfirm,
  message,
  Modal,
  Form,
  Drawer,
  Tag,
  Avatar,
  Tabs,
  List,
  Descriptions,
  Progress,
} from 'antd';
import type { ColumnsType, TablePaginationConfig, TableProps } from 'antd/es/table';
import {
  Search,
  Plus,
  RefreshCw,
  Edit2,
  Key,
  UserCheck,
  UserX,
  Trash2,
  Users as UsersIcon,
  Shield,
  ShieldCheck,
  ShieldAlert,
  FilterX,
  Mail,
  Phone,
  Calendar,
  Clock,
  FileText,
  Globe,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/StatusBadge';
import type { User, UserRole, WorkOrder, RenewalTask, OperationLog } from '@/types';

const { Option } = Select;
const { TabPane } = Tabs;

const userSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(20, '用户名最多20个字符'),
  email: z.string().email('请输入有效的邮箱地址'),
  realName: z.string().min(2, '真实姓名至少2个字符'),
  phone: z.string().optional(),
  role: z.enum(['super_admin', 'security_admin', 'admin'], {
    required_error: '请选择角色',
  }),
  password: z.string().min(6, '密码至少6个字符').optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  if (data.password && !data.confirmPassword) return false;
  if (data.confirmPassword && data.password !== data.confirmPassword) return false;
  return true;
}, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
});

const passwordSchema = z.object({
  newPassword: z.string().min(6, '密码至少6个字符'),
  confirmPassword: z.string().min(6, '密码至少6个字符'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
});

type UserFormData = z.infer<typeof userSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

const roleConfig: Record<UserRole, { label: string; color: string; bgColor: string; Icon: typeof Shield }> = {
  super_admin: { label: '超级管理员', color: 'text-purple-700', bgColor: 'bg-purple-100', Icon: ShieldAlert },
  security_admin: { label: '安全管理员', color: 'text-blue-700', bgColor: 'bg-blue-100', Icon: ShieldCheck },
  admin: { label: '普通管理员', color: 'text-neutral-700', bgColor: 'bg-neutral-100', Icon: Shield },
};

const rolePermissions: Record<UserRole, string[]> = {
  super_admin: ['用户管理', '证书管理', '工单管理', '续期任务', '系统设置', '报告导出', '操作日志', '安全审计'],
  security_admin: ['证书管理', '工单管理', '续期任务', '报告导出', '操作日志', '安全审计'],
  admin: ['证书管理', '工单处理', '续期任务处理', '报告查看'],
};

const Users: React.FC = () => {
  const navigate = useNavigate();
  const {
    getUsers,
    addUser,
    updateUser,
    deleteUser,
    resetUserPassword,
    toggleUserStatus,
    getUserById,
    getUserWorkOrders,
    getUserRenewalTasks,
    getUserOperationLogs,
    users,
  } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total) => `共 ${total} 条记录`,
    pageSizeOptions: ['10', '20', '50', '100'],
  });

  const [filters, setFilters] = useState({
    search: '',
    role: '' as UserRole | '',
    isActive: '' as boolean | '',
  });

  const [sorting, setSorting] = useState({
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const {
    register: userRegister,
    handleSubmit: handleUserSubmit,
    formState: { errors: userErrors },
    reset: resetUserForm,
    setValue: setUserValue,
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
  });

  const {
    register: passwordRegister,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    reset: resetPasswordForm,
    watch: watchPassword,
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
  });

  const newPassword = watchPassword('newPassword', '');

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (newPassword.length >= 6) score++;
    if (newPassword.length >= 10) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;
    return score;
  }, [newPassword]);

  const passwordStrengthConfig = [
    { label: '弱', color: '#F53F3F' },
    { label: '较弱', color: '#FF7D00' },
    { label: '中等', color: '#FFBB1A' },
    { label: '较强', color: '#165DFF' },
    { label: '强', color: '#00B42A' },
  ];

  const fetchData = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      const result = getUsers({
        page: pagination.current || 1,
        pageSize: pagination.pageSize || 10,
        sortBy: sorting.sortBy,
        sortOrder: sorting.sortOrder,
        search: filters.search || undefined,
        role: filters.role || undefined,
        isActive: filters.isActive !== '' ? filters.isActive : undefined,
      });
      setPagination((prev) => ({ ...prev, total: result.total }));
      setLoading(false);
    }, 300);
  }, [pagination.current, pagination.pageSize, sorting, filters, getUsers]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tableData = useMemo(() => {
    const result = getUsers({
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
      search: filters.search || undefined,
      role: filters.role || undefined,
      isActive: filters.isActive !== '' ? filters.isActive : undefined,
    });
    return result.data;
  }, [filters, pagination.current, pagination.pageSize, sorting, getUsers]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.isActive).length,
      superAdmin: users.filter((u) => u.role === 'super_admin').length,
      securityAdmin: users.filter((u) => u.role === 'security_admin').length,
      normalAdmin: users.filter((u) => u.role === 'admin').length,
    };
  }, [users]);

  const statCards = [
    { title: '总用户数', value: stats.total, icon: UsersIcon, gradient: 'card-gradient', delay: 'animate-stagger-1' },
    { title: '活跃用户', value: stats.active, icon: UserCheck, gradient: 'card-gradient-success', delay: 'animate-stagger-2' },
    { title: '超级管理员', value: stats.superAdmin, icon: ShieldAlert, gradient: 'bg-gradient-to-br from-purple-500 to-purple-700', delay: 'animate-stagger-3' },
    { title: '安全管理员', value: stats.securityAdmin, icon: ShieldCheck, gradient: 'card-gradient', delay: 'animate-stagger-4' },
    { title: '普通管理员', value: stats.normalAdmin, icon: Shield, gradient: 'bg-gradient-to-br from-neutral-500 to-neutral-700', delay: 'animate-stagger-1' },
  ];

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
    fetchData();
  };

  const handleReset = () => {
    setFilters({ search: '', role: '', isActive: '' });
    setPagination((prev) => ({ ...prev, current: 1 }));
    setTimeout(fetchData, 0);
    message.success('筛选条件已清空');
  };

  const handleTableChange: TableProps<User>['onChange'] = (pag, _filters, sorter) => {
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    if (singleSorter?.field && singleSorter?.order) {
      setSorting({
        sortBy: String(singleSorter.field),
        sortOrder: singleSorter.order === 'ascend' ? 'asc' : 'desc',
      });
    }
    setPagination(pag);
  };

  const handleAdd = () => {
    setEditingUser(null);
    resetUserForm();
    setModalVisible(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    resetUserForm({
      username: user.username,
      email: user.email,
      realName: user.realName,
      phone: user.phone,
      role: user.role,
      password: '',
      confirmPassword: '',
    });
    setModalVisible(true);
  };

  const handleModalSubmit = handleUserSubmit(async (data) => {
    setModalLoading(true);
    try {
      if (editingUser) {
        const updateData: Partial<User> = {
          username: data.username,
          email: data.email,
          realName: data.realName,
          phone: data.phone,
          role: data.role,
        };
        updateUser(editingUser.id, updateData);
        message.success('用户信息已更新');
      } else {
        addUser({
          username: data.username,
          email: data.email,
          realName: data.realName,
          phone: data.phone || '',
          role: data.role,
          isActive: true,
        });
        message.success('用户创建成功');
      }
      setModalVisible(false);
      fetchData();
    } catch {
      message.error('操作失败，请重试');
    } finally {
      setModalLoading(false);
    }
  });

  const handleResetPassword = (userId: string) => {
    setResetUserId(userId);
    resetPasswordForm();
    setResetModalVisible(true);
  };

  const handleResetPasswordSubmit = handlePasswordSubmit(async (data) => {
    if (!resetUserId) return;
    setResetLoading(true);
    try {
      const success = resetUserPassword(resetUserId, data.newPassword);
      if (success) {
        message.success('密码重置成功');
        setResetModalVisible(false);
      } else {
        message.error('密码重置失败');
      }
    } catch {
      message.error('操作失败，请重试');
    } finally {
      setResetLoading(false);
    }
  });

  const handleToggleStatus = (userId: string) => {
    toggleUserStatus(userId);
    message.success('用户状态已更新');
    fetchData();
  };

  const handleDelete = (userId: string, username: string) => {
    deleteUser(userId);
    message.success(`用户 ${username} 已删除`);
    fetchData();
  };

  const handleViewDetail = (user: User) => {
    setDetailUser(user);
    setDrawerVisible(true);
  };

  const getUserWorkOrdersData = (userId: string): WorkOrder[] => {
    return getUserWorkOrders(userId).slice(0, 5);
  };

  const getUserRenewalTasksData = (userId: string): RenewalTask[] => {
    return getUserRenewalTasks(userId).slice(0, 5);
  };

  const getUserLogsData = (userId: string): OperationLog[] => {
    return getUserOperationLogs(userId, 10);
  };

  const columns: ColumnsType<User> = [
    {
      title: '头像',
      dataIndex: 'avatar',
      key: 'avatar',
      width: 80,
      align: 'center',
      render: (_: unknown, record) => (
        <Avatar
          size={40}
          style={{ backgroundColor: `hsl(${(record.username.charCodeAt(0) * 5) % 360}, 70%, 50%)` }}
          className="cursor-pointer hover:scale-110 transition-transform"
          onClick={() => handleViewDetail(record)}
        >
          {record.realName.charAt(0)}
        </Avatar>
      ),
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 140,
      sorter: true,
      sortOrder: sorting.sortBy === 'username' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (text: string, record) => (
        <div
          className="font-medium text-neutral-800 cursor-pointer hover:text-primary-600"
          onClick={() => handleViewDetail(record)}
        >
          {text}
        </div>
      ),
    },
    {
      title: '真实姓名',
      dataIndex: 'realName',
      key: 'realName',
      width: 120,
      sorter: true,
      sortOrder: sorting.sortBy === 'realName' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (text: string) => <span className="text-neutral-700">{text}</span>,
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
      ellipsis: true,
      render: (text: string) => (
        <span className="text-sm text-neutral-600 flex items-center gap-1" title={text}>
          <Mail className="w-3.5 h-3.5 text-neutral-400" />
          {text}
        </span>
      ),
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (text: string) => (
        <span className="text-sm text-neutral-600 flex items-center gap-1">
          <Phone className="w-3.5 h-3.5 text-neutral-400" />
          {text || '-'}
        </span>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 130,
      sorter: true,
      sortOrder: sorting.sortBy === 'role' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (role: UserRole) => {
        const config = roleConfig[role];
        const Icon = config.Icon;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.bgColor} ${config.color}`}>
            <Icon className="w-3.5 h-3.5" />
            {config.label}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      align: 'center',
      sorter: true,
      sortOrder: sorting.sortBy === 'isActive' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'success' : 'default'} className="m-0">
          {isActive ? '正常' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      sorter: true,
      sortOrder: sorting.sortBy === 'createdAt' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (date: Date) => (
        <span className="text-sm text-neutral-600 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
          {dayjs(date).format('YYYY-MM-DD')}
        </span>
      ),
    },
    {
      title: '最后登录',
      dataIndex: 'lastLogin',
      key: 'lastLogin',
      width: 160,
      sorter: true,
      sortOrder: sorting.sortBy === 'lastLogin' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (date?: Date) => (
        <span className="text-sm text-neutral-600 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-neutral-400" />
          {date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '未登录'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<Eye className="w-4 h-4" />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          <Button
            type="text"
            size="small"
            icon={<Edit2 className="w-4 h-4" />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="text"
            size="small"
            icon={<Key className="w-4 h-4" />}
            onClick={() => handleResetPassword(record.id)}
          >
            重置
          </Button>
          <Button
            type="text"
            size="small"
            danger={record.isActive}
            icon={record.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
            onClick={() => handleToggleStatus(record.id)}
          >
            {record.isActive ? '禁用' : '启用'}
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除用户 ${record.username} 吗？此操作不可恢复。`}
            onConfirm={() => handleDelete(record.id, record.username)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<Trash2 className="w-4 h-4" />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const renderDetailDrawer = () => {
    if (!detailUser) return null;

    const workOrders = getUserWorkOrdersData(detailUser.id);
    const renewalTasks = getUserRenewalTasksData(detailUser.id);
    const logs = getUserLogsData(detailUser.id);
    const roleConfigItem = roleConfig[detailUser.role];
    const RoleIcon = roleConfigItem.Icon;

    return (
      <Drawer
        title={
          <div className="flex items-center gap-3">
            <Avatar
              size={48}
              style={{ backgroundColor: `hsl(${(detailUser.username.charCodeAt(0) * 5) % 360}, 70%, 50%)` }}
            >
              {detailUser.realName.charAt(0)}
            </Avatar>
            <div>
              <h3 className="text-lg font-semibold text-neutral-800 m-0">{detailUser.realName}</h3>
              <p className="text-sm text-neutral-500 m-0">@{detailUser.username}</p>
            </div>
          </div>
        }
        placement="right"
        width={520}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        <Tabs defaultActiveKey="basic" className="mt-4">
          <TabPane tab="基本信息" key="basic">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="用户ID">{detailUser.id}</Descriptions.Item>
              <Descriptions.Item label="真实姓名">{detailUser.realName}</Descriptions.Item>
              <Descriptions.Item label="用户名">{detailUser.username}</Descriptions.Item>
              <Descriptions.Item label="邮箱">{detailUser.email}</Descriptions.Item>
              <Descriptions.Item label="电话">{detailUser.phone || '-'}</Descriptions.Item>
              <Descriptions.Item label="角色">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${roleConfigItem.bgColor} ${roleConfigItem.color}`}>
                  <RoleIcon className="w-3.5 h-3.5" />
                  {roleConfigItem.label}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={detailUser.isActive ? 'success' : 'default'}>
                  {detailUser.isActive ? '正常' : '禁用'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(detailUser.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="最后登录">
                {detailUser.lastLogin ? dayjs(detailUser.lastLogin).format('YYYY-MM-DD HH:mm:ss') : '未登录'}
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {dayjs(detailUser.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            </Descriptions>

            <div className="mt-6">
              <h4 className="text-sm font-semibold text-neutral-700 mb-3">角色权限</h4>
              <div className="flex flex-wrap gap-2">
                {rolePermissions[detailUser.role].map((perm) => (
                  <Tag key={perm} color="blue" className="m-0">
                    {perm}
                  </Tag>
                ))}
              </div>
            </div>
          </TabPane>

          <TabPane tab="最近活动" key="activity">
            <List
              dataSource={logs}
              renderItem={(log) => (
                <List.Item className="px-0">
                  <List.Item.Meta
                    avatar={
                      <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center">
                        <FileText className="w-4 h-4 text-neutral-500" />
                      </div>
                    }
                    title={
                      <span className="text-sm font-medium text-neutral-800">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    }
                    description={
                      <div>
                        <p className="text-xs text-neutral-500">{log.details?.description}</p>
                        <p className="text-xs text-neutral-400 mt-1">
                          {dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                        </p>
                      </div>
                    }
                  />
                </List.Item>
              )}
              locale={{ emptyText: '暂无活动记录' }}
            />
          </TabPane>

          <TabPane tab="分配工单" key="workorders">
            <List
              dataSource={workOrders}
              renderItem={(order) => (
                <List.Item
                  className="px-0 cursor-pointer hover:bg-neutral-50 rounded-lg px-2 -mx-2"
                  onClick={() => {
                    navigate(`/workorders/${order.id}`);
                    setDrawerVisible(false);
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        order.riskLevel === 'high' ? 'bg-danger-50' :
                        order.riskLevel === 'medium' ? 'bg-warning-50' : 'bg-primary-50'
                      }`}>
                        <AlertCircle className={`w-5 h-5 ${
                          order.riskLevel === 'high' ? 'text-danger-600' :
                          order.riskLevel === 'medium' ? 'text-warning-600' : 'text-primary-600'
                        }`} />
                      </div>
                    }
                    title={
                      <span className="text-sm font-medium text-neutral-800">{order.title}</span>
                    }
                    description={
                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.status} size="sm" />
                        <span className="text-xs text-neutral-400">
                          {dayjs(order.createdAt).format('YYYY-MM-DD')}
                        </span>
                      </div>
                    }
                  />
                </List.Item>
              )}
              locale={{ emptyText: '暂无分配工单' }}
            />
          </TabPane>

          <TabPane tab="续期任务" key="renewal">
            <List
              dataSource={renewalTasks}
              renderItem={(task) => (
                <List.Item
                  className="px-0 cursor-pointer hover:bg-neutral-50 rounded-lg px-2 -mx-2"
                  onClick={() => {
                    navigate(`/renewal/${task.id}`);
                    setDrawerVisible(false);
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                        <Globe className="w-5 h-5 text-primary-600" />
                      </div>
                    }
                    title={
                      <span className="text-sm font-medium text-neutral-800">
                        {task.certificate?.domain || '证书续期'}
                      </span>
                    }
                    description={
                      <div className="flex items-center gap-2">
                        <StatusBadge status={task.status} size="sm" type="renewal" />
                        <span className="text-xs text-neutral-400">
                          截止: {dayjs(task.dueDate).format('YYYY-MM-DD')}
                        </span>
                      </div>
                    }
                  />
                </List.Item>
              )}
              locale={{ emptyText: '暂无续期任务' }}
            />
          </TabPane>
        </Tabs>
      </Drawer>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">用户管理</h1>
          <p className="text-sm text-neutral-500 mt-1">系统用户与权限管理</p>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<Plus className="w-4 h-4" />}
          onClick={handleAdd}
        >
          添加用户
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`stat-card animate-slide-up ${card.delay}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-neutral-500 font-medium">{card.title}</p>
                  <span className="text-2xl font-bold text-neutral-800 font-mono mt-2 block animate-number-scroll">
                    {card.value}
                  </span>
                </div>
                <div className={`w-10 h-10 rounded-xl ${card.gradient} flex items-center justify-center`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-5">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8} lg={6}>
            <Input
              placeholder="搜索用户名/邮箱/姓名"
              prefix={<Search className="w-4 h-4 text-neutral-400" />}
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="角色筛选"
              value={filters.role || undefined}
              onChange={(value) => setFilters({ ...filters, role: value || '' })}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="super_admin">超级管理员</Option>
              <Option value="security_admin">安全管理员</Option>
              <Option value="admin">普通管理员</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="状态筛选"
              value={filters.isActive !== '' ? String(filters.isActive) : undefined}
              onChange={(value) => setFilters({ ...filters, isActive: value ? value === 'true' : '' })}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="true">正常</Option>
              <Option value="false">禁用</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={12} lg={12}>
            <Space>
              <Button
                type="primary"
                icon={<Search className="w-4 h-4" />}
                onClick={handleSearch}
              >
                搜索
              </Button>
              <Button
                icon={<FilterX className="w-4 h-4" />}
                onClick={handleReset}
              >
                清空筛选
              </Button>
              <Button
                icon={<RefreshCw className="w-4 h-4" />}
                onClick={fetchData}
              >
                刷新
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200">
        <Table
          columns={columns}
          dataSource={tableData}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          onChange={handleTableChange}
          scroll={{ x: 1400 }}
          className="border-0"
        />
      </div>

      <Modal
        title={editingUser ? '编辑用户' : '添加用户'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        maskClosable={false}
      >
        <Form layout="vertical" onFinish={handleModalSubmit} className="mt-4">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="用户名"
                validateStatus={userErrors.username ? 'error' : ''}
                help={userErrors.username?.message}
                required
              >
                <Input
                  {...userRegister('username')}
                  placeholder="请输入用户名"
                  disabled={!!editingUser}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="邮箱"
                validateStatus={userErrors.email ? 'error' : ''}
                help={userErrors.email?.message}
                required
              >
                <Input
                  {...userRegister('email')}
                  placeholder="请输入邮箱"
                  type="email"
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="真实姓名"
                validateStatus={userErrors.realName ? 'error' : ''}
                help={userErrors.realName?.message}
                required
              >
                <Input
                  {...userRegister('realName')}
                  placeholder="请输入真实姓名"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label="电话"
                validateStatus={userErrors.phone ? 'error' : ''}
                help={userErrors.phone?.message}
              >
                <Input
                  {...userRegister('phone')}
                  placeholder="请输入电话号码"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="角色"
            validateStatus={userErrors.role ? 'error' : ''}
            help={userErrors.role?.message}
            required
          >
            <Select
              {...userRegister('role')}
              placeholder="请选择角色"
              onChange={(value) => setUserValue('role', value)}
              style={{ width: '100%' }}
            >
              <Option value="super_admin">超级管理员</Option>
              <Option value="security_admin">安全管理员</Option>
              <Option value="admin">普通管理员</Option>
            </Select>
          </Form.Item>
          {!editingUser && (
            <>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="密码"
                    validateStatus={userErrors.password ? 'error' : ''}
                    help={userErrors.password?.message}
                    required
                  >
                    <Input.Password
                      {...userRegister('password')}
                      placeholder="请输入密码"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label="确认密码"
                    validateStatus={userErrors.confirmPassword ? 'error' : ''}
                    help={userErrors.confirmPassword?.message}
                    required
                  >
                    <Input.Password
                      {...userRegister('confirmPassword')}
                      placeholder="请再次输入密码"
                    />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button onClick={() => setModalVisible(false)}>取消</Button>
            <Button type="primary" htmlType="submit" loading={modalLoading}>
              {editingUser ? '保存' : '创建'}
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="重置密码"
        open={resetModalVisible}
        onCancel={() => setResetModalVisible(false)}
        footer={null}
      >
        <Form layout="vertical" onFinish={handleResetPasswordSubmit} className="mt-4">
          <Form.Item
            label="新密码"
            validateStatus={passwordErrors.newPassword ? 'error' : ''}
            help={passwordErrors.newPassword?.message}
            required
          >
            <Input.Password
              {...passwordRegister('newPassword')}
              placeholder="请输入新密码"
            />
          </Form.Item>
          {newPassword && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-neutral-500">密码强度:</span>
                <span
                  className="text-xs font-medium"
                  style={{ color: passwordStrengthConfig[Math.max(0, passwordStrength - 1)]?.color }}
                >
                  {passwordStrengthConfig[Math.max(0, passwordStrength - 1)]?.label || '请输入密码'}
                </span>
              </div>
              <Progress
                percent={passwordStrength * 20}
                showInfo={false}
                strokeColor={passwordStrengthConfig[Math.max(0, passwordStrength - 1)]?.color}
                size="small"
              />
            </div>
          )}
          <Form.Item
            label="确认新密码"
            validateStatus={passwordErrors.confirmPassword ? 'error' : ''}
            help={passwordErrors.confirmPassword?.message}
            required
          >
            <Input.Password
              {...passwordRegister('confirmPassword')}
              placeholder="请再次输入新密码"
            />
          </Form.Item>
          <div className="flex justify-end gap-3 pt-4">
            <Button onClick={() => setResetModalVisible(false)}>取消</Button>
            <Button type="primary" htmlType="submit" loading={resetLoading}>
              重置密码
            </Button>
          </div>
        </Form>
      </Modal>

      {renderDetailDrawer()}
    </div>
  );
};

export default Users;
