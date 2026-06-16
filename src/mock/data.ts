import { faker } from '@faker-js/faker';
import type {
  User,
  Server,
  Certificate,
  CertificateChain,
  WorkOrder,
  WorkOrderHistory,
  RenewalTask,
  ScanRecord,
  DeployRecord,
  OperationLog,
  DailyStats,
  HealthTrendData,
  ExpiryDistributionData,
  SecurityLevel,
  RiskLevel,
  CertificateStatus,
  WorkOrderType,
  WorkOrderStatus,
  RenewalTaskStatus,
  ServerType,
  ServerStatus,
  UserRole,
} from '../types';

faker.seed(12345);

const generateId = (): string => faker.string.uuid();

const now = new Date();

const generateUsers = (count: number): User[] => {
  const roles: UserRole[] = ['super_admin', 'security_admin', 'admin'];
  return Array.from({ length: count }, (_, i) => ({
    id: generateId(),
    username: faker.internet.userName(),
    email: faker.internet.email(),
    role: roles[i % roles.length],
    realName: faker.person.fullName(),
    phone: faker.phone.number(),
    isActive: faker.datatype.boolean({ probability: 0.9 }),
    lastLogin: faker.date.recent({ days: 7 }),
    createdAt: faker.date.past({ years: 1 }),
    updatedAt: now,
  }));
};

const generateServers = (count: number): Server[] => {
  const types: ServerType[] = ['nginx', 'apache', 'tomcat', 'other'];
  const statuses: ServerStatus[] = ['online', 'online', 'online', 'offline', 'error'];
  return Array.from({ length: count }, () => ({
    id: generateId(),
    name: faker.commerce.productName(),
    ip: faker.internet.ipv4(),
    port: faker.number.int({ min: 80, max: 65535 }),
    type: types[faker.number.int({ min: 0, max: types.length - 1 })],
    status: statuses[faker.number.int({ min: 0, max: statuses.length - 1 })],
    lastScan: faker.date.recent({ days: 1 }),
    createdAt: faker.date.past({ years: 2 }),
    updatedAt: now,
  }));
};

const generateCertificateChain = (length: number): CertificateChain[] => {
  return Array.from({ length }, (_, i) => ({
    id: generateId(),
    subject: i === 0 ? faker.internet.domainName() : `Intermediate CA ${i}`,
    issuer: i === length - 1 ? 'Root CA' : `Intermediate CA ${i + 1}`,
    validFrom: faker.date.past({ years: 1 }),
    validTo: faker.date.future({ years: 2 }),
    position: i,
    isRoot: i === length - 1,
  }));
};

const generateCertificates = (count: number, servers: Server[], users: User[]): Certificate[] => {
  const securityLevels: SecurityLevel[] = ['A+', 'A', 'A', 'B', 'C', 'D', 'F'];
  const riskLevels: RiskLevel[] = ['none', 'none', 'none', 'low', 'medium', 'high'];
  const statuses: CertificateStatus[] = ['active', 'active', 'active', 'expired', 'pending'];
  
  const domains = [
    'api.example.com', 'app.example.com', 'admin.example.com',
    'blog.example.com', 'shop.example.com', 'pay.example.com',
    'login.example.com', 'cdn.example.com', 'mail.example.com',
    'dev.example.com', 'test.example.com', 'staging.example.com',
    'auth.example.com', 'secure.example.com', 'portal.example.com',
    'docs.example.com', 'status.example.com', 'analytics.example.com',
  ];

  return Array.from({ length: count }, (_, i) => {
    const daysRemaining = faker.number.int({ min: -30, max: 365 });
    const validTo = new Date(now.getTime() + daysRemaining * 24 * 60 * 60 * 1000);
    const serverCount = faker.number.int({ min: 1, max: 5 });
    const selectedServers = faker.helpers.arrayElements(servers, serverCount);
    const isExpired = daysRemaining < 0;
    const isExpiringSoon = daysRemaining <= 30 && daysRemaining > 0;
    
    let riskLevel: RiskLevel = 'none';
    if (isExpired) riskLevel = 'high';
    else if (isExpiringSoon && daysRemaining <= 7) riskLevel = 'high';
    else if (isExpiringSoon) riskLevel = 'medium';
    else riskLevel = riskLevels[faker.number.int({ min: 0, max: riskLevels.length - 1 })];

    return {
      id: generateId(),
      domain: domains[i % domains.length] + (i >= domains.length ? `-${i}` : ''),
      subject: `CN=${domains[i % domains.length]}`,
      issuer: "CN=Let's Encrypt Authority X3, O=Let's Encrypt, C=US",
      validFrom: faker.date.past({ years: 1 }),
      validTo,
      fingerprint: faker.string.hexadecimal({ length: 64, casing: 'upper' }),
      algorithm: 'RSA',
      keySize: faker.helpers.arrayElement([2048, 4096]),
      signatureAlgorithm: 'sha256WithRSAEncryption',
      chain: generateCertificateChain(faker.number.int({ min: 2, max: 4 })),
      chainValid: faker.datatype.boolean({ probability: 0.9 }),
      securityLevel: securityLevels[faker.number.int({ min: 0, max: securityLevels.length - 1 })],
      riskLevel,
      status: isExpired ? 'expired' : statuses[faker.number.int({ min: 0, max: statuses.length - 1 })],
      servers: selectedServers,
      createdBy: users[faker.number.int({ min: 0, max: users.length - 1 })].id,
      createdAt: faker.date.past({ years: 1 }),
      updatedAt: now,
    };
  });
};

