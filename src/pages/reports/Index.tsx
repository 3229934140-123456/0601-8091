import React, { useState, useEffect, useRef, useMemo } from 'react';
import dayjs from 'dayjs';
import * as echarts from 'echarts';
import {
  Tabs,
  Button,
  Select,
  DatePicker,
  Input,
  Radio,
  Table,
  Tag,
  message,
  Progress,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Activity,
  ShieldCheck,
  Globe,
  CheckCircle,
  AlertTriangle,
  FileText,
  Download,
  Mail,
  Calendar,
  RefreshCw,
  Clock,
  FileSpreadsheet,
  FileType,
} from 'lucide-react';
import { useAppStore } from '@/store';
import type { RiskLevel } from '@/types';

const { RangePicker } = DatePicker;
const { TabPane } = Tabs;

interface ReportRecord {
  id: string;
  name: string;
  type: 'daily' | 'weekly' | 'monthly';
  format: 'pdf' | 'excel';
  createdAt: Date;
  status: 'completed' | 'generating' | 'failed';
  size: string;
}

const ReportsIndex: React.FC = () => {
  const { dailyStats, deployRecords, getHealthTrend, getExpiryDistribution } = useAppStore();

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d');
  const [customDateRange, setCustomDateRange] = useState<[Date, Date] | null>(null);
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [reportFormat, setReportFormat] = useState<'pdf' | 'excel'>('pdf');
  const [email, setEmail] = useState('');
  const [generating, setGenerating] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const healthTrendRef = useRef<HTMLDivElement>(null);
  const expiryPieRef = useRef<HTMLDivElement>(null);
  const deployBarRef = useRef<HTMLDivElement>(null);
  const riskAreaRef = useRef<HTMLDivElement>(null);

  const healthTrendChart = useRef<echarts.ECharts | null>(null);
  const expiryPieChart = useRef<echarts.ECharts | null>(null);
  const deployBarChart = useRef<echarts.ECharts | null>(null);
  const riskAreaChart = useRef<echarts.ECharts | null>(null);

  const [recentReports, setRecentReports] = useState<ReportRecord[]>([
    { id: '1', name: '2026年第24周证书健康报告', type: 'weekly', format: 'pdf', createdAt: new Date(Date.now() - 86400000), status: 'completed', size: '2.4 MB' },
    { id: '2', name: '2026年6月15日日报', type: 'daily', format: 'excel', createdAt: new Date(Date.now() - 172800000), status: 'completed', size: '1.8 MB' },
    { id: '3', name: '2026年5月证书月报', type: 'monthly', format: 'pdf', createdAt: new Date(Date.now() - 604800000), status: 'completed', size: '5.2 MB' },
  ]);

  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showTotal: (total) => `共 ${total} 条记录`,
  });

  const filteredStats = useMemo(() => {
    let days = 30;
    if (timeRange === '7d') days = 7;
    else if (timeRange === '90d') days = 90;
    else if (timeRange === 'custom' && customDateRange) {
      days = Math.ceil((customDateRange[1].getTime() - customDateRange[0].getTime()) / (1000 * 60 * 60 * 24));
    }
    return dailyStats.slice(-days);
  }, [dailyStats, timeRange, customDateRange]);

  const summaryData = useMemo(() => {
    if (filteredStats.length === 0) {
      return {
        avgHealthRate: 0,
        totalScanned: 0,
        deploySuccessRate: 0,
        avgRiskLevel: 'none' as RiskLevel,
      };
    }

    const avgHealthRate = filteredStats.reduce((sum, s) => sum + (s.healthyCount / s.totalCertificates) * 100, 0) / filteredStats.length;
    const totalScanned = filteredStats[filteredStats.length - 1]?.totalCertificates || 0;
    const avgDeploySuccessRate = filteredStats.reduce((sum, s) => sum + s.deploySuccessRate, 0) / filteredStats.length;

    const totalHigh = filteredStats.reduce((sum, s) => sum + s.highRisk, 0);
    const totalMedium = filteredStats.reduce((sum, s) => sum + s.mediumRisk, 0);
    const totalLow = filteredStats.reduce((sum, s) => sum + s.lowRisk, 0);

    let avgRiskLevel: RiskLevel = 'none';
    if (totalHigh > 0) avgRiskLevel = 'high';
    else if (totalMedium > 0) avgRiskLevel = 'medium';
    else if (totalLow > 0) avgRiskLevel = 'low';

    return {
      avgHealthRate,
      totalScanned,
      deploySuccessRate: avgDeploySuccessRate,
      avgRiskLevel,
    };
  }, [filteredStats]);

  const deploymentStats = useMemo(() => {
    const success = deployRecords.filter(r => r.status === 'success').length;
    const failed = deployRecords.filter(r => r.status === 'failed').length;
    const rolledback = deployRecords.filter(r => r.status === 'rolledback').length;
    return { success, failed, rolledback };
  }, [deployRecords]);

  const healthTrendData = useMemo(() => {
    return getHealthTrend().map(d => ({
      date: d.date,
      rate: d.healthyRate,
    }));
  }, [getHealthTrend]);

  const expiryDistributionData = useMemo(() => {
    return getExpiryDistribution();
  }, [getExpiryDistribution]);

  const riskTrendData = useMemo(() => {
    return filteredStats.map(s => ({
      date: s.statsDate,
      high: s.highRisk,
      medium: s.mediumRisk,
      low: s.lowRisk,
    }));
  }, [filteredStats]);

  useEffect(() => {
    if (healthTrendRef.current) {
      healthTrendChart.current = echarts.init(healthTrendRef.current);
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
          formatter: (params: any) => {
            const data = params[0];
            return `<div class="p-2">
              <div class="font-medium mb-1">${data.axisValue}</div>
              <div class="text-sm">健康度: <span class="font-semibold text-success-600">${data.value}%</span></div>
            </div>`;
          },
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: healthTrendData.map(d => d.date.slice(5)),
          axisLine: { lineStyle: { color: '#E5E6EB' } },
          axisLabel: { color: '#86909C', fontSize: 11 },
          axisTick: { show: false },
        },
        yAxis: {
          type: 'value',
          min: 70,
          max: 100,
          axisLine: { show: false },
          axisLabel: { color: '#86909C', fontSize: 11, formatter: '{value}%' },
          splitLine: { lineStyle: { color: '#F2F3F5', type: 'dashed' } },
        },
        series: [{
          name: '健康度',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: false,
          data: healthTrendData.map(d => d.rate.toFixed(1)),
          lineStyle: { color: '#165DFF', width: 2 },
          itemStyle: { color: '#165DFF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(22, 93, 255, 0.15)' },
              { offset: 1, color: 'rgba(22, 93, 255, 0.02)' },
            ]),
          },
        }],
      };
      healthTrendChart.current.setOption(option);
    }

    if (expiryPieRef.current) {
      expiryPieChart.current = echarts.init(expiryPieRef.current);
      const colors = ['#F53F3F', '#FF7D00', '#FFBB1A', '#165DFF', '#00B42A', '#86909C'];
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
          name: '到期分布',
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 10 },
          data: expiryDistributionData.map((d, i) => ({
            value: d.count,
            name: d.range,
            itemStyle: { color: colors[i % colors.length] },
          })),
        }],
      };
      expiryPieChart.current.setOption(option);
    }

    if (deployBarRef.current) {
      deployBarChart.current = echarts.init(deployBarRef.current);
      const deployData = [
        { name: '部署成功', value: deploymentStats.success, color: '#00B42A' },
        { name: '部署失败', value: deploymentStats.failed, color: '#F53F3F' },
        { name: '已回滚', value: deploymentStats.rolledback, color: '#FF7D00' },
      ];
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
          axisPointer: { type: 'shadow' },
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: {
          type: 'category',
          data: deployData.map(d => d.name),
          axisLine: { lineStyle: { color: '#E5E6EB' } },
          axisLabel: { color: '#86909C', fontSize: 11 },
          axisTick: { show: false },
        },
        yAxis: {
          type: 'value',
          axisLine: { show: false },
          axisLabel: { color: '#86909C', fontSize: 11 },
          splitLine: { lineStyle: { color: '#F2F3F5', type: 'dashed' } },
        },
        series: [{
          name: '数量',
          type: 'bar',
          barWidth: '50%',
          data: deployData.map(d => ({
            value: d.value,
            itemStyle: { color: d.color, borderRadius: [4, 4, 0, 0] },
          })),
        }],
      };
      deployBarChart.current.setOption(option);
    }

    if (riskAreaRef.current) {
      riskAreaChart.current = echarts.init(riskAreaRef.current);
      const riskColors: Record<string, string> = {
        high: '#F53F3F',
        medium: '#FF7D00',
        low: '#FFBB1A',
      };
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
        },
        legend: {
          data: ['高风险', '中风险', '低风险'],
          top: 0,
          textStyle: { color: '#4E5969', fontSize: 12 },
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: riskTrendData.map(d => d.date.slice(5)),
          axisLine: { lineStyle: { color: '#E5E6EB' } },
          axisLabel: { color: '#86909C', fontSize: 11 },
          axisTick: { show: false },
        },
        yAxis: {
          type: 'value',
          axisLine: { show: false },
          axisLabel: { color: '#86909C', fontSize: 11 },
          splitLine: { lineStyle: { color: '#F2F3F5', type: 'dashed' } },
        },
        series: [
          {
            name: '高风险',
            type: 'line',
            stack: 'Total',
            smooth: true,
            showSymbol: false,
            areaStyle: { opacity: 0.8, color: riskColors.high },
            data: riskTrendData.map(d => d.high),
            lineStyle: { color: riskColors.high, width: 0 },
          },
          {
            name: '中风险',
            type: 'line',
            stack: 'Total',
            smooth: true,
            showSymbol: false,
            areaStyle: { opacity: 0.8, color: riskColors.medium },
            data: riskTrendData.map(d => d.medium),
            lineStyle: { color: riskColors.medium, width: 0 },
          },
          {
            name: '低风险',
            type: 'line',
            stack: 'Total',
            smooth: true,
            showSymbol: false,
            areaStyle: { opacity: 0.8, color: riskColors.low },
            data: riskTrendData.map(d => d.low),
            lineStyle: { color: riskColors.low, width: 0 },
          },
        ],
      };
      riskAreaChart.current.setOption(option);
    }

    const handleResize = () => {
      healthTrendChart.current?.resize();
      expiryPieChart.current?.resize();
      deployBarChart.current?.resize();
      riskAreaChart.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      healthTrendChart.current?.dispose();
      expiryPieChart.current?.dispose();
      deployBarChart.current?.dispose();
      riskAreaChart.current?.dispose();
    };
  }, [healthTrendData, expiryDistributionData, deploymentStats, riskTrendData]);

  const handleGenerateReport = () => {
    if (!email) {
      message.warning('请输入接收报告的邮箱');
      return;
    }
    setGenerating(true);
    setExportProgress(0);

    const interval = setInterval(() => {
      setExportProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setGenerating(false);
          const typeLabels = { daily: '日报', weekly: '周报', monthly: '月报' };
          const newReport: ReportRecord = {
            id: Date.now().toString(),
            name: `${dayjs().format('YYYY年MM月DD日')}${typeLabels[reportType]}`,
            type: reportType,
            format: reportFormat,
            createdAt: new Date(),
            status: 'completed',
            size: (Math.random() * 5 + 1).toFixed(1) + ' MB',
          };
          setRecentReports(prev => [newReport, ...prev]);
          message.success(`报告已生成并发送至 ${email}`);
          return 0;
        }
        return prev + 10;
      });
    }, 200);
  };

  const handleDownloadReport = (record: ReportRecord) => {
    message.success(`正在下载: ${record.name}`);
  };

  const getRiskLevelColor = (level: RiskLevel) => {
    const colors: Record<RiskLevel, string> = {
      high: 'text-danger-600',
      medium: 'text-warning-600',
      low: 'text-warning-500',
      none: 'text-success-600',
    };
    return colors[level];
  };

  const getRiskLevelLabel = (level: RiskLevel) => {
    const labels: Record<RiskLevel, string> = {
      high: '高风险',
      medium: '中风险',
      low: '低风险',
      none: '无风险',
    };
    return labels[level];
  };

  const statCards = [
    {
      title: '周期平均健康度',
      value: `${summaryData.avgHealthRate.toFixed(1)}%`,
      icon: ShieldCheck,
      gradient: 'card-gradient-success',
      description: '整体健康状况良好',
    },
    {
      title: '累计扫描证书',
      value: summaryData.totalScanned,
      icon: Globe,
      gradient: 'card-gradient',
      description: '覆盖所有域名',
    },
    {
      title: '部署成功率',
      value: `${summaryData.deploySuccessRate.toFixed(1)}%`,
      icon: CheckCircle,
      gradient: 'card-gradient-success',
      description: '自动化部署效率',
    },
    {
      title: '平均风险等级',
      value: getRiskLevelLabel(summaryData.avgRiskLevel),
      icon: AlertTriangle,
      gradient: summaryData.avgRiskLevel === 'high' ? 'card-gradient-danger' : summaryData.avgRiskLevel === 'medium' ? 'card-gradient-warning' : 'card-gradient-success',
      description: '需要持续关注',
      valueClass: getRiskLevelColor(summaryData.avgRiskLevel),
    },
  ];

  const reportColumns: ColumnsType<ReportRecord> = [
    {
      title: '报告名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record) => (
        <div className="flex items-center gap-2">
          {record.format === 'pdf' ? (
            <FileType className="w-5 h-5 text-danger-500" />
          ) : (
            <FileSpreadsheet className="w-5 h-5 text-success-500" />
          )}
          <span className="font-medium text-neutral-800">{text}</span>
        </div>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const labels: Record<string, string> = { daily: '日报', weekly: '周报', monthly: '月报' };
        const colors: Record<string, string> = { daily: 'blue', weekly: 'green', monthly: 'purple' };
        return <Tag color={colors[type]}>{labels[type]}</Tag>;
      },
    },
    {
      title: '格式',
      dataIndex: 'format',
      key: 'format',
      width: 100,
      render: (format: string) => {
        const colors: Record<string, string> = { pdf: 'red', excel: 'green' };
        return <Tag color={colors[format]}>{format.toUpperCase()}</Tag>;
      },
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      width: 100,
      className: 'font-mono text-neutral-600',
    },
    {
      title: '生成时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: Date) => (
        <span className="text-neutral-600">{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
      ),
      sorter: (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      defaultSortOrder: 'descend',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const colors: Record<string, string> = { completed: 'success', generating: 'processing', failed: 'error' };
        const labels: Record<string, string> = { completed: '已完成', generating: '生成中', failed: '失败' };
        return <Tag color={colors[status]}>{labels[status]}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<Download className="w-4 h-4" />}
          onClick={() => handleDownloadReport(record)}
          disabled={record.status !== 'completed'}
        >
          下载
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6 bg-neutral-50 min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">统计报表</h1>
            <p className="text-sm text-neutral-500 mt-1">证书健康度、到期分析、部署统计</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <Clock className="w-4 h-4" />
            最后更新: {dayjs().format('YYYY-MM-DD HH:mm')}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-5 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-neutral-700">时间范围:</span>
            <Radio.Group value={timeRange} onChange={(e) => setTimeRange(e.target.value)}>
              <Radio.Button value="7d">近7天</Radio.Button>
              <Radio.Button value="30d">近30天</Radio.Button>
              <Radio.Button value="90d">近90天</Radio.Button>
              <Radio.Button value="custom">自定义</Radio.Button>
            </Radio.Group>
            {timeRange === 'custom' && (
              <RangePicker
                value={customDateRange ? [dayjs(customDateRange[0]), dayjs(customDateRange[1])] : null}
                onChange={(dates) => {
                  if (dates && dates[0] && dates[1]) {
                    setCustomDateRange([dates[0].toDate(), dates[1].toDate()]);
                  }
                }}
              />
            )}
          </div>
          <Button
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => message.success('数据已刷新')}
          >
            刷新数据
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className={`stat-card animate-slide-up animate-stagger-${index + 1}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-neutral-500 font-medium">{card.title}</p>
                  <div className="mt-2">
                    <span className={`text-3xl font-bold font-mono ${card.valueClass || 'text-neutral-800'}`}>
                      {card.value}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-2">{card.description}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl ${card.gradient} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Tabs defaultActiveKey="overview" className="mb-6">
        <TabPane tab={
          <span className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            综合概览
          </span>
        } key="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="stat-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800">健康度趋势</h3>
                  <p className="text-sm text-neutral-500">证书健康度变化趋势</p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full bg-primary-500" />
                  <span className="text-neutral-600">健康度</span>
                </div>
              </div>
              <div ref={healthTrendRef} className="w-full h-72" />
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800">到期分布</h3>
                  <p className="text-sm text-neutral-500">按有效期分布统计</p>
                </div>
                <PieChart className="w-5 h-5 text-neutral-400" />
              </div>
              <div ref={expiryPieRef} className="w-full h-72" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="stat-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800">部署统计</h3>
                  <p className="text-sm text-neutral-500">部署成功/失败统计</p>
                </div>
                <BarChart3 className="w-5 h-5 text-neutral-400" />
              </div>
              <div ref={deployBarRef} className="w-full h-72" />
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800">风险趋势</h3>
                  <p className="text-sm text-neutral-500">风险等级变化趋势</p>
                </div>
                <TrendingUp className="w-5 h-5 text-neutral-400" />
              </div>
              <div ref={riskAreaRef} className="w-full h-72" />
            </div>
          </div>
        </TabPane>

        <TabPane tab={
          <span className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            报告生成
          </span>
        } key="generate">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 stat-card">
              <h3 className="text-lg font-semibold text-neutral-800 mb-6">生成报告</h3>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">报告类型</label>
                  <Radio.Group
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      <Radio.Button value="daily" className="text-center">日报</Radio.Button>
                      <Radio.Button value="weekly" className="text-center">周报</Radio.Button>
                      <Radio.Button value="monthly" className="text-center">月报</Radio.Button>
                    </div>
                  </Radio.Group>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">导出格式</label>
                  <Radio.Group
                    value={reportFormat}
                    onChange={(e) => setReportFormat(e.target.value)}
                    className="w-full"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <Radio.Button value="pdf" className="text-center">PDF</Radio.Button>
                      <Radio.Button value="excel" className="text-center">Excel</Radio.Button>
                    </div>
                  </Radio.Group>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">接收邮箱</label>
                  <Input
                    prefix={<Mail className="w-4 h-4 text-neutral-400" />}
                    placeholder="请输入接收报告的邮箱"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {generating && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">正在生成报告...</span>
                      <span className="text-primary-600 font-medium">{exportProgress}%</span>
                    </div>
                    <Progress percent={exportProgress} showInfo={false} strokeColor="#165DFF" />
                  </div>
                )}

                <Button
                  type="primary"
                  size="large"
                  icon={<Download className="w-4 h-4" />}
                  onClick={handleGenerateReport}
                  loading={generating}
                  block
                >
                  {generating ? '生成中...' : '生成并下载报告'}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-2 stat-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800">历史报告</h3>
                  <p className="text-sm text-neutral-500">最近生成的报告记录</p>
                </div>
                <Calendar className="w-5 h-5 text-neutral-400" />
              </div>
              <Table
                columns={reportColumns}
                dataSource={recentReports}
                rowKey="id"
                pagination={{
                  ...pagination,
                  total: recentReports.length,
                }}
                onChange={setPagination}
                scroll={{ x: 700 }}
              />
            </div>
          </div>
        </TabPane>
      </Tabs>
    </div>
  );
};

export default ReportsIndex;
