import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { createUserSchema } from '@cityinsight/shared';
import { Roles } from '../auth/access.js';
import { UsersService } from './users.service.js';

@Controller('api/users')
@Roles('admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Post()
  invite(@Body() body: unknown) {
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ fields: ['email'] });
    return this.users.invite(parsed.data);
  }

  @Post(':id/deactivate')
  @HttpCode(204)
  deactivate(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.deactivate(id);
  }
}
