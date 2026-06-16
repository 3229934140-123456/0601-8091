import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import dayjs from 'dayjs';
import * as echarts from 'echarts';
import * as XLSX from 'xlsx';
import {
  Table,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Row,
  Col,
  Tag,
  message,
  Progress,
  Card,
  Statistic,
} from 'antd';
import type { ColumnsType, TablePaginationConfig, TableProps } from 'antd/es/table';
import {
  Search,
  RefreshCw,
  FilterX,
  FileSpreadsheet,
  FileText,
  User,
  Clock,
  Activity,
  BarChart3,
  PieChart,
  Server,
  Globe,
  FileJson,
} from 'lucide-react';
import { useAppStore } from '@/store';
import type { OperationLog } from '@/types';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface LogFilterState {
  startDate: Date | null;
  endDate: Date | null;
  userId: string;
  action: string;
  resourceType: string;
  keyword: string;
}

const actionOptions = [
  { value: 'create', label: '创建' },
  { value: 'update', label: '更新' },
  { value: 'delete', label: '删除' },
  { value: 'deploy', label: '部署' },
  { value: 'scan', label: '扫描' },
  { value: 'export', label: '导出' },
];

const resourceTypeOptions = [
  { value: 'certificate', label: '证书' },
  { value: 'workorder', label: '工单' },
  { value: 'user', label: '用户' },
  { value: 'server', label: '服务器' },
];

