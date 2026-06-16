import React, { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, Input, Button, Checkbox, message } from 'antd';
import { User, Lock, Eye, EyeOff, Shield, ShieldCheck, Globe, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/store';

const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
  remember: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, login } = useAppStore();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      remember: false,
    },
  });

  if (currentUser) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true);
    try {
      const success = await login(data.username, data.password);
      if (success) {
        message.success('登录成功！');
        const from = (location.state as { from?: string })?.from || '/';
        navigate(from, { replace: true });
      } else {
        message.error('用户名或密码错误，请重试');
      }
    } catch {
      message.error('登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: ShieldCheck, title: '安全加密', desc: '全链路SSL/TLS加密传输' },
    { icon: Globe, title: '多域支持', desc: '支持单域名、通配符、多域名证书' },
    { icon: CheckCircle2, title: '自动续期', desc: '智能检测并提醒证书到期' },
    { icon: Shield, title: '风险监控', desc: '实时监控证书安全风险' },
  ];

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex-col justify-between p-12 relative overflow-hidden animate-fade-in">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500 rounded-full filter blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl" />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/10 backdrop-blur rounded-xl flex items-center justify-center">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">SSL Certificate Manager</h1>
              <p className="text-blue-200 text-sm">企业级证书安全管理平台</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl font-bold text-white mb-4 leading-tight animate-slide-up">
            安全、高效的<br />SSL证书全生命周期管理
          </h2>
          <p className="text-blue-200 text-lg mb-8 animate-slide-up animate-stagger-1">
            一站式证书申请、部署、监控、续期解决方案，保障您的业务安全稳定运行。
          </p>

          <div className="grid grid-cols-2 gap-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="bg-white/5 backdrop-blur rounded-xl p-4 border border-white/10 animate-slide-up"
                  style={{ animationDelay: `${(index + 2) * 50}ms` }}
                >
                  <Icon className="w-6 h-6 text-blue-300 mb-2" />
                  <h3 className="text-white font-medium mb-1">{feature.title}</h3>
                  <p className="text-blue-300/70 text-sm">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 text-blue-300/60 text-sm">
          © 2026 SSL Certificate Manager. All rights reserved.
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-neutral-50">
        <div className="w-full max-w-md animate-fade-in">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-neutral-800">SSL Certificate Manager</h1>
              <p className="text-neutral-500 text-xs">企业级证书安全管理平台</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-neutral-100">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-neutral-800 mb-2">欢迎回来</h2>
              <p className="text-neutral-500">请登录您的账户以继续</p>
            </div>

            <Form onFinish={handleSubmit(onSubmit)} layout="vertical" className="space-y-5">
              <Form.Item
                label="用户名"
                validateStatus={errors.username ? 'error' : ''}
                help={errors.username?.message}
              >
                <Input
                  {...register('username')}
                  size="large"
                  placeholder="请输入用户名"
                  prefix={<User className="w-5 h-5 text-neutral-400" />}
                  className="h-12"
                />
              </Form.Item>

              <Form.Item
                label="密码"
                validateStatus={errors.password ? 'error' : ''}
                help={errors.password?.message}
              >
                <Input.Password
                  {...register('password')}
                  size="large"
                  placeholder="请输入密码"
                  prefix={<Lock className="w-5 h-5 text-neutral-400" />}
                  iconRender={(visible) =>
                    visible ? (
                      <EyeOff
                        className="w-5 h-5 text-neutral-400 cursor-pointer hover:text-neutral-600"
                        onClick={() => setShowPassword(false)}
                      />
                    ) : (
                      <Eye
                        className="w-5 h-5 text-neutral-400 cursor-pointer hover:text-neutral-600"
                        onClick={() => setShowPassword(true)}
                      />
                    )
                  }
                  className="h-12"
                />
              </Form.Item>

              <div className="flex items-center justify-between">
                <Checkbox {...register('remember')}>记住我</Checkbox>
                <a
                  href="#forgot-password"
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                  onClick={(e) => {
                    e.preventDefault();
                    message.info('请联系管理员重置密码');
                  }}
                >
                  忘记密码？
                </a>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={loading}
                className="w-full h-12 text-base font-medium mt-2"
              >
                {loading ? '登录中...' : '登录'}
              </Button>
            </Form>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <p className="text-xs text-blue-700">
                <span className="font-semibold">测试账号提示：</span>
                <br />
                使用 mock 数据中的任意用户名，密码为 <code className="bg-blue-100 px-1.5 py-0.5 rounded text-blue-800">password</code>
              </p>
            </div>
          </div>

          <p className="text-center text-neutral-400 text-sm mt-6">
            © 2026 SSL Certificate Manager. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
