## 1. 架构设计

```mermaid
architecture-beta
    group user(用户)[用户角色]
    group frontend(前端层)[前端应用层]
    group backend(后端层)[服务层]
    group data(数据层)[数据存储层]
    group external(外部服务)[外部集成层]

    service:nginx(
        architecture-beta
            group 仪表盘
            group 证书管理
            group 工单中心
            group 续期管理
            group 报表中心
            group 系统配置

    service:nginx --> database:postgresql[(PostgreSQL 数据库
    service:nginx --> database:redis[(Redis 缓存)]
    service:nginx --> file:storage[(文件存储)]
    service:nginx --> schedule:task[定时任务服务]
    service:nginx --> scan:service[证书扫描服务]
    service:nginx --> deploy:service[证书部署服务]
    service:nginx --> notify:service[通知服务]
    service:nginx --> ca:service[证书颁发机构]
    service:nginx --> smtp:service[邮件服务]
```

```mermaid
flowchart LR
    subgraph "前端层"
        A["React 18 + TypeScript"] --> B["状态管理 (Zustand)"]
        A --> C["路由 (React Router)"]
        A --> D["UI组件 (Ant Design + TailwindCSS"]
        A --> E["图表 (ECharts)"]
        A --> F["HTTP客户端 (Axios)"]
    end
    
    subgraph "服务层"
        G["Node.js + Express"] --> H["RESTful API"]
        G --> I["证书扫描引擎"]
        G --> J["证书验证模块"]
        G --> K["部署执行器"]
        G --> L["工单引擎"]
        G --> M["通知引擎"]
        G --> N["报表生成器"]
    end
    
    subgraph "数据层"
        O["PostgreSQL"] --> P["证书表"]
        O --> Q["服务器表"]
        O --> R["工单表"]
        O --> S["任务表"]
        O --> T["日志表"]
        O --> U["用户表"]
        V["Redis缓存"]
    end
    
    subgraph "外部服务"
        W["Let's Encrypt API"]
        X["邮件服务"]
        Y["文件存储"]
        Z["监控告警"]
    end
    
    F --> G
    G --> O
    G --> V
    I --> W
    M --> X
    N --> Y
    J --> Z
```

## 2. 技术描述

- **前端技术栈**:
  - 框架: React 18 + TypeScript
  - 构建工具: Vite 5
  - 路由: React Router v6
  - 状态管理: Zustand
  - UI组件库: Ant Design 5
  - 样式方案: TailwindCSS 3
  - 图表库: ECharts 5
  - HTTP客户端: Axios
  - 日期处理: Day.js
  - 国际化: react-i18next
  - 文件处理: xlsx (Excel导出), jspdf (PDF导出)
  - 表单验证: react-hook-form + zod

- **后端技术栈**:
  - 运行环境: Node.js 20
  - 框架: Express 4
  - ORM: Prisma
  - 数据库: PostgreSQL 15
  - 缓存: Redis 7
  - 定时任务: node-cron
  - 证书处理: node-forge
  - 文件上传: multer
  - 认证: JWT
  - 日志: winston

- **初始化工具**: vite-init

- **Mock数据**: 使用msw + faker生成模拟数据，不依赖真实后端服务

## 3. 路由定义

| 路由路径 | 页面名称 | 说明 |
|---------|----------|------|
| / | 仪表盘 | 证书健康度总览、风险统计、到期日历 |
| /certificates | 证书列表 | 证书列表展示、筛选、排序 |
| /certificates/:id | 证书详情 | 证书完整信息、链信息、部署记录 |
| /certificates/apply | 证书申请 | 上传证书、接口申请、CSR校验 |
| /workorders | 工单中心 | 整改工单列表、看板视图 |
| /workorders/:id | 工单详情 | 工单信息、处理记录 |
| /renewal | 续期任务 | 续期任务列表、任务详情 |
| /reports | 统计报表 | 健康度报告、到期分析、部署统计 |
| /reports/export | 报告导出 | PDF/Excel报告生成与下载 |
| /logs | 操作日志 | 操作记录查询、批量导出 |
| /settings/scan | 扫描配置 | 扫描策略配置、服务器管理 |
| /settings/notification | 通知配置 | 通知规则、升级规则配置 |
| /settings/servers | 服务器管理 | 服务器列表、连接配置 |
| /users | 用户管理 | 用户列表、权限配置 |
| /login | 登录页 | 用户登录 |

