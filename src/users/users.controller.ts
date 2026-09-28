import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { EmployeeInformation } from './entities/employee-information.entity';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Post('new')
  @HttpCode(201)
  async createUser(
    @Body() signUpDto: SignUpDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    const user = new User({
      username: signUpDto.username,
      email: signUpDto.email,
      password: signUpDto.password,
      employeeInformation: new EmployeeInformation({
        name: signUpDto.name,
        phone: signUpDto.phone,
        birthDate: signUpDto.birthDate,
        hireDate: signUpDto.hireDate,
        terminationDate: signUpDto.terminationDate,
      }),
    });

    return await this.usersService.createUser(
      user,
      signUpDto.roleIds ?? [],
      currentUser,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Get('list')
  async listUsers(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('includeInactive', new DefaultValuePipe(false), ParseBoolPipe)
    includeInactive: boolean,
    @Query('cursor') cursor?: string,
  ) {
    return await this.usersService.listUsers(take, includeInactive, cursor);
  }

  @Auth()
  @Get('me')
  async getMe(@CurrentUser() currentUser: AuthenticatedUser) {
    return await this.usersService.getUser(currentUser.id);
  }

  @Auth()
  @Patch('me')
  async updateMe(
    @Body() updateMeDto: UpdateMeDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return await this.usersService.updateMe(currentUser.id, {
      username: updateMeDto.username,
      phone: updateMeDto.phone,
    });
  }

  @Auth()
  @Patch('me/password')
  @HttpCode(204)
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    await this.usersService.changePassword(
      currentUser.id,
      changePasswordDto.currentPassword,
      changePasswordDto.newPassword,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Get(':id')
  async getUser(@Param('id', ParseUUIDPipe) id: string) {
    return await this.usersService.getUser(id);
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Patch(':id')
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return await this.usersService.updateUser(
      id,
      {
        username: updateUserDto.username,
        email: updateUserDto.email,
        name: updateUserDto.name,
        phone: updateUserDto.phone,
        birthDate: updateUserDto.birthDate,
        hireDate: updateUserDto.hireDate,
        terminationDate: updateUserDto.terminationDate,
      },
      currentUser,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Delete(':id')
  @HttpCode(204)
  async deleteUser(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    await this.usersService.deleteUser(id, currentUser);
  }
}
