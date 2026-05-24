import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma.service';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async createMessage(data: {
    senderId: string;
    receiverId: string;
    content: string;
    type?: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO';
  }) {
    const message = await this.prisma.message.create({
      data: {
        senderId: data.senderId,
        receiverId: data.receiverId,
        content: data.content,
        type: data.type || 'TEXT',
        status: 'SENT',
      },
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
    });

    return message;
  }

  async getMessages(userId: string, otherUserId: string, page = 1, pageSize = 50) {
    const skip = (page - 1) * pageSize;

    const messages = await this.prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
    });

    const total = await this.prisma.message.count({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
    });

    return {
      messages: messages.reverse(),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async markMessagesAsRead(messageIds: string[], userId: string) {
    await this.prisma.message.updateMany({
      where: {
        id: { in: messageIds },
        receiverId: userId,
      },
      data: { status: 'READ' },
    });

    return { success: true };
  }

  async recallMessage(messageId: string, userId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('消息不存在');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenException('只能撤回自己发送的消息');
    }

    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    if (message.createdAt < twoMinutesAgo) {
      throw new ForbiddenException('消息已超过2分钟，无法撤回');
    }

    await this.prisma.message.delete({
      where: { id: messageId },
    });

    return { success: true };
  }

  async getMessageById(messageId: string) {
    return this.prisma.message.findUnique({
      where: { id: messageId },
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
    });
  }

  async getConversationList(userId: string) {
    const messages = await this.prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            status: true,
          },
        },
        receiver: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      distinct: ['senderId', 'receiverId'],
    });

    const conversationsMap = new Map<string, any>();

    for (const message of messages) {
      const otherUserId = message.senderId === userId ? message.receiverId : message.senderId;
      
      if (!conversationsMap.has(otherUserId)) {
        const otherUser = message.senderId === userId ? message.receiver : message.sender;
        
        const unreadCount = await this.prisma.message.count({
          where: {
            senderId: otherUserId,
            receiverId: userId,
            status: { not: 'READ' },
          },
        });

        conversationsMap.set(otherUserId, {
          user: otherUser,
          lastMessage: message,
          unreadCount,
        });
      }
    }

    return Array.from(conversationsMap.values());
  }
}
