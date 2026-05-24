import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { GroupService } from './group.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

@Controller('groups')
@UseGuards(JwtAuthGuard)
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  @Get('my')
  async getMyGroups(@Request() req: any) {
    return this.groupService.getUserGroups(req.user.id);
  }

  @Get(':groupId')
  async getGroup(@Param('groupId') groupId: string) {
    return this.groupService.getGroupById(groupId);
  }

  @Post()
  async createGroup(
    @Request() req: any,
    @Body() body: { name: string; description?: string; avatar?: string },
  ) {
    return this.groupService.createGroup(req.user.id, body);
  }

  @Put(':groupId')
  async updateGroup(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Body() body: { name?: string; description?: string; avatar?: string },
  ) {
    return this.groupService.updateGroup(groupId, req.user.id, body);
  }

  @Post(':groupId/members')
  async addMember(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Body() body: { userId: string },
  ) {
    return this.groupService.addMember(groupId, body.userId, req.user.id);
  }

  @Delete(':groupId/members/:userId')
  async removeMember(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Param('userId') userId: string,
  ) {
    return this.groupService.removeMember(groupId, userId, req.user.id);
  }

  @Put(':groupId/members/:userId/role')
  async setMemberRole(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Param('userId') userId: string,
    @Body('role') role: 'ADMIN' | 'MEMBER',
  ) {
    return this.groupService.setMemberRole(groupId, userId, role, req.user.id);
  }

  @Post(':groupId/leave')
  async leaveGroup(
    @Request() req: any,
    @Param('groupId') groupId: string,
  ) {
    return this.groupService.leaveGroup(groupId, req.user.id);
  }

  @Get(':groupId/messages')
  async getMessages(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.groupService.getGroupMessages(
      groupId,
      req.user.id,
      parseInt(page || '1'),
      parseInt(pageSize || '50'),
    );
  }

  @Post(':groupId/messages')
  async sendMessage(
    @Request() req: any,
    @Param('groupId') groupId: string,
    @Body() body: { content: string; type?: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'VIDEO' },
  ) {
    return this.groupService.sendGroupMessage(
      groupId,
      req.user.id,
      body.content,
      body.type,
    );
  }
}
