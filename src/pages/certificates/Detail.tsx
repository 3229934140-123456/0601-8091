import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Tabs,
  Table,
  Button,
  Space,
  Tag,
  Descriptions,
  Spin,
  Empty,
  Tooltip,
  Modal,
  message,
  Typography,
} from 'antd';
import {
  ArrowLeft,
  Copy,
  Check,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Server,
  Upload,
  RotateCcw,
  Trash2,
  Globe,
  Calendar,
  User,
  Key,
  Fingerprint,
  Lock,
  AlertCircle,
  ChevronRight,
  Minus,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useAppStore } from '../../store';
import RiskBadge from '../../components/RiskBadge';
import StatusBadge from '../../components/StatusBadge';
import type { Certificate, CertificateChain } from '../../types';

const { Title, Text } = Typography;

const securityLevelColors: Record<string, string> = {
  'A+': 'text-success-600 bg-success-50',
  'A': 'text-success-600 bg-success-50',
  'B': 'text-primary-600 bg-primary-50',
  'C': 'text-warning-600 bg-warning-50',
  'D': 'text-warning-600 bg-warning-50',
  'F': 'text-danger-600 bg-danger-50',
};

const Detail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(true);
  const [copiedFingerprint, setCopiedFingerprint] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const {
    getCertificateById,
    getDeployRecords,
    getScanRecords,
    users,
    deleteCertificate,
    setLoading: setStoreLoading,
  } = useAppStore();

  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [deployRecords, setDeployRecords] = useState<any[]>([]);
  const [scanRecords, setScanRecords] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setStoreLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 500));

      if (id) {
        const cert = getCertificateById(id);
        if (cert) {
          setCertificate(cert);
          setDeployRecords(getDeployRecords(id));
          setScanRecords(getScanRecords(id));
        }
      }

      setLoading(false);
      setStoreLoading(false);
    };

    fetchData();
  }, [id, getCertificateById, getDeployRecords, getScanRecords, setStoreLoading]);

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

  const handleDeploy = () => {
    messageApi.info('部署功能开发中...');
  };

  const handleVerify = () => {
    messageApi.info('验证功能开发中...');
  };

  const handleRollback = () => {
    messageApi.info('回滚功能开发中...');
  };

  const handleDelete = () => {
    setDeleteModalVisible(true);
  };

  const confirmDelete = () => {
    if (id) {
      deleteCertificate(id);
      messageApi.success('证书删除成功');
      setDeleteModalVisible(false);
      navigate('/certificates');
    }
  };

  const getCreatedByName = (userId: string): string => {
    const user = users.find((u) => u.id === userId);
    return user?.realName || '未知用户';
  };

  const renderCertificateChain = (chain: CertificateChain[]) => {
    const sortedChain = [...chain].sort((a, b) => a.position - b.position);

    return (
      <div className="space-y-4">
        {sortedChain.map((item, index) => {
          const isRoot = item.isRoot;
          const isLeaf = index === 0;
          const isValid = dayjs(item.validTo).isAfter(dayjs());

          return (
            <div key={item.id} className="relative">
              {index < sortedChain.length - 1 && (
                <div className="absolute left-6 top-16 bottom-0 w-0.5 bg-neutral-200 z-0" />
              )}
              <div className="relative z-10 flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  isRoot ? 'bg-primary-100 text-primary-600' :
                  isValid ? 'bg-success-100 text-success-600' : 'bg-danger-100 text-danger-600'
                }`}>
                  {isRoot ? <Shield className="w-6 h-6" /> :
                   isLeaf ? <Globe className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                </div>
                <div className="flex-1 stat-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Text strong className="text-base">
                        {isRoot ? '根证书' : isLeaf ? '服务器证书' : `中间证书 ${item.position}`}
                      </Text>
                      {isRoot && <Tag color="blue">根证书</Tag>}
                      {isLeaf && <Tag color="green">服务器证书</Tag>}
                      {!isRoot && !isLeaf && <Tag color="gold">中间证书</Tag>}
                    </div>
                    <StatusBadge status={isValid ? 'active' : 'expired'} size="sm" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <Text type="secondary" className="text-xs">主题 (CN)</Text>
                      <p className="font-mono text-neutral-800 mt-0.5 truncate" title={item.subject}>
                        {item.subject}
                      </p>
                    </div>
                    <div>
                      <Text type="secondary" className="text-xs">颁发者 (Issuer)</Text>
                      <p className="font-mono text-neutral-800 mt-0.5 truncate" title={item.issuer}>
                        {item.issuer}
                      </p>
                    </div>
                    <div>
                      <Text type="secondary" className="text-xs">有效期开始</Text>
                      <p className="text-neutral-800 mt-0.5">
                        <Calendar className="w-3 h-3 inline mr-1 text-neutral-400" />
                        {dayjs(item.validFrom).format('YYYY-MM-DD')}
                      </p>
                    </div>
                    <div>
                      <Text type="secondary" className="text-xs">有效期结束</Text>
                      <p className={`mt-0.5 ${isValid ? 'text-neutral-800' : 'text-danger-600'}`}>
                        <Calendar className="w-3 h-3 inline mr-1 text-neutral-400" />
                        {dayjs(item.validTo).format('YYYY-MM-DD')}
                        {!isValid && <AlertCircle className="w-3 h-3 inline ml-1" />}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              {index < sortedChain.length - 1 && (
                <div className="absolute left-5 top-14 z-20">
                  <ChevronRight className="w-4 h-4 text-neutral-400 rotate-90" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const deployColumns = [
    {
      title: '服务器',
      dataIndex: 'server',
      key: 'server',
      render: (_: any, record: any) => (
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-neutral-400" />
          <span>{record.server?.name || '-'}</span>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <StatusBadge status={status as any} size="sm" />,
    },
    {
      title: '部署人',
      dataIndex: 'deployer',
      key: 'deployer',
      render: (deployer: any) => deployer?.realName || '-',
    },
    {
      title: '部署时间',
      dataIndex: 'deployedAt',
      key: 'deployedAt',
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '错误信息',
      dataIndex: 'errorMessage',
      key: 'errorMessage',
      render: (msg: string) => msg || '-',
    },
  ];

  const scanColumns = [
    {
      title: '服务器',
      dataIndex: 'server',
      key: 'server',
      render: (_: any, record: any) => (
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-neutral-400" />
          <span>{record.server?.name || '-'}</span>
        </div>
      ),
    },
    {
      title: '证书有效',
      dataIndex: 'isValid',
      key: 'isValid',
      render: (valid: boolean) => (
        <Tag color={valid ? 'success' : 'error'}>
          {valid ? '有效' : '无效'}
        </Tag>
      ),
    },
    {
      title: '证书链有效',
      dataIndex: 'chainValid',
      key: 'chainValid',
      render: (valid: boolean) => (
        <Tag color={valid ? 'success' : 'error'}>
          {valid ? '有效' : '无效'}
        </Tag>
      ),
    },
    {
      title: '安全级别',
      dataIndex: 'securityLevel',
      key: 'securityLevel',
      render: (level: string) => (
        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-sm ${securityLevelColors[level] || 'bg-neutral-100 text-neutral-600'}`}>
          {level}
        </span>
      ),
    },
    {
      title: '风险等级',
      dataIndex: 'riskLevel',
      key: 'riskLevel',
      render: (level: string) => <RiskBadge level={level as any} size="sm" />,
    },
    {
      title: '扫描时间',
      dataIndex: 'scannedAt',
      key: 'scannedAt',
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
  ];

  const serverColumns = [
    {
      title: '服务器名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => (
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-neutral-400" />
          <span>{name}</span>
        </div>
      ),
    },
    {
      title: 'IP 地址',
      dataIndex: 'ip',
      key: 'ip',
      render: (ip: string) => <span className="font-mono">{ip}</span>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => (
        <Tag color="blue">{type.toUpperCase()}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <StatusBadge status={status as any} size="sm" />,
    },
  ];

  const tabItems = [
    {
      key: 'deploy',
      label: '部署记录',
      children: (
        <Table
          columns={deployColumns}
          dataSource={deployRecords}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: <Empty description="暂无部署记录" /> }}
        />
      ),
    },
    {
      key: 'scan',
      label: '扫描记录',
      children: (
        <Table
          columns={scanColumns}
          dataSource={scanRecords}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: <Empty description="暂无扫描记录" /> }}
        />
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="space-y-6">
        <Button
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/certificates')}
        >
          返回列表
        </Button>
        <Card>
          <Empty description="证书不存在或已被删除" />
        </Card>
      </div>
    );
  }

  return (
    <>
      {contextHolder}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate('/certificates')}
            >
              返回
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <Title level={4} className="!mb-0 !text-neutral-800">
                  <Globe className="w-6 h-6 inline mr-2 text-primary-600" />
                  {certificate.domain}
                </Title>
                <StatusBadge status={certificate.status} />
                <RiskBadge level={certificate.riskLevel} />
                <span className={`inline-flex items-center justify-center w-10 h-10 rounded-xl font-bold text-base ${securityLevelColors[certificate.securityLevel]}`}>
                  {certificate.securityLevel}
                </span>
              </div>
              <p className="text-sm text-neutral-500 mt-1">
                <Fingerprint className="w-3 h-3 inline mr-1" />
                {certificate.fingerprint.slice(0, 32)}...
              </p>
            </div>
          </div>
          <Space>
            <Button
              type="primary"
              icon={<Upload className="w-4 h-4" />}
              onClick={handleDeploy}
            >
              部署证书
            </Button>
            <Button
              icon={<ShieldCheck className="w-4 h-4" />}
              onClick={handleVerify}
            >
              验证部署
            </Button>
            <Button
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleRollback}
            >
              回滚部署
            </Button>
            <Button
              danger
              icon={<Trash2 className="w-4 h-4" />}
              onClick={handleDelete}
            >
              删除证书
            </Button>
          </Space>
        </div>

        <Card title="基本信息" className="stat-card">
          <Descriptions bordered column={2} size="middle">
            <Descriptions.Item label="域名">
              <span className="font-mono">{certificate.domain}</span>
            </Descriptions.Item>
            <Descriptions.Item label="主题 (Subject)">
              <span className="font-mono text-sm">{certificate.subject}</span>
            </Descriptions.Item>
            <Descriptions.Item label="颁发者 (Issuer)">
              <span className="font-mono text-sm">{certificate.issuer}</span>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <StatusBadge status={certificate.status} />
            </Descriptions.Item>
            <Descriptions.Item label="有效期开始">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4 text-neutral-400" />
                {dayjs(certificate.validFrom).format('YYYY-MM-DD HH:mm:ss')}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="有效期结束">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4 text-neutral-400" />
                {dayjs(certificate.validTo).format('YYYY-MM-DD HH:mm:ss')}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="指纹 (SHA256)" span={2}>
              <div className="flex items-center gap-2">
                <code className="font-mono text-sm bg-neutral-100 px-2 py-1 rounded flex-1 break-all">
                  {certificate.fingerprint}
                </code>
                <Tooltip title={copiedFingerprint ? '已复制' : '复制到剪贴板'}>
                  <Button
                    type="text"
                    icon={copiedFingerprint ? <Check className="w-4 h-4 text-success-600" /> : <Copy className="w-4 h-4" />}
                    onClick={copyFingerprint}
                    size="small"
                  />
                </Tooltip>
              </div>
            </Descriptions.Item>
            <Descriptions.Item label="加密算法">
              <span className="flex items-center gap-1">
                <Key className="w-4 h-4 text-neutral-400" />
                {certificate.algorithm}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="密钥长度">
              <span className="font-mono">{certificate.keySize} 位</span>
            </Descriptions.Item>
            <Descriptions.Item label="签名算法">
              <span className="font-mono text-sm">{certificate.signatureAlgorithm}</span>
            </Descriptions.Item>
            <Descriptions.Item label="安全级别">
              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold ${securityLevelColors[certificate.securityLevel]}`}>
                {certificate.securityLevel}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="风险等级">
              <RiskBadge level={certificate.riskLevel} />
            </Descriptions.Item>
            <Descriptions.Item label="证书链状态">
              <Tag color={certificate.chainValid ? 'success' : 'error'}>
                {certificate.chainValid ? '完整有效' : '不完整'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {dayjs(certificate.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="创建人">
              <span className="flex items-center gap-1">
                <User className="w-4 h-4 text-neutral-400" />
                {getCreatedByName(certificate.createdBy)}
              </span>
            </Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title="证书链" className="stat-card">
          {certificate.chain && certificate.chain.length > 0 ? (
            renderCertificateChain(certificate.chain)
          ) : (
            <Empty description="暂无证书链信息" />
          )}
        </Card>

        <Card className="stat-card" styles={{ body: { padding: 0 } }}>
          <Tabs
            defaultActiveKey="deploy"
            items={tabItems}
            className="certificate-tabs"
          />
        </Card>

        <Card title="关联服务器" className="stat-card">
          {certificate.servers && certificate.servers.length > 0 ? (
            <Table
              columns={serverColumns}
              dataSource={certificate.servers}
              rowKey="id"
              pagination={false}
              showHeader={false}
            />
          ) : (
            <Empty description="暂无关联服务器" />
          )}
        </Card>
      </div>

      <Modal
        title="确认删除"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={() => setDeleteModalVisible(false)}
        okText="确认删除"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p className="flex items-center gap-2 text-neutral-600">
          <AlertCircle className="w-5 h-5 text-danger-500" />
          确定要删除证书 <strong className="text-neutral-800">{certificate.domain}</strong> 吗？此操作不可撤销。
        </p>
      </Modal>
    </>
  );
};

export default Detail;
