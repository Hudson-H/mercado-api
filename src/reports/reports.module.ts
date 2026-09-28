import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaReportsRepository } from './repositories/prisma-reports.repository';
import { REPORTS_REPOSITORY } from './repositories/reports.repository.token';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [PrismaModule],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    {
      provide: REPORTS_REPOSITORY,
      useClass: PrismaReportsRepository,
    },
  ],
  exports: [REPORTS_REPOSITORY],
})
export class ReportsModule {}
