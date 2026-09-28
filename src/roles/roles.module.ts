import { forwardRef, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from '../users/users.module';
import { PrismaRolesRepository } from './repositories/prisma-roles.repository';
import { ROLES_REPOSITORY } from './repositories/roles.repository.token';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';

@Module({
  imports: [PrismaModule, forwardRef(() => UsersModule)],
  controllers: [RolesController],
  providers: [
    RolesService,
    {
      provide: ROLES_REPOSITORY,
      useClass: PrismaRolesRepository,
    },
  ],
  exports: [ROLES_REPOSITORY],
})
export class RolesModule {}