## 4. API 定义

### 4.1 类型定义

```typescript
// 证书信息类型
interface Certificate {
  id: string;
  domain: string;
  subject: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  fingerprint: string;
  algorithm: string;
  keySize: number;
  chain: CertificateChain[];
  chainValid: boolean;
  securityLevel: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  riskLevel: 'high' | 'medium' | 'low' | 'none';
  status: 'active' | 'expired' | 'revoked' | 'pending';
  servers: Server[];
  createdAt: Date;
  updatedAt: Date;
}

// 服务器类型
interface Server {
  id: string;
  name: string;
  ip: string;
  port: number;
  type: 'nginx' | 'apache' | 'tomcat' | 'other';
  status: 'online' | 'offline' | 'error';
  lastScan: Date;
}

// 工单类型
interface WorkOrder {
  id: string;
  certificateId: string;
  type: 'risk' | 'expiry' | 'deploy' | 'scan';
  riskLevel: 'high' | 'medium' | 'low';
  status: 'pending' | 'processing' | 'completed' | 'closed';
  title: string;
  description: string;
  assigneeId: string;
  createdAt: Date;
  dueDate: Date;
}

// 续期任务类型
interface RenewalTask {
  id: string;
  certificateId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  assigneeId: string;
  notifiedAt: Date;
  escalated: boolean;
  escalationLevel: number;
  dueDate: Date;
}

// 扫描记录类型
interface ScanRecord {
  id: string;
  serverId: string;
  certificateId: string;
  valid: boolean;
  chainValid: boolean;
  securityLevel: string;
  riskLevel: string;
  scannedAt: Date;
}

// 部署记录类型
interface DeployRecord {
  id: string;
  certificateId: string;
  serverId: string;
  status: 'success' | 'failed' | 'rolledback';
  deployedBy: string;
  deployedAt: Date;
  errorMessage?: string;
}

// 操作日志类型
interface OperationLog {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, any>;
  createdAt: Date;
}

// 统计报表类型
interface DailyStats {
  date: string;
  totalCertificates: number;
  healthyCount: number;
  expiring30d: number;
  expiring7d: number;
  expiring1d: number;
  highRisk: number;
  mediumRisk: number;
  lowRisk: number;
  deploySuccessRate: number;
}
```

### 4.2 API 接口定义

| 接口路径 | 方法 | 说明 |
|---------|------|------|
| /api/certificates | GET | 获取证书列表，支持筛选、排序、分页 |
| /api/certificates/:id | GET | 获取证书详情 |
| /api/certificates | POST | 上传/申请新证书 |
| /api/certificates/:id | PUT | 更新证书信息 |
| /api/certificates/:id | DELETE | 删除证书 |
| /api/certificates/:id/deploy | POST | 部署证书到服务器 |
| /api/certificates/:id/verify | POST | 验证证书部署结果 |
| /api/certificates/:id/rollback | POST | 回滚证书部署 |
| /api/certificates/scan | POST | 触发证书扫描 |
| /api/certificates/validate-csr | POST | 校验CSR文件 |
| /api/certificates/validate-key | POST | 校验私钥与CSR匹配性 |
| /api/servers | GET | 获取服务器列表 |
| /api/servers | POST | 添加服务器 |
| /api/servers/:id | PUT | 更新服务器信息 |
| /api/servers/:id | DELETE | 删除服务器 |
| /api/servers/:id/test | POST | 测试服务器连接 |
| /api/workorders | GET | 获取工单列表 |
| /api/workorders/:id | GET | 获取工单详情 |
| /api/workorders/:id | PUT | 更新工单状态 |
| /api/workorders/:id/assign | POST | 分配工单负责人 |
| /api/renewal-tasks | GET | 获取续期任务列表 |
| /api/renewal-tasks/:id | GET | 获取续期任务详情 |
| /api/renewal-tasks/:id/process | POST | 处理续期任务 |
| /api/reports/daily | GET | 获取每日统计数据 |
| /api/reports/health-trend | GET | 获取健康度趋势数据 |
| /api/reports/expiry-distribution | GET | 获取到期分布数据 |
| /api/reports/export | POST | 生成并导出报告 |
| /api/logs | GET | 获取操作日志列表 |
| /api/logs/export | POST | 批量导出操作日志 |
| /api/settings/scan-config | GET | 获取扫描配置 |
| /api/settings/scan-config | PUT | 更新扫描配置 |
| /api/settings/notification-config | GET | 获取通知配置 |
| /api/settings/notification-config | PUT | 更新通知配置 |
| /api/users | GET | 获取用户列表 |
| /api/users | POST | 创建用户 |
| /api/users/:id | PUT | 更新用户信息 |
| /api/users/:id | DELETE | 删除用户 |
| /api/auth/login | POST | 用户登录 |
| /api/auth/logout | POST | 用户登出 |

