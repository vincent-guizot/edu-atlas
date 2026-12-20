import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ActivityLog } from '../database/models/activity-log.model';
import { AuthModule } from '../modules/auth/auth.module';
import { ObservabilityController } from './observability.controller';

@Module({
  imports: [SequelizeModule.forFeature([ActivityLog]), AuthModule],
  controllers: [ObservabilityController],
})
export class ObservabilityModule {}
