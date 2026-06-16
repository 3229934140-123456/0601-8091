import { create } from 'zustand';
import type {
  Certificate,
  Server,
  User,
  UserRole,
  WorkOrder,
  WorkOrderHistory,
  RenewalTask,
  DailyStats,
  OperationLog,
  DeployRecord,
  ScanRecord,
  RiskLevel,
  WorkOrderType,
  PaginationParams,
  CertificateFilterParams,
  LogFilterParams,
  ServerWithCredentials,
  ScanSettings,
  NotificationSettings,
  ScanHistoryRecord,
} from '../types';
import {
  certificates as mockCertificates,
  servers as mockServers,
  users as mockUsers,
  workOrders as mockWorkOrders,
  workOrderHistories as mockWorkOrderHistories,
  renewalTasks as mockRenewalTasks,
  dailyStats as mockDailyStats,
  operationLogs as mockLogs,
  deployRecords as mockDeployRecords,
  scanRecords as mockScanRecords,
  getDashboardStats,
  getRiskDistribution,
  getUpcomingExpirations,
  healthTrendData as mockHealthTrend,
  expiryDistributionData as mockExpiryDistribution,
} from '../mock/data';

interface AppState {
  currentUser: User | null;
  certificates: Certificate[];
  servers: Server[];
  serversWithCredentials: ServerWithCredentials[];
  users: User[];
  workOrders: WorkOrder[];
  workOrderHistories: WorkOrderHistory[];
  renewalTasks: RenewalTask[];
  dailyStats: DailyStats[];
  operationLogs: OperationLog[];
  deployRecords: DeployRecord[];
  scanRecords: ScanRecord[];
  selectedCertificate: Certificate | null;
  selectedWorkOrder: WorkOrder | null;
  scanSettings: ScanSettings;
  notificationSettings: NotificationSettings;
  scanHistory: ScanHistoryRecord[];
  loading: boolean;
  sidebarCollapsed: boolean;

