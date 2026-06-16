import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Button,
  Space,
  Descriptions,
  Spin,
  Empty,
  Modal,
  message,
  Typography,
  Steps,
  Tag,
  Table,
  Upload,
  Form,
  Input,
  DatePicker,
  Select,
} from 'antd';
import {
  ArrowLeft,
  Upload as UploadIcon,
  Play,
  Clock,
  CheckCircle,
  AlertTriangle,
  Globe,
  Calendar,
  User,
  Fingerprint,
  Server,
  Mail,
  MessageSquare,
  Bell,
  TrendingUp,
  Shield,
  History,
  FileText,
  ChevronRight,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/StatusBadge';
import type { RenewalTask, Certificate } from '@/types';

const { Title, Text } = Typography;
const { Step } = Steps;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { TextArea } = Input;

interface NotificationRecord {
  id: string;
  type: 'email' | 'sms' | 'system';
  recipient: string;
  sentAt: Date;
  content: string;
  isEscalation: boolean;
  escalationLevel?: number;
}

interface RenewalStep {
  title: string;
  status: 'wait' | 'process' | 'finish' | 'error';
  timestamp?: Date;
  icon: typeof CheckCircle;
}

const Detail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(true);
  const [copiedFingerprint, setCopiedFingerprint] = useState(false);

  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [extendModalVisible, setExtendModalVisible] = useState(false);
  const [escalateModalVisible, setEscalateModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [extendForm] = Form.useForm();
  const [escalateForm] = Form.useForm();

  const {
    getRenewalTaskById,
    getCertificateById,
    getRenewalTasks,
    updateRenewalTask,
    users,
    setLoading: setStoreLoading,
  } = useAppStore();

  const [task, setTask] = useState<RenewalTask | null>(null);
  const [certificate, setCertificate] = useState<Certificate | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setStoreLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 500));

      if (id) {
        const renewalTask = getRenewalTaskById(id);
        if (renewalTask) {
          setTask(renewalTask);
          const cert = getCertificateById(renewalTask.certificateId);
          if (cert) {
            setCertificate(cert);
          }
        }
      }

      setLoading(false);
      setStoreLoading(false);
    };

    fetchData();
  }, [id, getRenewalTaskById, getCertificateById, setStoreLoading]);

  const notificationHistory = useMemo((): NotificationRecord[] => {
    if (!task) return [];

    const notifications: NotificationRecord[] = [
      {
        id: '1',
        type: 'email',
        recipient: task.assignee?.email || 'admin@example.com',
        sentAt: task.notifiedAt,
        content: `证书 ${task.certificate?.domain} 将在 ${dayjs(task.dueDate).format('YYYY-MM-DD')} 到期，请及时处理续期。`,
        isEscalation: false,
      },
      {
        id: '2',
        type: 'system',
        recipient: task.assignee?.realName || '管理员',
        sentAt: new Date(task.notifiedAt.getTime() + 24 * 60 * 60 * 1000),
        content: '系统已自动创建续期工单，请登录系统处理。',
        isEscalation: false,
      },
    ];

    if (task.escalationLevel >= 1) {
      notifications.push({
        id: '3',
        type: 'email',
        recipient: 'security@example.com',
        sentAt: new Date(task.notifiedAt.getTime() + 48 * 60 * 60 * 1000),
        content: `证书 ${task.certificate?.domain} 续期任务已升级至 L${task.escalationLevel}，请相关负责人尽快处理。`,
        isEscalation: true,
        escalationLevel: task.escalationLevel,
      });
    }

    if (task.escalationLevel >= 2) {
      notifications.push({
        id: '4',
        type: 'sms',
        recipient: task.assignee?.phone || '138****8888',
        sentAt: new Date(task.notifiedAt.getTime() + 72 * 60 * 60 * 1000),
        content: `【紧急】证书 ${task.certificate?.domain} 即将到期，请立即处理续期。`,
        isEscalation: true,
        escalationLevel: task.escalationLevel,
      });
    }

    if (task.escalationLevel >= 3) {
      notifications.push({
        id: '5',
        type: 'email',
        recipient: 'cto@example.com',
        sentAt: new Date(task.notifiedAt.getTime() + 96 * 60 * 60 * 1000),
        content: `【严重告警】证书 ${task.certificate?.domain} 续期任务已升级至最高级别，可能影响业务正常运行。`,
        isEscalation: true,
        escalationLevel: task.escalationLevel,
      });
    }

    return notifications.sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  }, [task]);

  const renewalSteps = useMemo((): RenewalStep[] => {
    if (!task) return [];

    const baseSteps: RenewalStep[] = [
      { title: '已通知', status: 'finish', timestamp: task.notifiedAt, icon: Bell },
      { title: '处理中', status: 'wait', icon: Play },
      { title: '证书申请', status: 'wait', icon: FileText },
      { title: '证书部署', status: 'wait', icon: UploadIcon },
      { title: '已完成', status: 'wait', icon: CheckCircle },
    ];

    if (task.status === 'processing') {
      baseSteps[1].status = 'process';
      baseSteps[1].timestamp = task.updatedAt;
    } else if (task.status === 'completed') {
      baseSteps[1].status = 'finish';
      baseSteps[2].status = 'finish';
      baseSteps[3].status = 'finish';
      baseSteps[4].status = 'finish';
      baseSteps[4].timestamp = task.updatedAt;
    } else if (task.status === 'failed') {
      baseSteps[1].status = 'error';
    }

    return baseSteps;
  }, [task]);

  const similarExpiringCerts = useMemo(() => {
    if (!certificate) return [];
    const { data } = getRenewalTasks({ page: 1, pageSize: 5, status: 'pending' });
    return data
      .filter((t) => t.id !== task?.id && t.certificateId !== certificate.id)
      .slice(0, 3);
  }, [certificate, getRenewalTasks, task?.id]);

  const historicalRecords = useMemo(() => {
    if (!certificate) return [];
    const { data } = getRenewalTasks({ page: 1, pageSize: 10 });
    return data
      .filter((t) => t.certificateId === certificate.id && t.id !== task?.id)
      .slice(0, 5);
  }, [certificate, getRenewalTasks, task?.id]);

  const getDaysRemaining = (date: Date): number => {
    return Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  };

  const getDaysRemainingColor = (days: number): string => {
    if (days <= 7) return 'text-danger-600';
    if (days <= 30) return 'text-warning-600';
    return 'text-success-600';
  };

  const copyFingerprint = async () => {
    if (certificate) {
      try {
        await navigator.clipboard.writeText(certificate.fingerprint);
        setCopiedFingerprint(true);
        messageApi.success('指纹已复制到剪贴板');
        setTimeout(() => setCopiedFingerprint(false), 2000);
      } catch {
        messageApi.error('复制失败，请手动复制');
      }
    }
  };

  const handleUploadCertificate = () => {
    form.validateFields().then((values) => {
      messageApi.success('证书上传成功');
      setUploadModalVisible(false);
      form.resetFields();
      if (task) {
        updateRenewalTask(task.id, { status: 'processing' });
        setTask({ ...task, status: 'processing' });
      }
    });
  };

  const handleMarkInProgress = () => {
    if (task) {
      updateRenewalTask(task.id, { status: 'processing' });
      setTask({ ...task, status: 'processing' });
      messageApi.success('续期任务已标记为处理中');
    }
  };

  const handleRequestExtension = () => {
    extendForm.validateFields().then((values) => {
      messageApi.success(`已申请延期 ${values.days} 天`);
      setExtendModalVisible(false);
      extendForm.resetFields();
    });
  };

  const handleCompleteRenewal = () => {
    Modal.confirm({
      title: '确认完成续期',
      content: '确认此证书续期任务已完成吗？完成后将无法撤销。',
      onOk: () => {
        if (task) {
          updateRenewalTask(task.id, { status: 'completed' });
          setTask({ ...task, status: 'completed' });
          messageApi.success('续期任务已完成');
        }
      },
      okText: '确认完成',
      cancelText: '取消',
    });
  };

  const handleEscalate = () => {
    escalateForm.validateFields().then((values) => {
      if (task) {
        const newLevel = Math.min(task.escalationLevel + 1, 3);
        updateRenewalTask(task.id, {
          escalationLevel: newLevel,
          escalated: true,
        });
        setTask({ ...task, escalationLevel: newLevel, escalated: true });
        messageApi.success(`已升级至 L${newLevel}`);
        setEscalateModalVisible(false);
        escalateForm.resetFields();
      }
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'email':
        return <Mail className="w-4 h-4" />;
      case 'sms':
        return <MessageSquare className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  const getNotificationTypeLabel = (type: string): string => {
    switch (type) {
      case 'email':
        return '邮件';
      case 'sms':
        return '短信';
      default:
        return '系统';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!task || !certificate) {
    return (
      <div className="space-y-6">
        <Button icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate('/renewal')}>
          返回列表
        </Button>
        <Card>
          <Empty description="续期任务不存在或已被删除" />
        </Card>
      </div>
    );
  }

  const daysRemaining = getDaysRemaining(task.dueDate);
  const isOverdue = daysRemaining <= 0;

  return (
    <>
      {contextHolder}
      <div className="page-container">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate('/renewal')}>
              返回
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <Title level={4} className="!mb-0 !text-neutral-800">
                  <Globe className="w-6 h-6 inline mr-2 text-primary-600" />
                  {certificate.domain}
                </Title>
                <StatusBadge status={task.status} type="renewal" />
                {isOverdue && <Tag color="error">已过期</Tag>}
                {task.escalated && (
                  <Tag color="red" icon={<AlertTriangle className="w-3 h-3" />}>
                    已升级 L{task.escalationLevel}
                  </Tag>
                )}
              </div>
              <p className="text-sm text-neutral-500 mt-1">
                <Fingerprint className="w-3 h-3 inline mr-1" />
                {certificate.fingerprint.slice(0, 32)}...
              </p>
            </div>
          </div>
          <Space>
            {task.status === 'pending' && (
              <Button
                type="primary"
                icon={<UploadIcon className="w-4 h-4" />}
                onClick={() => setUploadModalVisible(true)}
              >
                上传新证书
              </Button>
            )}
            {task.status === 'pending' && (
              <Button icon={<Play className="w-4 h-4" />} onClick={handleMarkInProgress}>
                标记处理中
              </Button>
            )}
            {task.status !== 'completed' && task.status !== 'failed' && (
              <Button icon={<Clock className="w-4 h-4" />} onClick={() => setExtendModalVisible(true)}>
                申请延期
              </Button>
            )}
            {task.status === 'processing' && (
              <Button
                type="primary"
                icon={<CheckCircle className="w-4 h-4" />}
                onClick={handleCompleteRenewal}
              >
                完成续期
              </Button>
            )}
            {(isOverdue || task.escalationLevel > 0) && task.status !== 'completed' && (
              <Button
                danger
                icon={<AlertTriangle className="w-4 h-4" />}
                onClick={() => setEscalateModalVisible(true)}
              >
                升级处理
              </Button>
            )}
          </Space>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="证书信息" className="stat-card">
            <Descriptions bordered column={1} size="middle">
              <Descriptions.Item label="域名">
                <span className="font-mono">{certificate.domain}</span>
              </Descriptions.Item>
              <Descriptions.Item label="颁发机构">
                <span className="font-mono text-sm">{certificate.issuer}</span>
              </Descriptions.Item>
              <Descriptions.Item label="有效期">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-neutral-400" />
                  {dayjs(certificate.validFrom).format('YYYY-MM-DD')}
                  <span className="mx-1">~</span>
                  <span className={getDaysRemainingColor(daysRemaining)}>
                    {dayjs(certificate.validTo).format('YYYY-MM-DD')}
                  </span>
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="指纹 (SHA256)">
                <div className="flex items-center gap-2">
                  <code className="font-mono text-xs bg-neutral-100 px-2 py-1 rounded flex-1 break-all">
                    {certificate.fingerprint}
                  </code>
                  <Button
                    type="text"
                    icon={copiedFingerprint ? <Check className="w-4 h-4 text-success-600" /> : <Copy className="w-4 h-4" />}
                    onClick={copyFingerprint}
                    size="small"
                  />
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="部署服务器">
                <div className="flex flex-wrap gap-2">
                  {certificate.servers.map((server) => (
                    <Tag key={server.id} icon={<Server className="w-3 h-3" />}>
                      {server.name} ({server.ip})
                    </Tag>
                  ))}
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card title="任务信息" className="stat-card">
            <Descriptions bordered column={1} size="middle">
              <Descriptions.Item label="任务状态">
                <StatusBadge status={task.status} type="renewal" />
              </Descriptions.Item>
              <Descriptions.Item label="处理人">
                <span className="flex items-center gap-1">
                  <User className="w-4 h-4 text-neutral-400" />
                  {task.assignee?.realName || '-'}
                  <span className="text-neutral-400 text-xs ml-2">({task.assignee?.email || '-'})</span>
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="到期日期">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-neutral-400" />
                  <span className={getDaysRemainingColor(daysRemaining)}>
                    {dayjs(task.dueDate).format('YYYY-MM-DD')}
                  </span>
                  <Tag
                    color={
                      daysRemaining <= 0
                        ? 'error'
                        : daysRemaining <= 7
                        ? 'error'
                        : daysRemaining <= 30
                        ? 'warning'
                        : 'success'
                    }
                    className="ml-2"
                  >
                    {daysRemaining > 0 ? `剩余 ${daysRemaining} 天` : '已过期'}
                  </Tag>
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="首次通知时间">
                <span className="flex items-center gap-1">
                  <Bell className="w-4 h-4 text-neutral-400" />
                  {dayjs(task.notifiedAt).format('YYYY-MM-DD HH:mm:ss')}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="升级级别">
                <div className="flex items-center gap-2">
                  {task.escalated && <AlertTriangle className="w-4 h-4 text-danger-500" />}
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                      task.escalationLevel === 0
                        ? 'bg-neutral-100 text-neutral-600'
                        : task.escalationLevel === 1
                        ? 'bg-warning-50 text-warning-600'
                        : task.escalationLevel === 2
                        ? 'bg-warning-100 text-warning-700'
                        : 'bg-danger-50 text-danger-600'
                    }`}
                  >
                    L{task.escalationLevel}
                  </span>
                  <span className="text-sm text-neutral-500">
                    {task.escalationLevel === 0
                      ? '未升级'
                      : task.escalationLevel === 1
                      ? '一级升级'
                      : task.escalationLevel === 2
                      ? '二级升级'
                      : '三级升级'}
                  </span>
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </div>

        <Card title="续期进度" className="stat-card">
          <Steps
            current={renewalSteps.findIndex((s) => s.status === 'process' || s.status === 'wait')}
            className="py-4"
            items={renewalSteps.map((step) => {
              const Icon = step.icon;
              return {
                title: step.title,
                description: step.timestamp ? dayjs(step.timestamp).format('MM-DD HH:mm') : undefined,
                status: step.status,
                icon: (
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      step.status === 'finish'
                        ? 'bg-success-500 text-white'
                        : step.status === 'process'
                        ? 'bg-primary-500 text-white'
                        : step.status === 'error'
                        ? 'bg-danger-500 text-white'
                        : 'bg-neutral-200 text-neutral-500'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${step.status === 'process' ? 'animate-spin' : ''}`} />
                  </span>
                ),
              };
            })}
          />
        </Card>

        <Card title="通知历史" className="stat-card">
          <div className="space-y-4">
            {notificationHistory.map((notification, index) => (
              <div
                key={notification.id}
                className={`relative pl-8 pb-4 ${
                  index < notificationHistory.length - 1 ? 'border-l-2 border-neutral-200' : ''
                } ${notification.isEscalation ? 'border-l-danger-300' : ''}`}
              >
                <div
                  className={`absolute left-0 top-0 -translate-x-1/2 w-10 h-10 rounded-full flex items-center justify-center ${
                    notification.isEscalation
                      ? 'bg-danger-100 text-danger-600 border-2 border-danger-300'
                      : 'bg-primary-50 text-primary-600'
                  }`}
                >
                  {getNotificationIcon(notification.type)}
                </div>
                <div
                  className={`p-4 rounded-lg ${
                    notification.isEscalation
                      ? 'bg-danger-50 border border-danger-200'
                      : 'bg-neutral-50 border border-neutral-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Tag color={notification.isEscalation ? 'red' : 'blue'}>
                        {getNotificationTypeLabel(notification.type)}
                      </Tag>
                      {notification.isEscalation && notification.escalationLevel && (
                        <Tag color="red">升级 L{notification.escalationLevel}</Tag>
                      )}
                      <span className="text-sm text-neutral-600">发送至: {notification.recipient}</span>
                    </div>
                    <span className="text-xs text-neutral-400">
                      {dayjs(notification.sentAt).format('YYYY-MM-DD HH:mm:ss')}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-700">{notification.content}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="相似到期证书" className="stat-card">
            {similarExpiringCerts.length > 0 ? (
              <div className="space-y-3">
                {similarExpiringCerts.map((t) => {
                  const days = getDaysRemaining(t.dueDate);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/renewal/${t.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                          <Globe className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-neutral-800">{t.certificate?.domain}</p>
                          <p className="text-xs text-neutral-500">
                            处理人: {t.assignee?.realName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono font-semibold ${getDaysRemainingColor(days)}`}>
                          {days > 0 ? `${days}天` : '已过期'}
                        </p>
                        <p className="text-xs text-neutral-400">{dayjs(t.dueDate).format('MM-DD')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty description="暂无相似到期证书" />
            )}
          </Card>

          <Card title="历史续期记录" className="stat-card">
            {historicalRecords.length > 0 ? (
              <Table
                dataSource={historicalRecords}
                rowKey="id"
                pagination={false}
                showHeader={false}
                columns={[
                  {
                    key: 'info',
                    render: (_, record) => (
                      <div className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                          <History className="w-4 h-4 text-neutral-400" />
                          <div>
                            <p className="text-sm text-neutral-700">
                              {dayjs(record.createdAt).format('YYYY-MM-DD')} 续期
                            </p>
                            <p className="text-xs text-neutral-400">
                              处理人: {record.assignee?.realName}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={record.status} type="renewal" size="sm" />
                      </div>
                    ),
                  },
                ]}
              />
            ) : (
              <Empty description="暂无历史续期记录" />
            )}
          </Card>
        </div>
      </div>

      <Modal
        title="上传新证书"
        open={uploadModalVisible}
        onOk={handleUploadCertificate}
        onCancel={() => setUploadModalVisible(false)}
        okText="确认上传"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="certFile"
            label="证书文件"
            rules={[{ required: true, message: '请上传证书文件' }]}
          >
            <Upload.Dragger
              beforeUpload={() => false}
              maxCount={1}
              accept=".crt,.pem,.cer"
            >
              <p className="ant-upload-drag-icon">
                <UploadIcon className="w-12 h-12 text-primary-500" />
              </p>
              <p className="ant-upload-text">点击或拖拽证书文件到此区域上传</p>
              <p className="ant-upload-hint">支持 .crt, .pem, .cer 格式</p>
            </Upload.Dragger>
          </Form.Item>
          <Form.Item
            name="keyFile"
            label="私钥文件"
            rules={[{ required: true, message: '请上传私钥文件' }]}
          >
            <Upload.Dragger
              beforeUpload={() => false}
              maxCount={1}
              accept=".key,.pem"
            >
              <p className="ant-upload-drag-icon">
                <Shield className="w-12 h-12 text-success-500" />
              </p>
              <p className="ant-upload-text">点击或拖拽私钥文件到此区域上传</p>
              <p className="ant-upload-hint">支持 .key, .pem 格式</p>
            </Upload.Dragger>
          </Form.Item>
          <Form.Item name="remarks" label="备注">
            <TextArea rows={3} placeholder="请输入备注信息（可选）" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="申请延期"
        open={extendModalVisible}
        onOk={handleRequestExtension}
        onCancel={() => setExtendModalVisible(false)}
        okText="确认申请"
        cancelText="取消"
      >
        <Form form={extendForm} layout="vertical">
          <Form.Item
            name="days"
            label="延期天数"
            rules={[{ required: true, message: '请选择延期天数' }]}
          >
            <Select placeholder="请选择延期天数">
              <Option value={7}>7 天</Option>
              <Option value={14}>14 天</Option>
              <Option value={30}>30 天</Option>
              <Option value={60}>60 天</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="reason"
            label="延期原因"
            rules={[{ required: true, message: '请输入延期原因' }]}
          >
            <TextArea rows={4} placeholder="请详细说明延期原因" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="升级处理"
        open={escalateModalVisible}
        onOk={handleEscalate}
        onCancel={() => setEscalateModalVisible(false)}
        okText="确认升级"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <div className="space-y-4">
          <div className="p-3 bg-danger-50 rounded-lg border border-danger-200">
            <p className="text-sm text-danger-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              此操作将把任务升级至 L{Math.min(task.escalationLevel + 1, 3)}，并通知更高级别负责人。
            </p>
          </div>
          <Form form={escalateForm} layout="vertical">
            <Form.Item
              name="reason"
              label="升级原因"
              rules={[{ required: true, message: '请输入升级原因' }]}
            >
              <TextArea rows={4} placeholder="请详细说明升级原因" />
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </>
  );
};

export default Detail;
