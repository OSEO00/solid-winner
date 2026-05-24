import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma.service';

@Injectable()
export class FriendService {
  constructor(private prisma: PrismaService) {}

  async sendFriendRequest(fromUserId: string, toUserId: string, message?: string) {
    if (fromUserId === toUserId) {
      throw new BadRequestException('不能添加自己为好友');
    }

    const toUser = await this.prisma.user.findUnique({
      where: { id: toUserId },
    });

    if (!toUser) {
      throw new NotFoundException('用户不存在');
    }

    const existingFriendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { initiatorId: fromUserId, receiverId: toUserId },
          { initiatorId: toUserId, receiverId: fromUserId },
        ],
      },
    });

    if (existingFriendship) {
      throw new ConflictException('已经是好友或存在待处理的请求');
    }

    const existingRequest = await this.prisma.friendRequest.findFirst({
      where: {
        fromUserId,
        toUserId,
        status: 'PENDING',
      },
    });

    if (existingRequest) {
      throw new ConflictException('已经发送过好友请求');
    }

    const request = await this.prisma.friendRequest.create({
      data: {
        fromUserId,
        toUserId,
        message,
      },
      include: {
        fromUser: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        toUser: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
    });

    return request;
  }

  async acceptFriendRequest(requestId: string, userId: string) {
    const request = await this.prisma.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('请求不存在');
    }

    if (request.toUserId !== userId) {
      throw new BadRequestException('无权操作此请求');
    }

    if (request.status !== 'PENDING') {
      throw new BadRequestException('请求已被处理');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.friendRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED' },
      });

      await tx.friendship.create({
        data: {
          initiatorId: request.fromUserId,
          receiverId: request.toUserId,
          status: 'ACCEPTED',
        },
      });
    });

    return { success: true, message: '已同意好友请求' };
  }

  async rejectFriendRequest(requestId: string, userId: string) {
    const request = await this.prisma.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('请求不存在');
    }

    if (request.toUserId !== userId) {
      throw new BadRequestException('无权操作此请求');
    }

    await this.prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' },
    });

    return { success: true, message: '已拒绝好友请求' };
  }

  async ignoreFriendRequest(requestId: string, userId: string) {
    const request = await this.prisma.friendRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('请求不存在');
    }

    if (request.toUserId !== userId) {
      throw new BadRequestException('无权操作此请求');
    }

    await this.prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: 'IGNORED' },
    });

    return { success: true, message: '已忽略好友请求' };
  }

  async getFriends(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [{ initiatorId: userId }, { receiverId: userId }],
        status: 'ACCEPTED',
      },
      include: {
        initiator: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            signature: true,
            status: true,
          },
        },
        receiver: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            signature: true,
            status: true,
          },
        },
      },
    });

    return friendships.map((f) =>
      f.initiatorId === userId ? f.receiver : f.initiator,
    );
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendRequest.findMany({
      where: {
        toUserId: userId,
        status: 'PENDING',
      },
      include: {
        fromUser: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            signature: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteFriend(userId: string, friendId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { initiatorId: userId, receiverId: friendId },
          { initiatorId: friendId, receiverId: userId },
        ],
        status: 'ACCEPTED',
      },
    });

    if (!friendship) {
      throw new NotFoundException('好友关系不存在');
    }

    await this.prisma.friendship.delete({
      where: { id: friendship.id },
    });

    return { success: true, message: '已删除好友' };
  }

  async addToBlacklist(userId: string, blockedId: string) {
    if (userId === blockedId) {
      throw new BadRequestException('不能拉黑自己');
    }

    const existing = await this.prisma.blacklist.findUnique({
      where: {
        userId_blockedId: { userId, blockedId },
      },
    });

    if (existing) {
      throw new ConflictException('已在黑名单中');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.blacklist.create({
        data: { userId, blockedId },
      });

      await tx.friendship.deleteMany({
        where: {
          OR: [
            { initiatorId: userId, receiverId: blockedId },
            { initiatorId: blockedId, receiverId: userId },
          ],
        },
      });

      await tx.friendRequest.deleteMany({
        where: {
          OR: [
            { fromUserId: userId, toUserId: blockedId },
            { fromUserId: blockedId, toUserId: userId },
          ],
        },
      });
    });

    return { success: true, message: '已加入黑名单' };
  }

  async removeFromBlacklist(userId: string, blockedId: string) {
    await this.prisma.blacklist.delete({
      where: {
        userId_blockedId: { userId, blockedId },
      },
    });

    return { success: true, message: '已从黑名单移除' };
  }

  async getBlacklist(userId: string) {
    const blacklisted = await this.prisma.blacklist.findMany({
      where: { userId },
      include: {
        blocked: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            signature: true,
          },
        },
      },
    });

    return blacklisted.map((b) => b.blocked);
  }
}
