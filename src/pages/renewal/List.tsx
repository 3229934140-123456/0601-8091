import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Table,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Row,
  Col,
  message,
  Dropdown,
  Tag,
  Tabs,
  Modal,
  Badge,
} from 'antd';
import type { ColumnsType, TablePaginationConfig, TableProps } from 'antd/es/table';
import {
  Search,
  RefreshCw,
  Eye,
  Play,
  UserPlus,
  CheckCircle,
  Users,
  FilterX,
  ChevronDown,
  Globe,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  TrendingUp,
  BellRing,
} from 'lucide-react';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/StatusBadge';
import type { RenewalTask, RenewalTaskStatus } from '@/types';

const { RangePicker } = DatePicker;
const { Option } = Select;
const { TabPane } = Tabs;

const RenewalTaskList: React.FC = () => {
  const navigate = useNavigate();
  const { getRenewalTasks, users, renewalTasks, updateRenewalTask } = useAppStore();

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [loading, setLoading] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedTaskForAssign, setSelectedTaskForAssign] = useState<string | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');

  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total) => `共 ${total} 条记录`,
    pageSizeOptions: ['10', '20', '50', '100'],
  });

  const [activeTab, setActiveTab] = useState<string>('all');

  const [filters, setFilters] = useState({
    domain: '',
    assigneeId: '' as string,
    escalationLevel: '' as number | '',
    dueDateFrom: null as Date | null,
    dueDateTo: null as Date | null,
  });

  const [sorting, setSorting] = useState({
    sortBy: 'dueDate',
    sortOrder: 'asc' as 'asc' | 'desc',
  });

  const stats = useMemo(() => {
    const all = renewalTasks.length;
    const pending = renewalTasks.filter((t) => t.status === 'pending').length;
    const processing = renewalTasks.filter((t) => t.status === 'processing').length;
    const completed = renewalTasks.filter((t) => t.status === 'completed').length;
    const failed = renewalTasks.filter((t) => t.status === 'failed').length;
    const escalated = renewalTasks.filter((t) => t.escalated || t.escalationLevel > 0).length;
    return { all, pending, processing, completed, failed, escalated };
  }, [renewalTasks]);

  const fetchData = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      const statusFilter = activeTab === 'all' ? undefined : activeTab;
      const result = getRenewalTasks({
        page: pagination.current || 1,
        pageSize: pagination.pageSize || 10,
        sortBy: sorting.sortBy,
        sortOrder: sorting.sortOrder,
        status: statusFilter as RenewalTaskStatus | undefined,
        domain: filters.domain || undefined,
        assigneeId: filters.assigneeId || undefined,
        escalationLevel: filters.escalationLevel !== '' ? filters.escalationLevel : undefined,
        dueDateFrom: filters.dueDateFrom || undefined,
        dueDateTo: filters.dueDateTo || undefined,
      });
      setPagination((prev) => ({ ...prev, total: result.total }));
      setLoading(false);
    }, 300);
  }, [pagination.current, pagination.pageSize, sorting, filters, activeTab, getRenewalTasks]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tableData = useMemo(() => {
    const statusFilter = activeTab === 'all' ? undefined : activeTab;
    const result = getRenewalTasks({
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
      status: statusFilter as RenewalTaskStatus | undefined,
      domain: filters.domain || undefined,
      assigneeId: filters.assigneeId || undefined,
      escalationLevel: filters.escalationLevel !== '' ? filters.escalationLevel : undefined,
      dueDateFrom: filters.dueDateFrom || undefined,
      dueDateTo: filters.dueDateTo || undefined,
    });
    return result.data;
  }, [filters, pagination.current, pagination.pageSize, sorting, activeTab, getRenewalTasks]);

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
    fetchData();
  };

  const handleReset = () => {
    setFilters({
      domain: '',
      assigneeId: '',
      escalationLevel: '',
      dueDateFrom: null,
      dueDateTo: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
    setTimeout(fetchData, 0);
    message.success('筛选条件已清空');
  };

  const handleTableChange: TableProps<RenewalTask>['onChange'] = (
    pag,
    _filters,
    sorter
  ) => {
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter;
    if (singleSorter?.field && singleSorter?.order) {
      setSorting({
        sortBy: String(singleSorter.field),
        sortOrder: singleSorter.order === 'ascend' ? 'asc' : 'desc',
      });
    }
    setPagination(pag);
  };

  const handleView = (id: string) => {
    navigate(`/renewal/${id}`);
  };

  const handleProcessNow = (task: RenewalTask) => {
    updateRenewalTask(task.id, { status: 'processing' });
    message.success(`已开始处理 ${task.certificate?.domain} 的续期任务`);
    fetchData();
  };

  const handleAssignClick = (taskId: string) => {
    setSelectedTaskForAssign(taskId);
    setSelectedAssignee('');
    setAssignModalVisible(true);
  };

  const handleAssignConfirm = () => {
    if (!selectedAssignee) {
      message.warning('请选择处理人');
      return;
    }
    if (selectedRowKeys.length > 0) {
      selectedRowKeys.forEach((key) => {
        updateRenewalTask(String(key), { assigneeId: selectedAssignee });
      });
      message.success(`已分配 ${selectedRowKeys.length} 个续期任务`);
      setSelectedRowKeys([]);
    } else if (selectedTaskForAssign) {
      updateRenewalTask(selectedTaskForAssign, { assigneeId: selectedAssignee });
      message.success('续期任务已分配');
    }
    setAssignModalVisible(false);
    setSelectedTaskForAssign(null);
    fetchData();
  };

  const handleMarkCompleted = (task: RenewalTask) => {
    updateRenewalTask(task.id, { status: 'completed' });
    message.success(`续期任务 ${task.certificate?.domain} 已标记为完成`);
    fetchData();
  };

  const handleBatchAssign = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要分配的任务');
      return;
    }
    setSelectedAssignee('');
    setAssignModalVisible(true);
  };

  const getDaysRemaining = (date: Date): number => {
    return Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  };

  const getDaysRemainingColor = (days: number): string => {
    if (days <= 7) return 'text-danger-600';
    if (days <= 30) return 'text-warning-600';
    return 'text-success-600';
  };

  const getRowClassName = (record: RenewalTask): string => {
    const days = getDaysRemaining(record.dueDate);
    if (days <= 7 && record.status !== 'completed') {
      return 'bg-danger-50 hover:bg-danger-100';
    }
    return '';
  };

  const getEscalationBadgeColor = (level: number): string => {
    const colors: Record<number, string> = {
      0: 'bg-neutral-100 text-neutral-600',
      1: 'bg-warning-50 text-warning-600',
      2: 'bg-warning-100 text-warning-700',
      3: 'bg-danger-50 text-danger-600',
    };
    return colors[level] || colors[0];
  };

  const statCards = [
    { title: '待续期', value: stats.pending, icon: Clock, color: 'card-gradient-warning', key: 'pending' },
    { title: '续期中', value: stats.processing, icon: Loader2, color: 'card-gradient', key: 'processing' },
    { title: '已完成', value: stats.completed, icon: CheckCircle2, color: 'card-gradient-success', key: 'completed' },
    { title: '失败', value: stats.failed, icon: XCircle, color: 'card-gradient-danger', key: 'failed' },
    { title: '已升级', value: stats.escalated, icon: AlertTriangle, color: 'card-gradient', key: 'escalated' },
  ];

  const columns: ColumnsType<RenewalTask> = [
    {
      title: '证书域名',
      dataIndex: ['certificate', 'domain'],
      key: 'domain',
      width: 220,
      fixed: 'left',
      render: (text: string, record) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4 text-primary-600" />
          </div>
          <div className="min-w-0">
            <p
              className="font-medium text-neutral-800 truncate cursor-pointer hover:text-primary-600"
              onClick={() => handleView(record.id)}
            >
              {text || '-'}
            </p>
            <p className="text-xs text-neutral-400 truncate">
              {record.certificate?.issuer?.split(',')[0]?.replace('CN=', '')}
            </p>
          </div>
        </div>
      ),
    },
    {
      title: '到期日期',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 160,
      render: (date: Date) => (
        <div className="text-sm">
          <div className="flex items-center gap-1 text-neutral-600">
            <Calendar className="w-3.5 h-3.5" />
            <span>{dayjs(date).format('YYYY-MM-DD')}</span>
          </div>
        </div>
      ),
      sorter: true,
      sortOrder: sorting.sortBy === 'dueDate' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
    },
    {
      title: '剩余天数',
      key: 'daysRemaining',
      width: 120,
      align: 'center',
      render: (_, record) => {
        const days = getDaysRemaining(record.dueDate);
        return (
          <span className={`font-mono font-semibold text-sm ${getDaysRemainingColor(days)}`}>
            {days > 0 ? `${days} 天` : '已过期'}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      align: 'center',
      render: (status: RenewalTaskStatus) => <StatusBadge status={status} type="renewal" />,
    },
    {
      title: '处理人',
      dataIndex: ['assignee', 'realName'],
      key: 'assignee',
      width: 120,
      align: 'center',
      render: (text: string, record) => (
        <div className="flex items-center justify-center gap-1">
          <Users className="w-3.5 h-3.5 text-neutral-400" />
          <span className="text-sm text-neutral-700">{text || record.assignee?.realName || '-'}</span>
        </div>
      ),
    },
    {
      title: '升级级别',
      dataIndex: 'escalationLevel',
      key: 'escalationLevel',
      width: 120,
      align: 'center',
      render: (level: number, record) => (
        <div className="flex items-center justify-center gap-1">
          {record.escalated && <BellRing className="w-3.5 h-3.5 text-danger-500" />}
          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${getEscalationBadgeColor(level)}`}>
            L{level}
          </span>
        </div>
      ),
    },
    {
      title: '通知时间',
      dataIndex: 'notifiedAt',
      key: 'notifiedAt',
      width: 160,
      render: (date: Date) => (
        <div className="text-sm text-neutral-600">
          {dayjs(date).format('YYYY-MM-DD HH:mm')}
        </div>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: Date) => (
        <div className="text-sm text-neutral-600">
          {dayjs(date).format('YYYY-MM-DD HH:mm')}
        </div>
      ),
      sorter: true,
    },
    {
      title: '操作',
      key: 'actions',
      width: 280,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<Eye className="w-4 h-4" />}
            onClick={() => handleView(record.id)}
          >
            详情
          </Button>
          {record.status === 'pending' && (
            <Button
              type="text"
              size="small"
              icon={<Play className="w-4 h-4" />}
              onClick={() => handleProcessNow(record)}
            >
              处理
            </Button>
          )}
          <Button
            type="text"
            size="small"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => handleAssignClick(record.id)}
          >
            分配
          </Button>
          {record.status !== 'completed' && (
            <Button
              type="text"
              size="small"
              icon={<CheckCircle className="w-4 h-4" />}
              onClick={() => handleMarkCompleted(record)}
            >
              完成
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
  };

  const batchMenuItems = [
    {
      key: 'assign',
      icon: <UserPlus className="w-4 h-4" />,
      label: '批量分配',
      onClick: handleBatchAssign,
    },
  ];

  return (
    <div className="page-container">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">续期任务</h1>
            <p className="text-sm text-neutral-500 mt-1">证书自动续期任务管理</p>
          </div>
          <div className="text-sm text-neutral-500">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              最后更新: {dayjs().format('YYYY-MM-DD HH:mm')}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`stat-card animate-slide-up animate-stagger-${index + 1} cursor-pointer transition-all duration-200 hover:scale-105 ${
                activeTab === card.key ? 'ring-2 ring-primary-500' : ''
              }`}
              onClick={() => {
                if (card.key !== 'escalated') {
                  setActiveTab(card.key);
                  setPagination((prev) => ({ ...prev, current: 1 }));
                }
              }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-neutral-500 font-medium">{card.title}</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold text-neutral-800 font-mono animate-number-scroll">
                      {card.value}
                    </span>
                  </div>
                </div>
                <div className={`w-10 h-10 rounded-lg ${card.color} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 text-white ${card.key === 'processing' ? 'animate-spin' : ''}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200">
        <div className="border-b border-neutral-100">
          <Tabs
            activeKey={activeTab}
            onChange={(key) => {
              setActiveTab(key);
              setPagination((prev) => ({ ...prev, current: 1 }));
            }}
            className="px-5 pt-4"
            items={[
              { key: 'all', label: `全部 ${Badge({ count: stats.all, size: 'small' })}` },
              { key: 'pending', label: `待续期 ${Badge({ count: stats.pending, size: 'small' })}` },
              { key: 'processing', label: `续期中 ${Badge({ count: stats.processing, size: 'small' })}` },
              { key: 'completed', label: `已完成 ${Badge({ count: stats.completed, size: 'small' })}` },
              { key: 'failed', label: `失败 ${Badge({ count: stats.failed, size: 'small' })}` },
            ]}
          />
        </div>

        <div className="p-5 border-b border-neutral-100">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={12} md={8} lg={6}>
              <Input
                placeholder="搜索证书域名"
                prefix={<Search className="w-4 h-4 text-neutral-400" />}
                value={filters.domain}
                onChange={(e) => setFilters({ ...filters, domain: e.target.value })}
                onPressEnter={handleSearch}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Select
                placeholder="选择处理人"
                value={filters.assigneeId || undefined}
                onChange={(value) => setFilters({ ...filters, assigneeId: value })}
                allowClear
                style={{ width: '100%' }}
                showSearch
                optionFilterProp="label"
              >
                {users.map((user) => (
                  <Option key={user.id} value={user.id} label={user.realName}>
                    <div className="flex items-center justify-between">
                      <span>{user.realName}</span>
                      <span className="text-xs text-neutral-400">{user.email}</span>
                    </div>
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Select
                placeholder="升级级别"
                value={filters.escalationLevel !== '' ? filters.escalationLevel : undefined}
                onChange={(value) => setFilters({ ...filters, escalationLevel: value })}
                allowClear
                style={{ width: '100%' }}
              >
                <Option value={0}>L0 - 未升级</Option>
                <Option value={1}>L1 - 一级升级</Option>
                <Option value={2}>L2 - 二级升级</Option>
                <Option value={3}>L3 - 三级升级</Option>
              </Select>
            </Col>
            <Col xs={24} sm={12} md={12} lg={8}>
              <RangePicker
                placeholder={['到期日期从', '到期日期至']}
                value={
                  filters.dueDateFrom && filters.dueDateTo
                    ? [dayjs(filters.dueDateFrom), dayjs(filters.dueDateTo)]
                    : null
                }
                onChange={(dates) => {
                  setFilters({
                    ...filters,
                    dueDateFrom: dates ? dates[0]?.toDate() || null : null,
                    dueDateTo: dates ? dates[1]?.toDate() || null : null,
                  });
                }}
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={24} sm={12} md={12} lg={16}>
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

        <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-neutral-500">
              已选择 <span className="font-semibold text-primary-600">{selectedRowKeys.length}</span> 项
            </span>
            {selectedRowKeys.length > 0 && (
              <Dropdown menu={{ items: batchMenuItems }}>
                <Button>
                  <Space>
                    批量操作
                    <ChevronDown className="w-4 h-4" />
                  </Space>
                </Button>
              </Dropdown>
            )}
          </div>
        </div>

        <Table
          rowSelection={rowSelection}
          columns={columns}
          dataSource={tableData}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          onChange={handleTableChange}
          scroll={{ x: 1400 }}
          className="border-0"
          rowClassName={getRowClassName}
        />
      </div>

      <Modal
        title="分配续期任务"
        open={assignModalVisible}
        onOk={handleAssignConfirm}
        onCancel={() => {
          setAssignModalVisible(false);
          setSelectedTaskForAssign(null);
        }}
        okText="确认分配"
        cancelText="取消"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            {selectedRowKeys.length > 0
              ? `将 ${selectedRowKeys.length} 个续期任务分配给:`
              : '将续期任务分配给:'}
          </p>
          <Select
            placeholder="请选择处理人"
            value={selectedAssignee || undefined}
            onChange={setSelectedAssignee}
            style={{ width: '100%' }}
            showSearch
            optionFilterProp="label"
          >
            {users.map((user) => (
              <Option key={user.id} value={user.id} label={user.realName}>
                <div className="flex items-center justify-between">
                  <span>{user.realName}</span>
                  <span className="text-xs text-neutral-400">{user.role}</span>
                </div>
              </Option>
            ))}
          </Select>
        </div>
      </Modal>
    </div>
  );
};

export default RenewalTaskList;
