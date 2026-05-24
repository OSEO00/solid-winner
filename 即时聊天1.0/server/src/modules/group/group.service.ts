import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma.service';

@Injectable()
export class GroupService {
  constructor(private prisma: PrismaService) {}

  async createGroup(creatorId: string, data: { name: string; description?: string; avatar?: string }) {
    const group = await this.prisma.$transaction(async (tx) => {
      const newGroup = await tx.group.create({
        data: {
          name: data.name,
          description: data.description,
          avatar: data.avatar,
          creatorId,
        },
      });

      await tx.groupMember.create({
        data: {
          groupId: newGroup.id,
          userId: creatorId,
          role: 'OWNER',
        },
      });

      return newGroup;
    });

    return group;
  }

  async getGroupById(groupId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        creator: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                avatar: true,
                status: true,
              },
            },
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('群组不存在');
    }

    return group;
  }

  async updateGroup(groupId: string, userId: string, data: { name?: string; description?: string; avatar?: string }) {
    const member = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
      throw new ForbiddenException('只有群主或管理员可以修改群信息');
    }

    return this.prisma.group.update({
      where: { id: groupId },
      data,
    });
  }

  async addMember(groupId: string, userId: string, addedBy: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      throw new NotFoundException('群组不存在');
    }

    const existingMember = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (existingMember) {
      throw new BadRequestException('该用户已在群中');
    }

    const member = await this.prisma.groupMember.create({
      data: {
        groupId,
        userId,
        role: 'MEMBER',
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
      },
    });

    return member;
  }

  async removeMember(groupId: string, userId: string, removedBy: string) {
    const targetMember = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!targetMember) {
      throw new NotFoundException('该用户不在群中');
    }

    if (targetMember.role === 'OWNER') {
      throw new ForbiddenException('无法移除群主');
    }

    await this.prisma.groupMember.delete({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    return { success: true, message: '已移除该成员' };
  }

  async setMemberRole(groupId: string, userId: string, role: 'ADMIN' | 'MEMBER', setBy: string) {
    const setterMember = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId: setBy },
      },
    });

    if (!setterMember || setterMember.role !== 'OWNER') {
      throw new ForbiddenException('只有群主可以设置管理员');
    }

    const targetMember = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!targetMember) {
      throw new NotFoundException('该用户不在群中');
    }

    if (targetMember.role === 'OWNER') {
      throw new BadRequestException('无法修改群主角色');
    }

    return this.prisma.groupMember.update({
      where: {
        groupId_userId: { groupId, userId },
      },
      data: { role },
    });
  }

  async leaveGroup(groupId: string, userId: string) {
    const member = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!member) {
      throw new NotFoundException('你不在该群中');
    }

    if (member.role === 'OWNER') {
      throw new BadRequestException('群主无法退出群聊，请先转让群主身份');
    }

    await this.prisma.groupMember.delete({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    return { success: true, message: '已退出群聊' };
  }

  async getUserGroups(userId: string) {
    const memberships = await this.prisma.groupMember.findMany({
      where: { userId },
      include: {
        group: {
          include: {
            creator: {
              select: {
                id: true,
                nickname: true,
                avatar: true,
              },
            },
            _count: {
              select: { members: true },
            },
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });

    return memberships.map((m) => ({
      ...m.group,
      role: m.role,
    }));
  }

  async getGroupMessages(groupId: string, userId: string, page = 1, pageSize = 50) {
    const member = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId },
      },
    });

    if (!member) {
      throw new ForbiddenException('你不在该群中');
    }

    const skip = (page - 1) * pageSize;

    const messages = await this.prisma.groupMessage.findMany({
      where: { groupId },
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

    const total = await this.prisma.groupMessage.count({
      where: { groupId },
    });

    return {
      messages: messages.reverse(),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async sendGroupMessage(groupId: string, senderId: string, content: string, type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO' = 'TEXT') {
    const member = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId: senderId },
      },
    });

    if (!member) {
      throw new ForbiddenException('你不在该群中');
    }

    const message = await this.prisma.groupMessage.create({
      data: {
        groupId,
        senderId,
        content,
        type,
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
}
