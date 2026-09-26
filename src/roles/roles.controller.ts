import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { AssignRoleDto } from './dto/assign-role.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { Role } from './entities/role.entity';
import { RolesService } from './roles.service';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Auth('ADMIN')
  @Post('new')
  @HttpCode(201)
  async createRole(@Body() createRoleDto: CreateRoleDto) {
    const role = new Role({
      name: createRoleDto.name,
      description: createRoleDto.description,
    });

    return await this.rolesService.createRole(role);
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Get('list')
  async listRoles(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('cursor') cursor?: string,
  ) {
    return await this.rolesService.listRoles(take, cursor);
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Get('users/:userId')
  async listUserRoles(@Param('userId', ParseUUIDPipe) userId: string) {
    return await this.rolesService.listUserRoles(userId);
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Post('users/:userId')
  @HttpCode(201)
  async assignRoleToUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() assignRoleDto: AssignRoleDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    await this.rolesService.assignRoleToUser(
      userId,
      assignRoleDto.roleId,
      currentUser,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Delete('users/:userId/:roleId')
  @HttpCode(204)
  async removeRoleFromUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    await this.rolesService.removeRoleFromUser(userId, roleId, currentUser);
  }
}
