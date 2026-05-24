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
import { FriendService } from './friend.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendController {
  constructor(private readonly friendService: FriendService) {}

  @Get()
  async getFriends(@Request() req: any) {
    return this.friendService.getFriends(req.user.id);
  }

  @Get('requests/pending')
  async getPendingRequests(@Request() req: any) {
    return this.friendService.getPendingRequests(req.user.id);
  }

  @Get('blacklist')
  async getBlacklist(@Request() req: any) {
    return this.friendService.getBlacklist(req.user.id);
  }

  @Post('requests')
  async sendFriendRequest(
    @Request() req: any,
    @Body() body: { toUserId: string; message?: string },
  ) {
    return this.friendService.sendFriendRequest(
      req.user.id,
      body.toUserId,
      body.message,
    );
  }

  @Put('requests/:requestId/accept')
  async acceptRequest(
    @Request() req: any,
    @Param('requestId') requestId: string,
  ) {
    return this.friendService.acceptFriendRequest(requestId, req.user.id);
  }

  @Put('requests/:requestId/reject')
  async rejectRequest(
    @Request() req: any,
    @Param('requestId') requestId: string,
  ) {
    return this.friendService.rejectFriendRequest(requestId, req.user.id);
  }

  @Put('requests/:requestId/ignore')
  async ignoreRequest(
    @Request() req: any,
    @Param('requestId') requestId: string,
  ) {
    return this.friendService.ignoreFriendRequest(requestId, req.user.id);
  }

  @Delete(':friendId')
  async deleteFriend(
    @Request() req: any,
    @Param('friendId') friendId: string,
  ) {
    return this.friendService.deleteFriend(req.user.id, friendId);
  }

  @Post('blacklist/:userId')
  async addToBlacklist(
    @Request() req: any,
    @Param('userId') userId: string,
  ) {
    return this.friendService.addToBlacklist(req.user.id, userId);
  }

  @Delete('blacklist/:userId')
  async removeFromBlacklist(
    @Request() req: any,
    @Param('userId') userId: string,
  ) {
    return this.friendService.removeFromBlacklist(req.user.id, userId);
  }
}