  setCurrentUser: (user: User | null) => void;
  setSelectedCertificate: (cert: Certificate | null) => void;
  setSelectedWorkOrder: (order: WorkOrder | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setLoading: (loading: boolean) => void;

  getDashboardStats: () => ReturnType<typeof getDashboardStats>;
  getRiskDistribution: () => ReturnType<typeof getRiskDistribution>;
  getUpcomingExpirations: (days?: number) => ReturnType<typeof getUpcomingExpirations>;
  getHealthTrend: () => typeof mockHealthTrend;
  getExpiryDistribution: () => typeof mockExpiryDistribution;

  getCertificates: (params?: PaginationParams & CertificateFilterParams) => {
    data: Certificate[];
    total: number;
  };
  getCertificateById: (id: string) => Certificate | undefined;
  updateCertificate: (id: string, data: Partial<Certificate>) => void;
  deleteCertificate: (id: string) => void;

  getWorkOrders: (params?: PaginationParams & { status?: string; assigneeId?: string; title?: string; riskLevel?: RiskLevel; type?: WorkOrderType; createdAtFrom?: Date; createdAtTo?: Date }) => {
    data: WorkOrder[];
    total: number;
  };
  getWorkOrderById: (id: string) => WorkOrder | undefined;
  updateWorkOrder: (id: string, data: Partial<WorkOrder>) => void;
  getWorkOrderHistories: (workOrderId: string) => WorkOrderHistory[];
  addWorkOrderHistory: (history: Omit<WorkOrderHistory, 'id' | 'createdAt'>) => void;
  getRelatedWorkOrders: (workOrderId: string) => WorkOrder[];
  getWorkOrderLogs: (workOrderId: string) => OperationLog[];
  assignWorkOrder: (id: string, assigneeId: string) => void;
  escalateWorkOrder: (id: string) => void;
  closeWorkOrder: (id: string) => void;
  deleteWorkOrder: (id: string) => void;

  getRenewalTasks: (params?: PaginationParams & {
    status?: string;
    assigneeId?: string;
    domain?: string;
    escalationLevel?: number;
    dueDateFrom?: Date;
    dueDateTo?: Date;
  }) => {
    data: RenewalTask[];
    total: number;
  };
  getRenewalTaskById: (id: string) => RenewalTask | undefined;
  updateRenewalTask: (id: string, data: Partial<RenewalTask>) => void;

  getOperationLogs: (params?: PaginationParams & LogFilterParams) => {
    data: OperationLog[];
    total: number;
  };

  getDeployRecords: (certificateId?: string) => DeployRecord[];
  getScanRecords: (certificateId?: string) => ScanRecord[];

  getUsers: (params?: PaginationParams & {
    search?: string;
    role?: UserRole | '';
    isActive?: boolean | '';
  }) => {
    data: User[];
    total: number;
  };
  getUserById: (id: string) => User | undefined;
  addUser: (data: Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'lastLogin'>) => User;
  updateUser: (id: string, data: Partial<User>) => void;
  deleteUser: (id: string) => void;
  resetUserPassword: (id: string, newPassword: string) => boolean;
  toggleUserStatus: (id: string) => void;
  getUserWorkOrders: (userId: string) => WorkOrder[];
  getUserRenewalTasks: (userId: string) => RenewalTask[];
  getUserOperationLogs: (userId: string, limit?: number) => OperationLog[];

  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;

  getServers: (params?: PaginationParams & { name?: string; ip?: string; type?: string; status?: string }) => {
    data: ServerWithCredentials[];
    total: number;
  };
  getServerById: (id: string) => ServerWithCredentials | undefined;
  addServer: (server: Omit<ServerWithCredentials, 'id' | 'createdAt' | 'updatedAt' | 'lastScan'>) => void;
  updateServer: (id: string, data: Partial<ServerWithCredentials>) => void;
  deleteServer: (id: string) => void;
  toggleServerEnabled: (id: string) => void;
  testServerConnection: (id: string) => Promise<boolean>;
  getServerCertificates: (serverId: string) => Certificate[];
  getServerDeployRecords: (serverId: string) => DeployRecord[];
  getServerScanRecords: (serverId: string) => ScanRecord[];

  getScanSettings: () => ScanSettings;
  updateScanSettings: (settings: Partial<ScanSettings>) => void;
  getScanHistory: () => ScanHistoryRecord[];
  triggerManualScan: () => Promise<boolean>;

  getNotificationSettings: () => NotificationSettings;
  updateNotificationSettings: (settings: Partial<NotificationSettings>) => void;
  testEmailNotification: (email: string) => Promise<boolean>;
  updateNotificationTemplate: (id: string, data: Partial<NotificationSettings['templates'][0]>) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: mockUsers[0],
  certificates: mockCertificates,
  servers: mockServers,
  serversWithCredentials: mockServers.map((s) => ({
    ...s,
    username: 'admin',
    password: '',
    description: '',
    enabled: true,
  })),
  users: mockUsers,
  workOrders: mockWorkOrders,
  workOrderHistories: mockWorkOrderHistories,
  renewalTasks: mockRenewalTasks,
  dailyStats: mockDailyStats,
  operationLogs: mockLogs,
  deployRecords: mockDeployRecords,
  scanRecords: mockScanRecords,
  selectedCertificate: null,
  selectedWorkOrder: null,
  scanSettings: {
    scanConfig: {
      autoScanEnabled: true,
      cronExpression: '0 0 2 * * ?',
      frequency: 'daily',
      timeout: 30,
      retryCount: 3,
    },
    detectionItems: [
      { id: 'validity', name: '证书有效期检查', enabled: true },
      { id: 'chain', name: '证书链完整性检查', enabled: true },
      { id: 'security', name: '安全等级评估', enabled: true },
      { id: 'cipher', name: '弱密码套件检测', enabled: true },
      { id: 'protocol', name: '协议版本检查', enabled: true },
      { id: 'keystrength', name: '密钥强度检查', enabled: true },
    ],
    riskThresholds: { high: 7, medium: 30, low: 90 },
  },
  notificationSettings: {
    channels: {
      email: {
        enabled: true,
        smtpHost: 'smtp.example.com',
        smtpPort: 465,
        username: 'notify@example.com',
        password: '',
        sender: 'SSL证书管理系统 <notify@example.com>',
      },
      sms: { enabled: false },
      system: { enabled: true },
    },
    warningRules: [
      { days: 30, enabled: true, riskThreshold: 'low', recipients: ['1', '2'] },
      { days: 7, enabled: true, riskThreshold: 'medium', recipients: ['1', '2', '3'] },
      { days: 1, enabled: true, riskThreshold: 'high', recipients: ['1', '2', '3', '4'] },
    ],
    escalationLevels: [
      { level: 1, timeoutHours: 24, recipientRoles: ['admin'], notificationMethods: ['email', 'system'] },
      { level: 2, timeoutHours: 12, recipientRoles: ['security_admin'], notificationMethods: ['email', 'sms', 'system'] },
      { level: 3, timeoutHours: 6, recipientRoles: ['super_admin'], notificationMethods: ['email', 'sms', 'system'] },
    ],
    templates: [
      {
        id: '1',
        name: '证书到期提醒',
        type: 'expiry',
        subject: '【提醒】SSL证书即将到期 - {{domain}}',
        body: '您好，\n\n您的SSL证书 {{domain}} 将于 {{expiryDate}} 到期，请及时处理。\n\n证书信息：\n- 域名：{{domain}}\n- 到期日期：{{expiryDate}}\n- 剩余天数：{{daysRemaining}}天\n\n请尽快登录系统进行续期操作。',
        variables: ['domain', 'expiryDate', 'daysRemaining'],
      },
      {
        id: '2',
        name: '安全风险告警',
        type: 'risk',
        subject: '【告警】SSL证书安全风险 - {{domain}}',
        body: '您好，\n\n检测到SSL证书 {{domain}} 存在安全风险，请及时处理。\n\n风险信息：\n- 域名：{{domain}}\n- 风险等级：{{riskLevel}}\n- 风险描述：{{riskDescription}}\n\n请尽快登录系统查看详情并处理。',
        variables: ['domain', 'riskLevel', 'riskDescription'],
      },
      {
        id: '3',
        name: '部署结果通知',
        type: 'deploy',
        subject: '【通知】SSL证书部署{{result}} - {{domain}}',
        body: '您好，\n\nSSL证书 {{domain}} 的部署操作已{{result}}。\n\n部署信息：\n- 域名：{{domain}}\n- 部署结果：{{result}}\n- 部署时间：{{deployTime}}\n- 目标服务器：{{serverName}}\n\n请登录系统查看详细信息。',
        variables: ['domain', 'result', 'deployTime', 'serverName'],
      },
      {
        id: '4',
        name: '扫描完成通知',
        type: 'scan',
        subject: '【通知】SSL证书扫描完成',
        body: '您好，\n\nSSL证书自动扫描已完成。\n\n扫描结果：\n- 扫描时间：{{scanTime}}\n- 扫描证书数：{{certCount}}\n- 发现问题数：{{issueCount}}\n\n请登录系统查看详细扫描报告。',
        variables: ['scanTime', 'certCount', 'issueCount'],
      },
    ],
  },
  scanHistory: Array.from({ length: 10 }, (_, i) => ({
    id: `scan-${i}`,
    startTime: new Date(Date.now() - i * 24 * 60 * 60 * 1000 - Math.random() * 3600000),
    endTime: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
    status: i === 0 ? 'running' : (Math.random() > 0.1 ? 'success' : 'failed'),
    certificatesScanned: 180 + Math.floor(Math.random() * 30),
    issuesFound: Math.floor(Math.random() * 10),
  })),
  loading: false,
  sidebarCollapsed: false,

  setCurrentUser: (user) => set({ currentUser: user }),
  setSelectedCertificate: (cert) => set({ selectedCertificate: cert }),
  setSelectedWorkOrder: (order) => set({ selectedWorkOrder: order }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setLoading: (loading) => set({ loading }),

  getDashboardStats: () => getDashboardStats(),
  getRiskDistribution: () => getRiskDistribution(),
  getUpcomingExpirations: (days) => getUpcomingExpirations(days),
  getHealthTrend: () => mockHealthTrend,
  getExpiryDistribution: () => mockExpiryDistribution,

  getCertificates: (params) => {
    let data = [...get().certificates];
    
    if (params) {
      const { domain, serverId, riskLevel, status, validToFrom, validToTo, page, pageSize, sortBy, sortOrder } = params;
      
      if (domain) {
        data = data.filter((c) => c.domain.toLowerCase().includes(domain.toLowerCase()));
      }
      if (serverId) {
        data = data.filter((c) => c.servers.some((s) => s.id === serverId));
      }
      if (riskLevel) {
        data = data.filter((c) => c.riskLevel === riskLevel);
      }
      if (status) {
        data = data.filter((c) => c.status === status);
      }
      if (validToFrom) {
        data = data.filter((c) => c.validTo >= validToFrom);
      }
      if (validToTo) {
        data = data.filter((c) => c.validTo <= validToTo);
      }
      
      if (sortBy) {
        data.sort((a, b) => {
          const aVal = a[sortBy as keyof Certificate];
          const bVal = b[sortBy as keyof Certificate];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          }
          if (aVal instanceof Date && bVal instanceof Date) {
            return sortOrder === 'asc' ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime();
          }
          return 0;
        });
      }
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
    }
    
    return { data, total: get().certificates.length };
  },

  getCertificateById: (id) => get().certificates.find((c) => c.id === id),

  updateCertificate: (id, data) => {
    set((state) => ({
      certificates: state.certificates.map((c) =>
        c.id === id ? { ...c, ...data, updatedAt: new Date() } : c
      ),
    }));
  },

  deleteCertificate: (id) => {
    set((state) => ({
      certificates: state.certificates.filter((c) => c.id !== id),
    }));
  },

  getWorkOrders: (params) => {
    let data = [...get().workOrders];
    let filteredTotal = get().workOrders.length;
    
    if (params) {
      const { status, assigneeId, title, riskLevel, type, createdAtFrom, createdAtTo, page, pageSize, sortBy, sortOrder } = params;
      
      if (status) {
        data = data.filter((w) => w.status === status);
      }
      if (assigneeId) {
        data = data.filter((w) => w.assigneeId === assigneeId);
      }
      if (title) {
        data = data.filter((w) => w.title.toLowerCase().includes(title.toLowerCase()));
      }
      if (riskLevel) {
        data = data.filter((w) => w.riskLevel === riskLevel);
      }
      if (type) {
        data = data.filter((w) => w.type === type);
      }
      if (createdAtFrom) {
        data = data.filter((w) => w.createdAt >= createdAtFrom);
      }
      if (createdAtTo) {
        data = data.filter((w) => w.createdAt <= createdAtTo);
      }
      
      filteredTotal = data.length;
      
      if (sortBy) {
        data.sort((a, b) => {
          const aVal = a[sortBy as keyof WorkOrder];
          const bVal = b[sortBy as keyof WorkOrder];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          }
          if (aVal instanceof Date && bVal instanceof Date) {
            return sortOrder === 'asc' ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime();
          }
          return 0;
        });
      }
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
    }
    
    return { data, total: filteredTotal };
  },