const OperationLogs: React.FC = () => {
  const { getOperationLogs, users } = useAppStore();

  const [filters, setFilters] = useState<LogFilterState>({
    startDate: null,
    endDate: null,
    userId: '',
    action: '',
    resourceType: '',
    keyword: '',
  });

  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total) => `共 ${total} 条记录`,
    pageSizeOptions: ['10', '20', '50', '100'],
  });

  const [sorting, setSorting] = useState({
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const [loading, setLoading] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exporting, setExporting] = useState(false);

  const userChartRef = useRef<HTMLDivElement>(null);
  const typeChartRef = useRef<HTMLDivElement>(null);
  const userChartInstance = useRef<echarts.ECharts | null>(null);
  const typeChartInstance = useRef<echarts.ECharts | null>(null);

  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);

  const fetchData = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 300);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const tableData = useMemo(() => {
    const result = getOperationLogs({
      page: pagination.current || 1,
      pageSize: pagination.pageSize || 10,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      userId: filters.userId || undefined,
      action: filters.action || undefined,
      resourceType: filters.resourceType || undefined,
    });

    let data = result.data;

    if (filters.keyword) {
      const keyword = filters.keyword.toLowerCase();
      data = data.filter(log => {
        const ip = log.details?.ip?.toLowerCase() || '';
        const description = log.details?.description?.toLowerCase() || '';
        return ip.includes(keyword) || description.includes(keyword);
      });
    }

    if (sorting.sortBy === 'createdAt') {
      data.sort((a, b) => {
        return sorting.sortOrder === 'asc'
          ? a.createdAt.getTime() - b.createdAt.getTime()
          : b.createdAt.getTime() - a.createdAt.getTime();
      });
    }

    return { ...result, data };
  }, [filters, pagination, sorting, getOperationLogs]);

  const statistics = useMemo(() => {
    const allLogs = getOperationLogs({
      page: 1,
      pageSize: 10000,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      userId: filters.userId || undefined,
      action: filters.action || undefined,
      resourceType: filters.resourceType || undefined,
    }).data;

    const userStats: Record<string, number> = {};
    const actionStats: Record<string, number> = {};

    allLogs.forEach(log => {
      const userName = log.user?.realName || '未知用户';
      userStats[userName] = (userStats[userName] || 0) + 1;

      let actionType = 'other';
      if (log.action.includes('create')) actionType = 'create';
      else if (log.action.includes('update')) actionType = 'update';
      else if (log.action.includes('delete')) actionType = 'delete';
      else if (log.action.includes('deploy')) actionType = 'deploy';
      else if (log.action.includes('scan')) actionType = 'scan';
      else if (log.action.includes('export')) actionType = 'export';

      actionStats[actionType] = (actionStats[actionType] || 0) + 1;
    });

    const userChartData = Object.entries(userStats)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const typeChartData = Object.entries(actionStats).map(([type, count]) => ({
      type,
      count,
    }));

    return {
      total: allLogs.length,
      userChartData,
      typeChartData,
    };
  }, [filters, getOperationLogs]);

  useEffect(() => {
    if (userChartRef.current) {
      userChartInstance.current = echarts.init(userChartRef.current);
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
          axisPointer: { type: 'shadow' },
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '3%', containLabel: true },
        xAxis: {
          type: 'value',
          axisLine: { show: false },
          axisLabel: { color: '#86909C', fontSize: 11 },
          splitLine: { lineStyle: { color: '#F2F3F5', type: 'dashed' } },
        },
        yAxis: {
          type: 'category',
          data: statistics.userChartData.map(d => d.name),
          axisLine: { lineStyle: { color: '#E5E6EB' } },
          axisLabel: { color: '#86909C', fontSize: 11 },
          axisTick: { show: false },
        },
        series: [{
          name: '操作次数',
          type: 'bar',
          barWidth: '60%',
          data: statistics.userChartData.map((d) => ({
            value: d.count,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#165DFF' },
                { offset: 1, color: '#8AC2FF' },
              ]),
              borderRadius: [0, 4, 4, 0],
            },
          })),
        }],
      };
      userChartInstance.current.setOption(option);
    }

    if (typeChartRef.current) {
      typeChartInstance.current = echarts.init(typeChartRef.current);
      const typeColors: Record<string, string> = {
        create: '#00B42A',
        update: '#165DFF',
        delete: '#F53F3F',
        deploy: '#722ED1',
        scan: '#FF7D00',
        export: '#14C9C9',
        other: '#86909C',
      };
      const typeLabels: Record<string, string> = {
        create: '创建',
        update: '更新',
        delete: '删除',
        deploy: '部署',
        scan: '扫描',
        export: '导出',
        other: '其他',
      };
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
          formatter: (params: any) => {
            return `<div class="p-2">
              <div class="font-medium mb-1">${params.name}</div>
              <div class="text-sm">数量: <span class="font-semibold">${params.value}</span></div>
              <div class="text-sm">占比: <span class="font-semibold">${params.percent}%</span></div>
            </div>`;
          },
        },
        legend: {
          orient: 'vertical',
          right: '5%',
          top: 'center',
          textStyle: { color: '#4E5969', fontSize: 12 },
          itemWidth: 12,
          itemHeight: 12,
        },
        series: [{
          name: '操作类型',
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 10 },
          data: statistics.typeChartData.map(d => ({
            value: d.count,
            name: typeLabels[d.type] || d.type,
            itemStyle: { color: typeColors[d.type] || typeColors.other },
          })),
        }],
      };
      typeChartInstance.current.setOption(option);
    }

    const handleResize = () => {
      userChartInstance.current?.resize();
      typeChartInstance.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      userChartInstance.current?.dispose();
      typeChartInstance.current?.dispose();
    };
  }, [statistics]);

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchData();
  };

  const handleReset = () => {
    setFilters({
      startDate: null,
      endDate: null,
      userId: '',
      action: '',
      resourceType: '',
      keyword: '',
    });
    setPagination(prev => ({ ...prev, current: 1 }));
    setTimeout(fetchData, 0);
    message.success('筛选条件已清空');
  };

  const handleTableChange: TableProps<OperationLog>['onChange'] = (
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

  const handleExpand = (expanded: boolean, record: OperationLog) => {
    if (expanded) {
      setExpandedRowKeys(prev => [...prev, record.id]);
    } else {
      setExpandedRowKeys(prev => prev.filter(key => key !== record.id));
    }
  };

  const getActionTag = (action: string) => {
    let type = 'default';
    let label = action;

    if (action.includes('create')) {
      type = 'success';
      label = '创建';
    } else if (action.includes('update')) {
      type = 'blue';
      label = '更新';
    } else if (action.includes('delete')) {
      type = 'error';
      label = '删除';
    } else if (action.includes('deploy')) {
      type = 'purple';
      label = '部署';
    } else if (action.includes('scan')) {
      type = 'orange';
      label = '扫描';
    } else if (action.includes('export')) {
      type = 'cyan';
      label = '导出';
    } else if (action.includes('rollback')) {
      type = 'warning';
      label = '回滚';
    } else if (action.includes('close')) {
      type = 'default';
      label = '关闭';
    } else if (action.includes('assign')) {
      type = 'geekblue';
      label = '分配';
    }

    return <Tag color={type as any}>{label}</Tag>;
  };

  const getResourceTypeTag = (resourceType: string) => {
    const colors: Record<string, string> = {
      certificate: 'blue',
      workorder: 'orange',
      user: 'green',
      server: 'purple',
      settings: 'default',
    };
    const labels: Record<string, string> = {
      certificate: '证书',
      workorder: '工单',
      user: '用户',
      server: '服务器',
      settings: '设置',
    };
    return <Tag color={colors[resourceType] || 'default'}>{labels[resourceType] || resourceType}</Tag>;
  };

  const getResourceIcon = (resourceType: string) => {
    switch (resourceType) {
      case 'certificate':
        return <Globe className="w-4 h-4 text-primary-500" />;
      case 'workorder':
        return <FileText className="w-4 h-4 text-warning-500" />;
      case 'user':
        return <User className="w-4 h-4 text-success-500" />;
      case 'server':
        return <Server className="w-4 h-4 text-purple-500" />;
      default:
        return <Activity className="w-4 h-4 text-neutral-400" />;
    }
  };

  const handleExportExcel = async () => {
    if (tableData.data.length === 0) {
      message.warning('没有可导出的数据');
      return;
    }

    setExporting(true);
    setExportProgress(0);

    const exportData = tableData.data.map((log, index) => {
      setExportProgress(Math.round(((index + 1) / tableData.data.length) * 80));
      return {
        时间: dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss'),
        用户: log.user?.realName || '未知',
        操作: log.action,
        资源类型: log.resourceType,
        资源ID: log.resourceId,
        IP地址: log.details?.ip || '-',
        描述: log.details?.description || '-',
        UserAgent: log.details?.userAgent || '-',
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '操作日志');

    ws['!cols'] = [
      { wch: 20 },
      { wch: 12 },
      { wch: 20 },
      { wch: 10 },
      { wch: 36 },
      { wch: 15 },
      { wch: 40 },
      { wch: 60 },
    ];

    setExportProgress(90);
    XLSX.writeFile(wb, `操作日志_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
    setExportProgress(100);

    setTimeout(() => {
      setExporting(false);
      setExportProgress(0);
      message.success('Excel 导出成功');
    }, 500);
  };

  const handleExportCSV = () => {
    if (tableData.data.length === 0) {
      message.warning('没有可导出的数据');
      return;
    }

    setExporting(true);
    setExportProgress(0);

    const headers = ['时间', '用户', '操作', '资源类型', '资源ID', 'IP地址', '描述'];
    const rows = tableData.data.map((log, index) => {
      setExportProgress(Math.round(((index + 1) / tableData.data.length) * 80));
      return [
        dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss'),
        log.user?.realName || '未知',
        log.action,
        log.resourceType,
        log.resourceId,
        log.details?.ip || '-',
        (log.details?.description || '-').replace(/,/g, '，'),
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `操作日志_${dayjs().format('YYYYMMDD_HHmmss')}.csv`;

    setExportProgress(90);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportProgress(100);
    setTimeout(() => {
      setExporting(false);
      setExportProgress(0);
      message.success('CSV 导出成功');
    }, 500);
  };

  const columns: ColumnsType<OperationLog> = [
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      sorter: true,
      sortOrder: sorting.sortBy === 'createdAt' ? (sorting.sortOrder === 'asc' ? 'ascend' : 'descend') : null,
      render: (date: Date) => (
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-neutral-400" />
          <span className="text-sm text-neutral-700 font-mono">
            {dayjs(date).format('YYYY-MM-DD HH:mm:ss')}
          </span>
        </div>
      ),
    },
    {
      title: '用户',
      dataIndex: 'user',
      key: 'user',
      width: 120,
      render: (user: OperationLog['user']) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-primary-600" />
          </div>
          <span className="text-sm font-medium text-neutral-700">
            {user?.realName || '未知'}
          </span>
        </div>
      ),
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      width: 100,
      render: (action: string) => getActionTag(action),
    },
    {
      title: '资源类型',
      dataIndex: 'resourceType',
      key: 'resourceType',
      width: 100,
      render: (resourceType: string) => (
        <div className="flex items-center gap-1.5">
          {getResourceIcon(resourceType)}
          {getResourceTypeTag(resourceType)}
        </div>
      ),
    },
    {
      title: '资源ID',
      dataIndex: 'resourceId',
      key: 'resourceId',
      width: 200,
      ellipsis: true,
      render: (id: string) => (
        <span className="text-sm font-mono text-neutral-500" title={id}>
          {id}
        </span>
      ),
    },
    {
      title: '详情',
      key: 'details',
      width: 80,
      align: 'center',
      render: (_, record) => (
        <Button
          type="text"
          size="small"
          icon={<FileJson className="w-4 h-4" />}
          onClick={(e) => {
            e.stopPropagation();
            handleExpand(!expandedRowKeys.includes(record.id), record);
          }}
        >
          {expandedRowKeys.includes(record.id) ? '收起' : '展开'}
        </Button>
      ),
    },
    {
      title: 'IP地址',
      key: 'ip',
      width: 130,
      render: (_, record) => (
        <span className="text-sm font-mono text-neutral-600">
          {record.details?.ip || '-'}
        </span>
      ),
    },
  ];

  const expandedRowRender = (record: OperationLog) => {
    return (
      <div className="bg-neutral-50 rounded-lg p-4">
        <pre className="text-xs text-neutral-700 bg-white p-4 rounded-lg border border-neutral-200 overflow-auto max-h-64">
          {JSON.stringify(record.details, null, 2)}
        </pre>
      </div>
    );
  };

  return (
    <div className="p-6 bg-neutral-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">操作日志</h1>
            <p className="text-sm text-neutral-500 mt-1">系统操作记录查询与导出</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <Clock className="w-4 h-4" />
            最后更新: {dayjs().format('YYYY-MM-DD HH:mm')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="stat-card border-0">
          <Statistic
            title={
              <span className="text-sm text-neutral-500 flex items-center gap-2">
                <Activity className="w-4 h-4" />
                周期内操作总数
              </span>
            }
            value={statistics.total}
            valueStyle={{ color: '#165DFF', fontSize: '32px' }}
          />
        </Card>
        <Card className="stat-card border-0 lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  用户操作统计
                </h4>
              </div>
              <div ref={userChartRef} className="w-full h-40" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-neutral-700 flex items-center gap-2">
                  <PieChart className="w-4 h-4" />
                  操作类型分布
                </h4>
              </div>
              <div ref={typeChartRef} className="w-full h-40" />
            </div>
          </div>
        </Card>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-5 mb-6">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={12} lg={8}>
            <RangePicker
              placeholder={['开始日期', '结束日期']}
              value={
                filters.startDate && filters.endDate
                  ? [dayjs(filters.startDate), dayjs(filters.endDate)]
                  : null
              }
              onChange={(dates) => {
                setFilters({
                  ...filters,
                  startDate: dates ? dates[0]?.toDate() || null : null,
                  endDate: dates ? dates[1]?.toDate() || null : null,
                });
              }}
              style={{ width: '100%' }}
            />
          </Col>
          <Col xs={24} sm={12} md={12} lg={6}>
            <Select
              placeholder="选择用户"
              value={filters.userId || undefined}
              onChange={(value) => setFilters({ ...filters, userId: value })}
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
          <Col xs={24} sm={12} md={12} lg={5}>
            <Select
              placeholder="操作类型"
              value={filters.action || undefined}
              onChange={(value) => setFilters({ ...filters, action: value })}
              allowClear
              style={{ width: '100%' }}
            >
              {actionOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={12} lg={5}>
            <Select
              placeholder="资源类型"
              value={filters.resourceType || undefined}
              onChange={(value) => setFilters({ ...filters, resourceType: value })}
              allowClear
              style={{ width: '100%' }}
            >
              {resourceTypeOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={24} md={24} lg={8}>
            <Input
              placeholder="搜索域名/IP"
              prefix={<Search className="w-4 h-4 text-neutral-400" />}
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={24} sm={24} md={24} lg={16}>
            <Space>
              <Button type="primary" icon={<Search className="w-4 h-4" />} onClick={handleSearch}>
                搜索
              </Button>
              <Button icon={<FilterX className="w-4 h-4" />} onClick={handleReset}>
                清空筛选
              </Button>
              <Button icon={<RefreshCw className="w-4 h-4" />} onClick={fetchData}>
                刷新
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 mb-6">
        <div className="p-4 border-b border-neutral-100 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-neutral-500">
              查询结果: <span className="font-semibold text-primary-600">{tableData.total}</span> 条记录
            </span>
          </div>
          <Space>
            {exporting && (
              <div className="flex items-center gap-2 min-w-[200px]">
                <span className="text-sm text-neutral-600">导出进度:</span>
                <Progress percent={exportProgress} showInfo={false} size="small" className="flex-1 min-w-[100px]" />
                <span className="text-sm text-primary-600 font-medium w-10">{exportProgress}%</span>
              </div>
            )}
            <Button
              icon={<FileSpreadsheet className="w-4 h-4" />}
              onClick={handleExportExcel}
              disabled={exporting}
            >
              导出 Excel
            </Button>
            <Button
              icon={<FileText className="w-4 h-4" />}
              onClick={handleExportCSV}
              disabled={exporting}
            >
              导出 CSV
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={tableData.data}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            total: tableData.total,
          }}
          onChange={handleTableChange}
          expandable={{
            expandedRowRender,
            expandedRowKeys,
            onExpand: handleExpand,
            expandIcon: () => null,
          }}
          scroll={{ x: 1000 }}
          className="border-0"
        />
      </div>
    </div>
  );
};

export default OperationLogs;
