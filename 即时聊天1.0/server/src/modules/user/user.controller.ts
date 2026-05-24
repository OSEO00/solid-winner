import {
  Controller,
  Get,
  Put,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateUserDto } from './dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('search')
  async searchUsers(@Query('keyword') keyword: string, @Request() req: any) {
    return this.userService.searchUsers(keyword, req.user.id);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.userService.findById(id);
  }

  @Put('profile')
  async updateProfile(@Request() req: any, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.updateProfile(req.user.id, updateUserDto);
  }

  @Put('status')
  async updateStatus(
    @Request() req: any,
    @Body('status') status: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY',
  ) {
    return this.userService.updateStatus(req.user.id, status);
  }

  @Get()
  async getUsersByIds(@Query('ids') ids: string) {
    const userIds = ids.split(',');
    return this.userService.getOnlineUsers(userIds);
  }
}