## 5. 服务端架构图

```mermaid
flowchart TD
    A["API 路由层 (Routes)"] --> B["认证中间件 (Auth Middleware)"]
    B --> C["控制器层 (Controllers)"]
    C --> D["业务逻辑层 (Services)"]
    D --> E["数据访问层 (Repositories)"]
    E --> F["Prisma ORM"]
    F --> G["PostgreSQL 数据库"]
    G --> H["证书表 (certificates)"]
    G --> I["服务器表 (servers)"]
    G --> J["工单表 (work_orders)"]
    G --> K["任务表 (tasks)"]
    G --> L["日志表 (operation_logs)"]
    G --> M["用户表 (users)"]
    
    D --> N["证书扫描服务"]
    D --> O["证书验证服务"]
    D --> P["证书部署服务"]
    D --> Q["工单管理服务"]
    D --> R["通知推送服务"]
    D --> S["报表生成服务"]
    D --> T["定时任务调度"]
    
    T --> N
    T --> R
    T --> S
    
    N --> U["外部 CA 接口"]
    P --> V["服务器 SSH 连接"]
    R --> W["邮件服务"]
    S --> X["文件存储"]
```

## 6. 数据模型

### 6.1 实体关系图

```mermaid
erDiagram
    USER ||--o{ CERTIFICATE : "管理"
    USER ||--o{ WORK_ORDER : "处理"
    USER ||--o{ RENEWAL_TASK : "负责"
    USER ||--o{ OPERATION_LOG : "操作"
    CERTIFICATE ||--o{ CERTIFICATE_CHAIN : "包含"
    CERTIFICATE ||--o{ DEPLOY_RECORD : "部署"
    CERTIFICATE ||--o{ SCAN_RECORD : "扫描"
    CERTIFICATE ||--o{ WORK_ORDER : "关联"
    CERTIFICATE ||--o{ RENEWAL_TASK : "生成"
    SERVER ||--o{ CERTIFICATE : "部署"
    SERVER ||--o{ SCAN_RECORD : "扫描"
    SERVER ||--o{ DEPLOY_RECORD : "部署"
    WORK_ORDER ||--o{ WORK_ORDER_HISTORY : "记录"
    RENEWAL_TASK ||--o{ NOTIFICATION_LOG : "通知"
```

### 6.2 DDL 语句