const generateWorkOrders = (count: number, certificates: Certificate[], users: User[]): WorkOrder[] => {
  const types: WorkOrderType[] = ['risk', 'expiry', 'deploy', 'scan'];
  const statuses: WorkOrderStatus[] = ['pending', 'processing', 'completed', 'closed'];
  
  return Array.from({ length: count }, () => {
    const certificate = certificates[faker.number.int({ min: 0, max: certificates.length - 1 })];
    const type = types[faker.number.int({ min: 0, max: types.length - 1 })];
    const status = statuses[faker.number.int({ min: 0, max: statuses.length - 1 })];
    
    const titles: Record<WorkOrderType, string> = {
      risk: `证书安全风险告警 - ${certificate.domain}`,
      expiry: `证书即将到期 - ${certificate.domain}`,
      deploy: `证书部署任务 - ${certificate.domain}`,
      scan: `扫描异常处理 - ${certificate.domain}`,
    };

    return {
      id: generateId(),
      certificateId: certificate.id,
      certificate,
      type,
      riskLevel: certificate.riskLevel,
      status,
      title: titles[type],
      description: faker.lorem.paragraph(),
      assigneeId: users[faker.number.int({ min: 0, max: users.length - 1 })].id,
      assignee: users[faker.number.int({ min: 0, max: users.length - 1 })],
      dueDate: faker.date.soon({ days: 14 }),
      createdAt: faker.date.recent({ days: 30 }),
      updatedAt: now,
    };
  });
};

const generateWorkOrderHistories = (workOrders: WorkOrder[], users: User[]): WorkOrderHistory[] => {
  const statuses: WorkOrderStatus[] = ['pending', 'processing', 'completed', 'closed'];
  const histories: WorkOrderHistory[] = [];

  workOrders.forEach((workOrder) => {
    const historyCount = faker.number.int({ min: 1, max: 5 });
    const currentStatusIndex = statuses.indexOf(workOrder.status);
    
    for (let i = 0; i <= currentStatusIndex && i < historyCount; i++) {
      const status = statuses[Math.min(i, 3)];
      const operator = users[faker.number.int({ min: 0, max: users.length - 1 })];
      
      const comments: Record<WorkOrderStatus, string[]> = {
        pending: [
          '工单已创建，等待处理',
          '已收到工单，正在评估优先级',
          '新工单分配，等待处理人员确认',
        ],
        processing: [
          '已开始处理该工单',
          '正在分析问题原因',
          '已与相关团队沟通，等待反馈',
          '正在实施修复方案',
        ],
        completed: [
          '问题已修复，验证通过',
          '处理完成，已验证修复效果',
          '证书已更新，问题解决',
        ],
        closed: [
          '工单已关闭',
          '处理完毕，关闭工单',
          '确认问题解决，关闭工单',
        ],
      };

      histories.push({
        id: generateId(),
        workOrderId: workOrder.id,
        status,
        comment: comments[status][faker.number.int({ min: 0, max: comments[status].length - 1 })],
        operatedBy: operator.id,
        operator,
        createdAt: new Date(workOrder.createdAt.getTime() + i * 24 * 60 * 60 * 1000 + faker.number.int({ min: 0, max: 86400000 })),
      });
    }
  });

  return histories.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
};

