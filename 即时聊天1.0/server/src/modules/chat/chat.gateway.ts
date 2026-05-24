import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private onlineUsers: Map<string, string> = new Map();

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      client.userId = payload.sub;
      
      this.onlineUsers.set(client.userId, client.id);
      
      this.server.emit('userOnline', { userId: client.userId });
      
      console.log(`User ${client.userId} connected`);
    } catch (error) {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.onlineUsers.delete(client.userId);
      this.server.emit('userOffline', { userId: client.userId });
      console.log(`User ${client.userId} disconnected`);
    }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { receiverId: string; content: string; type?: string },
  ) {
    const message = await this.chatService.createMessage({
      senderId: client.userId!,
      receiverId: payload.receiverId,
      content: payload.content,
      type: payload.type as any || 'TEXT',
    });

    const receiverSocketId = this.onlineUsers.get(payload.receiverId);
    
    if (receiverSocketId) {
      this.server.to(receiverSocketId).emit('newMessage', message);
    }

    client.emit('messageSent', { messageId: message.id, message });
    
    return message;
  }

  @SubscribeMessage('markAsRead')
  async handleMarkAsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageIds: string[] },
  ) {
    await this.chatService.markMessagesAsRead(payload.messageIds, client.userId!);
    
    return { success: true };
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { receiverId: string; isTyping: boolean },
  ) {
    const receiverSocketId = this.onlineUsers.get(payload.receiverId);
    
    if (receiverSocketId) {
      this.server.to(receiverSocketId).emit('userTyping', {
        userId: client.userId,
        isTyping: payload.isTyping,
      });
    }
  }

  @SubscribeMessage('recallMessage')
  async handleRecallMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string },
  ) {
    const result = await this.chatService.recallMessage(payload.messageId, client.userId!);
    
    if (result.success) {
      const message = await this.chatService.getMessageById(payload.messageId);
      if (message) {
        this.server.emit('messageRecalled', { messageId: payload.messageId, message });
      }
    }
    
    return result;
  }

  getOnlineUsers(): string[] {
    return Array.from(this.onlineUsers.keys());
  }

  isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId);
  }
}
