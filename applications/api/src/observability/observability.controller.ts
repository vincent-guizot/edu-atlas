import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { APP_META, ROLES } from '../constants';
import { buildPaginationMeta } from '../common/contract/response';
import { ActivityLog } from '../database/models/activity-log.model';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';
import { Roles } from '../modules/auth/decorators/roles.decorator';

@ApiTags('Observability')
@Controller()
export class ObservabilityController {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(ActivityLog) private readonly activityLogModel: typeof ActivityLog,
  ) {}

  @Get('version')
  @ApiOperation({ summary: 'Get API service version and runtime metadata' })
  getVersion() {
    return {
      message: 'Service version retrieved successfully',
      data: {
        service: APP_META.NAME,
        version: APP_META.VERSION,
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        timestamp: new Date().toISOString(),
      },
      meta: null,
    };
  }

  @Get('public')
  @ApiOperation({ summary: 'Get public platform summary and capabilities' })
  getPublicInfo() {
    return {
      message: 'Public platform metadata retrieved successfully',
      data: {
        name: 'EduAtlas',
        tagline: 'Explore Education Through Data.',
        version: APP_META.VERSION,
        authMode: 'public-analytics-with-admin-observability',
        docsUrl: '/api/docs',
        endpoints: {
          health: '/api/v1/health',
          version: '/api/v1/version',
          overview: '/api/v1/education/overview',
          schools: '/api/v1/education/schools',
          universities: '/api/v1/education/universities',
          calendar: '/api/v1/education/calendar',
          reports: '/api/v1/education/reports',
        },
      },
      meta: null,
    };
  }

  @Get('monitoring')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get system monitoring metrics (ADMIN only)' })
  async getMonitoring() {
    let dbStatus = 'up';
    let counts = {
      users: 0,
      regions: 0,
      schools: 0,
      universities: 0,
      activityLogs: 0,
    };

    try {
      await this.sequelize.authenticate();
      const [row] = await this.sequelize.query<{
        users: number;
        regions: number;
        schools: number;
        universities: number;
        activity_logs: number;
      }>(
        `SELECT
          (SELECT count(*)::int FROM system.users) AS users,
          (SELECT count(*)::int FROM directory.regions) AS regions,
          (SELECT count(*)::int FROM directory.schools) AS schools,
          (SELECT count(*)::int FROM directory.universities) AS universities,
          (SELECT count(*)::int FROM system.activity_logs) AS activity_logs`,
        { type: QueryTypes.SELECT },
      );
      if (row) {
        counts = {
          users: row.users,
          regions: row.regions,
          schools: row.schools,
          universities: row.universities,
          activityLogs: row.activity_logs,
        };
      }
    } catch {
      dbStatus = 'down';
    }

    const mem = process.memoryUsage();
    return {
      message: 'Monitoring metrics retrieved successfully',
      data: {
        status: dbStatus === 'up' ? 'healthy' : 'degraded',
        uptimeSeconds: Math.round(process.uptime()),
        database: {
          status: dbStatus,
          counts,
        },
        memory: {
          rssMb: Math.round(mem.rss / 1024 / 1024),
          heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
        },
        timestamp: new Date().toISOString(),
      },
      meta: null,
    };
  }

  @Get('activities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get paginated system activity audit logs (ADMIN only)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  async getActivities(@Query('page') page = '1', @Query('limit') limit = '20') {
    const safePage = Math.max(1, parseInt(String(page), 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { rows, count } = await this.activityLogModel.findAndCountAll({
      order: [['created_at', 'DESC']],
      limit: safeLimit,
      offset,
    });

    return {
      message: 'Activity logs retrieved successfully',
      data: rows.map((row) => row.toJSON()),
      meta: {
        pagination: buildPaginationMeta(safePage, safeLimit, count),
      },
    };
  }
}
