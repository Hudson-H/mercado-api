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

  @Auth('ADMIN', 'MANAGER')
  @Get('list')
  async listRoles(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('cursor') cursor?: string,
  ) {
    return await this.rolesService.listRoles(take, cursor);
  }

  @Auth('ADMIN', 'MANAGER')
  @Get('users/:userId')
  async listUserRoles(@Param('userId', ParseUUIDPipe) userId: string) {
    return await this.rolesService.listUserRoles(userId);
  }

  @Auth('ADMIN')
  @Post('users/:userId')
  @HttpCode(201)
  async assignRoleToUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() assignRoleDto: AssignRoleDto,
  ) {
    await this.rolesService.assignRoleToUser(userId, assignRoleDto.roleId);
  }

  @Auth('ADMIN')
  @Delete('users/:userId/:roleId')
  @HttpCode(204)
  async removeRoleFromUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('roleId', ParseUUIDPipe) roleId: string,
  ) {
    await this.rolesService.removeRoleFromUser(userId, roleId);
  }
}
