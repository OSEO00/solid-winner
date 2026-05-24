import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, PhoneOutlined } from '@ant-design/icons';
import { authService } from '../services/api';
import { useAuthStore } from '../store/auth';

export default function Register() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const onFinish = async (values: {
    phone?: string;
    email?: string;
    password: string;
    nickname?: string;
  }) => {
    setLoading(true);
    try {
      const response = await authService.register(values);
      login(response.data);
      message.success('注册成功');
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.message || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <Card className="w-96 shadow-2xl" bordered={false}>
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">即时聊天</h1>
          <p className="text-gray-500 mt-1">创建账号</p>
        </div>

        <Form
          name="register"
          onFinish={onFinish}
          layout="vertical"
          requiredMark={false}
          autoComplete="off"
        >
          <Tabs defaultActiveKey="phone" centered>
            <Tabs.TabPane key="phone" tab="手机注册">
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
            <Tabs.TabPane key="email" tab="邮箱注册">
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
            name="nickname"
            rules={[{ required: true, message: '请输入昵称' }]}
          >
            <Input placeholder="昵称" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6位' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码（至少6位）"
              size="large"
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block size="large">
              注册
            </Button>
          </Form.Item>

          <div className="text-center">
            已有账号?{' '}
            <Link to="/login" className="text-blue-500 hover:text-blue-600">
              立即登录
            </Link>
          </div>
        </Form>
      </Card>
    </div>
  );
}
