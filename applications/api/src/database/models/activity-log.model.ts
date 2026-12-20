import { Table, Column, Model, DataType, PrimaryKey, Default } from 'sequelize-typescript';

@Table({ tableName: 'activity_logs', schema: 'system', underscored: true, updatedAt: false, createdAt: 'created_at' })
export class ActivityLog extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @Column({ field: 'actor_id', type: DataType.UUID, allowNull: true })
  actorId: string | null;

  @Column({ field: 'actor_email', type: DataType.STRING(255), allowNull: true })
  actorEmail: string | null;

  @Column({ type: DataType.STRING(100), allowNull: false })
  action: string;

  @Column({ type: DataType.STRING(120), allowNull: true })
  resource: string | null;

  @Column({ type: DataType.STRING(16), allowNull: true })
  method: string | null;

  @Column({ type: DataType.STRING(255), allowNull: true })
  path: string | null;

  @Column({ field: 'status_code', type: DataType.INTEGER, allowNull: true })
  statusCode: number | null;

  @Column({ field: 'request_id', type: DataType.STRING(120), allowNull: true })
  requestId: string | null;

  @Column({ type: DataType.JSONB, allowNull: true })
  metadata: Record<string, unknown> | null;
}
