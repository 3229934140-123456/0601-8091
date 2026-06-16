import React from 'react';
import type { CertificateStatus, WorkOrderStatus, RenewalTaskStatus, DeployStatus, ServerStatus } from '../types';
import { CheckCircle, Clock, XCircle, AlertCircle, Loader2, RefreshCw, Server, Ban } from 'lucide-react';

interface StatusBadgeProps {
  status: CertificateStatus | WorkOrderStatus | RenewalTaskStatus | DeployStatus | ServerStatus;
  type?: 'certificate' | 'workorder' | 'renewal' | 'deploy' | 'server';
  size?: 'sm' | 'md';
}

const statusConfig: Record<string, { label: string; className: string; Icon: typeof CheckCircle }> = {
  active: { label: '有效', className: 'bg-success-50 text-success-600', Icon: CheckCircle },
  expired: { label: '已过期', className: 'bg-danger-50 text-danger-600', Icon: XCircle },
  revoked: { label: '已吊销', className: 'bg-neutral-100 text-neutral-600', Icon: Ban },
  pending: { label: '待处理', className: 'bg-warning-50 text-warning-600', Icon: Clock },
  processing: { label: '处理中', className: 'bg-primary-50 text-primary-600', Icon: Loader2 },
  completed: { label: '已完成', className: 'bg-success-50 text-success-600', Icon: CheckCircle },
  closed: { label: '已关闭', className: 'bg-neutral-100 text-neutral-600', Icon: XCircle },
  success: { label: '成功', className: 'bg-success-50 text-success-600', Icon: CheckCircle },
  failed: { label: '失败', className: 'bg-danger-50 text-danger-600', Icon: XCircle },
  rolledback: { label: '已回滚', className: 'bg-warning-50 text-warning-600', Icon: RefreshCw },
  online: { label: '在线', className: 'bg-success-50 text-success-600', Icon: Server },
  offline: { label: '离线', className: 'bg-neutral-100 text-neutral-600', Icon: Server },
  error: { label: '异常', className: 'bg-danger-50 text-danger-600', Icon: AlertCircle },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.Icon;
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${sizeClass} ${config.className}`}>
      <Icon className={`${size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} ${status === 'processing' ? 'animate-spin' : ''}`} />
      {config.label}
    </span>
  );
};

export default StatusBadge;
