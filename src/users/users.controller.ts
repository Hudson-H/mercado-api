import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { SignUpDto } from './dto/sign-up.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Auth('ADMIN', 'MANAGER', 'HR_MANAGER')
  @Post('new')
  @HttpCode(201)
  async createUser(@Body() signUpDto: SignUpDto) {
    const user = new User({
      username: signUpDto.username,
      email: signUpDto.email,
      password: signUpDto.password,
    });

    const createdUser = await this.usersService.createUser(user);

    return {
      id: createdUser.id,
      username: createdUser.username,
      email: createdUser.email,
    };
  }

  @Auth('ADMIN', 'MANAGER')
  @Get('list')
  async listUsers(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('cursor') cursor?: string,
  ) {
    return await this.usersService.listUsers(take, cursor);
  }
}
