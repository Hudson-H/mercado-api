import {
  Body,
  Controller,
  Get,
  HttpCode,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SignUpDto } from './dto/signUp.dto';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('user')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('new')
  @HttpCode(201)
  async signIn(@Body() signUpDto: SignUpDto) {
    const user = new User({
      username: signUpDto.username,
      email: signUpDto.email,
      password: signUpDto.password,
    });
    await this.usersService.createUser(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('list')
  async usuarios(
    @Query('take', ParseIntPipe) take: string,
    @Query('cursor') cursor: string,
  ) {
    return await this.usersService.users(Number(take), cursor);
  }

  isNumeric(str: string): boolean {
    return str.trim() !== '' && !isNaN(Number(str));
  }
}
