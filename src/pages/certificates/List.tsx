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
  Popconfirm,
  message,
  Dropdown,
  Tag,
} from 'antd';
import type { ColumnsType, TablePaginationConfig, TableProps } from 'antd/es/table';
import {
  Search,
  Plus,
  RefreshCw,
  Eye,
  Rocket,
  Trash2,
  Download,
  Users,
  Server,
  FilterX,
  ChevronDown,
  Globe,
  Calendar,
  Shield,
} from 'lucide-react';
import { useAppStore } from '@/store';
import RiskBadge from '@/components/RiskBadge';
import StatusBadge from '@/components/StatusBadge';
import type { Certificate, RiskLevel, CertificateStatus } from '@/types';

const { RangePicker } = DatePicker;
const { Option } = Select;

const CertificateList: React.FC = () => {
  const navigate = useNavigate();
  const { getCertificates, servers, deleteCertificate } = useAppStore();

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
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
    domain: '',
    serverId: '',
    riskLevel: '' as RiskLevel | '',
    status: '' as CertificateStatus | '',
    validToFrom: null as Date | null,
    validToTo: null as Date | null,
  });

  const [sorting, setSorting] = useState({
    sortBy: 'validTo',
    sortOrder: 'asc' as 'asc' | 'desc',
  });

  const fetchData = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      const result = getCertificates({
        page: pagination.current || 1,
        pageSize: pagination.pageSize || 10,
        sortBy: sorting.sortBy,
        sortOrder: sorting.sortOrder,
        domain: filters.domain || undefined,
        serverId: filters.serverId || undefined,
        riskLevel: filters.riskLevel || undefined,
        status: filters.status || undefined,
        validToFrom: filters.validToFrom || undefined,
        validToTo: filters.validToTo || undefined,
      });
      setPagination((prev) => ({ ...prev, total: result.total }));
      setLoading(false);
    }, 300);
  }, [pagination.current, pagination.pageSize, sorting, filters, getCertificates]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tableData = useMemo(() => {
    const result = getCertificates({
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
      domain: filters.domain || undefined,
      serverId: filters.serverId || undefined,
      riskLevel: filters.riskLevel || undefined,
      status: filters.status || undefined,
      validToFrom: filters.validToFrom || undefined,
      validToTo: filters.validToTo || undefined,
    });
    return result.data;
  }, [filters, pagination.current, pagination.pageSize, sorting, getCertificates]);

  const handleSearch = () => {
    setPagination((prev) => ({ ...prev, current: 1 }));
    fetchData();
  };

  const handleReset = () => {
    setFilters({
      domain: '',
      serverId: '',
      riskLevel: '',
      status: '',
      validToFrom: null,
      validToTo: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
    setTimeout(fetchData, 0);
    message.success('筛选条件已清空');
  };

  const handleTableChange: TableProps<Certificate>['onChange'] = (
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
    navigate(`/certificates/${id}`);
  };

  const handleDeploy = (cert: Certificate) => {
    message.info(`正在部署证书: ${cert.domain}`);
  };

  const handleDelete = (id: string, domain: string) => {
    deleteCertificate(id);
    message.success(`证书 ${domain} 已删除`);
    fetchData();
    setSelectedRowKeys([]);
  };

  const handleBatchDeploy = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要部署的证书');
      return;
    }
    message.success(`已提交 ${selectedRowKeys.length} 个证书的批量部署任务`);
    setSelectedRowKeys([]);
  };

  const handleBatchExport = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要导出的证书');
      return;
    }
    message.success(`已导出 ${selectedRowKeys.length} 个证书信息`);
    setSelectedRowKeys([]);
  };

  const handleBatchAssign = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要分配的证书');
      return;
    }
    message.success(`已分配 ${selectedRowKeys.length} 个证书`);
    setSelectedRowKeys([]);
  };

  const getDaysRemaining = (date: Date): number => {
    return Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryColor = (days: number): string => {
    if (days <= 0) return 'text-danger-600';
    if (days <= 7) return 'text-danger-600';
    if (days <= 30) return 'text-warning-600';
    return 'text-success-600';
  };

  const securityLevelColor: Record<string, string> = {
    'A+': 'bg-success-500',
    'A': 'bg-success-500',
    'B': 'bg-primary-500',
    'C': 'bg-warning-500',
    'D': 'bg-warning-600',
    'F': 'bg-danger-500',
  };

  const columns: ColumnsType<Certificate> = [
    {
      title: '域名',
      dataIndex: 'domain',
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
              {text}
            </p>
            <p className="text-xs text-neutral-400 truncate">{record.subject}</p>
          </div>
        </div>
      ),
    },
    {
      title: '颁发机构',
      dataIndex: 'issuer',
      key: 'issuer',
      width: 200,
      ellipsis: true,
      render: (text: string) => (
        <span className="text-sm text-neutral-600" title={text}>
          {text.split(',')[0]?.replace('CN=', '')}
        </span>
      ),
    },
    {
      title: '有效期',
      key: 'validity',
      width: 240,
      render: (_, record) => (
        <div className="text-sm">
          <div className="flex items-center gap-1 text-neutral-500">
            <Calendar className="w-3.5 h-3.5" />
            <span>{dayjs(record.validFrom).format('YYYY-MM-DD')}</span>
            <span className="mx-1">~</span>
            <span className={getExpiryColor(getDaysRemaining(record.validTo))}>
              {dayjs(record.validTo).format('YYYY-MM-DD')}
            </span>
          </div>
          <div className="mt-1">
            <Tag
              color={
                getDaysRemaining(record.validTo) <= 0
                  ? 'error'
                  : getDaysRemaining(record.validTo) <= 7
                  ? 'error'
                  : getDaysRemaining(record.validTo) <= 30
                  ? 'warning'
                  : 'success'
              }
              className="mr-0"
            >
              {getDaysRemaining(record.validTo) > 0
                ? `剩余 ${getDaysRemaining(record.validTo)} 天`
                : '已过期'}
            </Tag>
          </div>
        </div>
      ),
      sorter: true,
      sortOrder: sorting.sortBy === 'validTo' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
    },
    {
      title: '服务器',
      key: 'servers',
      width: 120,
      align: 'center',
      render: (_, record) => (
        <div className="flex items-center justify-center gap-1">
          <Server className="w-4 h-4 text-neutral-400" />
          <span className="text-sm font-medium text-neutral-700">{record.servers.length}</span>
        </div>
      ),
    },
    {
      title: '安全等级',
      dataIndex: 'securityLevel',
      key: 'securityLevel',
      width: 120,
      align: 'center',
      render: (level: string) => (
        <div className="flex items-center justify-center gap-1">
          <Shield className="w-4 h-4 text-neutral-400" />
          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-white font-bold text-sm ${securityLevelColor[level] || 'bg-neutral-400'}`}
          >
            {level}
          </span>
        </div>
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
      render: (status: CertificateStatus) => <StatusBadge status={status} />,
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
            icon={<Rocket className="w-4 h-4" />}
            onClick={() => handleDeploy(record)}
          >
            部署
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除证书 ${record.domain} 吗？此操作不可恢复。`}
            onConfirm={() => handleDelete(record.id, record.domain)}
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

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys: React.Key[]) => {
      setSelectedRowKeys(newSelectedRowKeys);
    },
  };

  const batchMenuItems = [
    {
      key: 'deploy',
      icon: <Rocket className="w-4 h-4" />,
      label: '批量部署',
      onClick: handleBatchDeploy,
    },
    {
      key: 'export',
      icon: <Download className="w-4 h-4" />,
      label: '批量导出',
      onClick: handleBatchExport,
    },
    {
      key: 'assign',
      icon: <Users className="w-4 h-4" />,
      label: '批量分配',
      onClick: handleBatchAssign,
    },
  ];

  return (
    <div className="p-6 bg-neutral-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">SSL证书管理</h1>
            <p className="text-sm text-neutral-500 mt-1">管理和监控所有SSL证书的生命周期</p>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/certificates/apply')}
          >
            申请证书
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-5 mb-6">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8} lg={6}>
            <Input
              placeholder="搜索域名"
              prefix={<Search className="w-4 h-4 text-neutral-400" />}
              value={filters.domain}
              onChange={(e) => setFilters({ ...filters, domain: e.target.value })}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="选择服务器"
              value={filters.serverId || undefined}
              onChange={(value) => setFilters({ ...filters, serverId: value })}
              allowClear
              style={{ width: '100%' }}
              showSearch
              optionFilterProp="label"
            >
              {servers.map((server) => (
                <Option key={server.id} value={server.id} label={server.name}>
                  <div className="flex items-center justify-between">
                    <span>{server.name}</span>
                    <span className="text-xs text-neutral-400">{server.ip}</span>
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
              placeholder="证书状态"
              value={filters.status || undefined}
              onChange={(value) => setFilters({ ...filters, status: value })}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="active">有效</Option>
              <Option value="expired">已过期</Option>
              <Option value="revoked">已吊销</Option>
              <Option value="pending">待处理</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={12} lg={8}>
            <RangePicker
              placeholder={['有效期从', '有效期至']}
              value={
                filters.validToFrom && filters.validToTo
                  ? [dayjs(filters.validToFrom), dayjs(filters.validToTo)]
                  : null
              }
              onChange={(dates) => {
                setFilters({
                  ...filters,
                  validToFrom: dates ? dates[0]?.toDate() || null : null,
                  validToTo: dates ? dates[1]?.toDate() || null : null,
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

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200">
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
          scroll={{ x: 1200 }}
          className="border-0"
        />
      </div>
    </div>
  );
};

export default CertificateList;
