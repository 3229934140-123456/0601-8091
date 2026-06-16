import React, { useState, useCallback } from 'react';
import {
  Card,
  Form,
  Switch,
  Select,
  InputNumber,
  Button,
  Input,
  Space,
  Row,
  Col,
  Tabs,
  Modal,
  Tag,
  message,
  Timeline,
  List,
  Typography,
  InputNumber as AntdInputNumber,
} from 'antd';
import {
  Bell,
  Mail,
  MessageSquare,
  Monitor,
  AlertTriangle,
  TrendingUp,
  FileText,
  Edit,
  Send,
  Clock,
  Users,
  ChevronRight,
  Copy,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import type {
  NotificationSettings,
  WarningRule,
  EscalationLevel,
  NotificationTemplate,
  RiskLevel,
} from '@/types';

const { Option } = Select;
const { TextArea } = Input;
const { Title, Text } = Typography;

const warningDayOptions = [
  { days: 30, label: '30天预警' },
  { days: 7, label: '7天预警' },
  { days: 1, label: '1天预警' },
];

const riskLevelOptions: { label: string; value: RiskLevel; color: string }[] = [
  { label: '高风险', value: 'high', color: 'text-danger-600' },
  { label: '中风险', value: 'medium', color: 'text-warning-600' },
  { label: '低风险', value: 'low', color: 'text-primary-600' },
  { label: '无风险', value: 'none', color: 'text-success-600' },
];

const notificationMethodOptions = [
  { label: '邮件', value: 'email', icon: Mail },
  { label: '短信', value: 'sms', icon: MessageSquare },
  { label: '系统通知', value: 'system', icon: Monitor },
];

const roleOptions = [
  { label: '超级管理员', value: 'super_admin' },
  { label: '安全管理员', value: 'security_admin' },
  { label: '普通管理员', value: 'admin' },
];

const NotificationConfig: React.FC = () => {
  const {
    getNotificationSettings,
    updateNotificationSettings,
    testEmailNotification,
    updateNotificationTemplate,
    users,
  } = useAppStore();

  const [settings, setSettings] = useState<NotificationSettings>(getNotificationSettings());
  const [testEmailForm] = Form.useForm();
  const [templateForm] = Form.useForm();
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [templateModalVisible, setTemplateModalVisible] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [customDays, setCustomDays] = useState<{ [key: number]: number }>({
    0: 30,
    1: 7,
    2: 1,
  });

  const handleChannelChange = useCallback(
    (channel: 'email' | 'sms' | 'system', key: string, value: any) => {
      const newSettings = {
        ...settings,
        channels: {
          ...settings.channels,
          [channel]: {
            ...settings.channels[channel],
            [key]: value,
          },
        },
      };
      setSettings(newSettings);
      updateNotificationSettings(newSettings);
    },
    [settings, updateNotificationSettings]
  );

  const handleWarningRuleChange = useCallback(
    (index: number, key: keyof WarningRule, value: any) => {
      const newRules = [...settings.warningRules];
      newRules[index] = { ...newRules[index], [key]: value };
      const newSettings = { ...settings, warningRules: newRules };
      setSettings(newSettings);
      updateNotificationSettings(newSettings);
    },
    [settings, updateNotificationSettings]
  );

  const handleEscalationLevelChange = useCallback(
    (index: number, key: keyof EscalationLevel, value: any) => {
      const newLevels = [...settings.escalationLevels];
      newLevels[index] = { ...newLevels[index], [key]: value };
      const newSettings = { ...settings, escalationLevels: newLevels };
      setSettings(newSettings);
      updateNotificationSettings(newSettings);
    },
    [settings, updateNotificationSettings]
  );

  const handleTestEmail = async () => {
    try {
      const values = await testEmailForm.validateFields();
      setTestingEmail(true);
      const success = await testEmailNotification(values.testEmail);
      setTestingEmail(false);
      if (success) {
        message.success('测试邮件发送成功');
      } else {
        message.error('测试邮件发送失败，请检查配置');
      }
    } catch {
      message.warning('请输入有效的邮箱地址');
    }
  };

  const handleEditTemplate = (template: NotificationTemplate) => {
    setEditingTemplate(template);
    templateForm.setFieldsValue({
      subject: template.subject,
      body: template.body,
    });
    setTemplateModalVisible(true);
  };

  const handleSaveTemplate = async () => {
    try {
      const values = await templateForm.validateFields();
      if (editingTemplate) {
        updateNotificationTemplate(editingTemplate.id, values);
        setSettings((prev) => ({
          ...prev,
          templates: prev.templates.map((t) =>
            t.id === editingTemplate.id ? { ...t, ...values } : t
          ),
        }));
        message.success('模板保存成功');
      }
      setTemplateModalVisible(false);
      templateForm.resetFields();
    } catch {
      message.error('请检查表单填写');
    }
  };

  const copyVariable = (variable: string) => {
    navigator.clipboard.writeText(`{{${variable}}}`);
    message.success(`已复制变量: {{${variable}}}`);
  };

  const getTemplateTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      expiry: '证书到期',
      risk: '风险检测',
      deploy: '部署结果',
      scan: '扫描完成',
    };
    return labels[type] || type;
  };

  const getTemplateTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      expiry: 'bg-warning-50 text-warning-600',
      risk: 'bg-danger-50 text-danger-600',
      deploy: 'bg-primary-50 text-primary-600',
      scan: 'bg-success-50 text-success-600',
    };
    return colors[type] || 'bg-neutral-100 text-neutral-600';
  };

  const renderChannelSettings = () => (
    <div className="space-y-6">
      <Card
        className="shadow-sm border border-neutral-200 rounded-xl"
        title={
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary-600" />
            <span className="font-semibold">邮件通知</span>
          </div>
        }
        extra={
          <Switch
            checked={settings.channels.email.enabled}
            onChange={(checked) => handleChannelChange('email', 'enabled', checked)}
          />
        }
      >
        <Form layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="SMTP 服务器">
                <Input
                  placeholder="smtp.example.com"
                  value={settings.channels.email.smtpHost}
                  onChange={(e) => handleChannelChange('email', 'smtpHost', e.target.value)}
                  disabled={!settings.channels.email.enabled}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="SMTP 端口">
                <InputNumber
                  min={1}
                  max={65535}
                  value={settings.channels.email.smtpPort}
                  onChange={(value) => handleChannelChange('email', 'smtpPort', value || 465)}
                  className="w-full"
                  disabled={!settings.channels.email.enabled}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="用户名">
                <Input
                  placeholder="notify@example.com"
                  value={settings.channels.email.username}
                  onChange={(e) => handleChannelChange('email', 'username', e.target.value)}
                  disabled={!settings.channels.email.enabled}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="密码">
                <Input.Password
                  placeholder="请输入密码"
                  value={settings.channels.email.password}
                  onChange={(e) => handleChannelChange('email', 'password', e.target.value)}
                  disabled={!settings.channels.email.enabled}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={16}>
              <Form.Item label="发件人">
                <Input
                  placeholder="SSL证书管理系统 <notify@example.com>"
                  value={settings.channels.email.sender}
                  onChange={(e) => handleChannelChange('email', 'sender', e.target.value)}
                  disabled={!settings.channels.email.enabled}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="测试邮件">
                <Form form={testEmailForm} layout="inline">
                  <Form.Item
                    name="testEmail"
                    noStyle
                    rules={[{ type: 'email', message: '请输入有效邮箱' }]}
                  >
                    <Input
                      placeholder="接收测试邮箱"
                      disabled={!settings.channels.email.enabled}
                    />
                  </Form.Item>
                </Form>
              </Form.Item>
            </Col>
          </Row>
          <Button
            type="primary"
            icon={<Send className="w-4 h-4" />}
            onClick={handleTestEmail}
            loading={testingEmail}
            disabled={!settings.channels.email.enabled}
          >
            发送测试邮件
          </Button>
        </Form>
      </Card>

      <Row gutter={24}>
        <Col xs={24} md={12}>
          <Card
            className="shadow-sm border border-neutral-200 rounded-xl"
            title={
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-success-600" />
                <span className="font-semibold">短信通知</span>
              </div>
            }
            extra={
              <Switch
                checked={settings.channels.sms.enabled}
                onChange={(checked) => handleChannelChange('sms', 'enabled', checked)}
              />
            }
          >
            <div className="text-sm text-neutral-500">
              {settings.channels.sms.enabled
                ? '短信通知已启用，将通过短信发送重要告警信息'
                : '短信通知已禁用'}
            </div>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card
            className="shadow-sm border border-neutral-200 rounded-xl"
            title={
              <div className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-primary-600" />
                <span className="font-semibold">系统通知</span>
              </div>
            }
            extra={
              <Switch
                checked={settings.channels.system.enabled}
                onChange={(checked) => handleChannelChange('system', 'enabled', checked)}
              />
            }
          >
            <div className="text-sm text-neutral-500">
              {settings.channels.system.enabled
                ? '系统通知已启用，将在系统内推送通知消息'
                : '系统通知已禁用'}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );

  const renderWarningRules = () => (
    <Card
      className="shadow-sm border border-neutral-200 rounded-xl"
      title={
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning-600" />
          <span className="font-semibold">预警规则</span>
        </div>
      }
    >
      <div className="space-y-6">
        {settings.warningRules.map((rule, index) => (
          <div
            key={index}
            className="p-4 rounded-xl bg-neutral-50 border border-neutral-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    index === 0
                      ? 'bg-warning-50 text-warning-600'
                      : index === 1
                      ? 'bg-danger-50 text-danger-600'
                      : 'bg-danger-100 text-danger-700'
                  }`}
                >
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-neutral-800">
                      {warningDayOptions[index].label}
                    </span>
                    <Switch
                      size="small"
                      checked={rule.enabled}
                      onChange={(checked) => handleWarningRuleChange(index, 'enabled', checked)}
                    />
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    证书到期前 {rule.days} 天触发预警
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-neutral-500">自定义天数：</span>
                <InputNumber
                  min={1}
                  max={365}
                  value={customDays[index]}
                  onChange={(value) => {
                    const newDays = value || 1;
                    setCustomDays({ ...customDays, [index]: newDays });
                    handleWarningRuleChange(index, 'days', newDays);
                  }}
                  size="small"
                />
              </div>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <div className="text-sm text-neutral-600 mb-2">风险等级阈值</div>
                <Select
                  value={rule.riskThreshold}
                  onChange={(value) => handleWarningRuleChange(index, 'riskThreshold', value)}
                  style={{ width: '100%' }}
                  disabled={!rule.enabled}
                >
                  {riskLevelOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>
                      <span className={opt.color}>{opt.label}</span>
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col span={12}>
                <div className="text-sm text-neutral-600 mb-2">通知接收人</div>
                <Select
                  mode="multiple"
                  value={rule.recipients}
                  onChange={(value) => handleWarningRuleChange(index, 'recipients', value)}
                  placeholder="选择接收人"
                  style={{ width: '100%' }}
                  disabled={!rule.enabled}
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
            </Row>
          </div>
        ))}
      </div>
    </Card>
  );

  const renderEscalationRules = () => (
    <Card
      className="shadow-sm border border-neutral-200 rounded-xl"
      title={
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-danger-600" />
          <span className="font-semibold">升级规则</span>
        </div>
      }
    >
      <div className="mb-8">
        <Title level={5} className="mb-4">
          升级流程
        </Title>
        <Timeline
          items={settings.escalationLevels.map((level, index) => ({
            color: index === 0 ? '#165DFF' : index === 1 ? '#FF7D00' : '#F53F3F',
            dot: <AlertCircle className="w-5 h-5" />,
            children: (
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Tag
                    color={index === 0 ? 'blue' : index === 1 ? 'orange' : 'red'}
                    className="mr-0"
                  >
                    等级 {level.level}
                  </Tag>
                  <span className="text-sm text-neutral-600">
                    {level.timeoutHours} 小时未处理自动升级
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-neutral-500">
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {level.recipientRoles
                      .map((r) => roleOptions.find((o) => o.value === r)?.label)
                      .join(', ')}
                  </span>
                  <span className="flex items-center gap-1">
                    {level.notificationMethods.map((m) => {
                      const opt = notificationMethodOptions.find((o) => o.value === m);
                      const Icon = opt?.icon;
                      return Icon ? <Icon key={m} className="w-4 h-4" /> : null;
                    })}
                  </span>
                </div>
              </div>
            ),
          }))}
        />
      </div>

      <div className="space-y-4">
        {settings.escalationLevels.map((level, index) => (
          <div
            key={level.level}
            className={`p-4 rounded-xl border ${
              index === 0
                ? 'border-primary-200 bg-primary-50/30'
                : index === 1
                ? 'border-warning-200 bg-warning-50/30'
                : 'border-danger-200 bg-danger-50/30'
            }`}
          >
            <div className="flex items-center gap-2 mb-4">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold ${
                  index === 0
                    ? 'bg-primary-500'
                    : index === 1
                    ? 'bg-warning-500'
                    : 'bg-danger-500'
                }`}
              >
                {level.level}
              </div>
              <span className="font-medium text-neutral-800">等级 {level.level}</span>
            </div>

            <Row gutter={16}>
              <Col span={8}>
                <div className="text-sm text-neutral-600 mb-2">升级超时 (小时)</div>
                <InputNumber
                  min={1}
                  max={168}
                  value={level.timeoutHours}
                  onChange={(value) =>
                    handleEscalationLevelChange(index, 'timeoutHours', value || 24)
                  }
                  className="w-full"
                />
              </Col>
              <Col span={8}>
                <div className="text-sm text-neutral-600 mb-2">接收角色</div>
                <Select
                  mode="multiple"
                  value={level.recipientRoles}
                  onChange={(value) =>
                    handleEscalationLevelChange(index, 'recipientRoles', value)
                  }
                  style={{ width: '100%' }}
                >
                  {roleOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>
                      {opt.label}
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col span={8}>
                <div className="text-sm text-neutral-600 mb-2">通知方式</div>
                <Select
                  mode="multiple"
                  value={level.notificationMethods}
                  onChange={(value) =>
                    handleEscalationLevelChange(index, 'notificationMethods', value)
                  }
                  style={{ width: '100%' }}
                >
                  {notificationMethodOptions.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <Option key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          {opt.label}
                        </span>
                      </Option>
                    );
                  })}
                </Select>
              </Col>
            </Row>
          </div>
        ))}
      </div>
    </Card>
  );

  const renderTemplates = () => (
    <Card
      className="shadow-sm border border-neutral-200 rounded-xl"
      title={
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-600" />
          <span className="font-semibold">通知模板</span>
        </div>
      }
    >
      <List
        dataSource={settings.templates}
        renderItem={(template) => (
          <List.Item
            className="p-4 hover:bg-neutral-50 rounded-xl transition-colors border border-neutral-100 mb-3"
            actions={[
              <Button
                key="edit"
                type="text"
                icon={<Edit className="w-4 h-4" />}
                onClick={() => handleEditTemplate(template)}
              >
                编辑
              </Button>,
            ]}
          >
            <List.Item.Meta
              avatar={
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${getTemplateTypeColor(
                    template.type
                  )}`}
                >
                  <Bell className="w-6 h-6" />
                </div>
              }
              title={
                <div className="flex items-center gap-2">
                  <span className="font-medium text-neutral-800">{template.name}</span>
                  <Tag className={`${getTemplateTypeColor(template.type)} mr-0`}>
                    {getTemplateTypeLabel(template.type)}
                  </Tag>
                </div>
              }
              description={
                <div className="mt-2">
                  <div className="text-sm text-neutral-600 mb-1">
                    <span className="text-neutral-400">主题：</span>
                    {template.subject}
                  </div>
                  <div className="text-xs text-neutral-400 line-clamp-2">
                    {template.body.replace(/\n/g, ' ')}
                  </div>
                </div>
              }
            />
          </List.Item>
        )}
      />

      <Modal
        title={
          <div className="flex items-center gap-2">
            <Edit className="w-5 h-5 text-primary-600" />
            编辑模板
          </div>
        }
        open={templateModalVisible}
        onOk={handleSaveTemplate}
        onCancel={() => setTemplateModalVisible(false)}
        okText="保存"
        cancelText="取消"
        width={700}
      >
        {editingTemplate && (
          <div>
            <div className="mb-4">
              <Tag className={`${getTemplateTypeColor(editingTemplate.type)} mr-0`}>
                {getTemplateTypeLabel(editingTemplate.type)}
              </Tag>
              <span className="ml-2 text-neutral-600">{editingTemplate.name}</span>
            </div>

            <Form form={templateForm} layout="vertical">
              <Form.Item
                name="subject"
                label="邮件主题"
                rules={[{ required: true, message: '请输入邮件主题' }]}
              >
                <Input placeholder="请输入邮件主题" />
              </Form.Item>

              <Form.Item
                name="body"
                label="邮件内容"
                rules={[{ required: true, message: '请输入邮件内容' }]}
              >
                <TextArea rows={8} placeholder="请输入邮件内容" />
              </Form.Item>

              <div className="p-4 bg-neutral-50 rounded-xl">
                <div className="text-sm font-medium text-neutral-700 mb-3">
                  可用变量（点击复制）
                </div>
                <div className="flex flex-wrap gap-2">
                  {editingTemplate.variables.map((variable) => (
                    <Button
                      key={variable}
                      size="small"
                      icon={<Copy className="w-3 h-3" />}
                      onClick={() => copyVariable(variable)}
                      className="bg-white"
                    >
                      {`{{${variable}}}`}
                    </Button>
                  ))}
                </div>
              </div>
            </Form>
          </div>
        )}
      </Modal>
    </Card>
  );

  const tabItems = [
    {
      key: 'channels',
      label: (
        <span className="flex items-center gap-2">
          <Bell className="w-4 h-4" />
          通知渠道
        </span>
      ),
      children: renderChannelSettings(),
    },
    {
      key: 'warnings',
      label: (
        <span className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          预警规则
        </span>
      ),
      children: (
        <div className="space-y-6">
          {renderWarningRules()}
          {renderEscalationRules()}
        </div>
      ),
    },
    {
      key: 'templates',
      label: (
        <span className="flex items-center gap-2">
          <FileText className="w-4 h-4" />
          通知模板
        </span>
      ),
      children: renderTemplates(),
    },
  ];

  return (
    <div className="p-6 bg-neutral-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-warning-500 flex items-center justify-center">
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">通知配置</h1>
            <p className="text-sm text-neutral-500 mt-1">预警通知与升级规则配置</p>
          </div>
        </div>
      </div>

      <Tabs
        items={tabItems}
        defaultActiveKey="channels"
        size="large"
        className="notification-tabs"
      />
    </div>
  );
};

export default NotificationConfig;
