export type UserRole = 'admin' | 'security_admin' | 'super_admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  realName: string;
  phone: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type ServerType = 'nginx' | 'apache' | 'tomcat' | 'other';
export type ServerStatus = 'online' | 'offline' | 'error';

export interface Server {
  id: string;
  name: string;
  ip: string;
  port: number;
  type: ServerType;
  status: ServerStatus;
  lastScan: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type SecurityLevel = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
export type RiskLevel = 'high' | 'medium' | 'low' | 'none';
export type CertificateStatus = 'active' | 'expired' | 'revoked' | 'pending';

export interface CertificateChain {
  id: string;
  subject: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  position: number;
  isRoot: boolean;
}

export interface Certificate {
  id: string;
  domain: string;
  subject: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  fingerprint: string;
  algorithm: string;
  keySize: number;
  signatureAlgorithm: string;
  chain: CertificateChain[];
  chainValid: boolean;
  securityLevel: SecurityLevel;
  riskLevel: RiskLevel;
  status: CertificateStatus;
  servers: Server[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export type WorkOrderType = 'risk' | 'expiry' | 'deploy' | 'scan';
export type WorkOrderStatus = 'pending' | 'processing' | 'completed' | 'closed';

export interface WorkOrder {
  id: string;
  certificateId: string;
  certificate?: Certificate;
  type: WorkOrderType;
  riskLevel: RiskLevel;
  status: WorkOrderStatus;
  title: string;
  description: string;
  assigneeId: string;
  assignee?: User;
  dueDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkOrderHistory {
  id: string;
  workOrderId: string;
  status: WorkOrderStatus;
  comment: string;
  operatedBy: string;
  operator?: User;
  createdAt: Date;
}

export type RenewalTaskStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface RenewalTask {
  id: string;
  certificateId: string;
  certificate?: Certificate;
  status: RenewalTaskStatus;
  assigneeId: string;
  assignee?: User;
  notifiedAt: Date;
  escalated: boolean;
  escalationLevel: number;
  dueDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScanRecord {
  id: string;
  certificateId: string;
  certificate?: Certificate;
  serverId: string;
  server?: Server;
  isValid: boolean;
  chainValid: boolean;
  securityLevel: SecurityLevel;
  riskLevel: RiskLevel;
  errorMessage?: string;
  scannedAt: Date;
}

export type DeployStatus = 'success' | 'failed' | 'rolledback';

export interface DeployRecord {
  id: string;
  certificateId: string;
  certificate?: Certificate;
  serverId: string;
  server?: Server;
  status: DeployStatus;
  deployedBy: string;
  deployer?: User;
  errorMessage?: string;
  deployedAt: Date;
}

export interface OperationLog {
  id: string;
  userId: string;
  user?: User;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, any>;
  createdAt: Date;
}

export interface DailyStats {
  id: string;
  statsDate: string;
  totalCertificates: number;
  healthyCount: number;
  expiring30d: number;
  expiring7d: number;
  expiring1d: number;
  highRisk: number;
  mediumRisk: number;
  lowRisk: number;
  deploySuccessRate: number;
  createdAt: Date;
}

export interface HealthTrendData {
  date: string;
  healthyRate: number;
  total: number;
}

export interface ExpiryDistributionData {
  range: string;
  count: number;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  total?: number;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CertificateFilterParams {
  domain?: string;
  serverId?: string;
  riskLevel?: RiskLevel;
  status?: CertificateStatus;
  validToFrom?: Date;
  validToTo?: Date;
}

export interface LogFilterParams {
  startDate?: Date;
  endDate?: Date;
  userId?: string;
  action?: string;
  resourceType?: string;
  domain?: string;
  serverId?: string;
}

export interface ServerWithCredentials extends Server {
  username?: string;
  password?: string;
  description?: string;
  enabled?: boolean;
}

export type ScanFrequency = 'daily' | 'weekly' | 'custom';

export interface ScanConfig {
  autoScanEnabled: boolean;
  cronExpression: string;
  frequency: ScanFrequency;
  timeout: number;
  retryCount: number;
}

export interface DetectionItem {
  id: string;
  name: string;
  enabled: boolean;
}

export interface RiskThreshold {
  high: number;
  medium: number;
  low: number;
}

export interface ScanSettings {
  scanConfig: ScanConfig;
  detectionItems: DetectionItem[];
  riskThresholds: RiskThreshold;
}

export interface ScanHistoryRecord {
  id: string;
  startTime: Date;
  endTime: Date;
  status: 'success' | 'failed' | 'running';
  certificatesScanned: number;
  issuesFound: number;
}

export interface NotificationChannel {
  email: {
    enabled: boolean;
    smtpHost: string;
    smtpPort: number;
    username: string;
    password: string;
    sender: string;
  };
  sms: {
    enabled: boolean;
  };
  system: {
    enabled: boolean;
  };
}

export interface WarningRule {
  days: number;
  enabled: boolean;
  riskThreshold: RiskLevel;
  recipients: string[];
}

export interface EscalationLevel {
  level: number;
  timeoutHours: number;
  recipientRoles: string[];
  notificationMethods: ('email' | 'sms' | 'system')[];
}

export interface NotificationTemplate {
  id: string;
  name: string;
  type: 'expiry' | 'risk' | 'deploy' | 'scan';
  subject: string;
  body: string;
  variables: string[];
}

export interface NotificationSettings {
  channels: NotificationChannel;
  warningRules: WarningRule[];
  escalationLevels: EscalationLevel[];
  templates: NotificationTemplate[];
}

export type ScanStatus = 'success' | 'failed' | 'running';
