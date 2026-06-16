import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Space,
  Tag,
  Descriptions,
  Spin,
  Empty,
  Modal,
  Typography,
  Timeline,
  Form,
  Select,
  Input,
  Upload,
  Table,
  Dropdown,
  Avatar,
  message,
} from 'antd';
import {
  ArrowLeft,
  Clock,
  Calendar,
  FileText,
  MessageSquare,
  Upload as UploadLucide,
  Send,
  UserPlus,
  TrendingUp,
  XCircle,
  Trash2,
  AlertCircle,
  Globe,
  ExternalLink,
  CheckCircle,
  ListTodo,
} from 'lucide-react';
import dayjs from 'dayjs';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import { useAppStore } from '../../store';
import RiskBadge from '../../components/RiskBadge';
import StatusBadge from '../../components/StatusBadge';
import type { WorkOrder, WorkOrderStatus, WorkOrderHistory, OperationLog, User } from '../../types';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const workOrderTypeConfig: Record<string, { label: string; color: string; Icon: typeof FileText }> = {
  risk: { label: '风险告警', color: 'red', Icon: AlertCircle },
  expiry: { label: '到期提醒', color: 'orange', Icon: Calendar },
  deploy: { label: '部署任务', color: 'blue', Icon: UploadLucide },
  scan: { label: '扫描异常', color: 'purple', Icon: ListTodo },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  high: { label: '高优先级', color: 'danger' },
  medium: { label: '中优先级', color: 'warning' },
  low: { label: '低优先级', color: 'default' },
};

const remediationSuggestions: Record<string, string[]> = {
  risk: [
    '立即评估安全风险影响范围',
    '升级加密套件和TLS版本',
    '重新签发使用更强加密算法的证书',
    '修复服务器配置漏洞',
    '加强访问控制和监控',
  ],
  expiry: [
    '提交证书续期申请',
    '完成域名所有权验证',
    '部署新证书到所有相关服务器',
    '验证证书部署正确性',
    '更新监控告警阈值',
  ],
  deploy: [
    '准备部署环境和工具',
    '备份现有证书和配置',
    '在测试环境验证部署流程',
    '执行生产环境部署',
    '验证部署结果并更新文档',
  ],
  scan: [
    '分析扫描报告识别异常原因',
    '修复发现的配置问题',
    '重新扫描验证修复效果',
    '更新安全基线配置',
    '加强持续监控机制',
  ],
};

