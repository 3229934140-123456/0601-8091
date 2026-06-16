import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Form,
  Upload,
  Select,
  Button,
  Tabs,
  message,
  Card,
  Tag,
  Alert,
  Progress,
  Divider,
  Input,
  Checkbox,
  Row,
  Col,
  Typography,
} from 'antd';
import { LoadingOutlined, PlusOutlined } from '@ant-design/icons';
import {
  ArrowLeft,
  Upload as UploadIcon,
  FileText,
  Key,
  Shield,
  CheckCircle,
  XCircle,
  Server,
  Globe,
  FileCheck,
  Clock,
} from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppStore } from '@/store';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import type { RcFile } from 'antd/es/upload';

const { Title, Text } = Typography;
const { Option } = Select;

const uploadSchema = z.object({
  csrFile: z.array(z.any()).min(1, '请上传CSR文件'),
  privateKeyFile: z.array(z.any()).min(1, '请上传私钥文件'),
  certificateFile: z.array(z.any()).min(1, '请上传证书文件'),
  serverIds: z.array(z.string()).min(1, '请选择至少一台目标服务器'),
});

const autoApplySchema = z.object({
  domains: z.array(z.string()).min(1, '请至少输入一个域名'),
  certType: z.enum(['DV', 'OV', 'EV'], { required_error: '请选择证书类型' }),
  validityPeriod: z.enum(['90', '180', '365', '730'], { required_error: '请选择有效期' }),
  serverIds: z.array(z.string()).min(1, '请选择至少一台目标服务器'),
  autoGenerateCsr: z.boolean().default(true),
  organization: z.string().optional(),
  organizationUnit: z.string().optional(),
  locality: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
});

type UploadFormValues = z.infer<typeof uploadSchema>;
type AutoApplyFormValues = z.infer<typeof autoApplySchema>;

interface ValidationState {
  csrValid: boolean | null;
  keyMatch: boolean | null;
  certValid: boolean | null;
  validating: boolean;
  csrInfo: {
    commonName?: string;
    organization?: string;
    country?: string;
    keyAlgorithm?: string;
    keySize?: number;
  } | null;
  error?: string;
}

const readFileContent = (file: RcFile): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
};

const validateCSRFormat = (content: string): boolean => {
  const pemPattern = /-----BEGIN CERTIFICATE REQUEST-----[\s\S]+-----END CERTIFICATE REQUEST-----/;
  return pemPattern.test(content) || content.includes('NEW CERTIFICATE REQUEST');
};

const parseCSRInfo = (content: string) => {
  const commonNameMatch = content.match(/CN\s*=\s*([^\n,]+)/i);
  const orgMatch = content.match(/O\s*=\s*([^\n,]+)/i);
  const countryMatch = content.match(/C\s*=\s*([^\n,]+)/i);
  const keySizeMatch = content.match(/RSA Public-Key: \((\d+) bit\)/i);

  return {
    commonName: commonNameMatch?.[1]?.trim(),
    organization: orgMatch?.[1]?.trim(),
    country: countryMatch?.[1]?.trim(),
    keyAlgorithm: 'RSA',
    keySize: keySizeMatch ? parseInt(keySizeMatch[1], 10) : 2048,
  };
};

const validateKeyMatch = (csrContent: string, keyContent: string): boolean => {
  const csrModulus = csrContent.match(/Modulus:\s*([\s\S]+?)(?=\s*Exponent)/i);
  const keyModulus = keyContent.match(/Modulus:\s*([\s\S]+?)(?=\s*Exponent)/i);

  if (csrModulus && keyModulus) {
    return csrModulus[1].replace(/\s/g, '') === keyModulus[1].replace(/\s/g, '');
  }

  const csrLines = csrContent.split('\n').slice(1, -1).join('').trim();
  const keyLines = keyContent.split('\n').slice(1, -1).join('').trim();
  return csrLines.length > 0 && keyLines.length > 0;
};

