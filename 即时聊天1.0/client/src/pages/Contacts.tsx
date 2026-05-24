import { useState, useEffect } from 'react';
import {
  List,
  Avatar,
  Badge,
  Input,
  Tabs,
  Button,
  Modal,
  Form,
  message,
  Empty,
  Spin,
} from 'antd';
import {
  UserOutlined,
  SearchOutlined,
  UserAddOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { friendService, userService } from '../services/api';
import { useAuthStore } from '../store/auth';
import type { User, FriendRequest } from '../types';

export default function Contacts() {
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [requestLoading, setRequestLoading] = useState<string | null>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    loadFriends();
    loadRequests();
  }, []);

  const loadFriends = async () => {
    try {
      const response = await friendService.getFriends();
      setFriends(response.data);
    } catch (error) {
      console.error('Failed to load friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRequests = async () => {
    try {
      const response = await friendService.getPendingRequests();
      setRequests(response.data);
    } catch (error) {
      console.error('Failed to load requests:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchKeyword.trim()) return;

    setSearching(true);
    try {
      const response = await userService.searchUsers(searchKeyword);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async (userId: string) => {
    setRequestLoading(userId);
    try {
      await friendService.sendRequest(userId);
      message.success('好友请求已发送');
      setSearchResults((prev) => prev.filter((u) => u.id !== userId));
    } catch (error: any) {
      message.error(error.response?.data?.message || '发送失败');
    } finally {
      setRequestLoading(null);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await friendService.acceptRequest(requestId);
      message.success('已同意');
      loadFriends();
      loadRequests();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      await friendService.rejectRequest(requestId);
      message.success('已拒绝');
      loadRequests();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleDeleteFriend = async (friendId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除该好友吗？',
      onOk: async () => {
        try {
          await friendService.deleteFriend(friendId);
          message.success('已删除');
          loadFriends();
        } catch (error: any) {
          message.error(error.response?.data?.message || '删除失败');
        }
      },
    });
  };

  const tabItems = [
    {
      key: 'friends',
      label: `好友 (${friends.length})`,
      children: (
        <div className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Spin />
            </div>
          ) : friends.length === 0 ? (
            <Empty description="暂无好友" />
          ) : (
            <List
              dataSource={friends}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <Button
                      key="delete"
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleDeleteFriend(item.id)}
                    />,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <Badge status={item.status === 'ONLINE' ? 'success' : 'default'}>
                        <Avatar src={item.avatar} icon={<UserOutlined />} />
                      </Badge>
                    }
                    title={item.nickname || item.phone || item.email}
                    description={item.signature}
                  />
                </List.Item>
              )}
            />
          )}
        </div>
      ),
    },
    {
      key: 'requests',
      label: `好友请求 (${requests.length})`,
      children: (
        <div className="mt-4">
          {requests.length === 0 ? (
            <Empty description="暂无好友请求" />
          ) : (
            <List
              dataSource={requests}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <Button
                      key="accept"
                      type="primary"
                      icon={<CheckOutlined />}
                      onClick={() => handleAcceptRequest(item.id)}
                    />,
                    <Button
                      key="reject"
                      danger
                      icon={<CloseOutlined />}
                      onClick={() => handleRejectRequest(item.id)}
                    />,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar src={item.fromUser?.avatar} icon={<UserOutlined />} />
                    }
                    title={item.fromUser?.nickname || item.fromUser?.phone}
                    description={item.message || '无留言'}
                  />
                </List.Item>
              )}
            />
          )}
        </div>
      ),
    },
    {
      key: 'search',
      label: '添加好友',
      children: (
        <div className="mt-4">
          <div className="flex gap-2 mb-4">
            <Input
              placeholder="搜索用户昵称、手机号或邮箱"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onPressEnter={handleSearch}
            />
            <Button type="primary" onClick={handleSearch} loading={searching}>
              搜索
            </Button>
          </div>

          {searchResults.length === 0 && !searching && searchKeyword && (
            <Empty description="未找到用户" />
          )}

          <List
            dataSource={searchResults}
            locale={{ emptyText: ' ' }}
            renderItem={(item) => (
              <List.Item
                actions={[
                  <Button
                    key="add"
                    type="primary"
                    icon={<UserAddOutlined />}
                    onClick={() => handleAddFriend(item.id)}
                    loading={requestLoading === item.id}
                  >
                    添加
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar src={item.avatar} icon={<UserOutlined />} />
                  }
                  title={item.nickname || item.phone || item.email}
                  description={item.signature}
                />
              </List.Item>
            )}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 h-[calc(100vh-120px)]">
      <Tabs items={tabItems} />
    </div>
  );
}