const Detail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(true);
  const [form] = Form.useForm();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const {
    getWorkOrderById,
    getWorkOrderHistories,
    getRelatedWorkOrders,
    getWorkOrderLogs,
    getCertificateById,
    users,
    updateWorkOrder,
    addWorkOrderHistory,
    assignWorkOrder,
    escalateWorkOrder,
    closeWorkOrder,
    deleteWorkOrder,
    currentUser,
    setLoading: setStoreLoading,
  } = useAppStore();

  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [histories, setHistories] = useState<WorkOrderHistory[]>([]);
  const [relatedWorkOrders, setRelatedWorkOrders] = useState<WorkOrder[]>([]);
  const [activityLogs, setActivityLogs] = useState<OperationLog[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setStoreLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 500));

      if (id) {
        const order = getWorkOrderById(id);
        if (order) {
          setWorkOrder(order);
          setHistories(getWorkOrderHistories(id));
          setRelatedWorkOrders(getRelatedWorkOrders(id));
          setActivityLogs(getWorkOrderLogs(id));
          form.setFieldsValue({
            status: order.status,
            comment: '',
          });
        }
      }

      setLoading(false);
      setStoreLoading(false);
    };

    fetchData();
  }, [id, getWorkOrderById, getWorkOrderHistories, getRelatedWorkOrders, getWorkOrderLogs, form, setStoreLoading]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      if (id && currentUser) {
        if (values.status !== workOrder?.status) {
          updateWorkOrder(id, { status: values.status as WorkOrderStatus });
        }
        
        addWorkOrderHistory({
          workOrderId: id,
          status: values.status,
          comment: values.comment,
          operatedBy: currentUser.id,
        });

        setHistories(getWorkOrderHistories(id));
        setWorkOrder(getWorkOrderById(id) || null);
        
        messageApi.success('处理记录已提交');
        form.setFieldsValue({ comment: '' });
        setFileList([]);
      }
    } catch {
      messageApi.error('提交失败，请检查表单');
    }
  };

  const handleAssign = () => {
    if (id && selectedAssignee) {
      assignWorkOrder(id, selectedAssignee);
      setWorkOrder(getWorkOrderById(id) || null);
      setHistories(getWorkOrderHistories(id));
      setAssignModalVisible(false);
      setSelectedAssignee('');
      messageApi.success('工单已分配');
    }
  };

  const handleEscalate = () => {
    if (id) {
      escalateWorkOrder(id);
      setHistories(getWorkOrderHistories(id));
      messageApi.success('工单已升级');
    }
  };

  const handleClose = () => {
    Modal.confirm({
      title: '确认关闭工单',
      content: '确定要关闭此工单吗？关闭后将无法继续处理。',
      okText: '确认关闭',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        if (id) {
          closeWorkOrder(id);
          setWorkOrder(getWorkOrderById(id) || null);
          setHistories(getWorkOrderHistories(id));
          messageApi.success('工单已关闭');
        }
      },
    });
  };

  const handleDelete = () => {
    if (id) {
      deleteWorkOrder(id);
      messageApi.success('工单已删除');
      setDeleteModalVisible(false);
      navigate('/workorders');
    }
  };

  const getUserName = (userId: string): string => {
    const user = users.find((u) => u.id === userId);
    return user?.realName || '未知用户';
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['#165DFF', '#00B42A', '#FF7D00', '#F53F3F', '#722ED1', '#14C9C9'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const uploadProps: UploadProps = {
    fileList,
    onChange: ({ fileList: newFileList }) => setFileList(newFileList),
    beforeUpload: () => false,
    multiple: true,
    maxCount: 5,
  };

  const activityColumns = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      width: 150,
      render: (action: string) => {
        const actionMap: Record<string, string> = {
          create_workorder: '创建工单',
          update_workorder: '更新工单',
          close_workorder: '关闭工单',
        };
        return <Tag>{actionMap[action] || action}</Tag>;
      },
    },
    {
      title: '操作人',
      dataIndex: 'user',
      key: 'user',
      width: 120,
      render: (user: User | undefined) => user?.realName || '-',
    },
    {
      title: '详情',
      dataIndex: 'details',
      key: 'details',
      render: (details: Record<string, unknown> | undefined) => (details?.description as string) || '-',
    },
  ];

  const relatedColumns = [
    {
      title: '工单号',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      render: (id: string) => <span className="font-mono text-xs">{id.slice(0, 8)}...</span>,
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: WorkOrder) => (
        <a
          onClick={(e) => {
            e.preventDefault();
            navigate(`/workorders/${record.id}`);
            window.location.reload();
          }}
          className="text-primary-600 hover:text-primary-700"
        >
          {title}
        </a>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const config = workOrderTypeConfig[type];
        return <Tag color={config.color}>{config.label}</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => <StatusBadge status={status as WorkOrderStatus} size="sm" />,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!workOrder) {
    return (
      <div className="space-y-6">
        <Button
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/workorders')}
        >
          返回列表
        </Button>
        <Card>
          <Empty description="工单不存在或已被删除" />
        </Card>
      </div>
    );
  }

  const certificate = workOrder.certificate || getCertificateById(workOrder.certificateId);
  const typeConfig = workOrderTypeConfig[workOrder.type];
  const TypeIcon = typeConfig.Icon;
  const suggestions = remediationSuggestions[workOrder.type] || [];
  const isOverdue = dayjs(workOrder.dueDate).isBefore(dayjs()) && workOrder.status !== 'completed' && workOrder.status !== 'closed';

  return (
    <>
      {contextHolder}
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate('/workorders')}
            >
              返回
            </Button>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <Title level={3} className="!mb-0 !text-neutral-800">
                  <TypeIcon className="w-6 h-6 inline mr-2 text-primary-600" />
                  {workOrder.title}
                </Title>
              </div>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <StatusBadge status={workOrder.status} />
                <RiskBadge level={workOrder.riskLevel} />
                <Tag color={typeConfig.color} icon={<TypeIcon className="w-3 h-3" />}>
                  {typeConfig.label}
                </Tag>
                {isOverdue && (
                  <Tag color="red" icon={<AlertCircle className="w-3 h-3" />}>
                    已逾期
                  </Tag>
                )}
              </div>
            </div>
          </div>
          <Space>
            <Dropdown
              menu={{
                items: users.filter(u => u.isActive).map((user) => ({
                  key: user.id,
                  label: (
                    <span className="flex items-center gap-2">
                      <Avatar size={24} style={{ backgroundColor: getAvatarColor(user.realName) }}>
                        {user.realName.charAt(0)}
                      </Avatar>
                      {user.realName}
                    </span>
                  ),
                  onClick: () => {
                    setSelectedAssignee(user.id);
                    setAssignModalVisible(true);
                  },
                })),
              }}
              trigger={['click']}
            >
              <Button icon={<UserPlus className="w-4 h-4" />}>
                分配
              </Button>
            </Dropdown>
            <Button
              icon={<TrendingUp className="w-4 h-4" />}
              onClick={handleEscalate}
            >
              升级
            </Button>
            <Button
              icon={<XCircle className="w-4 h-4" />}
              onClick={handleClose}
              disabled={workOrder.status === 'closed'}
            >
              关闭
            </Button>
            <Button
              danger
              icon={<Trash2 className="w-4 h-4" />}
              onClick={() => setDeleteModalVisible(true)}
            >
              删除
            </Button>
          </Space>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card title="基本信息" className="stat-card">
              <Descriptions bordered column={2} size="middle">
                <Descriptions.Item label="工单编号">
                  <span className="font-mono">{workOrder.id}</span>
                </Descriptions.Item>
                <Descriptions.Item label="工单类型">
                  <Tag color={typeConfig.color} icon={<TypeIcon className="w-3 h-3" />}>
                    {typeConfig.label}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="优先级">
                  <Tag color={priorityConfig[workOrder.riskLevel]?.color || 'default'}>
                    {priorityConfig[workOrder.riskLevel]?.label || '中优先级'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="风险等级">
                  <RiskBadge level={workOrder.riskLevel} size="sm" />
                </Descriptions.Item>
                <Descriptions.Item label="创建时间">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4 text-neutral-400" />
                    {dayjs(workOrder.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                  </span>
                </Descriptions.Item>
                <Descriptions.Item label="截止日期">
                  <span className={`flex items-center gap-1 ${isOverdue ? 'text-danger-600' : ''}`}>
                    <Calendar className="w-4 h-4 text-neutral-400" />
                    {dayjs(workOrder.dueDate).format('YYYY-MM-DD HH:mm:ss')}
                    {isOverdue && <AlertCircle className="w-4 h-4" />}
                  </span>
                </Descriptions.Item>
                <Descriptions.Item label="处理人" span={2}>
                  {workOrder.assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar
                        size={28}
                        style={{ backgroundColor: getAvatarColor(workOrder.assignee.realName) }}
                      >
                        {workOrder.assignee.realName.charAt(0)}
                      </Avatar>
                      <div>
                        <Text strong>{workOrder.assignee.realName}</Text>
                        <Text type="secondary" className="ml-2 text-xs">
                          {workOrder.assignee.email}
                        </Text>
                      </div>
                    </div>
                  ) : (
                    <Text type="secondary">未分配</Text>
                  )}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {certificate && (
              <Card title="关联证书" className="stat-card">
                <div className="bg-primary-50 rounded-xl p-4 border border-primary-100">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Globe className="w-5 h-5 text-primary-600" />
                        <Text strong className="text-lg text-primary-700">
                          {certificate.domain}
                        </Text>
                        <StatusBadge status={certificate.status} size="sm" />
                        <RiskBadge level={certificate.riskLevel} size="sm" />
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <Text type="secondary" className="text-xs">颁发者</Text>
                          <p className="font-mono text-neutral-700 truncate" title={certificate.issuer}>
                            {certificate.issuer}
                          </p>
                        </div>
                        <div>
                          <Text type="secondary" className="text-xs">有效期</Text>
                          <p className="text-neutral-700">
                            {dayjs(certificate.validFrom).format('YYYY-MM-DD')} ~ {dayjs(certificate.validTo).format('YYYY-MM-DD')}
                          </p>
                        </div>
                      </div>
                    </div>
                    <Button
                      type="link"
                      icon={<ExternalLink className="w-4 h-4" />}
                      onClick={() => navigate(`/certificates/${certificate.id}`)}
                    >
                      查看详情
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            <Card title="问题描述" className="stat-card">
              <Paragraph className="text-neutral-700 leading-relaxed mb-0">
                {workOrder.description}
              </Paragraph>
            </Card>

            <Card title="建议修复措施" className="stat-card">
              <div className="space-y-3">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg">
                    <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0 text-sm font-medium">
                      {index + 1}
                    </div>
                    <Text className="text-neutral-700">{suggestion}</Text>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="处理历史" className="stat-card">
              {histories.length > 0 ? (
                <Timeline
                  mode="left"
                  items={histories.map((history) => ({
                    color: history.status === 'completed' ? 'success' : history.status === 'processing' ? 'blue' : history.status === 'closed' ? 'gray' : 'warning',
                    dot: history.status === 'completed' ? <CheckCircle className="w-4 h-4" /> : undefined,
                    label: (
                      <div className="text-right pr-4">
                        <div className="text-sm text-neutral-500">
                          {dayjs(history.createdAt).format('YYYY-MM-DD')}
                        </div>
                        <div className="text-xs text-neutral-400">
                          {dayjs(history.createdAt).format('HH:mm:ss')}
                        </div>
                      </div>
                    ),
                    children: (
                      <div className="stat-card p-4 ml-2">
                        <div className="flex items-center gap-2 mb-2">
                          <StatusBadge status={history.status} size="sm" />
                          <Avatar
                            size={20}
                            style={{ backgroundColor: getAvatarColor(history.operator?.realName || 'U') }}
                          >
                            {(history.operator?.realName || 'U').charAt(0)}
                          </Avatar>
                          <Text strong className="text-sm">
                            {history.operator?.realName || getUserName(history.operatedBy)}
                          </Text>
                        </div>
                        <Paragraph className="text-sm text-neutral-600 mb-0">
                          <MessageSquare className="w-4 h-4 inline mr-1 text-neutral-400" />
                          {history.comment}
                        </Paragraph>
                      </div>
                    ),
                  }))}
                />
              ) : (
                <Empty description="暂无处理记录" />
              )}
            </Card>

            <Card title="活动日志" className="stat-card">
              {activityLogs.length > 0 ? (
                <Table
                  columns={activityColumns}
                  dataSource={activityLogs}
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                  size="small"
                />
              ) : (
                <Empty description="暂无活动日志" />
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card title="处理工单" className="stat-card">
              <Form form={form} layout="vertical">
                <Form.Item
                  name="status"
                  label="工单状态"
                  rules={[{ required: true, message: '请选择状态' }]}
                >
                  <Select>
                    <Option value="pending">待处理</Option>
                    <Option value="processing">处理中</Option>
                    <Option value="completed">已完成</Option>
                    <Option value="closed">已关闭</Option>
                  </Select>
                </Form.Item>
                <Form.Item
                  name="comment"
                  label="处理意见"
                  rules={[{ required: true, message: '请输入处理意见' }]}
                >
                  <TextArea
                    rows={4}
                    placeholder="请输入处理意见..."
                    showCount
                    maxLength={500}
                  />
                </Form.Item>
                <Form.Item label="上传凭证">
                  <Upload {...uploadProps}>
                    <Button icon={<UploadLucide className="w-4 h-4" />}>
                      选择文件
                    </Button>
                  </Upload>
                  <Text type="secondary" className="text-xs">
                    支持上传图片、文档等证据文件，最多5个
                  </Text>
                </Form.Item>
                <Form.Item className="mb-0">
                  <Button
                    type="primary"
                    block
                    icon={<Send className="w-4 h-4" />}
                    onClick={handleSubmit}
                    disabled={workOrder.status === 'closed'}
                  >
                    提交处理
                  </Button>
                </Form.Item>
              </Form>
            </Card>

            <Card title="相关工单" className="stat-card">
              {relatedWorkOrders.length > 0 ? (
                <Table
                  columns={relatedColumns}
                  dataSource={relatedWorkOrders}
                  rowKey="id"
                  pagination={false}
                  size="small"
                  showHeader={false}
                />
              ) : (
                <Empty description="暂无相关工单" />
              )}
            </Card>
          </div>
        </div>
      </div>

      <Modal
        title="分配工单"
        open={assignModalVisible}
        onOk={handleAssign}
        onCancel={() => setAssignModalVisible(false)}
        okText="确认分配"
        cancelText="取消"
      >
        <div className="space-y-4">
          <Text type="secondary">请选择处理人：</Text>
          <Select
            style={{ width: '100%' }}
            placeholder="选择处理人"
            value={selectedAssignee || undefined}
            onChange={setSelectedAssignee}
            optionFilterProp="children"
          >
            {users.filter(u => u.isActive).map((user) => (
              <Option key={user.id} value={user.id}>
                <div className="flex items-center gap-2">
                  <Avatar size={20} style={{ backgroundColor: getAvatarColor(user.realName) }}>
                    {user.realName.charAt(0)}
                  </Avatar>
                  {user.realName}
                  <Text type="secondary" className="text-xs">({user.role})</Text>
                </div>
              </Option>
            ))}
          </Select>
        </div>
      </Modal>

      <Modal
        title="确认删除"
        open={deleteModalVisible}
        onOk={handleDelete}
        onCancel={() => setDeleteModalVisible(false)}
        okText="确认删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p className="flex items-center gap-2 text-neutral-600">
          <AlertCircle className="w-5 h-5 text-danger-500" />
          确定要删除工单 <strong className="text-neutral-800">{workOrder.title}</strong> 吗？此操作不可撤销。
        </p>
      </Modal>
    </>
  );
};

export default Detail;
