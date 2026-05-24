import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth';
import type { Message, User } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  connect() {
    const { token } = useAuthStore.getState();
    if (!token || this.socket?.connected) return;

    this.socket = io('/chat', {
      auth: { token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('userOnline', (data: { userId: string }) => {
      this.emit('userOnline', data);
    });

    this.socket.on('userOffline', (data: { userId: string }) => {
      this.emit('userOffline', data);
    });

    this.socket.on('newMessage', (message: Message) => {
      this.emit('newMessage', message);
    });

    this.socket.on('messageSent', (data: { messageId: string; message: Message }) => {
      this.emit('messageSent', data);
    });

    this.socket.on('userTyping', (data: { userId: string; isTyping: boolean }) => {
      this.emit('userTyping', data);
    });

    this.socket.on('messageRecalled', (data: { messageId: string; message: Message }) => {
      this.emit('messageRecalled', data);
    });

    this.socket.on('newGroupMessage', (message: Message) => {
      this.emit('newGroupMessage', message);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  sendMessage(receiverId: string, content: string, type: string = 'TEXT') {
    if (this.socket?.connected) {
      this.socket.emit('sendMessage', { receiverId, content, type });
    }
  }

  sendGroupMessage(groupId: string, content: string, type: string = 'TEXT') {
    if (this.socket?.connected) {
      this.socket.emit('sendGroupMessage', { groupId, content, type });
    }
  }

  markAsRead(messageIds: string[]) {
    if (this.socket?.connected) {
      this.socket.emit('markAsRead', { messageIds });
    }
  }

  sendTyping(receiverId: string, isTyping: boolean) {
    if (this.socket?.connected) {
      this.socket.emit('typing', { receiverId, isTyping });
    }
  }

  recallMessage(messageId: string) {
    if (this.socket?.connected) {
      this.socket.emit('recallMessage', { messageId });
    }
  }

  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function) {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, data: any) {
    this.listeners.get(event)?.forEach((callback) => callback(data));
  }

  getOnlineUsers(): string[] {
    return [];
  }

  isUserOnline(userId: string): boolean {
    return false;
  }
}

export const socketService = new SocketService();
