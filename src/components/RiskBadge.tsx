import React from 'react';
import type { RiskLevel } from '../types';
import { AlertTriangle, AlertCircle, CheckCircle, MinusCircle } from 'lucide-react';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md';
}

const riskConfig: Record<RiskLevel, { label: string; className: string; Icon: typeof AlertTriangle }> = {
  high: {
    label: '高风险',
    className: 'bg-danger-50 text-danger-600 border-danger-200',
    Icon: AlertTriangle,
  },
  medium: {
    label: '中风险',
    className: 'bg-warning-50 text-warning-600 border-warning-200',
    Icon: AlertCircle,
  },
  low: {
    label: '低风险',
    className: 'bg-warning-50 text-warning-500 border-warning-200',
    Icon: MinusCircle,
  },
  none: {
    label: '无风险',
    className: 'bg-success-50 text-success-600 border-success-200',
    Icon: CheckCircle,
  },
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level, size = 'md' }) => {
  const config = riskConfig[level];
  const Icon = config.Icon;
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 border rounded-full font-medium ${sizeClass} ${config.className}`}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {config.label}
    </span>
  );
};

export default RiskBadge;
