import { useState, useEffect, useRef } from 'react';
import { Input, List, Avatar, Badge, Empty, Spin } from 'antd';
import { SearchOutlined, SendOutlined } from '@ant-design/icons';
import { chatService, friendService, groupService } from '../services/api';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/auth';
import type { Message, Conversation, User, Group } from '../types';
import dayjs from 'dayjs';
import ChatWindow from '../components/Chat/ChatWindow';

export default function Chat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedChat, setSelectedChat] = useState<{ type: 'user' | 'group'; id: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const { user } = useAuthStore();

  useEffect(() => {
    loadConversations();
    loadGroups();

    socketService.on('newMessage', handleNewMessage);
    socketService.on('messageRecalled', handleMessageRecalled);

    return () => {
      socketService.off('newMessage', handleNewMessage);
      socketService.off('messageRecalled', handleMessageRecalled);
    };
  }, []);

  const loadConversations = async () => {
    try {
      const response = await chatService.getConversations();
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const response = await groupService.getMyGroups();
      setGroups(response.data);
    } catch (error) {
      console.error('Failed to load groups:', error);
    }
  };

  const handleNewMessage = (message: Message) => {
    if (message.senderId === user?.id) return;

    setConversations((prev) => {
      const existing = prev.find(
        (c) =>
          (c.user.id === message.senderId && message.receiverId === user?.id) ||
          (c.user.id === message.receiverId && message.senderId === user?.id)
      );

      if (existing) {
        return [
          { ...existing, lastMessage: message, unreadCount: existing.unreadCount + 1 },
          ...prev.filter((c) => c.user.id !== existing.user.id),
        ];
      }

      return prev;
    });
  };

  const handleMessageRecalled = (data: { messageId: string }) => {
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        lastMessage:
          c.lastMessage.id === data.messageId
            ? { ...c.lastMessage, content: '[已撤回的消息]' }
            : c.lastMessage,
      }))
    );
  };

  const filteredConversations = conversations.filter((c) =>
    c.user.nickname?.includes(searchKeyword) || c.user.phone?.includes(searchKeyword)
  );

  return (
    <div className="flex h-[calc(100vh-120px)] bg-white rounded-lg shadow-sm">
      <div className="w-80 border-r border-gray-200 flex flex-col">
        <div className="p-3 border-b border-gray-200">
          <Input
            prefix={<SearchOutlined />}
            placeholder="搜索聊天记录"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Spin />
            </div>
          ) : filteredConversations.length === 0 && groups.length === 0 ? (
            <Empty description="暂无聊天记录" className="mt-8" />
          ) : (
            <>
              <div className="p-2 text-xs text-gray-500 uppercase">好友聊天</div>
              <List
                dataSource={filteredConversations}
                locale={{ emptyText: ' ' }}
                renderItem={(item) => (
                  <List.Item
                    className={`cursor-pointer px-4 py-3 hover:bg-gray-50 ${
                      selectedChat?.type === 'user' && selectedChat?.id === item.user.id
                        ? 'bg-blue-50'
                        : ''
                    }`}
                    onClick={() => setSelectedChat({ type: 'user', id: item.user.id })}
                  >
                    <List.Item.Meta
                      avatar={
                        <Badge status={item.user.status === 'ONLINE' ? 'success' : 'default'}>
                          <Avatar src={item.user.avatar} icon={<UserOutlined />} />
                        </Badge>
                      }
                      title={
                        <div className="flex justify-between items-center">
                          <span>{item.user.nickname || item.user.phone}</span>
                          <span className="text-xs text-gray-400">
                            {dayjs(item.lastMessage.createdAt).format('HH:mm')}
                          </span>
                        </div>
                      }
                      description={
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500 truncate">
                            {item.lastMessage.content}
                          </span>
                          {item.unreadCount > 0 && (
                            <Badge count={item.unreadCount} size="small" />
                          )}
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />

              {groups.length > 0 && (
                <>
                  <div className="p-2 text-xs text-gray-500 uppercase">群聊</div>
                  <List
                    dataSource={groups}
                    locale={{ emptyText: ' ' }}
                    renderItem={(item) => (
                      <List.Item
                        className={`cursor-pointer px-4 py-3 hover:bg-gray-50 ${
                          selectedChat?.type === 'group' && selectedChat?.id === item.id
                            ? 'bg-blue-50'
                            : ''
                        }`}
                        onClick={() => setSelectedChat({ type: 'group', id: item.id })}
                      >
                        <List.Item.Meta
                          avatar={
                            <Avatar src={item.avatar} icon={<UserOutlined />}>
                              {item.name}
                            </Avatar>
                          }
                          title={item.name}
                          description={
                            <span className="text-gray-400 text-xs">
                              {item._count?.members || 0} 位成员
                            </span>
                          }
                        />
                      </List.Item>
                    )}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex-1">
        {selectedChat ? (
          <ChatWindow
            type={selectedChat.type}
            chatId={selectedChat.id}
            currentUser={user!}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400">
            选择一个聊天开始
          </div>
        )}
      </div>
    </div>
  );
}
