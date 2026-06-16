import React, { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import {
  Card,
  Form,
  Table,
  Button,
  Input,
  Select,
  InputNumber,
  Modal,
  Drawer,
  Space,
  Row,
  Col,
  Tag,
  message,
  Popconfirm,
  Tabs,
  List,
  Typography,
  Checkbox,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
  Server,
  Plus,
  Edit,
  Trash2,
  Wifi,
  Eye,
  Globe,
  Shield,
  Clock,
  History,
  RefreshCw,
  Loader2,
  ChevronRight,
  FileText,
  XCircle,
  CheckCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/StatusBadge';
import RiskBadge from '@/components/RiskBadge';
import type {
  ServerWithCredentials,
  ServerType,
  ServerStatus,
  Certificate,
  DeployRecord,
  ScanRecord,
} from '@/types';

const { Option } = Select;
const { TextArea } = Input;
const { Title, Text } = Typography;

const serverTypeOptions: { label: string; value: ServerType }[] = [
  { label: 'Nginx', value: 'nginx' },
  { label: 'Apache', value: 'apache' },
  { label: 'Tomcat', value: 'tomcat' },
  { label: '其他', value: 'other' },
];

const ServerList: React.FC = () => {
  const {
    getServers,
    addServer,
    updateServer,
    deleteServer,
    testServerConnection,
    getServerCertificates,
    getServerDeployRecords,
    getServerScanRecords,
    getCertificates,
  } = useAppStore();

  const [serverForm] = Form.useForm();
  const [serverModalVisible, setServerModalVisible] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerWithCredentials | null>(null);
  const [detailDrawerVisible, setDetailDrawerVisible] = useState(false);
  const [selectedServer, setSelectedServer] = useState<ServerWithCredentials | null>(null);
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [batchTesting, setBatchTesting] = useState(false);

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showTotal: (total) => `共 ${total} 台服务器`,
    pageSizeOptions: ['10', '20', '50', '100'],
  });

  const [filters, setFilters] = useState({
    name: '',
    ip: '',
    type: '' as ServerType | '',
    status: '' as ServerStatus | '',
  });

  const { data: serverData, total: serverTotal } = getServers({
    page: pagination.current || 1,
    pageSize: pagination.pageSize || 10,
    ...filters,
  });

  useEffect(() => {
    setPagination((prev) => ({ ...prev, total: serverTotal }));
  }, [serverTotal]);

  const serverCertificates = selectedServer
    ? getServerCertificates(selectedServer.id)
    : [];
  const serverDeployRecords = selectedServer
    ? getServerDeployRecords(selectedServer.id)
    : [];
  const serverScanRecords = selectedServer
    ? getServerScanRecords(selectedServer.id)
    : [];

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
    setSelectedRowKeys([]);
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

  const handleViewDetail = (server: ServerWithCredentials) => {
    setSelectedServer(server);
    setDetailDrawerVisible(true);
  };

  const handleViewCertificates = (server: ServerWithCredentials) => {
    setSelectedServer(server);
    setDetailDrawerVisible(true);
  };

  const handleBatchDelete = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要删除的服务器');
      return;
    }
    Modal.confirm({
      title: '确认批量删除',
      content: `确定要删除选中的 ${selectedRowKeys.length} 台服务器吗？此操作不可恢复。`,
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        selectedRowKeys.forEach((key) => {
          deleteServer(key.toString());
        });
        message.success(`已删除 ${selectedRowKeys.length} 台服务器`);
        setSelectedRowKeys([]);
      },
    });
  };

  const handleBatchTestConnection = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要测试的服务器');
      return;
    }
    setBatchTesting(true);
    let successCount = 0;
    for (const key of selectedRowKeys) {
      const success = await testServerConnection(key.toString());
      if (success) successCount++;
    }
    setBatchTesting(false);
    message.success(`测试完成：${successCount}/${selectedRowKeys.length} 台服务器连接成功`);
  };

  const handleTableChange: (
    pag: TablePaginationConfig
  ) => void = (pag) => {
    setPagination(pag);
  };

  const getServerTypeColor = (type: ServerType) => {
    const colors: Record<ServerType, string> = {
      nginx: 'bg-primary-50 text-primary-600',
      apache: 'bg-success-50 text-success-600',
      tomcat: 'bg-warning-50 text-warning-600',
      other: 'bg-neutral-100 text-neutral-600',
    };
    return colors[type];
  };

  const getServerTypeLabel = (type: ServerType) => {
    const labels: Record<ServerType, string> = {
      nginx: 'Nginx',
      apache: 'Apache',
      tomcat: 'Tomcat',
      other: '其他',
    };
    return labels[type];
  };

  const columns: ColumnsType<ServerWithCredentials> = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text: string, record) => (
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
            <Server className="w-5 h-5 text-primary-600" />
          </div>
          <div className="min-w-0">
            <p
              className="font-medium text-neutral-800 truncate cursor-pointer hover:text-primary-600"
              onClick={() => handleViewDetail(record)}
            >
              {text}
            </p>
            <p className="text-xs text-neutral-400 truncate">{record.description || '-'}</p>
          </div>
        </div>
      ),
    },
    {
      title: 'IP 地址',
      dataIndex: 'ip',
      key: 'ip',
      width: 150,
      render: (text: string) => (
        <span className="font-mono text-sm text-neutral-600">{text}</span>
      ),
    },
    {
      title: '端口',
      dataIndex: 'port',
      key: 'port',
      width: 80,
      align: 'center',
      render: (port: number) => (
        <span className="font-mono text-sm text-neutral-600">{port}</span>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: ServerType) => (
        <Tag className={getServerTypeColor(type)}>{getServerTypeLabel(type)}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ServerStatus) => <StatusBadge status={status} type="server" />,
    },
    {
      title: '上次扫描',
      dataIndex: 'lastScan',
      key: 'lastScan',
      width: 160,
      render: (date: Date) => (
        <div className="flex items-center gap-1 text-sm text-neutral-500">
          <Clock className="w-3.5 h-3.5" />
          <span>{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
        </div>
      ),
    },
    {
      title: '证书数量',
      key: 'certCount',
      width: 100,
      align: 'center',
      render: (_, record) => {
        const count = getServerCertificates(record.id).length;
        return (
          <div className="flex items-center justify-center gap-1">
            <Shield className="w-4 h-4 text-neutral-400" />
            <span className="font-medium text-neutral-700">{count}</span>
          </div>
        );
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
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
            icon={<Eye className="w-4 h-4" />}
            onClick={() => handleViewDetail(record)}
          >
            查看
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
            description={`确定要删除服务器 ${record.name} 吗？此操作不可恢复。`}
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

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
  };

  const renderServerInfo = () => {
    if (!selectedServer) return null;
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center">
            <Server className="w-8 h-8 text-primary-600" />
          </div>
          <div>
            <Title level={4} className="!mb-0">
              {selectedServer.name}
            </Title>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={selectedServer.status} type="server" />
              <Tag className={getServerTypeColor(selectedServer.type)}>
                {getServerTypeLabel(selectedServer.type)}
              </Tag>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-50">
            <Text type="secondary" className="text-xs">
              IP 地址
            </Text>
            <p className="font-mono font-medium text-neutral-800 mt-1">
              {selectedServer.ip}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-neutral-50">
            <Text type="secondary" className="text-xs">
              端口
            </Text>
            <p className="font-mono font-medium text-neutral-800 mt-1">
              {selectedServer.port}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-neutral-50">
            <Text type="secondary" className="text-xs">
              用户名
            </Text>
            <p className="font-medium text-neutral-800 mt-1">
              {selectedServer.username || '-'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-neutral-50">
            <Text type="secondary" className="text-xs">
              上次扫描
            </Text>
            <p className="font-medium text-neutral-800 mt-1">
              {dayjs(selectedServer.lastScan).format('YYYY-MM-DD HH:mm')}
            </p>
          </div>
        </div>

        {selectedServer.description && (
          <div className="p-4 rounded-xl bg-neutral-50">
            <Text type="secondary" className="text-xs">
              描述
            </Text>
            <p className="text-sm text-neutral-700 mt-1">{selectedServer.description}</p>
          </div>
        )}

        <div className="flex gap-3">
          <Button
            type="primary"
            icon={<Wifi className="w-4 h-4" />}
            onClick={() => handleTestConnection(selectedServer.id)}
            loading={testingConnection === selectedServer.id}
          >
            测试连接
          </Button>
          <Button
            icon={<Edit className="w-4 h-4" />}
            onClick={() => {
              handleEditServer(selectedServer);
              setDetailDrawerVisible(false);
            }}
          >
            编辑服务器
          </Button>
          <Button
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => message.info('正在刷新服务器信息...')}
          >
            刷新
          </Button>
        </div>
      </div>
    );
  };

  const renderCertificates = () => {
    const certs = serverCertificates.slice(0, 10);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Text type="secondary" className="text-sm">
            共 {serverCertificates.length} 个证书
          </Text>
        </div>
        {certs.length === 0 ? (
          <div className="text-center py-12 text-neutral-400">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无部署证书</p>
          </div>
        ) : (
          <List
            dataSource={certs}
            renderItem={(cert) => (
              <List.Item
                className="p-3 hover:bg-neutral-50 rounded-xl transition-colors border border-neutral-100 mb-2 cursor-pointer"
                onClick={() => message.info(`查看证书详情: ${cert.domain}`)}
              >
                <List.Item.Meta
                  avatar={
                    <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-primary-600" />
                    </div>
                  }
                  title={
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-800">{cert.domain}</span>
                      <RiskBadge level={cert.riskLevel} />
                    </div>
                  }
                  description={
                    <div className="flex items-center gap-4 text-xs text-neutral-500">
                      <span>
                        有效期至 {dayjs(cert.validTo).format('YYYY-MM-DD')}
                      </span>
                      <StatusBadge status={cert.status} type="certificate" size="sm" />
                    </div>
                  }
                />
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </List.Item>
            )}
          />
        )}
      </div>
    );
  };

  const renderDeployHistory = () => {
    const records = serverDeployRecords.slice(0, 10);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Text type="secondary" className="text-sm">
            共 {serverDeployRecords.length} 条部署记录
          </Text>
        </div>
        {records.length === 0 ? (
          <div className="text-center py-12 text-neutral-400">
            <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无部署记录</p>
          </div>
        ) : (
          <List
            dataSource={records}
            renderItem={(record: DeployRecord) => (
              <List.Item className="p-3 rounded-xl border border-neutral-100 mb-2">
                <List.Item.Meta
                  avatar={
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        record.status === 'success'
                          ? 'bg-success-50'
                          : record.status === 'failed'
                          ? 'bg-danger-50'
                          : 'bg-warning-50'
                      }`}
                    >
                      {record.status === 'success' ? (
                        <CheckCircle className="w-5 h-5 text-success-600" />
                      ) : record.status === 'failed' ? (
                        <XCircle className="w-5 h-5 text-danger-600" />
                      ) : (
                        <RefreshCw className="w-5 h-5 text-warning-600" />
                      )}
                    </div>
                  }
                  title={
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-800">
                        {record.certificate?.domain}
                      </span>
                      <StatusBadge status={record.status} type="deploy" size="sm" />
                    </div>
                  }
                  description={
                    <div className="flex items-center gap-4 text-xs text-neutral-500">
                      <span>部署者: {record.deployer?.realName || '-'}</span>
                      <span>{dayjs(record.deployedAt).format('YYYY-MM-DD HH:mm')}</span>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>
    );
  };

  const renderScanHistory = () => {
    const records = serverScanRecords.slice(0, 10);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Text type="secondary" className="text-sm">
            共 {serverScanRecords.length} 条扫描记录
          </Text>
        </div>
        {records.length === 0 ? (
          <div className="text-center py-12 text-neutral-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无扫描记录</p>
          </div>
        ) : (
          <List
            dataSource={records}
            renderItem={(record: ScanRecord) => (
              <List.Item className="p-3 rounded-xl border border-neutral-100 mb-2">
                <List.Item.Meta
                  avatar={
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        record.isValid ? 'bg-success-50' : 'bg-danger-50'
                      }`}
                    >
                      {record.isValid ? (
                        <CheckCircle className="w-5 h-5 text-success-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-danger-600" />
                      )}
                    </div>
                  }
                  title={
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-800">
                        {record.certificate?.domain}
                      </span>
                      <RiskBadge level={record.riskLevel} />
                    </div>
                  }
                  description={
                    <div className="flex items-center gap-4 text-xs text-neutral-500">
                      <span>安全等级: {record.securityLevel}</span>
                      <span>{dayjs(record.scannedAt).format('YYYY-MM-DD HH:mm')}</span>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>
    );
  };

  const drawerTabs = [
    {
      key: 'info',
      label: '基本信息',
      children: renderServerInfo(),
    },
    {
      key: 'certificates',
      label: `部署证书 (${serverCertificates.length})`,
      children: renderCertificates(),
    },
    {
      key: 'deploy',
      label: `部署历史 (${serverDeployRecords.length})`,
      children: renderDeployHistory(),
    },
    {
      key: 'scan',
      label: `扫描记录 (${serverScanRecords.length})`,
      children: renderScanHistory(),
    },
  ];

  return (
    <div className="p-6 bg-neutral-50 min-h-screen space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success-500 flex items-center justify-center">
              <Server className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-neutral-800">服务器管理</h1>
              <p className="text-sm text-neutral-500 mt-1">证书部署服务器管理</p>
            </div>
          </div>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<Plus className="w-4 h-4" />}
          onClick={handleAddServer}
        >
          添加服务器
        </Button>
      </div>

      <Card className="shadow-sm border border-neutral-200 rounded-xl">
        <div className="flex flex-wrap gap-4 mb-4">
          <Input
            placeholder="搜索服务器名称"
            prefix={<Globe className="w-4 h-4 text-neutral-400" />}
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            style={{ width: 200 }}
            allowClear
          />
          <Input
            placeholder="搜索 IP 地址"
            value={filters.ip}
            onChange={(e) => setFilters({ ...filters, ip: e.target.value })}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="服务器类型"
            value={filters.type || undefined}
            onChange={(value) => setFilters({ ...filters, type: value })}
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
            value={filters.status || undefined}
            onChange={(value) => setFilters({ ...filters, status: value })}
            style={{ width: 150 }}
            allowClear
          >
            <Option value="online">在线</Option>
            <Option value="offline">离线</Option>
            <Option value="error">异常</Option>
          </Select>
          <Button
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => setFilters({ name: '', ip: '', type: '', status: '' })}
          >
            重置
          </Button>
        </div>

        <div className="flex items-center gap-4 mb-4 p-3 bg-neutral-50 rounded-lg">
          <span className="text-sm text-neutral-500">
            已选择 <span className="font-semibold text-primary-600">{selectedRowKeys.length}</span> 项
          </span>
          {selectedRowKeys.length > 0 && (
            <>
              <Button
                icon={
                  batchTesting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wifi className="w-4 h-4" />
                  )
                }
                onClick={handleBatchTestConnection}
                loading={batchTesting}
              >
                批量测试连接
              </Button>
              <Popconfirm
                title="确认批量删除"
                description={`确定要删除选中的 ${selectedRowKeys.length} 台服务器吗？`}
                onConfirm={handleBatchDelete}
                okText="删除"
                cancelText="取消"
                okButtonProps={{ danger: true }}
              >
                <Button danger icon={<Trash2 className="w-4 h-4" />}>
                  批量删除
                </Button>
              </Popconfirm>
            </>
          )}
        </div>

        <Table
          rowSelection={rowSelection}
          columns={columns}
          dataSource={serverData}
          rowKey="id"
          pagination={pagination}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          className="border-0"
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

      <Drawer
        title={
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-primary-600" />
            <span className="font-semibold">服务器详情</span>
          </div>
        }
        placement="right"
        width={720}
        open={detailDrawerVisible}
        onClose={() => setDetailDrawerVisible(false)}
        extra={
          <Space>
            <Button onClick={() => setDetailDrawerVisible(false)}>关闭</Button>
          </Space>
        }
      >
        <Tabs items={drawerTabs} defaultActiveKey="info" />
      </Drawer>
    </div>
  );
};

export default ServerList;