const generateRenewalTasks = (count: number, certificates: Certificate[], users: User[]): RenewalTask[] => {
  const statuses: RenewalTaskStatus[] = ['pending', 'processing', 'completed', 'failed'];
  
  return Array.from({ length: count }, () => {
    const certificate = certificates[faker.number.int({ min: 0, max: certificates.length - 1 })];
    return {
      id: generateId(),
      certificateId: certificate.id,
      certificate,
      status: statuses[faker.number.int({ min: 0, max: statuses.length - 1 })],
      assigneeId: users[faker.number.int({ min: 0, max: users.length - 1 })].id,
      assignee: users[faker.number.int({ min: 0, max: users.length - 1 })],
      notifiedAt: faker.date.recent({ days: 7 }),
      escalated: faker.datatype.boolean({ probability: 0.3 }),
      escalationLevel: faker.number.int({ min: 0, max: 3 }),
      dueDate: certificate.validTo,
      createdAt: faker.date.recent({ days: 30 }),
      updatedAt: now,
    };
  });
};

const generateScanRecords = (days: number, certificates: Certificate[], servers: Server[]): ScanRecord[] => {
  const securityLevels: SecurityLevel[] = ['A+', 'A', 'B', 'C', 'D', 'F'];
  const riskLevels: RiskLevel[] = ['none', 'low', 'medium', 'high'];
  
  const records: ScanRecord[] = [];
  
  for (let day = 0; day < days; day++) {
    const scanDate = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);
    
    certificates.forEach((cert) => {
      cert.servers.forEach((server) => {
        if (faker.datatype.boolean({ probability: 0.8 })) {
          records.push({
            id: generateId(),
            certificateId: cert.id,
            certificate: cert,
            serverId: server.id,
            server,
            isValid: faker.datatype.boolean({ probability: 0.9 }),
            chainValid: faker.datatype.boolean({ probability: 0.95 }),
            securityLevel: securityLevels[faker.number.int({ min: 0, max: securityLevels.length - 1 })],
            riskLevel: riskLevels[faker.number.int({ min: 0, max: riskLevels.length - 1 })],
            errorMessage: faker.datatype.boolean({ probability: 0.1 }) ? faker.lorem.sentence() : undefined,
            scannedAt: new Date(scanDate.getTime() + faker.number.int({ min: 0, max: 86400000 })),
          });
        }
      });
    });
  }
  
  return records;
};

const generateDeployRecords = (days: number, certificates: Certificate[], servers: Server[], users: User[]): DeployRecord[] => {
  const statuses = ['success', 'success', 'success', 'failed', 'rolledback'];
  const records: DeployRecord[] = [];
  
  for (let day = 0; day < days; day++) {
    const deployDate = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);
    const count = faker.number.int({ min: 5, max: 15 });
    
    for (let i = 0; i < count; i++) {
      const certificate = certificates[faker.number.int({ min: 0, max: certificates.length - 1 })];
      const server = servers[faker.number.int({ min: 0, max: servers.length - 1 })];
      const deployer = users[faker.number.int({ min: 0, max: users.length - 1 })];
      const status = statuses[faker.number.int({ min: 0, max: statuses.length - 1 })] as 'success' | 'failed' | 'rolledback';
      
      records.push({
        id: generateId(),
        certificateId: certificate.id,
        certificate,
        serverId: server.id,
        server,
        status,
        deployedBy: deployer.id,
        deployer,
        errorMessage: status !== 'success' ? faker.lorem.sentence() : undefined,
        deployedAt: new Date(deployDate.getTime() + faker.number.int({ min: 0, max: 86400000 })),
      });
    }
  }
  
  return records;
};

const generateOperationLogs = (days: number, users: User[]): OperationLog[] => {
  const actions = [
    'create_certificate', 'update_certificate', 'delete_certificate',
    'deploy_certificate', 'rollback_certificate', 'scan_certificate',
    'create_workorder', 'update_workorder', 'close_workorder',
    'create_user', 'update_user', 'delete_user',
    'update_settings', 'export_report',
  ];
  
  const resourceTypes = ['certificate', 'workorder', 'user', 'server', 'settings'];
  const logs: OperationLog[] = [];
  
  for (let day = 0; day < days; day++) {
    const logDate = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);
    const count = faker.number.int({ min: 20, max: 80 });
    
    for (let i = 0; i < count; i++) {
      const user = users[faker.number.int({ min: 0, max: users.length - 1 })];
      const action = actions[faker.number.int({ min: 0, max: actions.length - 1 })];
      const resourceType = resourceTypes[faker.number.int({ min: 0, max: resourceTypes.length - 1 })];
      
      logs.push({
        id: generateId(),
        userId: user.id,
        user,
        action,
        resourceType,
        resourceId: generateId(),
        details: {
          ip: faker.internet.ipv4(),
          userAgent: faker.internet.userAgent(),
          description: faker.lorem.sentence(),
        },
        createdAt: new Date(logDate.getTime() + faker.number.int({ min: 0, max: 86400000 })),
      });
    }
  }
  
  return logs;
};

