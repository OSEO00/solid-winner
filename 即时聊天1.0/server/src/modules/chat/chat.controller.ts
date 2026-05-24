import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  async getConversationList(@Request() req: any) {
    return this.chatService.getConversationList(req.user.id);
  }

  @Get('messages/:userId')
  async getMessages(
    @Request() req: any,
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.chatService.getMessages(
      req.user.id,
      userId,
      parseInt(page || '1'),
      parseInt(pageSize || '50'),
    );
  }

  @Post('messages/read')
  async markAsRead(@Request() req: any, @Body() body: { messageIds: string[] }) {
    return this.chatService.markMessagesAsRead(body.messageIds, req.user.id);
  }

  @Put('messages/:messageId/recall')
  async recallMessage(
    @Request() req: any,
    @Param('messageId') messageId: string,
  ) {
    return this.chatService.recallMessage(messageId, req.user.id);
  }
}
