import {
  Body,
  Controller,
  Get,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { SignUpDto } from './dto/signUp.dto';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

@Controller('user')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('new')
  signIn(@Body() signUpDto: SignUpDto) {
    const user = new User({
      username: signUpDto.username,
      email: signUpDto.email,
      password: signUpDto.password,
    });
    return this.usersService.createUser(user);
  }

  @Get('list')
  usuarios(
    @Query('take', ParseIntPipe) take: string,
    @Query('cursor') cursor: string,
  ) {
    return this.usersService.users(Number(take), cursor);
  }

  isNumeric(str: string): boolean {
    return str.trim() !== '' && !isNaN(Number(str));
  }
}