const generateDailyStats = (days: number): DailyStats[] => {
  const stats: DailyStats[] = [];
  
  for (let day = days - 1; day >= 0; day--) {
    const date = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);
    const total = 200 + faker.number.int({ min: -10, max: 10 });
    const healthy = Math.floor(total * (0.85 + faker.number.float({ min: 0, max: 0.1 })));
    const expiring30d = faker.number.int({ min: 20, max: 40 });
    const expiring7d = faker.number.int({ min: 3, max: 10 });
    const expiring1d = faker.number.int({ min: 0, max: 3 });
    const highRisk = faker.number.int({ min: 2, max: 8 });
    const mediumRisk = faker.number.int({ min: 10, max: 25 });
    const lowRisk = faker.number.int({ min: 15, max: 35 });
    const deploySuccessRate = 90 + faker.number.float({ min: 0, max: 9 });
    
    stats.push({
      id: generateId(),
      statsDate: date.toISOString().split('T')[0],
      totalCertificates: total,
      healthyCount: healthy,
      expiring30d,
      expiring7d,
      expiring1d,
      highRisk,
      mediumRisk,
      lowRisk,
      deploySuccessRate,
      createdAt: date,
    });
  }
  
  return stats;
};

const generateHealthTrendData = (days: number): HealthTrendData[] => {
  const data: HealthTrendData[] = [];
  
  for (let day = days - 1; day >= 0; day--) {
    const date = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);
    data.push({
      date: date.toISOString().split('T')[0],
      healthyRate: 85 + faker.number.float({ min: 0, max: 14 }),
      total: 200 + faker.number.int({ min: -5, max: 5 }),
    });
  }
  
  return data;
};

const generateExpiryDistributionData = (): ExpiryDistributionData[] => {
  return [
    { range: '已过期', count: faker.number.int({ min: 1, max: 5 }) },
    { range: '7天内', count: faker.number.int({ min: 3, max: 10 }) },
    { range: '30天内', count: faker.number.int({ min: 15, max: 30 }) },
    { range: '90天内', count: faker.number.int({ min: 30, max: 60 }) },
    { range: '180天内', count: faker.number.int({ min: 40, max: 80 }) },
    { range: '180天以上', count: faker.number.int({ min: 50, max: 100 }) },
  ];
};

export const users = generateUsers(10);
export const servers = generateServers(50);
export const certificates = generateCertificates(200, servers, users);
export const workOrders = generateWorkOrders(50, certificates, users);
export const workOrderHistories = generateWorkOrderHistories(workOrders, users);
export const renewalTasks = generateRenewalTasks(30, certificates, users);
export const scanRecords = generateScanRecords(30, certificates, servers);
export const deployRecords = generateDeployRecords(30, certificates, servers, users);
export const operationLogs = generateOperationLogs(30, users);
export const dailyStats = generateDailyStats(90);
export const healthTrendData = generateHealthTrendData(30);
export const expiryDistributionData = generateExpiryDistributionData();

export const getDashboardStats = () => {
  const total = certificates.length;
  const healthy = certificates.filter((c) => c.riskLevel === 'none' && c.status === 'active').length;
  const expiring30d = certificates.filter((c) => {
    const days = (c.validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return days > 0 && days <= 30;
  }).length;
  const highRisk = certificates.filter((c) => c.riskLevel === 'high').length;
  const pendingWorkOrders = workOrders.filter((w) => w.status === 'pending' || w.status === 'processing').length;

  return {
    total,
    healthy,
    healthyRate: ((healthy / total) * 100).toFixed(1),
    expiring30d,
    highRisk,
    pendingWorkOrders,
  };
};

export const getRiskDistribution = () => {
  const distribution: Record<RiskLevel, number> = {
    high: 0,
    medium: 0,
    low: 0,
    none: 0,
  };
  
  certificates.forEach((c) => {
    distribution[c.riskLevel]++;
  });
  
  return Object.entries(distribution).map(([level, count]) => ({
    level,
    count,
  }));
};

export const getUpcomingExpirations = (days: number = 30) => {
  return certificates
    .filter((c) => {
      const daysRemaining = (c.validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysRemaining > 0 && daysRemaining <= days;
    })
    .sort((a, b) => a.validTo.getTime() - b.validTo.getTime())
    .slice(0, 10);
};
