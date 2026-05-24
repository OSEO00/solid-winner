import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, PhoneOutlined } from '@ant-design/icons';
import { authService } from '../services/api';
import { useAuthStore } from '../store/auth';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const onFinish = async (values: { phone?: string; email?: string; password: string }) => {
    setLoading(true);
    try {
      const response = await authService.login(values);
      login(response.data);
      message.success('登录成功');
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <Card className="w-96 shadow-2xl" bordered={false}>
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">即时聊天</h1>
          <p className="text-gray-500 mt-1">欢迎回来</p>
        </div>

        <Form
          name="login"
          onFinish={onFinish}
          layout="vertical"
          requiredMark={false}
        >
          <Tabs defaultActiveKey="phone" centered>
            <Tabs.TabPane key="phone" tab="手机登录">
              <Form.Item
                name="phone"
                rules={[{ required: true, message: '请输入手机号' }]}
              >
                <Input
                  prefix={<PhoneOutlined />}
                  placeholder="手机号"
                  size="large"
                />
              </Form.Item>
            </Tabs.TabPane>
            <Tabs.TabPane key="email" tab="邮箱登录">
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: '请输入邮箱' },
                  { type: 'email', message: '请输入有效的邮箱地址' },
                ]}
              >
                <Input
                  prefix={<UserOutlined />}
                  placeholder="邮箱"
                  size="large"
                />
              </Form.Item>
            </Tabs.TabPane>
          </Tabs>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
              size="large"
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block size="large">
              登录
            </Button>
          </Form.Item>

          <div className="text-center">
            还没有账号?{' '}
            <Link to="/register" className="text-blue-500 hover:text-blue-600">
              立即注册
            </Link>
          </div>
        </Form>
      </Card>
    </div>
  );
}