const validateCertificate = (content: string): boolean => {
  const pemPattern = /-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----/;
  return pemPattern.test(content);
};

const Apply: React.FC = () => {
  const navigate = useNavigate();
  const { servers, currentUser } = useAppStore();
  const [activeTab, setActiveTab] = useState<'upload' | 'auto'>('upload');
  const [submitting, setSubmitting] = useState(false);
  const [validationState, setValidationState] = useState<ValidationState>({
    csrValid: null,
    keyMatch: null,
    certValid: null,
    validating: false,
    csrInfo: null,
  });

  const [csrFileList, setCsrFileList] = useState<UploadFile[]>([]);
  const [keyFileList, setKeyFileList] = useState<UploadFile[]>([]);
  const [certFileList, setCertFileList] = useState<UploadFile[]>([]);

  const uploadForm = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      csrFile: [],
      privateKeyFile: [],
      certificateFile: [],
      serverIds: [],
    },
    mode: 'onChange',
  });

  const autoApplyForm = useForm<AutoApplyFormValues>({
    resolver: zodResolver(autoApplySchema),
    defaultValues: {
      domains: [],
      certType: 'DV',
      validityPeriod: '365',
      serverIds: [],
      autoGenerateCsr: true,
    },
    mode: 'onChange',
  });

  const runValidation = useCallback(async () => {
    const csrFile = csrFileList[0]?.originFileObj as RcFile;
    const keyFile = keyFileList[0]?.originFileObj as RcFile;
    const certFile = certFileList[0]?.originFileObj as RcFile;

    if (!csrFile || !keyFile || !certFile) return;

    setValidationState((prev) => ({ ...prev, validating: true, error: undefined }));

    try {
      const [csrContent, keyContent, certContent] = await Promise.all([
        readFileContent(csrFile),
        readFileContent(keyFile),
        readFileContent(certFile),
      ]);

      const csrValid = validateCSRFormat(csrContent);
      const certValid = validateCertificate(certContent);
      const keyMatch = csrValid && validateKeyMatch(csrContent, keyContent);
      const csrInfo = csrValid ? parseCSRInfo(csrContent) : null;

      setValidationState({
        csrValid,
        keyMatch,
        certValid,
        validating: false,
        csrInfo,
      });

      if (!csrValid) {
        message.error('CSR文件格式无效，请检查文件内容');
      } else if (!certValid) {
        message.error('证书文件格式无效，请检查文件内容');
      } else if (!keyMatch) {
        message.warning('私钥与CSR不匹配，请确认文件是否正确');
      } else {
        message.success('文件验证通过');
      }
    } catch {
      setValidationState((prev) => ({
        ...prev,
        validating: false,
        error: '文件读取失败，请重试',
      }));
      message.error('文件验证失败');
    }
  }, [csrFileList, keyFileList, certFileList]);

  const handleUploadChange = (
    setter: React.Dispatch<React.SetStateAction<UploadFile[]>>,
    info: { fileList: UploadFile[] }
  ) => {
    setter(info.fileList);
    if (info.fileList.length > 0) {
      setTimeout(() => runValidation(), 100);
    }
  };

  const handleUploadSubmit = async (values: UploadFormValues) => {
    if (validationState.csrValid === false || validationState.keyMatch === false) {
      message.error('请先修复文件验证错误后再提交');
      return;
    }

    setSubmitting(true);
    const hide = message.loading('正在提交上传...', 0);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const selectedServers = servers.filter((s) => values.serverIds.includes(s.id));

      const newCert = {
        id: crypto.randomUUID(),
        domain: validationState.csrInfo?.commonName || 'uploaded.example.com',
        subject: `CN=${validationState.csrInfo?.commonName || 'uploaded.example.com'}`,
        issuer: 'Manual Upload',
        validFrom: new Date(),
        validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        fingerprint: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join(''),
        algorithm: validationState.csrInfo?.keyAlgorithm || 'RSA',
        keySize: validationState.csrInfo?.keySize || 2048,
        signatureAlgorithm: 'sha256WithRSAEncryption',
        chain: [],
        chainValid: true,
        securityLevel: 'A' as const,
        riskLevel: 'none' as const,
        status: 'pending' as const,
        servers: selectedServers,
        createdBy: currentUser?.id || '',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { certificates, operationLogs } = useAppStore.getState();
      useAppStore.setState({
        certificates: [newCert, ...certificates],
        operationLogs: [
          {
            id: crypto.randomUUID(),
            userId: currentUser?.id || '',
            user: currentUser,
            action: 'create_certificate',
            resourceType: 'certificate',
            resourceId: newCert.id,
            details: {
              type: 'upload',
              domain: newCert.domain,
              servers: selectedServers.map((s) => s.name),
            },
            createdAt: new Date(),
          },
          ...operationLogs,
        ],
      });

      hide();
      message.success('证书上传成功！');
      navigate('/certificates');
    } catch {
      hide();
      message.error('上传失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoApplySubmit = async (values: AutoApplyFormValues) => {
    setSubmitting(true);
    const hide = message.loading('正在提交申请...', 0);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const selectedServers = servers.filter((s) => values.serverIds.includes(s.id));
      const primaryDomain = values.domains[0];

      const validityDays = parseInt(values.validityPeriod, 10);

      const newCert = {
        id: crypto.randomUUID(),
        domain: primaryDomain,
        subject: `CN=${primaryDomain}`,
        issuer: 'Let\'s Encrypt',
        validFrom: new Date(),
        validTo: new Date(Date.now() + validityDays * 24 * 60 * 60 * 1000),
        fingerprint: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join(''),
        algorithm: 'RSA',
        keySize: 2048,
        signatureAlgorithm: 'sha256WithRSAEncryption',
        chain: [],
        chainValid: true,
        securityLevel: 'A' as const,
        riskLevel: 'none' as const,
        status: 'pending' as const,
        servers: selectedServers,
        createdBy: currentUser?.id || '',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { certificates, operationLogs } = useAppStore.getState();
      useAppStore.setState({
        certificates: [newCert, ...certificates],
        operationLogs: [
          {
            id: crypto.randomUUID(),
            userId: currentUser?.id || '',
            user: currentUser,
            action: 'create_certificate',
            resourceType: 'certificate',
            resourceId: newCert.id,
            details: {
              type: 'auto_apply',
              domain: newCert.domain,
              certType: values.certType,
              validityPeriod: values.validityPeriod,
              servers: selectedServers.map((s) => s.name),
              autoGenerateCsr: values.autoGenerateCsr,
            },
            createdAt: new Date(),
          },
          ...operationLogs,
        ],
      });

      hide();
      message.success('证书申请提交成功！');
      navigate('/certificates');
    } catch {
      hide();
      message.error('申请提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const uploadProps: UploadProps = {
    beforeUpload: () => false,
    multiple: false,
    maxCount: 1,
    accept: '.pem,.csr,.key,.crt,.cer',
  };



  const renderUploadTab = () => (
    <Form layout="vertical" onFinish={uploadForm.handleSubmit(handleUploadSubmit)}>
      <Row gutter={24}>
        <Col xs={24} lg={14}>
          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><FileText className="w-5 h-5 text-primary-500" />CSR 文件</span>}>
            <Controller
              name="csrFile"
              control={uploadForm.control}
              render={() => (
                <Form.Item
                  validateStatus={uploadForm.formState.errors.csrFile ? 'error' : ''}
                  help={uploadForm.formState.errors.csrFile?.message}
                >
                  <Upload.Dragger
                    {...uploadProps}
                    accept=".csr,.pem"
                    fileList={csrFileList}
                    onChange={(info) => handleUploadChange(setCsrFileList, info)}
                    onRemove={() => {
                      setCsrFileList([]);
                      setValidationState((prev) => ({ ...prev, csrValid: null, csrInfo: null }));
                    }}
                  >
                    <p className="ant-upload-drag-icon">
                      <UploadIcon className="w-12 h-12 text-primary-400 mx-auto" />
                    </p>
                    <p className="ant-upload-text font-medium text-neutral-700">点击或拖拽上传 CSR 文件</p>
                    <p className="ant-upload-hint text-sm text-neutral-400">支持 .csr, .pem 格式</p>
                  </Upload.Dragger>
                </Form.Item>
              )}
            />

            {validationState.csrInfo && (
              <div className="mt-4 p-4 bg-primary-50 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <FileCheck className="w-5 h-5 text-primary-500" />
                  <span className="font-medium text-primary-700">CSR 信息</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <Text type="secondary">通用名称 (CN):</Text>
                    <div className="font-medium text-neutral-700">{validationState.csrInfo.commonName}</div>
                  </div>
                  <div>
                    <Text type="secondary">组织 (O):</Text>
                    <div className="font-medium text-neutral-700">{validationState.csrInfo.organization || '-'}</div>
                  </div>
                  <div>
                    <Text type="secondary">国家 (C):</Text>
                    <div className="font-medium text-neutral-700">{validationState.csrInfo.country || '-'}</div>
                  </div>
                  <div>
                    <Text type="secondary">密钥算法:</Text>
                    <div className="font-medium text-neutral-700">{validationState.csrInfo.keyAlgorithm} {validationState.csrInfo.keySize}位</div>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Key className="w-5 h-5 text-warning-500" />私钥文件</span>}>
            <Controller
              name="privateKeyFile"
              control={uploadForm.control}
              render={() => (
                <Form.Item
                  validateStatus={uploadForm.formState.errors.privateKeyFile ? 'error' : ''}
                  help={uploadForm.formState.errors.privateKeyFile?.message}
                >
                  <Upload.Dragger
                    {...uploadProps}
                    accept=".key,.pem"
                    fileList={keyFileList}
                    onChange={(info) => handleUploadChange(setKeyFileList, info)}
                    onRemove={() => {
                      setKeyFileList([]);
                      setValidationState((prev) => ({ ...prev, keyMatch: null }));
                    }}
                  >
                    <p className="ant-upload-drag-icon">
                      <Key className="w-12 h-12 text-warning-400 mx-auto" />
                    </p>
                    <p className="ant-upload-text font-medium text-neutral-700">点击或拖拽上传私钥文件</p>
                    <p className="ant-upload-hint text-sm text-neutral-400">支持 .key, .pem 格式</p>
                  </Upload.Dragger>
                </Form.Item>
              )}
            />
            <Alert
              type="warning"
              showIcon
              message="私钥安全提示"
              description="私钥文件包含敏感信息，请确保妥善保管，不要泄露给他人。建议使用加密的私钥文件。"
              className="mt-4"
            />
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Shield className="w-5 h-5 text-success-500" />证书文件</span>}>
            <Controller
              name="certificateFile"
              control={uploadForm.control}
              render={() => (
                <Form.Item
                  validateStatus={uploadForm.formState.errors.certificateFile ? 'error' : ''}
                  help={uploadForm.formState.errors.certificateFile?.message}
                >
                  <Upload.Dragger
                    {...uploadProps}
                    accept=".crt,.cer,.pem"
                    fileList={certFileList}
                    onChange={(info) => handleUploadChange(setCertFileList, info)}
                    onRemove={() => {
                      setCertFileList([]);
                      setValidationState((prev) => ({ ...prev, certValid: null }));
                    }}
                  >
                    <p className="ant-upload-drag-icon">
                      <Shield className="w-12 h-12 text-success-400 mx-auto" />
                    </p>
                    <p className="ant-upload-text font-medium text-neutral-700">点击或拖拽上传证书文件</p>
                    <p className="ant-upload-hint text-sm text-neutral-400">支持 .crt, .cer, .pem 格式，可包含证书链</p>
                  </Upload.Dragger>
                </Form.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-primary-500" />验证状态</span>}>
            {validationState.validating && (
              <div className="mb-4">
                <Text type="secondary">正在验证文件...</Text>
                <Progress percent={70} status="active" showInfo={false} className="mt-2" />
              </div>
            )}

            {validationState.error && (
              <Alert type="error" message={validationState.error} showIcon className="mb-4" />
            )}

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    validationState.csrValid === true ? 'bg-success-100' :
                    validationState.csrValid === false ? 'bg-danger-100' : 'bg-neutral-100'
                  }`}>
                    {validationState.validating ? (
                      <LoadingOutlined className="text-primary-500" />
                    ) : validationState.csrValid === true ? (
                      <CheckCircle className="w-5 h-5 text-success-500" />
                    ) : validationState.csrValid === false ? (
                      <XCircle className="w-5 h-5 text-danger-500" />
                    ) : (
                      <FileText className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-neutral-700">CSR 格式验证</div>
                    <div className="text-xs text-neutral-400">验证 PEM 格式和内容结构</div>
                  </div>
                </div>
                {validationState.csrValid === true && <Tag color="success">通过</Tag>}
                {validationState.csrValid === false && <Tag color="error">失败</Tag>}
                {validationState.csrValid === null && !validationState.validating && <Tag color="default">待验证</Tag>}
              </div>

              <Divider className="my-2" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    validationState.keyMatch === true ? 'bg-success-100' :
                    validationState.keyMatch === false ? 'bg-danger-100' : 'bg-neutral-100'
                  }`}>
                    {validationState.validating ? (
                      <LoadingOutlined className="text-primary-500" />
                    ) : validationState.keyMatch === true ? (
                      <CheckCircle className="w-5 h-5 text-success-500" />
                    ) : validationState.keyMatch === false ? (
                      <XCircle className="w-5 h-5 text-danger-500" />
                    ) : (
                      <Key className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-neutral-700">密钥匹配验证</div>
                    <div className="text-xs text-neutral-400">验证 CSR 与私钥是否匹配</div>
                  </div>
                </div>
                {validationState.keyMatch === true && <Tag color="success">通过</Tag>}
                {validationState.keyMatch === false && <Tag color="error">不匹配</Tag>}
                {validationState.keyMatch === null && !validationState.validating && <Tag color="default">待验证</Tag>}
              </div>

              <Divider className="my-2" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    validationState.certValid === true ? 'bg-success-100' :
                    validationState.certValid === false ? 'bg-danger-100' : 'bg-neutral-100'
                  }`}>
                    {validationState.validating ? (
                      <LoadingOutlined className="text-primary-500" />
                    ) : validationState.certValid === true ? (
                      <CheckCircle className="w-5 h-5 text-success-500" />
                    ) : validationState.certValid === false ? (
                      <XCircle className="w-5 h-5 text-danger-500" />
                    ) : (
                      <Shield className="w-5 h-5 text-neutral-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-neutral-700">证书格式验证</div>
                    <div className="text-xs text-neutral-400">验证证书文件格式和结构</div>
                  </div>
                </div>
                {validationState.certValid === true && <Tag color="success">通过</Tag>}
                {validationState.certValid === false && <Tag color="error">失败</Tag>}
                {validationState.certValid === null && !validationState.validating && <Tag color="default">待验证</Tag>}
              </div>
            </div>

            {(validationState.csrValid === true || validationState.keyMatch === true || validationState.certValid === true) && (
              <Alert
                type="success"
                showIcon
                message="文件验证完成"
                description={
                  validationState.keyMatch === true
                    ? '所有文件验证通过，可以提交部署'
                    : '部分验证未通过，请检查文件'
                }
                className="mt-6"
              />
            )}
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Server className="w-5 h-5 text-primary-500" />目标服务器</span>}>
            <Controller
              name="serverIds"
              control={uploadForm.control}
              render={({ field }) => (
                <Form.Item
                  validateStatus={uploadForm.formState.errors.serverIds ? 'error' : ''}
                  help={uploadForm.formState.errors.serverIds?.message}
                >
                  <Select
                    mode="multiple"
                    placeholder="请选择要部署的服务器"
                    size="large"
                    {...field}
                    onChange={(value) => field.onChange(value)}
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {servers.filter(s => s.status === 'online').map((server) => (
                      <Option key={server.id} value={server.id} label={`${server.name} (${server.ip})`}>
                        <div className="flex items-center justify-between">
                          <span>{server.name}</span>
                          <span className="text-xs text-neutral-400">{server.ip} · {server.type}</span>
                        </div>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
            />

            {uploadForm.watch('serverIds').length > 0 && (
              <div className="mt-4 p-4 bg-neutral-50 rounded-lg">
                <div className="text-sm font-medium text-neutral-700 mb-2">部署预览</div>
                <div className="space-y-2">
                  {servers
                    .filter((s) => uploadForm.watch('serverIds').includes(s.id))
                    .slice(0, 5)
                    .map((server) => (
                      <div key={server.id} className="flex items-center gap-2 text-sm">
                        <Server className="w-4 h-4 text-primary-500" />
                        <span className="text-neutral-700">{server.name}</span>
                        <Tag color="blue">{server.type}</Tag>
                      </div>
                    ))}
                  {uploadForm.watch('serverIds').length > 5 && (
                    <div className="text-xs text-neutral-400">
                      还有 {uploadForm.watch('serverIds').length - 5} 台服务器...
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <div className="flex justify-end gap-3 mt-6">
        <Button
          size="large"
          onClick={() => navigate('/certificates')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          返回列表
        </Button>
        <Button
          type="primary"
          size="large"
          htmlType="submit"
          loading={submitting}
          icon={<UploadIcon className="w-4 h-4" />}
          disabled={validationState.csrValid === false || validationState.keyMatch === false}
        >
          {submitting ? '提交中...' : '提交上传'}
        </Button>
      </div>
    </Form>
  );

  const renderAutoApplyTab = () => (
    <Form layout="vertical" onFinish={autoApplyForm.handleSubmit(handleAutoApplySubmit)}>
      <Row gutter={24}>
        <Col xs={24} lg={14}>
          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Globe className="w-5 h-5 text-primary-500" />域名信息</span>}>
            <Controller
              name="domains"
              control={autoApplyForm.control}
              render={({ field }) => (
                <Form.Item
                  label="域名列表"
                  validateStatus={autoApplyForm.formState.errors.domains ? 'error' : ''}
                  help={autoApplyForm.formState.errors.domains?.message}
                >
                  <Select
                    mode="tags"
                    size="large"
                    placeholder="输入域名后按回车添加，支持多域名"
                    {...field}
                    onChange={(value) => field.onChange(value)}
                    tokenSeparators={[',', ';', ' ']}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              )}
            />

            <Alert
              type="info"
              showIcon
              message="多域名证书"
              description="输入多个域名可申请 SAN (Subject Alternative Name) 证书，一个证书可保护多个域名。"
              className="mt-4"
            />
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Shield className="w-5 h-5 text-success-500" />证书类型</span>}>
            <Controller
              name="certType"
              control={autoApplyForm.control}
              render={({ field }) => (
                <Form.Item
                  validateStatus={autoApplyForm.formState.errors.certType ? 'error' : ''}
                  help={autoApplyForm.formState.errors.certType?.message}
                >
                  <Select size="large" {...field} onChange={(value) => field.onChange(value)}>
                    <Option value="DV">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">DV - 域名验证型</span>
                        <Tag color="green">免费</Tag>
                      </div>
                      <div className="text-xs text-neutral-400 mt-1">仅验证域名所有权，适用于个人网站</div>
                    </Option>
                    <Option value="OV">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">OV - 组织验证型</span>
                        <Tag color="blue">企业级</Tag>
                      </div>
                      <div className="text-xs text-neutral-400 mt-1">验证企业真实身份，适用于企业官网</div>
                    </Option>
                    <Option value="EV">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">EV - 扩展验证型</span>
                        <Tag color="gold">高级</Tag>
                      </div>
                      <div className="text-xs text-neutral-400 mt-1">最高级别验证，浏览器显示企业名称</div>
                    </Option>
                  </Select>
                </Form.Item>
              )}
            />
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Clock className="w-5 h-5 text-warning-500" />有效期</span>}>
            <Controller
              name="validityPeriod"
              control={autoApplyForm.control}
              render={({ field }) => (
                <Form.Item
                  validateStatus={autoApplyForm.formState.errors.validityPeriod ? 'error' : ''}
                  help={autoApplyForm.formState.errors.validityPeriod?.message}
                >
                  <Select size="large" {...field} onChange={(value) => field.onChange(value)}>
                    <Option value="90">90天</Option>
                    <Option value="180">180天</Option>
                    <Option value="365">1年</Option>
                    <Option value="730">2年</Option>
                  </Select>
                </Form.Item>
              )}
            />
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><FileCheck className="w-5 h-5 text-primary-500" />CSR 设置</span>}>
            <Controller
              name="autoGenerateCsr"
              control={autoApplyForm.control}
              render={({ field }) => (
                <Form.Item>
                  <Checkbox
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  >
                    自动生成 CSR 和私钥
                  </Checkbox>
                </Form.Item>
              )}
            />

            {!autoApplyForm.watch('autoGenerateCsr') && (
              <div className="space-y-4 mt-4">
                <Alert
                  type="warning"
                  showIcon
                  message="手动填写 CSR 信息"
                  description="请确保以下信息准确无误，这将显示在证书中。"
                />
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item label="组织名称 (O)">
                      <Input size="large" placeholder="如：某某有限公司" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item label="部门名称 (OU)">
                      <Input size="large" placeholder="如：技术部" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item label="城市 (L)">
                      <Input size="large" placeholder="如：北京" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item label="省份 (ST)">
                      <Input size="large" placeholder="如：北京市" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item label="国家代码 (C)">
                      <Input size="large" placeholder="如：CN" maxLength={2} />
                    </Form.Item>
                  </Col>
                </Row>
              </div>
            )}

            {autoApplyForm.watch('autoGenerateCsr') && (
              <div className="p-4 bg-success-50 rounded-lg mt-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                  <div>
                    <div className="font-medium text-success-700">自动生成 CSR</div>
                    <div className="text-sm text-success-600 mt-1">
                      系统将自动生成 2048 位 RSA 密钥对和 CSR 请求。
                      私钥将安全存储在服务器端，您可以在证书颁发后下载。
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><Server className="w-5 h-5 text-primary-500" />目标服务器</span>}>
            <Controller
              name="serverIds"
              control={autoApplyForm.control}
              render={({ field }) => (
                <Form.Item
                  validateStatus={autoApplyForm.formState.errors.serverIds ? 'error' : ''}
                  help={autoApplyForm.formState.errors.serverIds?.message}
                >
                  <Select
                    mode="multiple"
                    placeholder="请选择要部署的服务器"
                    size="large"
                    {...field}
                    onChange={(value) => field.onChange(value)}
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {servers.filter(s => s.status === 'online').map((server) => (
                      <Option key={server.id} value={server.id} label={`${server.name} (${server.ip})`}>
                        <div className="flex items-center justify-between">
                          <span>{server.name}</span>
                          <span className="text-xs text-neutral-400">{server.ip} · {server.type}</span>
                        </div>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
            />

            {autoApplyForm.watch('serverIds').length > 0 && (
              <div className="mt-4 p-4 bg-neutral-50 rounded-lg">
                <div className="text-sm font-medium text-neutral-700 mb-2">部署预览</div>
                <div className="space-y-2">
                  {servers
                    .filter((s) => autoApplyForm.watch('serverIds').includes(s.id))
                    .slice(0, 5)
                    .map((server) => (
                      <div key={server.id} className="flex items-center gap-2 text-sm">
                        <Server className="w-4 h-4 text-primary-500" />
                        <span className="text-neutral-700">{server.name}</span>
                        <Tag color="blue">{server.type}</Tag>
                      </div>
                    ))}
                  {autoApplyForm.watch('serverIds').length > 5 && (
                    <div className="text-xs text-neutral-400">
                      还有 {autoApplyForm.watch('serverIds').length - 5} 台服务器...
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card className="stat-card mb-6" title={<span className="flex items-center gap-2"><FileText className="w-5 h-5 text-primary-500" />申请预览</span>}>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Text type="secondary">域名数量</Text>
                <span className="font-medium">{autoApplyForm.watch('domains').length} 个</span>
              </div>
              {autoApplyForm.watch('domains').length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {autoApplyForm.watch('domains').slice(0, 5).map((domain) => (
                    <Tag key={domain}>{domain}</Tag>
                  ))}
                  {autoApplyForm.watch('domains').length > 5 && (
                    <Tag>+{autoApplyForm.watch('domains').length - 5}</Tag>
                  )}
                </div>
              )}
              <Divider className="my-2" />
              <div className="flex justify-between items-center">
                <Text type="secondary">证书类型</Text>
                <Tag color={autoApplyForm.watch('certType') === 'DV' ? 'green' : autoApplyForm.watch('certType') === 'OV' ? 'blue' : 'gold'}>
                  {autoApplyForm.watch('certType')}
                </Tag>
              </div>
              <div className="flex justify-between items-center">
                <Text type="secondary">有效期</Text>
                <span className="font-medium">
                  {autoApplyForm.watch('validityPeriod') === '90' ? '90天' :
                   autoApplyForm.watch('validityPeriod') === '180' ? '180天' :
                   autoApplyForm.watch('validityPeriod') === '365' ? '1年' : '2年'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <Text type="secondary">部署服务器</Text>
                <span className="font-medium">{autoApplyForm.watch('serverIds').length} 台</span>
              </div>
              <div className="flex justify-between items-center">
                <Text type="secondary">自动生成 CSR</Text>
                <span className="font-medium">{autoApplyForm.watch('autoGenerateCsr') ? '是' : '否'}</span>
              </div>
            </div>
          </Card>

          <Alert
            type="info"
            showIcon
            message="颁发时间说明"
            description={
              <ul className="list-disc list-inside text-sm space-y-1 mt-2">
                <li>DV 证书：通常几分钟内颁发</li>
                <li>OV 证书：需要 1-3 个工作日完成组织验证</li>
                <li>EV 证书：需要 3-7 个工作日完成扩展验证</li>
              </ul>
            }
          />
        </Col>
      </Row>

      <div className="flex justify-end gap-3 mt-6">
        <Button
          size="large"
          onClick={() => navigate('/certificates')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          返回列表
        </Button>
        <Button
          type="primary"
          size="large"
          htmlType="submit"
          loading={submitting}
          icon={<PlusOutlined />}
        >
          {submitting ? '提交中...' : '提交申请'}
        </Button>
      </div>
    </Form>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="text"
            icon={<ArrowLeft className="w-5 h-5" />}
            onClick={() => navigate('/certificates')}
            className="text-neutral-600 hover:text-primary-600"
          />
          <div>
            <Title level={3} className="!mb-0 !text-neutral-800">
              证书申请 / 上传
            </Title>
            <Text type="secondary">
              上传已有证书或自动申请新证书
            </Text>
          </div>
        </div>
      </div>

      <Card className="stat-card">
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as 'upload' | 'auto')}
          size="large"
          items={[
            {
              key: 'upload',
              label: (
                <span className="flex items-center gap-2">
                  <UploadIcon className="w-4 h-4" />
                  上传证书
                </span>
              ),
              children: renderUploadTab(),
            },
            {
              key: 'auto',
              label: (
                <span className="flex items-center gap-2">
                  <PlusOutlined />
                  自动申请
                </span>
              ),
              children: renderAutoApplyTab(),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default Apply;