```sql
-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'security_admin', 'super_admin')),
    real_name VARCHAR(50),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 服务器表
CREATE TABLE servers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    ip VARCHAR(45) NOT NULL,
    port INTEGER DEFAULT 443,
    type VARCHAR(20) NOT NULL,
    username VARCHAR(50),
    password_hash VARCHAR(255),
    status VARCHAR(20) DEFAULT 'online',
    last_scan TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 证书表
CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain VARCHAR(255) NOT NULL,
    subject TEXT,
    issuer TEXT,
    valid_from TIMESTAMP NOT NULL,
    valid_to TIMESTAMP NOT NULL,
    fingerprint VARCHAR(255),
    algorithm VARCHAR(50),
    key_size INTEGER,
    signature_algorithm VARCHAR(100),
    chain_valid BOOLEAN DEFAULT true,
    security_level VARCHAR(5) DEFAULT 'A',
    risk_level VARCHAR(10) DEFAULT 'none',
    status VARCHAR(20) DEFAULT 'active',
    certificate_content TEXT,
    private_key_content TEXT,
    csr_content TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 证书链表
CREATE TABLE certificate_chains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    issuer TEXT NOT NULL,
    valid_from TIMESTAMP NOT NULL,
    valid_to TIMESTAMP NOT NULL,
    position INTEGER NOT NULL,
    is_root BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 证书-服务器关联表
CREATE TABLE certificate_servers (
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    deployed_at TIMESTAMP,
    deploy_status VARCHAR(20),
    PRIMARY KEY (certificate_id, server_id)
);

-- 扫描记录表
CREATE TABLE scan_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    is_valid BOOLEAN NOT NULL,
    chain_valid BOOLEAN NOT NULL,
    security_level VARCHAR(5),
    risk_level VARCHAR(10),
    error_message TEXT,
    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 部署记录表
CREATE TABLE deploy_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    server_id UUID REFERENCES servers(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    deployed_by UUID REFERENCES users(id),
    error_message TEXT,
    deployed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 工单表
CREATE TABLE work_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,
    risk_level VARCHAR(10) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    title VARCHAR(255) NOT NULL,
    description TEXT,
    assignee_id UUID REFERENCES users(id),
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 工单历史表
CREATE TABLE work_order_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id UUID REFERENCES work_orders(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    comment TEXT,
    operated_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 续期任务表
CREATE TABLE renewal_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending',
    assignee_id UUID REFERENCES users(id),
    notified_at TIMESTAMP,
    escalated BOOLEAN DEFAULT false,
    escalation_level INTEGER DEFAULT 0,
    due_date TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 通知日志表
CREATE TABLE notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES renewal_tasks(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES users(id),
    notification_type VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 操作日志表
CREATE TABLE operation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 每日统计表
CREATE TABLE daily_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stats_date DATE UNIQUE NOT NULL,
    total_certificates INTEGER DEFAULT 0,
    healthy_count INTEGER DEFAULT 0,
    expiring_30d INTEGER DEFAULT 0,
    expiring_7d INTEGER DEFAULT 0,
    expiring_1d INTEGER DEFAULT 0,
    high_risk INTEGER DEFAULT 0,
    medium_risk INTEGER DEFAULT 0,
    low_risk INTEGER DEFAULT 0,
    deploy_success_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_certificates_domain ON certificates(domain);
CREATE INDEX idx_certificates_valid_to ON certificates(valid_to);
CREATE INDEX idx_certificates_risk_level ON certificates(risk_level);
CREATE INDEX idx_certificates_status ON certificates(status);
CREATE INDEX idx_work_orders_status ON work_orders(status);
CREATE INDEX idx_work_orders_assignee_id ON work_orders(assignee_id);
CREATE INDEX idx_renewal_tasks_status ON renewal_tasks(status);
CREATE INDEX idx_renewal_tasks_due_date ON renewal_tasks(due_date);
CREATE INDEX idx_operation_logs_created_at ON operation_logs(created_at);
CREATE INDEX idx_scan_records_scanned_at ON scan_records(scanned_at);
```

### 6.3 Mock 数据说明

- 使用 `@faker-js/faker` 生成模拟数据，包含以下数据量：
  - 用户：10个（3个超级管理员，5个安全管理员，2个普通管理员）
  - 服务器：50台（混合Nginx、Apache、Tomcat）
  - 证书：200张（涵盖不同有效期、不同风险等级）
  - 扫描记录：最近30天每天200条
  - 工单：50个（待处理、处理中、已完成等状态）
  - 部署记录：最近30天每天20条
  - 操作日志：最近30天每天50条
  - 续期任务：30个（待续期、续期中、已完成）
  - 每日统计：最近90天数据