  getWorkOrderById: (id) => get().workOrders.find((w) => w.id === id),

  updateWorkOrder: (id, data) => {
    set((state) => ({
      workOrders: state.workOrders.map((w) =>
        w.id === id ? { ...w, ...data, updatedAt: new Date() } : w
      ),
    }));
  },

  getWorkOrderHistories: (workOrderId) => {
    return get().workOrderHistories
      .filter((h) => h.workOrderId === workOrderId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  },

  addWorkOrderHistory: (history) => {
    const newHistory: WorkOrderHistory = {
      ...history,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      operator: get().users.find((u) => u.id === history.operatedBy),
    };
    set((state) => ({
      workOrderHistories: [...state.workOrderHistories, newHistory],
    }));
  },

  getRelatedWorkOrders: (workOrderId) => {
    const current = get().workOrders.find((w) => w.id === workOrderId);
    if (!current) return [];
    return get().workOrders
      .filter(
        (w) =>
          w.id !== workOrderId &&
          (w.certificateId === current.certificateId ||
            w.certificate?.domain === current.certificate?.domain)
      )
      .slice(0, 5);
  },

  getWorkOrderLogs: (workOrderId) => {
    return get().operationLogs
      .filter((l) => l.resourceId === workOrderId && l.resourceType === 'workorder')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  },

  assignWorkOrder: (id, assigneeId) => {
    const currentUser = get().currentUser;
    get().updateWorkOrder(id, { assigneeId, assignee: get().users.find((u) => u.id === assigneeId) });
    get().addWorkOrderHistory({
      workOrderId: id,
      status: get().getWorkOrderById(id)?.status || 'pending',
      comment: `工单已分配给 ${get().users.find((u) => u.id === assigneeId)?.realName}`,
      operatedBy: currentUser?.id || '',
    });
  },

  escalateWorkOrder: (id) => {
    const currentUser = get().currentUser;
    const workOrder = get().getWorkOrderById(id);
    if (workOrder) {
      get().addWorkOrderHistory({
        workOrderId: id,
        status: workOrder.status,
        comment: '工单已升级至主管处理',
        operatedBy: currentUser?.id || '',
      });
    }
  },

  closeWorkOrder: (id) => {
    const currentUser = get().currentUser;
    get().updateWorkOrder(id, { status: 'closed' });
    get().addWorkOrderHistory({
      workOrderId: id,
      status: 'closed',
      comment: '工单已关闭',
      operatedBy: currentUser?.id || '',
    });
  },

  deleteWorkOrder: (id) => {
    set((state) => ({
      workOrders: state.workOrders.filter((w) => w.id !== id),
      workOrderHistories: state.workOrderHistories.filter((h) => h.workOrderId !== id),
    }));
  },

  getRenewalTasks: (params) => {
    let data = [...get().renewalTasks];
    const totalData = [...get().renewalTasks];
    
    if (params) {
      const { status, assigneeId, domain, escalationLevel, dueDateFrom, dueDateTo, page, pageSize, sortBy, sortOrder } = params;
      
      if (status) {
        data = data.filter((t) => t.status === status);
      }
      if (assigneeId) {
        data = data.filter((t) => t.assigneeId === assigneeId);
      }
      if (domain) {
        data = data.filter((t) =>
          t.certificate?.domain.toLowerCase().includes(domain.toLowerCase())
        );
      }
      if (escalationLevel !== undefined) {
        data = data.filter((t) => t.escalationLevel === escalationLevel);
      }
      if (dueDateFrom) {
        data = data.filter((t) => t.dueDate >= dueDateFrom);
      }
      if (dueDateTo) {
        data = data.filter((t) => t.dueDate <= dueDateTo);
      }
      
      if (sortBy) {
        data.sort((a, b) => {
          const aVal = a[sortBy as keyof RenewalTask];
          const bVal = b[sortBy as keyof RenewalTask];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          }
          if (aVal instanceof Date && bVal instanceof Date) {
            return sortOrder === 'asc' ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime();
          }
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
          }
          return 0;
        });
      }
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
    }
    
