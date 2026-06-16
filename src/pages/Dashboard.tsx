import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import * as echarts from 'echarts';
import {
  Shield,
  ShieldCheck,
  Clock,
  AlertTriangle,
  FileCheck,
  Upload,
  Scan,
  FilePlus,
  Download,
  ChevronRight,
  Calendar,
  TrendingUp,
  Server,
  Globe,
} from 'lucide-react';
import { useAppStore } from '../store';
import RiskBadge from '../components/RiskBadge';
import StatusBadge from '../components/StatusBadge';
import type { Certificate } from '../types';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const trendChartRef = useRef<HTMLDivElement>(null);
  const riskChartRef = useRef<HTMLDivElement>(null);
  const expiryChartRef = useRef<HTMLDivElement>(null);
  const trendChartInstance = useRef<echarts.ECharts | null>(null);
  const riskChartInstance = useRef<echarts.ECharts | null>(null);
  const expiryChartInstance = useRef<echarts.ECharts | null>(null);

  const {
    getDashboardStats,
    getRiskDistribution,
    getUpcomingExpirations,
    getHealthTrend,
    getExpiryDistribution,
    getWorkOrders,
    getCertificates,
  } = useAppStore();

  const stats = getDashboardStats();
  const riskDistribution = getRiskDistribution();
  const upcomingExpirations = getUpcomingExpirations(30);
  const healthTrend = getHealthTrend();
  const expiryDistribution = getExpiryDistribution();
  const { data: recentWorkOrders } = getWorkOrders({ page: 1, pageSize: 5 });
  const { data: recentCertificates } = getCertificates({ page: 1, pageSize: 5, sortBy: 'validTo', sortOrder: 'asc' });

  useEffect(() => {
    if (trendChartRef.current) {
      trendChartInstance.current = echarts.init(trendChartRef.current);
      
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
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '10%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: healthTrend.map((d) => d.date.slice(5)),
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
        series: [
          {
            name: '健康度',
            type: 'line',
            smooth: true,
            symbol: 'circle',
            symbolSize: 6,
            showSymbol: false,
            data: healthTrend.map((d) => d.healthyRate),
            lineStyle: {
              color: '#165DFF',
              width: 2,
            },
            itemStyle: {
              color: '#165DFF',
            },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(22, 93, 255, 0.15)' },
                { offset: 1, color: 'rgba(22, 93, 255, 0.02)' },
              ]),
            },
          },
        ],
      };

      trendChartInstance.current.setOption(option);
    }

    if (riskChartRef.current) {
      riskChartInstance.current = echarts.init(riskChartRef.current);
      
      const riskColors: Record<string, string> = {
        high: '#F53F3F',
        medium: '#FF7D00',
        low: '#FFBB1A',
        none: '#00B42A',
      };
      
      const riskLabels: Record<string, string> = {
        high: '高风险',
        medium: '中风险',
        low: '低风险',
        none: '无风险',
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
        series: [
          {
            name: '风险分布',
            type: 'pie',
            radius: ['55%', '75%'],
            center: ['50%', '50%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 6,
              borderColor: '#fff',
              borderWidth: 2,
            },
            label: {
              show: false,
            },
            emphasis: {
              scale: true,
              scaleSize: 10,
            },
            data: riskDistribution.map((item) => ({
              value: item.count,
              name: riskLabels[item.level],
              itemStyle: { color: riskColors[item.level] },
            })),
          },
        ],
      };

      riskChartInstance.current.setOption(option);
    }

    if (expiryChartRef.current) {
      expiryChartInstance.current = echarts.init(expiryChartRef.current);
      
      const option: echarts.EChartsOption = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: '#E5E6EB',
          borderWidth: 1,
          textStyle: { color: '#1D2129' },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '10%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: expiryDistribution.map((d) => d.range),
          axisLine: { lineStyle: { color: '#E5E6EB' } },
          axisLabel: { color: '#86909C', fontSize: 11, interval: 0, rotate: 0 },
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
            name: '证书数量',
            type: 'bar',
            barWidth: '50%',
            data: expiryDistribution.map((d, i) => ({
              value: d.count,
              itemStyle: {
                color: i === 0 ? '#F53F3F' : i === 1 ? '#FF7D00' : i === 2 ? '#FFBB1A' : '#165DFF',
                borderRadius: [4, 4, 0, 0],
              },
            })),
          },
        ],
      };

      expiryChartInstance.current.setOption(option);
    }

    const handleResize = () => {
      trendChartInstance.current?.resize();
      riskChartInstance.current?.resize();
      expiryChartInstance.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      trendChartInstance.current?.dispose();
      riskChartInstance.current?.dispose();
      expiryChartInstance.current?.dispose();
    };
  }, []);

  const getDaysRemaining = (date: Date): number => {
    return Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryColorClass = (days: number): string => {
    if (days <= 0) return 'text-danger-600';
    if (days <= 7) return 'text-danger-600';
    if (days <= 30) return 'text-warning-600';
    return 'text-success-600';
  };

  const statCards = [
    {
      title: '证书总数',
      value: stats.total,
      icon: Shield,
      gradient: 'card-gradient',
      change: '+12',
      changeType: 'up',
      animateDelay: 'animate-stagger-1',
    },
    {
      title: '健康证书',
      value: stats.healthy,
      subValue: `${stats.healthyRate}%`,
      icon: ShieldCheck,
      gradient: 'card-gradient-success',
      change: '+8',
      changeType: 'up',
      animateDelay: 'animate-stagger-2',
    },
    {
      title: '30天内到期',
      value: stats.expiring30d,
      icon: Clock,
      gradient: 'card-gradient-warning',
      change: '-3',
      changeType: 'down',
      animateDelay: 'animate-stagger-3',
    },
    {
      title: '高风险证书',
      value: stats.highRisk,
      icon: AlertTriangle,
      gradient: 'card-gradient-danger',
      change: '+2',
      changeType: 'up',
      animateDelay: 'animate-stagger-4',
    },
  ];

  const quickActions = [
    { label: '上传证书', icon: Upload, action: () => navigate('/certificates/apply'), color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
    { label: '申请证书', icon: FilePlus, action: () => navigate('/certificates/apply'), color: 'bg-success-50 text-success-600 hover:bg-success-100' },
    { label: '立即扫描', icon: Scan, action: () => {}, color: 'bg-warning-50 text-warning-600 hover:bg-warning-100' },
    { label: '导出报告', icon: Download, action: () => navigate('/reports'), color: 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">仪表盘</h1>
          <p className="text-sm text-neutral-500 mt-1">SSL证书安全管理总览</p>
        </div>
        <div className="text-sm text-neutral-500">
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            最后更新: {dayjs().format('YYYY-MM-DD HH:mm')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`stat-card animate-slide-up ${card.animateDelay}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-neutral-500 font-medium">{card.title}</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold text-neutral-800 font-mono animate-number-scroll">
                      {card.value}
                    </span>
                    {card.subValue && (
                      <span className="text-sm text-neutral-400">({card.subValue})</span>
                    )}
                  </div>
                  <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${
                    card.changeType === 'up' ? 'text-success-600' : 'text-danger-600'
                  }`}>
                    {card.changeType === 'up' ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingUp className="w-3 h-3 rotate-180" />
                    )}
                    {card.change} 较昨日
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-xl ${card.gradient} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 stat-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">健康度趋势</h3>
              <p className="text-sm text-neutral-500">最近30天证书健康度变化</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="w-3 h-3 rounded-full bg-primary-500" />
              <span className="text-neutral-600">健康度</span>
            </div>
          </div>
          <div ref={trendChartRef} className="w-full h-72" />
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">风险等级分布</h3>
              <p className="text-sm text-neutral-500">按风险等级统计证书数量</p>
            </div>
          </div>
          <div ref={riskChartRef} className="w-full h-72" />
          <div className="grid grid-cols-2 gap-3 mt-4">
            {riskDistribution.map((item) => {
              const colors: Record<string, string> = {
                high: 'bg-danger-500',
                medium: 'bg-warning-500',
                low: 'bg-warning-400',
                none: 'bg-success-500',
              };
              const labels: Record<string, string> = {
                high: '高风险',
                medium: '中风险',
                low: '低风险',
                none: '无风险',
              };
              return (
                <div key={item.level} className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${colors[item.level]}`} />
                  <span className="text-sm text-neutral-600">{labels[item.level]}</span>
                  <span className="ml-auto text-sm font-semibold text-neutral-800">{item.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">快速操作</h3>
              <p className="text-sm text-neutral-500">常用功能快捷入口</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  onClick={action.action}
                  className={`flex flex-col items-center gap-3 p-4 rounded-xl transition-all duration-200 hover:scale-105 ${action.color}`}
                >
                  <Icon className="w-6 h-6" />
                  <span className="text-sm font-medium">{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 stat-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">到期分布</h3>
              <p className="text-sm text-neutral-500">按剩余有效期统计证书分布</p>
            </div>
          </div>
          <div ref={expiryChartRef} className="w-full h-64" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">即将到期</h3>
              <p className="text-sm text-neutral-500">未来30天内到期的证书</p>
            </div>
            <button
              onClick={() => navigate('/certificates')}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            {upcomingExpirations.slice(0, 5).map((cert: Certificate) => {
              const days = getDaysRemaining(cert.validTo);
              return (
                <div
                  key={cert.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/certificates/${cert.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                      <Globe className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-800">{cert.domain}</p>
                      <p className="text-xs text-neutral-500">
                        <Server className="w-3 h-3 inline mr-1" />
                        {cert.servers.length} 台服务器
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-mono font-semibold ${getExpiryColorClass(days)}`}>
                      {days > 0 ? `${days}天` : '已过期'}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {dayjs(cert.validTo).format('MM-DD')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-neutral-800">待处理工单</h3>
              <p className="text-sm text-neutral-500">需要关注的整改工单</p>
            </div>
            <button
              onClick={() => navigate('/workorders')}
              className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            {recentWorkOrders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
                onClick={() => navigate(`/workorders/${order.id}`)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    order.riskLevel === 'high' ? 'bg-danger-50' :
                    order.riskLevel === 'medium' ? 'bg-warning-50' : 'bg-neutral-100'
                  }`}>
                    <FileCheck className={`w-5 h-5 ${
                      order.riskLevel === 'high' ? 'text-danger-600' :
                      order.riskLevel === 'medium' ? 'text-warning-600' : 'text-neutral-600'
                    }`} />
                  </div>
                  <div>
                    <p className="font-medium text-neutral-800 text-sm">{order.title}</p>
                    <p className="text-xs text-neutral-500">
                      分配给: {order.assignee?.realName}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <StatusBadge status={order.status} size="sm" />
                  <p className="text-xs text-neutral-400 mt-1">
                    {dayjs(order.createdAt).format('MM-DD HH:mm')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-neutral-800">证书日历</h3>
            <p className="text-sm text-neutral-500">未来30天到期日历视图</p>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {['一', '二', '三', '四', '五', '六', '日'].map((day) => (
            <div key={day} className="text-center text-sm font-medium text-neutral-500 py-2">
              {day}
            </div>
          ))}
          {Array.from({ length: 30 }).map((_, i) => {
            const date = dayjs().add(i, 'day');
            const dayCerts = upcomingExpirations.filter((c) =>
              dayjs(c.validTo).format('YYYY-MM-DD') === date.format('YYYY-MM-DD')
            );
            const hasCerts = dayCerts.length > 0;
            const isToday = date.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
            
            return (
              <div
                key={i}
                className={`aspect-square rounded-lg p-2 cursor-pointer transition-all duration-200 ${
                  isToday ? 'bg-primary-50 border-2 border-primary-500' :
                  hasCerts ? dayCerts.some((c) => getDaysRemaining(c.validTo) <= 7) ? 'bg-danger-50 hover:bg-danger-100' : 'bg-warning-50 hover:bg-warning-100' :
                  'bg-neutral-50 hover:bg-neutral-100'
                }`}
                onClick={() => hasCerts && navigate(`/certificates?id=${dayCerts[0].id}`)}
              >
                <div className={`text-sm font-medium ${
                  isToday ? 'text-primary-600' : hasCerts ? 'text-neutral-800' : 'text-neutral-400'
                }`}>
                  {date.date()}
                </div>
                {hasCerts && (
                  <div className="flex gap-0.5 mt-1 justify-center">
                    {dayCerts.slice(0, 3).map((_, j) => (
                      <div
                        key={j}
                        className={`w-1.5 h-1.5 rounded-full ${
                          getDaysRemaining(dayCerts[j].validTo) <= 7 ? 'bg-danger-500' : 'bg-warning-500'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
