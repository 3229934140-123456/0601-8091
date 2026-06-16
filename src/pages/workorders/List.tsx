import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Segmented,
  Table,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Row,
  Col,
  Tabs,
  message,
  Popconfirm,
  Modal,
  Form,
} from 'antd';
import type { ColumnsType, TablePaginationConfig, TableProps } from 'antd/es/table';
import {
  Search,
  Plus,
  RefreshCw,
  Eye,
  UserPlus,
  XCircle,
  Clock,
  AlertTriangle,
  CheckCircle,
  FileCheck,
  User,
  Calendar,
  FilterX,
  LayoutGrid,
  List as ListIcon,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/store';
import RiskBadge from '@/components/RiskBadge';
import StatusBadge from '@/components/StatusBadge';
import type { WorkOrder, WorkOrderStatus, WorkOrderType, RiskLevel } from '@/types';

const { RangePicker } = DatePicker;
const { Option } = Select;
const { TabPane } = Tabs;

type ViewType = 'kanban' | 'table';

const statusList: WorkOrderStatus[] = ['pending', 'processing', 'completed', 'closed'];

const statusNames: Record<WorkOrderStatus, string> = {
  pending: '待处理',
  processing: '处理中',
  completed: '已完成',
  closed: '已关闭',
};

const typeNames: Record<WorkOrderType, string> = {
  risk: '风险告警',
  expiry: '到期提醒',
  deploy: '部署任务',
  scan: '扫描异常',
};

const WorkOrderList: React.FC = () => {
  const navigate = useNavigate();
  const { getWorkOrders, getUsers, updateWorkOrder, workOrders } = useAppStore();
  const { data: users } = getUsers();

  const [viewType, setViewType] = useState<ViewType>('kanban');
  const [currentStatus, setCurrentStatus] = useState<WorkOrderStatus | 'all'>('all');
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
    title: '',
    assigneeId: '' as string,
    riskLevel: '' as RiskLevel | '',
    type: '' as WorkOrderType | '',
    createdAtFrom: null as Date | null,
    createdAtTo: null as Date | null,
  });

  const [sorting, setSorting] = useState({
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const [draggedItem, setDraggedItem] = useState<WorkOrder | null>(null);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [form] = Form.useForm();
  const [assignForm] = Form.useForm();

  const fetchData = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      const result = getWorkOrders({
        page: pagination.current || 1,
        pageSize: pagination.pageSize || 10,
        sortBy: sorting.sortBy,
        sortOrder: sorting.sortOrder,
        status: currentStatus === 'all' ? undefined : currentStatus,
        title: filters.title || undefined,
        assigneeId: filters.assigneeId || undefined,
        riskLevel: filters.riskLevel || undefined,
        type: filters.type || undefined,
        createdAtFrom: filters.createdAtFrom || undefined,
        createdAtTo: filters.createdAtTo || undefined,
      });
      setPagination((prev) => ({ ...prev, total: result.total }));
      setLoading(false);
    }, 300);
  }, [pagination.current, pagination.pageSize, sorting, filters, currentStatus, getWorkOrders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const allWorkOrders = useMemo(() => {
    const result = getWorkOrders({
      page: 1,
      pageSize: 1000,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
      status: currentStatus === 'all' ? undefined : currentStatus,
      title: filters.title || undefined,
      assigneeId: filters.assigneeId || undefined,
      riskLevel: filters.riskLevel || undefined,
      type: filters.type || undefined,
      createdAtFrom: filters.createdAtFrom || undefined,
      createdAtTo: filters.createdAtTo || undefined,
    });
    return result.data;
  }, [filters, currentStatus, sorting, getWorkOrders]);

  const tableData = useMemo(() => {
    const result = getWorkOrders({
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
      status: currentStatus === 'all' ? undefined : currentStatus,
      title: filters.title || undefined,
      assigneeId: filters.assigneeId || undefined,
      riskLevel: filters.riskLevel || undefined,
      type: filters.type || undefined,
      createdAtFrom: filters.createdAtFrom || undefined,
      createdAtTo: filters.createdAtTo || undefined,
    });
    return result.data;
  }, [filters, pagination.current, pagination.pageSize, sorting, currentStatus, getWorkOrders]);

  const statistics = useMemo(() => {
    const now = new Date();
    const todayStart = dayjs().startOf('day').toDate();
    const weekStart = dayjs().startOf('week').toDate();

    return {
      pending: workOrders.filter((w) => w.status === 'pending').length,
      processingToday: workOrders.filter(
        (w) => w.status === 'processing' && w.updatedAt >= todayStart
      ).length,
      overdue: workOrders.filter((w) => w.dueDate < now && w.status !== 'completed' && w.status !== 'closed').length,
      completedThisWeek: workOrders.filter(
        (w) => w.status === 'completed' && w.updatedAt >= weekStart
      ).length,
    };
  }, [workOrders]);

  const kanbanColumns = useMemo(() => {
    const columns: Record<WorkOrderStatus, WorkOrder[]> = {
      pending: [],
      processing: [],
      completed: [],
      closed: [],
    };
    allWorkOrders.forEach((order) => {
      if (columns[order.status]) {
        columns[order.status].push(order);
      }
    });
    return columns;
  }, [allWorkOrders]);

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
    fetchData();
  };

  const handleReset = () => {
    setFilters({
      title: '',
      assigneeId: '',
      riskLevel: '',
      type: '',
      createdAtFrom: null,
      createdAtTo: null,
    });
    setCurrentStatus('all');
    setPagination((prev) => ({ ...prev, current: 1 }));
    setTimeout(fetchData, 0);
    message.success('筛选条件已清空');
  };

  const handleTableChange: TableProps<WorkOrder>['onChange'] = (pag, _filters, sorter) => {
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
    navigate(`/workorders/${id}`);
  };

  const handleAssign = (record: WorkOrder) => {
    setSelectedWorkOrder(record);
    assignForm.setFieldsValue({ assigneeId: record.assigneeId });
    setAssignModalVisible(true);
  };

  const handleAssignSubmit = () => {
    assignForm.validateFields().then((values) => {
      if (selectedWorkOrder) {
        const assignee = users.find((u) => u.id === values.assigneeId);
        updateWorkOrder(selectedWorkOrder.id, {
          assigneeId: values.assigneeId,
          assignee,
        });
        message.success('工单已重新分配');
        setAssignModalVisible(false);
        fetchData();
      }
    });
  };

  const handleClose = (record: WorkOrder) => {
    updateWorkOrder(record.id, { status: 'closed' });
    message.success(`工单 ${record.id} 已关闭`);
    fetchData();
  };

  const handleCreateSubmit = () => {
    form.validateFields().then((values) => {
      message.success('工单创建成功');
      setCreateModalVisible(false);
      form.resetFields();
      fetchData();
    });
  };

  const handleDragStart = (order: WorkOrder) => {
    setDraggedItem(order);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetStatus: WorkOrderStatus) => {
    if (draggedItem) {
      updateWorkOrder(draggedItem.id, { status: targetStatus });
      message.success(`工单状态已更新为: ${statusNames[targetStatus]}`);
      setDraggedItem(null);
      fetchData();
    }
  };

  const getRiskBorderClass = (level: RiskLevel): string => {
    switch (level) {
      case 'high':
        return 'border-l-4 border-l-danger-500 bg-danger-50 border-danger-200';
      case 'medium':
        return 'border-l-4 border-l-warning-500 bg-warning-50 border-warning-200';
      case 'low':
      default:
        return 'border-l-4 border-l-warning-400 bg-neutral-50 border-neutral-200';
    }
  };

  const isOverdue = (dueDate: Date, status: WorkOrderStatus): boolean => {
    return dueDate < new Date() && status !== 'completed' && status !== 'closed';
  };

  const statCards = [
    {
      title: '待处理工单',
      value: statistics.pending,
      icon: Clock,
      gradient: 'card-gradient-warning',
    },
    {
      title: '今日处理中',
      value: statistics.processingToday,
      icon: Loader2,
      gradient: 'card-gradient-primary',
    },
    {
      title: '已逾期',
      value: statistics.overdue,
      icon: AlertTriangle,
      gradient: 'card-gradient-danger',
    },
    {
      title: '本周已完成',
      value: statistics.completedThisWeek,
      icon: CheckCircle,
      gradient: 'card-gradient-success',
    },
  ];

  const columns: ColumnsType<WorkOrder> = [
    {
      title: '工单ID',
      dataIndex: 'id',
      key: 'id',
      width: 120,
      render: (text: string) => (
        <span className="text-sm font-mono text-neutral-600">{text.slice(0, 8)}</span>
      ),
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 250,
      render: (text: string, record) => (
        <div className="min-w-0">
          <p
            className="font-medium text-neutral-800 truncate cursor-pointer hover:text-primary-600"
            onClick={() => handleView(record.id)}
          >
            {text}
          </p>
          <p className="text-xs text-neutral-400 truncate">{record.certificate?.domain}</p>
        </div>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      align: 'center',
      render: (type: WorkOrderType) => (
        <span className="text-sm text-neutral-600">{typeNames[type]}</span>
      ),
    },
    {
      title: '风险等级',
      dataIndex: 'riskLevel',
      key: 'riskLevel',
      width: 120,
      align: 'center',
      render: (level: RiskLevel) => <RiskBadge level={level} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      align: 'center',
      render: (status: WorkOrderStatus) => <StatusBadge status={status} />,
    },
    {
      title: '处理人',
      key: 'assignee',
      width: 120,
      align: 'center',
      render: (_, record) => (
        <div className="flex items-center justify-center gap-2">
          <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center">
            <User className="w-3 h-3 text-primary-600" />
          </div>
          <span className="text-sm text-neutral-600">{record.assignee?.realName}</span>
        </div>
      ),
    },
    {
      title: '截止日期',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 140,
      align: 'center',
      render: (date: Date, record) => (
        <div className="text-sm">
          <div className="flex items-center justify-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-neutral-400" />
            <span className={isOverdue(date, record.status) ? 'text-danger-600 font-medium' : 'text-neutral-600'}>
              {dayjs(date).format('YYYY-MM-DD')}
            </span>
          </div>
          {isOverdue(date, record.status) && (
            <span className="text-xs text-danger-500">已逾期</span>
          )}
        </div>
      ),
      sorter: true,
      sortOrder: sorting.sortBy === 'dueDate' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      align: 'center',
      render: (date: Date) => (
        <span className="text-sm text-neutral-500">{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
      ),
      sorter: true,
      sortOrder: sorting.sortBy === 'createdAt' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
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
            查看
          </Button>
          <Button
            type="text"
            size="small"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => handleAssign(record)}
          >
            分配
          </Button>
          {record.status !== 'closed' && (
            <Popconfirm
              title="确认关闭"
              description={`确定要关闭工单 ${record.id.slice(0, 8)} 吗？`}
              onConfirm={() => handleClose(record)}
              okText="关闭"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<XCircle className="w-4 h-4" />}
              >
                关闭
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const renderKanbanCard = (order: WorkOrder) => (
    <div
      key={order.id}
      draggable
      onDragStart={() => handleDragStart(order)}
      className={`p-4 rounded-lg border mb-3 cursor-move transition-all duration-200 hover:shadow-md ${getRiskBorderClass(order.riskLevel)}`}
      onClick={() => handleView(order.id)}
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-medium text-neutral-800 text-sm line-clamp-2 flex-1 mr-2">
          {order.title}
        </h4>
      </div>
      {order.certificate?.domain && (
        <p className="text-xs text-neutral-500 mb-3 truncate">
          {order.certificate.domain}
        </p>
      )}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <RiskBadge level={order.riskLevel} size="sm" />
        <StatusBadge status={order.status} size="sm" />
      </div>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 text-neutral-500">
          <User className="w-3 h-3" />
          <span>{order.assignee?.realName}</span>
        </div>
        <div className={`flex items-center gap-1 ${isOverdue(order.dueDate, order.status) ? 'text-danger-600' : 'text-neutral-500'}`}>
          <Calendar className="w-3 h-3" />
          <span>{dayjs(order.dueDate).format('MM-DD')}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-neutral-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">工单中心</h1>
            <p className="text-sm text-neutral-500 mt-1">管理和处理所有SSL证书相关工单</p>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setCreateModalVisible(true)}
          >
            创建工单
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`stat-card animate-slide-up animate-stagger-${index + 1}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-neutral-500 font-medium">{card.title}</p>
                  <span className="text-3xl font-bold text-neutral-800 font-mono mt-2 block animate-number-scroll">
                    {card.value}
                  </span>
                </div>
                <div className={`w-12 h-12 rounded-xl ${card.gradient} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 text-white ${card.title === '今日处理中' ? 'animate-spin' : ''}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <Tabs
            activeKey={currentStatus}
            onChange={(key) => {
              setCurrentStatus(key as WorkOrderStatus | 'all');
              setPagination((prev) => ({ ...prev, current: 1 }));
            }}
            className="mb-0"
          >
            <TabPane tab="全部" key="all" />
            {statusList.map((status) => (
              <TabPane
                tab={
                  <span className="flex items-center gap-2">
                    {statusNames[status]}
                    <span className="px-1.5 py-0.5 bg-neutral-100 rounded-full text-xs">
                      {kanbanColumns[status].length}
                    </span>
                  </span>
                }
                key={status}
              />
            ))}
          </Tabs>
          <Segmented
            value={viewType}
            onChange={(value) => setViewType(value as ViewType)}
            options={[
              { value: 'kanban', icon: <LayoutGrid className="w-4 h-4" />, label: '看板' },
              { value: 'table', icon: <ListIcon className="w-4 h-4" />, label: '列表' },
            ]}
          />
        </div>

        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8} lg={6}>
            <Input
              placeholder="搜索工单标题"
              prefix={<Search className="w-4 h-4 text-neutral-400" />}
              value={filters.title}
              onChange={(e) => setFilters({ ...filters, title: e.target.value })}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="处理人"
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
                    <span className="text-xs text-neutral-400">{user.username}</span>
                  </div>
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="风险等级"
              value={filters.riskLevel || undefined}
              onChange={(value) => setFilters({ ...filters, riskLevel: value })}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="high">高风险</Option>
              <Option value="medium">中风险</Option>
              <Option value="low">低风险</Option>
              <Option value="none">无风险</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="工单类型"
              value={filters.type || undefined}
              onChange={(value) => setFilters({ ...filters, type: value })}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="risk">风险告警</Option>
              <Option value="expiry">到期提醒</Option>
              <Option value="deploy">部署任务</Option>
              <Option value="scan">扫描异常</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={12} lg={8}>
            <RangePicker
              placeholder={['创建时间从', '创建时间至']}
              value={
                filters.createdAtFrom && filters.createdAtTo
                  ? [dayjs(filters.createdAtFrom), dayjs(filters.createdAtTo)]
                  : null
              }
              onChange={(dates) => {
                setFilters({
                  ...filters,
                  createdAtFrom: dates ? dates[0]?.toDate() || null : null,
                  createdAtTo: dates ? dates[1]?.toDate() || null : null,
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

      {viewType === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statusList.map((status) => (
            <div
              key={status}
              className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4"
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(status)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-neutral-800">{statusNames[status]}</h3>
                  <span className="px-2 py-0.5 bg-neutral-100 rounded-full text-xs text-neutral-600">
                    {kanbanColumns[status].length}
                  </span>
                </div>
              </div>
              <div className="space-y-3 min-h-64">
                {kanbanColumns[status].map(renderKanbanCard)}
                {kanbanColumns[status].length === 0 && (
                  <div className="text-center py-8 text-neutral-400 text-sm">
                    <FileCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    暂无工单
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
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
      )}

      <Modal
        title="创建手动工单"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
          form.resetFields();
        }}
        footer={[
          <Button key="cancel" onClick={() => setCreateModalVisible(false)}>
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleCreateSubmit}>
            创建
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="工单标题"
            rules={[{ required: true, message: '请输入工单标题' }]}
          >
            <Input placeholder="请输入工单标题" />
          </Form.Item>
          <Form.Item
            name="type"
            label="工单类型"
            rules={[{ required: true, message: '请选择工单类型' }]}
          >
            <Select placeholder="请选择工单类型">
              <Option value="risk">风险告警</Option>
              <Option value="expiry">到期提醒</Option>
              <Option value="deploy">部署任务</Option>
              <Option value="scan">扫描异常</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="riskLevel"
            label="风险等级"
            rules={[{ required: true, message: '请选择风险等级' }]}
          >
            <Select placeholder="请选择风险等级">
              <Option value="high">高风险</Option>
              <Option value="medium">中风险</Option>
              <Option value="low">低风险</Option>
              <Option value="none">无风险</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="assigneeId"
            label="处理人"
            rules={[{ required: true, message: '请选择处理人' }]}
          >
            <Select placeholder="请选择处理人" showSearch optionFilterProp="label">
              {users.map((user) => (
                <Option key={user.id} value={user.id} label={user.realName}>
                  {user.realName}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="dueDate"
            label="截止日期"
            rules={[{ required: true, message: '请选择截止日期' }]}
          >
            <DatePicker style={{ width: '100%' }} placeholder="请选择截止日期" />
          </Form.Item>
          <Form.Item name="description" label="工单描述">
            <Input.TextArea rows={4} placeholder="请输入工单描述" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="分配工单"
        open={assignModalVisible}
        onCancel={() => setAssignModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setAssignModalVisible(false)}>
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleAssignSubmit}>
            确定
          </Button>,
        ]}
      >
        <Form form={assignForm} layout="vertical">
          <Form.Item
            name="assigneeId"
            label="选择处理人"
            rules={[{ required: true, message: '请选择处理人' }]}
          >
            <Select placeholder="请选择处理人" showSearch optionFilterProp="label">
              {users.map((user) => (
                <Option key={user.id} value={user.id} label={user.realName}>
                  <div className="flex items-center justify-between">
                    <span>{user.realName}</span>
                    <span className="text-xs text-neutral-400">{user.role}</span>
                  </div>
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default WorkOrderList;
