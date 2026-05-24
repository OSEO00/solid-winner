import { useState } from 'react';
import { Card, Avatar, Form, Input, Button, message, Select, Space } from 'antd';
import { UserOutlined, EditOutlined } from '@ant-design/icons';
import { userService } from '../services/api';
import { useAuthStore } from '../store/auth';

export default function Profile() {
  const { user, updateProfile, setUser } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const handleEdit = () => {
    form.setFieldsValue({
      nickname: user?.nickname,
      signature: user?.signature,
    });
    setEditing(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const response = await userService.updateProfile(values);
      updateProfile(response.data);
      setUser(response.data);
      message.success('修改成功');
      setEditing(false);
    } catch (error: any) {
      message.error(error.response?.data?.message || '修改失败');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY') => {
    try {
      await userService.updateStatus(status);
      updateProfile({ status });
      setUser({ ...user!, status });
      message.success('状态已更新');
    } catch (error) {
      message.error('状态更新失败');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 h-[calc(100vh-120px)]">
      <div className="max-w-2xl mx-auto">
        <Card
          title="个人资料"
          extra={
            !editing && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={handleEdit}
              >
                编辑
              </Button>
            )
          }
        >
          <div className="flex items-center gap-6 mb-6">
            <Avatar
              size={80}
              src={user?.avatar}
              icon={<UserOutlined />}
            />
            <div>
              <h2 className="text-xl font-bold">{user?.nickname || '用户'}</h2>
              <p className="text-gray-500">{user?.phone || user?.email}</p>
            </div>
          </div>

          <Form layout="vertical" form={form}>
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[{ required: true, message: '请输入昵称' }]}
            >
              <Input disabled={!editing} />
            </Form.Item>

            <Form.Item
              label="个性签名"
              name="signature"
            >
              <Input.TextArea
                disabled={!editing}
                rows={3}
                placeholder="这个人很懒，什么都没写"
              />
            </Form.Item>

            {editing && (
              <Form.Item className="mb-0">
                <Space>
                  <Button type="primary" onClick={handleSave} loading={loading}>
                    保存
                  </Button>
                  <Button onClick={() => setEditing(false)}>
                    取消
                  </Button>
                </Space>
              </Form.Item>
            )}
          </Form>
        </Card>

        <Card title="在线状态" className="mt-4">
          <Select
            value={user?.status || 'OFFLINE'}
            onChange={handleStatusChange}
            style={{ width: 200 }}
            options={[
              { value: 'ONLINE', label: '在线' },
              { value: 'AWAY', label: '离开' },
              { value: 'BUSY', label: '忙碌' },
              { value: 'OFFLINE', label: '离线' },
            ]}
          />
        </Card>

        <Card title="账号信息" className="mt-4">
          <div className="space-y-2">
            {user?.phone && (
              <div className="flex justify-between">
                <span className="text-gray-500">手机号</span>
                <span>{user.phone}</span>
              </div>
            )}
            {user?.email && (
              <div className="flex justify-between">
                <span className="text-gray-500">邮箱</span>
                <span>{user.email}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">注册时间</span>
              <span>
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('zh-CN')
                  : '-'}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
