import { useState, useEffect, useRef } from 'react';
import { Input, Button, Avatar, Spin, Empty, message, Dropdown, Modal } from 'antd';
import {
  SendOutlined,
  MoreOutlined,
  DeleteOutlined,
  BackwardOutlined,
} from '@ant-design/icons';
import { chatService, groupService } from '../services/api';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/auth';
import type { Message, User, Group } from '../types';
import dayjs from 'dayjs';

interface ChatWindowProps {
  type: 'user' | 'group';
  chatId: string;
  currentUser: User;
}

export default function ChatWindow({ type, chatId, currentUser }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatUser, setChatUser] = useState<User | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (type === 'user') {
      loadChatUser();
    } else {
      loadGroup();
    }
    loadMessages(true);

    socketService.on('newMessage', handleNewMessage);
    socketService.on('messageSent', handleMessageSent);
    socketService.on('userTyping', handleUserTyping);
    socketService.on('messageRecalled', handleMessageRecalled);

    return () => {
      socketService.off('newMessage', handleNewMessage);
      socketService.off('messageSent', handleMessageSent);
      socketService.off('userTyping', handleUserTyping);
      socketService.off('messageRecalled', handleMessageRecalled);
    };
  }, [chatId, type]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChatUser = async () => {
    try {
      const response = await fetch(`/api/users/${chatId}`);
      const data = await response.json();
      setChatUser(data);
    } catch (error) {
      console.error('Failed to load chat user:', error);
    }
  };

  const loadGroup = async () => {
    try {
      const response = await groupService.getGroupById(chatId);
      setGroup(response.data);
    } catch (error) {
      console.error('Failed to load group:', error);
    }
  };

  const loadMessages = async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      }

      const response =
        type === 'user'
          ? await chatService.getMessages(chatId, reset ? 1 : page, 50)
          : await groupService.getMessages(chatId, reset ? 1 : page, 50);

      if (reset) {
        setMessages(response.data.messages);
      } else {
        setMessages((prev) => [...prev, ...response.data.messages]);
      }
      setHasMore(response.data.page < response.data.totalPages);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message: Message) => {
    if (type === 'user') {
      const isRelevant =
        (message.senderId === chatId && message.receiverId === currentUser.id) ||
        (message.senderId === currentUser.id && message.receiverId === chatId);

      if (isRelevant) {
        setMessages((prev) => [...prev, message]);
        if (message.senderId === chatId) {
          socketService.markAsRead([message.id]);
        }
      }
    }
  };

  const handleMessageSent = (data: { messageId: string; message: Message }) => {
    setMessages((prev) => {
      const index = prev.findIndex((m) => m.id === data.messageId || m.id.startsWith('temp_'));
      if (index !== -1) {
        const newMessages = [...prev];
        newMessages[index] = data.message;
        return newMessages;
      }
      return prev;
    });
    setSending(false);
  };

  const handleUserTyping = (data: { userId: string; isTyping: boolean }) => {
    if (data.userId === chatId) {
    }
  };

  const handleMessageRecalled = (data: { messageId: string }) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === data.messageId ? { ...m, content: '[已撤回的消息]' } : m
      )
    );
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sending) return;

    const tempId = `temp_${Date.now()}`;
    const tempMessage: Message = {
      id: tempId,
      senderId: currentUser.id,
      receiverId: chatId,
      content: inputValue.trim(),
      type: 'TEXT',
      status: 'SENDING',
      createdAt: new Date().toISOString(),
      sender: currentUser,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setInputValue('');
    setSending(true);

    if (type === 'user') {
      socketService.sendMessage(chatId, inputValue.trim());
    } else {
      try {
        const response = await groupService.sendMessage(chatId, inputValue.trim());
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? response.data : m
          )
        );
      } catch (error) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        message.error('发送失败');
      }
      setSending(false);
    }
  };

  const handleRecall = async (messageId: string) => {
    try {
      await chatService.recallMessage(messageId);
      socketService.recallMessage(messageId);
    } catch (error: any) {
      message.error(error.response?.data?.message || '撤回失败');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = () => {
    const container = messagesEndRef.current?.parentElement;
    if (container && container.scrollTop === 0 && hasMore && !loading) {
      setPage((prev) => prev + 1);
      loadMessages(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);

    if (type === 'user') {
      socketService.sendTyping(chatId, true);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        socketService.sendTyping(chatId, false);
      }, 2000);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getMessageMenu = (message: Message) => ({
    items: [
      {
        key: 'recall',
        icon: <BackwardOutlined />,
        label: '撤回',
        disabled: message.senderId !== currentUser.id,
        onClick: () => handleRecall(message.id),
      },
    ],
  });

  const displayName = type === 'user' ? chatUser?.nickname || chatUser?.phone : group?.name;

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-gray-200">
        <div className="flex items-center gap-2">
          {type === 'user' ? (
            <Avatar src={chatUser?.avatar} icon={<UserOutlined />} />
          ) : (
            <Avatar src={group?.avatar} icon={<UserOutlined />} />
          )}
          <span className="font-medium">{displayName}</span>
        </div>
      </div>

      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        onScroll={handleScroll}
      >
        {loading && page === 1 ? (
          <div className="flex items-center justify-center h-full">
            <Spin />
          </div>
        ) : messages.length === 0 ? (
          <Empty description="暂无消息" />
        ) : (
          <>
            {messages.map((message) => {
              const isMe = message.senderId === currentUser.id;
              const canRecall =
                isMe &&
                dayjs().diff(dayjs(message.createdAt), 'minute') < 2;

              return (
                <Dropdown
                  key={message.id}
                  menu={getMessageMenu(message)}
                  trigger={['click']}
                  disabled={!canRecall && !isMe}
                >
                  <div
                    className={`flex ${isMe ? 'justify-end' : 'justify-start'} cursor-pointer`}
                  >
                    {!isMe && (
                      <Avatar
                        src={message.sender?.avatar}
                        icon={<UserOutlined />}
                        className="mr-2 flex-shrink-0"
                      />
                    )}
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        isMe
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      <p className="break-words">{message.content}</p>
                      <div
                        className={`text-xs mt-1 ${
                          isMe ? 'text-blue-100' : 'text-gray-400'
                        }`}
                      >
                        {dayjs(message.createdAt).format('HH:mm')}
                      </div>
                    </div>
                    {isMe && (
                      <Avatar
                        src={currentUser.avatar}
                        icon={<UserOutlined />}
                        className="ml-2 flex-shrink-0"
                      />
                    )}
                  </div>
                </Dropdown>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <Input
            value={inputValue}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="输入消息..."
            disabled={sending}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={sendMessage}
            loading={sending}
            disabled={!inputValue.trim()}
          />
        </div>
      </div>
    </div>
  );
}
