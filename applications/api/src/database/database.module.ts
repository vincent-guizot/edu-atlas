import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule } from '@nestjs/config';
import { Snapshot } from './models/snapshot.model';
import { Region } from './models/region.model';
import { School } from './models/school.model';
import { University } from './models/university.model';
import { AcademicProgram } from './models/academic-program.model';
import { EducationIndicator } from './models/education-indicator.model';
import { AcademicEvent } from './models/academic-event.model';
import { User } from './models/user.model';
import { ActivityLog } from './models/activity-log.model';
import { SeedService } from './seed.service';
import { CARD_MODELS } from './models/card-models';
import { getSequelizeOptions } from './scripts/db-config';

const ALL_MODELS = [
  ...CARD_MODELS,
  Snapshot,
  Region,
  School,
  University,
  AcademicProgram,
  EducationIndicator,
  AcademicEvent,
  User,
  ActivityLog,
];

@Module({
  imports: [
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => ({
        ...getSequelizeOptions(),
        models: ALL_MODELS,
        autoLoadModels: true,
        synchronize: false,
        logging: false,
      }),
    }),
    SequelizeModule.forFeature(ALL_MODELS),
  ],
  providers: [SeedService],
  exports: [SequelizeModule, SeedService],
})
export class DatabaseModule {}
