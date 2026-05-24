import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Badge } from 'antd';
import {
  MessageOutlined,
  ContactsOutlined,
  UserOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/auth';
import { socketService } from '../services/socket';
import { authService } from '../services/api';

const { Header, Sider, Content } = Layout;

export default function ChatLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  useEffect(() => {
    socketService.connect();

    return () => {
      socketService.disconnect();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    logout();
    socketService.disconnect();
    navigate('/login');
  };

  const userMenu = {
    items: [
      {
        key: 'profile',
        icon: <UserOutlined />,
        label: '个人中心',
        onClick: () => navigate('/profile'),
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
      },
    ],
  };

  const menuItems = [
    {
      key: '/',
      icon: <MessageOutlined />,
      label: '消息',
    },
    {
      key: '/contacts',
      icon: <ContactsOutlined />,
      label: '联系人',
    },
    {
      key: '/profile',
      icon: <UserOutlined />,
      label: '我的',
    },
  ];

  return (
    <Layout className="min-h-screen">
      <Sider width={250} className="bg-white">
        <div className="h-16 flex items-center justify-center border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-800">即时聊天</h1>
        </div>

        <Menu
          mode="inline"
          defaultSelectedKeys={['/']}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          className="border-r-0"
        />
      </Sider>

      <Layout>
        <Header className="bg-white px-6 flex items-center justify-between border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Badge status={user?.status === 'ONLINE' ? 'success' : 'default'} />
            <span className="text-gray-700">{user?.nickname || '用户'}</span>
          </div>

          <Dropdown menu={userMenu} placement="bottomRight">
            <Avatar
              src={user?.avatar}
              icon={<UserOutlined />}
              className="cursor-pointer"
            />
          </Dropdown>
        </Header>

        <Content className="m-4">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