    return { data, total: totalData.length };
  },

  getRenewalTaskById: (id) => get().renewalTasks.find((t) => t.id === id),

  updateRenewalTask: (id, data) => {
    set((state) => ({
      renewalTasks: state.renewalTasks.map((t) =>
        t.id === id ? { ...t, ...data, updatedAt: new Date() } : t
      ),
    }));
  },

  getOperationLogs: (params) => {
    let data = [...get().operationLogs];
    
    if (params) {
      const { startDate, endDate, userId, action, resourceType, page, pageSize } = params;
      
      if (startDate) {
        data = data.filter((l) => l.createdAt >= startDate);
      }
      if (endDate) {
        data = data.filter((l) => l.createdAt <= endDate);
      }
      if (userId) {
        data = data.filter((l) => l.userId === userId);
      }
      if (action) {
        data = data.filter((l) => l.action === action);
      }
      if (resourceType) {
        data = data.filter((l) => l.resourceType === resourceType);
      }
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
    }
    
    return { data, total: get().operationLogs.length };
  },

  getDeployRecords: (certificateId) => {
    let data = get().deployRecords;
    if (certificateId) {
      data = data.filter((r) => r.certificateId === certificateId);
    }
    return data.sort((a, b) => b.deployedAt.getTime() - a.deployedAt.getTime());
  },

  getScanRecords: (certificateId) => {
    let data = get().scanRecords;
    if (certificateId) {
      data = data.filter((r) => r.certificateId === certificateId);
    }
    return data.sort((a, b) => b.scannedAt.getTime() - a.scannedAt.getTime());
  },

  getUsers: (params) => {
    let data = [...get().users];
    
    if (params) {
      const { page, pageSize, sortBy, sortOrder, search, role, isActive } = params;
      
      if (search) {
        const searchLower = search.toLowerCase();
        data = data.filter((u) =>
          u.username.toLowerCase().includes(searchLower) ||
          u.email.toLowerCase().includes(searchLower) ||
          u.realName.toLowerCase().includes(searchLower)
        );
      }
      if (role) {
        data = data.filter((u) => u.role === role);
      }
      if (isActive !== '' && isActive !== undefined) {
        data = data.filter((u) => u.isActive === isActive);
      }
      
      if (sortBy) {
        data.sort((a, b) => {
          const aVal = a[sortBy as keyof User];
          const bVal = b[sortBy as keyof User];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          }
          if (aVal instanceof Date && bVal instanceof Date) {
            return sortOrder === 'asc' ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime();
          }
          if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
            return sortOrder === 'asc' ? (aVal ? 1 : -1) - (bVal ? 1 : -1) : (bVal ? 1 : -1) - (aVal ? 1 : -1);
          }
          return 0;
        });
      }
      
      const filteredTotal = data.length;
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
      
      return { data, total: filteredTotal };
    }
    
    return { data, total: get().users.length };
  },

  getUserById: (id) => get().users.find((u) => u.id === id),

  addUser: (userData) => {
    const newUser: User = {
      ...userData,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    set((state) => ({
      users: [...state.users, newUser],
    }));
    return newUser;
  },

  updateUser: (id, data) => {
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, ...data, updatedAt: new Date() } : u
      ),
    }));
  },

  deleteUser: (id) => {
    set((state) => ({
      users: state.users.filter((u) => u.id !== id),
    }));
  },

  resetUserPassword: (id, newPassword) => {
    const user = get().users.find((u) => u.id === id);
    if (user) {
      return true;
    }
    return false;
  },

  toggleUserStatus: (id) => {
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, isActive: !u.isActive, updatedAt: new Date() } : u
      ),
    }));
  },

  getUserWorkOrders: (userId) => {
    return get().workOrders.filter((w) => w.assigneeId === userId);
  },

  getUserRenewalTasks: (userId) => {
    return get().renewalTasks.filter((t) => t.assigneeId === userId);
  },

  getUserOperationLogs: (userId, limit = 10) => {
    return get().operationLogs
      .filter((l) => l.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  },

  login: async (username, password) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const user = get().users.find((u) => u.username === username);
    if (user && password === 'password') {
      set({ currentUser: user });
      return true;
    }
    return false;
  },

  logout: () => {
    set({ currentUser: null });
  },

  getServers: (params) => {
    let data = [...get().serversWithCredentials];
    let filteredTotal = data.length;
    
    if (params) {
      const { name, ip, type, status, page, pageSize, sortBy, sortOrder } = params;
      
      if (name) {
        data = data.filter((s) => s.name.toLowerCase().includes(name.toLowerCase()));
      }
      if (ip) {
        data = data.filter((s) => s.ip.includes(ip));
      }
      if (type) {
        data = data.filter((s) => s.type === type);
      }
      if (status) {
        data = data.filter((s) => s.status === status);
      }
      
      filteredTotal = data.length;
      
      if (sortBy) {
        data.sort((a, b) => {
          const aVal = a[sortBy as keyof ServerWithCredentials];
          const bVal = b[sortBy as keyof ServerWithCredentials];
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
          }
          if (aVal instanceof Date && bVal instanceof Date) {
            return sortOrder === 'asc' ? aVal.getTime() - bVal.getTime() : bVal.getTime() - aVal.getTime();
          }
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
          }
          return 0;
        });
      }
      
      if (page !== undefined && pageSize !== undefined) {
        const start = (page - 1) * pageSize;
        data = data.slice(start, start + pageSize);
      }
    }
    
    return { data, total: filteredTotal };
  },

  getServerById: (id) => get().serversWithCredentials.find((s) => s.id === id),

  addServer: (server) => {
    const now = new Date();
    const newServer: ServerWithCredentials = {
      ...server,
      id: crypto.randomUUID(),
      lastScan: now,
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({
      serversWithCredentials: [...state.serversWithCredentials, newServer],
      servers: [...state.servers, newServer],
    }));
  },

  updateServer: (id, data) => {
    set((state) => ({
      serversWithCredentials: state.serversWithCredentials.map((s) =>
        s.id === id ? { ...s, ...data, updatedAt: new Date() } : s
      ),
      servers: state.servers.map((s) =>
        s.id === id ? { ...s, ...data, updatedAt: new Date() } : s
      ),
    }));
  },

  deleteServer: (id) => {
    set((state) => ({
      serversWithCredentials: state.serversWithCredentials.filter((s) => s.id !== id),
      servers: state.servers.filter((s) => s.id !== id),
    }));
  },

  toggleServerEnabled: (id) => {
    set((state) => ({
      serversWithCredentials: state.serversWithCredentials.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled, updatedAt: new Date() } : s
      ),
    }));
  },

  testServerConnection: async (id) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const server = get().serversWithCredentials.find((s) => s.id === id);
    return server?.status === 'online';
  },

  getServerCertificates: (serverId) => {
    return get().certificates.filter((c) =>
      c.servers.some((s) => s.id === serverId)
    );
  },

  getServerDeployRecords: (serverId) => {
    return get().deployRecords
      .filter((r) => r.serverId === serverId)
      .sort((a, b) => b.deployedAt.getTime() - a.deployedAt.getTime());
  },

  getServerScanRecords: (serverId) => {
    return get().scanRecords
      .filter((r) => r.serverId === serverId)
      .sort((a, b) => b.scannedAt.getTime() - a.scannedAt.getTime());
  },

  getScanSettings: () => get().scanSettings,

  updateScanSettings: (settings) => {
    set((state) => ({
      scanSettings: { ...state.scanSettings, ...settings },
    }));
  },

  getScanHistory: () => get().scanHistory,

  triggerManualScan: async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    set((state) => ({
      scanHistory: [
        {
          id: crypto.randomUUID(),
          startTime: new Date(),
          endTime: new Date(Date.now() + 2000),
          status: 'success',
          certificatesScanned: get().certificates.length,
          issuesFound: Math.floor(Math.random() * 5),
        },
        ...state.scanHistory,
      ],
    }));
    return true;
  },

  getNotificationSettings: () => get().notificationSettings,

  updateNotificationSettings: (settings) => {
    set((state) => ({
      notificationSettings: { ...state.notificationSettings, ...settings },
    }));
  },

  testEmailNotification: async (email) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return email.includes('@');
  },

  updateNotificationTemplate: (id, data) => {
    set((state) => ({
      notificationSettings: {
        ...state.notificationSettings,
        templates: state.notificationSettings.templates.map((t) =>
          t.id === id ? { ...t, ...data } : t
        ),
      },
    }));
  },
}));
