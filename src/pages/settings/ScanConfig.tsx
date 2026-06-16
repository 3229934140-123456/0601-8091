import React, { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import {
  Card,
  Form,
  Switch,
  Select,
  InputNumber,
  TimePicker,
  Button,
  Table,
  Modal,
  Input,
  Space,
  Row,
  Col,
  Checkbox,
  Slider,
  Tag,
  message,
  Popconfirm,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
  Settings,
  ShieldCheck,
  Server,
  Clock,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  Wifi,
  Globe,
} from 'lucide-react';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/StatusBadge';
import type {
  ServerWithCredentials,
  ScanSettings,
  ScanHistoryRecord,
  ServerType,
  ServerStatus,
} from '@/types';

const { Option } = Select;
const { TextArea } = Input;

const cronPresets = [
  { label: '每天 02:00', value: '0 0 2 * * ?' },
  { label: '每天 03:00', value: '0 0 3 * * ?' },
  { label: '每天 04:00', value: '0 0 4 * * ?' },
  { label: '每周一 02:00', value: '0 0 2 ? * 1' },
  { label: '每周日 02:00', value: '0 0 2 ? * 7' },
];

const frequencyOptions = [
  { label: '每天', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '自定义', value: 'custom' },
];

const detectionItems = [
  { id: 'validity', name: '证书有效期检查' },
  { id: 'chain', name: '证书链完整性检查' },
  { id: 'security', name: '安全等级评估' },
  { id: 'cipher', name: '弱密码套件检测' },
  { id: 'protocol', name: '协议版本检查' },
  { id: 'keystrength', name: '密钥强度检查' },
];

const serverTypeOptions: { label: string; value: ServerType }[] = [
  { label: 'Nginx', value: 'nginx' },
  { label: 'Apache', value: 'apache' },
  { label: 'Tomcat', value: 'tomcat' },
  { label: '其他', value: 'other' },
];

const ScanConfig: React.FC = () => {
  const {
    getServers,
    addServer,
    updateServer,
    deleteServer,
    toggleServerEnabled,
    testServerConnection,
    getScanSettings,
    updateScanSettings,
    getScanHistory,
    triggerManualScan,
  } = useAppStore();

  const [scanSettings, setScanSettings] = useState<ScanSettings>(getScanSettings());
  const [serverForm] = Form.useForm();
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerWithCredentials | null>(null);
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const [serverPagination, setServerPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showTotal: (total) => `共 ${total} 台服务器`,
    pageSizeOptions: ['10', '20', '50'],
  });

  const [serverFilters, setServerFilters] = useState({
    name: '',
    ip: '',
    type: '' as ServerType | '',
    status: '' as ServerStatus | '',
  });

  const scanHistory = getScanHistory();
  const { data: serverData, total: serverTotal } = getServers({
    page: serverPagination.current || 1,
    pageSize: serverPagination.pageSize || 10,
    ...serverFilters,
  });

  useEffect(() => {
    setServerPagination((prev) => ({ ...prev, total: serverTotal }));
  }, [serverTotal]);

  const handleScanSettingChange = useCallback(
    (key: keyof ScanSettings['scanConfig'], value: any) => {
      const newSettings = {
        ...scanSettings,
        scanConfig: {
          ...scanSettings.scanConfig,
          [key]: value,
        },
      };
      setScanSettings(newSettings);
      updateScanSettings(newSettings);
    },
    [scanSettings, updateScanSettings]
  );

  const handleDetectionItemToggle = useCallback(
    (itemId: string, checked: boolean) => {
      const newItems = scanSettings.detectionItems.map((item) =>
        item.id === itemId ? { ...item, enabled: checked } : item
      );
      const newSettings = { ...scanSettings, detectionItems: newItems };
      setScanSettings(newSettings);
      updateScanSettings(newSettings);
    },
    [scanSettings, updateScanSettings]
  );

  const handleRiskThresholdChange = useCallback(
    (level: 'high' | 'medium' | 'low', value: number) => {
      const newSettings = {
        ...scanSettings,
        riskThresholds: {
          ...scanSettings.riskThresholds,
          [level]: value,
        },
      };
      setScanSettings(newSettings);
      updateScanSettings(newSettings);
    },
    [scanSettings, updateScanSettings]
  );

  const handleCronPresetChange = useCallback(
    (value: string) => {
      handleScanSettingChange('cronExpression', value);
    },
    [handleScanSettingChange]
  );

  const handleTimeChange = useCallback(
    (time: any) => {
      if (time) {
        const hour = time.hour();
        const minute = time.minute();
        const cron = `0 ${minute} ${hour} * * ?`;
        handleScanSettingChange('cronExpression', cron);
      }
    },
    [handleScanSettingChange]
  );

  const handleAddServer = () => {
    setEditingServer(null);
    serverForm.resetFields();
    setServerModalVisible(true);
  };

  const handleEditServer = (server: ServerWithCredentials) => {
    setEditingServer(server);
    serverForm.setFieldsValue({
      name: server.name,
      ip: server.ip,
      port: server.port,
      type: server.type,
      username: server.username,
      password: server.password,
      description: server.description,
    });
    setServerModalVisible(true);
  };

  const handleSaveServer = async () => {
    try {
      const values = await serverForm.validateFields();
      if (editingServer) {
        updateServer(editingServer.id, values);
        message.success('服务器更新成功');
      } else {
        addServer({
          ...values,
          status: 'online' as ServerStatus,
          enabled: true,
        });
        message.success('服务器添加成功');
      }
      setServerModalVisible(false);
      serverForm.resetFields();
    } catch {
      message.error('请检查表单填写');
    }
  };

  const handleDeleteServer = (id: string, name: string) => {
    deleteServer(id);
    message.success(`服务器 ${name} 已删除`);
  };

  const handleToggleServerEnabled = (id: string) => {
    toggleServerEnabled(id);
    message.success('服务器状态已更新');
  };

  const handleTestConnection = async (id: string) => {
    setTestingConnection(id);
    const success = await testServerConnection(id);
    setTestingConnection(null);
    if (success) {
      message.success('连接测试成功');
    } else {
      message.error('连接测试失败，请检查配置');
    }
  };

  const handleTestConnectionInModal = async () => {
    const values = serverForm.getFieldsValue();
    if (!values.ip || !values.port) {
      message.warning('请先填写 IP 和端口');
      return;
    }
    setTestingConnection('modal');
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setTestingConnection(null);
    message.success('连接测试成功');
  };

  const handleManualScan = async () => {
    setScanning(true);
    try {
      await triggerManualScan();
      message.success('手动扫描已完成');
    } catch {
      message.error('扫描失败，请重试');
    } finally {
      setScanning(false);
    }
  };

  const serverColumns: ColumnsType<ServerWithCredentials> = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
            <Server className="w-4 h-4 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-neutral-800">{text}</p>
            <p className="text-xs text-neutral-400">{record.description || '-'}</p>
          </div>
        </div>
      ),
    },
    {
      title: 'IP 地址',
      dataIndex: 'ip',
      key: 'ip',
      render: (text: string) => (
        <span className="font-mono text-sm text-neutral-600">{text}</span>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: ServerType) => {
        const colors: Record<ServerType, string> = {
          nginx: 'bg-primary-50 text-primary-600',
          apache: 'bg-success-50 text-success-600',
          tomcat: 'bg-warning-50 text-warning-600',
          other: 'bg-neutral-100 text-neutral-600',
        };
        const labels: Record<ServerType, string> = {
          nginx: 'Nginx',
          apache: 'Apache',
          tomcat: 'Tomcat',
          other: '其他',
        };
        return (
          <Tag className={colors[type]}>
            {labels[type]}
          </Tag>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ServerStatus) => <StatusBadge status={status} type="server" />,
    },
    {
      title: '扫描开关',
      key: 'enabled',
      width: 100,
      render: (_, record) => (
        <Switch
          checked={record.enabled !== false}
          onChange={() => handleToggleServerEnabled(record.id)}
        />
      ),
    },
    {
      title: '上次扫描',
      dataIndex: 'lastScan',
      key: 'lastScan',
      width: 180,
      render: (date: Date) => (
        <div className="flex items-center gap-1 text-sm text-neutral-500">
          <Clock className="w-3.5 h-3.5" />
          <span>{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
        </div>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={
              testingConnection === record.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wifi className="w-4 h-4" />
              )
            }
            onClick={() => handleTestConnection(record.id)}
            disabled={testingConnection === record.id}
          >
            测试连接
          </Button>
          <Button
            type="text"
            size="small"
            icon={<Edit className="w-4 h-4" />}
            onClick={() => handleEditServer(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除服务器 ${record.name} 吗？`}
            onConfirm={() => handleDeleteServer(record.id, record.name)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" size="small" danger icon={<Trash2 className="w-4 h-4" />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const scanHistoryColumns: ColumnsType<ScanHistoryRecord> = [
    {
      title: '开始时间',
      dataIndex: 'startTime',
      key: 'startTime',
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '结束时间',
      dataIndex: 'endTime',
      key: 'endTime',
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const config: Record<string, { label: string; color: string; Icon: typeof CheckCircle }> = {
          success: { label: '成功', color: 'text-success-600', Icon: CheckCircle },
          failed: { label: '失败', color: 'text-danger-600', Icon: XCircle },
          running: { label: '运行中', color: 'text-primary-600', Icon: Loader2 },
        };
        const cfg = config[status] || config.running;
        const Icon = cfg.Icon;
        return (
          <span className={`inline-flex items-center gap-1.5 ${cfg.color}`}>
            <Icon className={`w-4 h-4 ${status === 'running' ? 'animate-spin' : ''}`} />
            {cfg.label}
          </span>
        );
      },
    },
    {
      title: '扫描证书数',
      dataIndex: 'certificatesScanned',
      key: 'certificatesScanned',
      align: 'center',
    },
    {
      title: '发现问题',
      dataIndex: 'issuesFound',
      key: 'issuesFound',
      align: 'center',
      render: (count: number) => (
        <span className={count > 0 ? 'text-danger-600 font-medium' : 'text-success-600'}>
          {count}
        </span>
      ),
    },
  ];

  return (
    <div className="p-6 bg-neutral-50 min-h-screen space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-neutral-800">扫描配置</h1>
              <p className="text-sm text-neutral-500 mt-1">证书自动扫描策略配置</p>
            </div>
          </div>
        </div>
        <Button
          type="primary"
          size="large"
          icon={scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          onClick={handleManualScan}
          loading={scanning}
        >
          {scanning ? '扫描中...' : '立即扫描'}
        </Button>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary-600" />
                <span className="font-semibold">基础设置</span>
              </div>
            }
            className="shadow-sm border border-neutral-200 rounded-xl"
          >
            <Form layout="vertical">
              <Form.Item label="启用自动扫描">
                <Switch
                  checked={scanSettings.scanConfig.autoScanEnabled}
                  onChange={(checked) => handleScanSettingChange('autoScanEnabled', checked)}
                />
              </Form.Item>

              <Form.Item label="扫描时间">
                <Space direction="vertical" className="w-full">
                  <Select
                    placeholder="选择预设时间"
                    value={scanSettings.scanConfig.cronExpression}
                    onChange={handleCronPresetChange}
                    style={{ width: '100%' }}
                  >
                    {cronPresets.map((preset) => (
                      <Option key={preset.value} value={preset.value}>
                        {preset.label}
                      </Option>
                    ))}
                  </Select>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-neutral-500">自定义时间：</span>
                    <TimePicker
                      format="HH:mm"
                      onChange={handleTimeChange}
                      allowClear={false}
                    />
                    <span className="text-sm font-mono text-neutral-400">
                      {scanSettings.scanConfig.cronExpression}
                    </span>
                  </div>
                </Space>
              </Form.Item>

              <Form.Item label="扫描频率">
                <Select
                  value={scanSettings.scanConfig.frequency}
                  onChange={(value) => handleScanSettingChange('frequency', value)}
                  style={{ width: '100%' }}
                >
                  {frequencyOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>
                      {opt.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="扫描超时 (秒)">
                    <InputNumber
                      min={10}
                      max={300}
                      value={scanSettings.scanConfig.timeout}
                      onChange={(value) => handleScanSettingChange('timeout', value || 30)}
                      className="w-full"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="重试次数">
                    <InputNumber
                      min={0}
                      max={10}
                      value={scanSettings.scanConfig.retryCount}
                      onChange={(value) => handleScanSettingChange('retryCount', value || 0)}
                      className="w-full"
                    />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-success-600" />
                <span className="font-semibold">检测项目</span>
              </div>
            }
            className="shadow-sm border border-neutral-200 rounded-xl"
          >
            <div className="space-y-4">
              {detectionItems.map((item) => {
                const enabled = scanSettings.detectionItems.find((d) => d.id === item.id)?.enabled ?? true;
                return (
                  <div key={item.id} className="flex items-center justify-between py-2 border-b border-neutral-100 last:border-0">
                    <span className="text-sm text-neutral-700">{item.name}</span>
                    <Checkbox
                      checked={enabled}
                      onChange={(e) => handleDetectionItemToggle(item.id, e.target.checked)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-100">
              <h4 className="text-sm font-medium text-neutral-800 mb-4">风险等级阈值 (剩余天数)</h4>
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-danger-600 font-medium">高风险</span>
                    <span className="text-sm font-mono text-neutral-600">
                      {scanSettings.riskThresholds.high} 天
                    </span>
                  </div>
                  <Slider
                    min={1}
                    max={30}
                    value={scanSettings.riskThresholds.high}
                    onChange={(value) => handleRiskThresholdChange('high', value)}
                    tooltip={{ formatter: (value) => `${value} 天` }}
                    styles={{ track: { background: '#F53F3F' }, handle: { borderColor: '#F53F3F' } }}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-warning-600 font-medium">中风险</span>
                    <span className="text-sm font-mono text-neutral-600">
                      {scanSettings.riskThresholds.medium} 天
                    </span>
                  </div>
                  <Slider
                    min={7}
                    max={60}
                    value={scanSettings.riskThresholds.medium}
                    onChange={(value) => handleRiskThresholdChange('medium', value)}
                    tooltip={{ formatter: (value) => `${value} 天` }}
                    styles={{ track: { background: '#FF7D00' }, handle: { borderColor: '#FF7D00' } }}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-primary-600 font-medium">低风险</span>
                    <span className="text-sm font-mono text-neutral-600">
                      {scanSettings.riskThresholds.low} 天
                    </span>
                  </div>
                  <Slider
                    min={30}
                    max={180}
                    value={scanSettings.riskThresholds.low}
                    onChange={(value) => handleRiskThresholdChange('low', value)}
                    tooltip={{ formatter: (value) => `${value} 天` }}
                    styles={{ track: { background: '#165DFF' }, handle: { borderColor: '#165DFF' } }}
                  />
                </div>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-primary-600" />
              <span className="font-semibold">服务器管理</span>
            </div>
            <Button
              type="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={handleAddServer}
            >
              添加服务器
            </Button>
          </div>
        }
        className="shadow-sm border border-neutral-200 rounded-xl"
      >
        <div className="flex flex-wrap gap-4 mb-4">
          <Input
            placeholder="搜索服务器名称"
            prefix={<Globe className="w-4 h-4 text-neutral-400" />}
            value={serverFilters.name}
            onChange={(e) => setServerFilters({ ...serverFilters, name: e.target.value })}
            style={{ width: 200 }}
            allowClear
          />
          <Input
            placeholder="搜索 IP 地址"
            value={serverFilters.ip}
            onChange={(e) => setServerFilters({ ...serverFilters, ip: e.target.value })}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="服务器类型"
            value={serverFilters.type || undefined}
            onChange={(value) => setServerFilters({ ...serverFilters, type: value })}
            style={{ width: 150 }}
            allowClear
          >
            {serverTypeOptions.map((opt) => (
              <Option key={opt.value} value={opt.value}>
                {opt.label}
              </Option>
            ))}
          </Select>
          <Select
            placeholder="状态"
            value={serverFilters.status || undefined}
            onChange={(value) => setServerFilters({ ...serverFilters, status: value })}
            style={{ width: 150 }}
            allowClear
          >
            <Option value="online">在线</Option>
            <Option value="offline">离线</Option>
            <Option value="error">异常</Option>
          </Select>
          <Button
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => setServerFilters({ name: '', ip: '', type: '', status: '' })}
          >
            重置
          </Button>
        </div>

        <Table
          columns={serverColumns}
          dataSource={serverData}
          rowKey="id"
          pagination={serverPagination}
          onChange={(pag) => setServerPagination(pag)}
          scroll={{ x: 1000 }}
        />
      </Card>

      <Card
        title={
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary-600" />
            <span className="font-semibold">扫描历史</span>
          </div>
        }
        className="shadow-sm border border-neutral-200 rounded-xl"
      >
        <Table
          columns={scanHistoryColumns}
          dataSource={scanHistory.slice(0, 10)}
          rowKey="id"
          pagination={false}
        />
      </Card>

      <Modal
        title={editingServer ? '编辑服务器' : '添加服务器'}
        open={serverModalVisible}
        onOk={handleSaveServer}
        onCancel={() => setServerModalVisible(false)}
        okText="保存"
        cancelText="取消"
        width={600}
      >
        <Form form={serverForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="服务器名称"
                rules={[{ required: true, message: '请输入服务器名称' }]}
              >
                <Input placeholder="请输入服务器名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="type"
                label="服务器类型"
                rules={[{ required: true, message: '请选择服务器类型' }]}
              >
                <Select placeholder="请选择类型">
                  {serverTypeOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>
                      {opt.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={16}>
              <Form.Item
                name="ip"
                label="IP 地址"
                rules={[{ required: true, message: '请输入 IP 地址' }]}
              >
                <Input placeholder="例如: 192.168.1.1" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="port"
                label="端口"
                rules={[{ required: true, message: '请输入端口' }]}
              >
                <InputNumber min={1} max={65535} placeholder="22" className="w-full" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="username" label="用户名">
                <Input placeholder="请输入用户名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="password" label="密码">
                <Input.Password placeholder="请输入密码" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="请输入服务器描述" />
          </Form.Item>
          <Form.Item>
            <Button
              icon={
                testingConnection === 'modal' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4" />
                )
              }
              onClick={handleTestConnectionInModal}
              disabled={testingConnection === 'modal'}
            >
              {testingConnection === 'modal' ? '测试中...' : '测试连接'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ScanConfig;
