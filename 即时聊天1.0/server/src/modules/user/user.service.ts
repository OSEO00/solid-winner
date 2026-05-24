import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma.service';
import { UpdateUserDto } from './dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        phone: true,
        email: true,
        nickname: true,
        avatar: true,
        signature: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  async findByPhone(phone: string) {
    return this.prisma.user.findUnique({
      where: { phone },
      select: {
        id: true,
        phone: true,
        nickname: true,
        avatar: true,
        status: true,
      },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        nickname: true,
        avatar: true,
        status: true,
      },
    });
  }

  async searchUsers(keyword: string, currentUserId: string) {
    const users = await this.prisma.user.findMany({
      where: {
        AND: [
          {
            OR: [
              { nickname: { contains: keyword, mode: 'insensitive' } },
              { phone: { contains: keyword } },
              { email: { contains: keyword, mode: 'insensitive' } },
            ],
          },
          {
            NOT: { id: currentUserId },
          },
        ],
      },
      select: {
        id: true,
        phone: true,
        email: true,
        nickname: true,
        avatar: true,
        signature: true,
        status: true,
      },
      take: 20,
    });

    return users;
  }

  async updateProfile(userId: string, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
      select: {
        id: true,
        phone: true,
        email: true,
        nickname: true,
        avatar: true,
        signature: true,
        status: true,
      },
    });

    return user;
  }

  async updateStatus(userId: string, status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY') {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        status: true,
      },
    });
  }

  async getOnlineUsers(userIds: string[]) {
    const users = await this.prisma.user.findMany({
      where: {
        id: { in: userIds },
        status: 'ONLINE',
      },
      select: {
        id: true,
        status: true,
      },
    });

    return users.map((u) => u.id);
  }
}
