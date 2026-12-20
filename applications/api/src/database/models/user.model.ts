import { Table, Column, Model, DataType, PrimaryKey, Default, Unique } from 'sequelize-typescript';
import { ROLES, UserRole } from '../../constants';

@Table({ tableName: 'users', schema: 'system', underscored: true, timestamps: true })
export class User extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @Column({ type: DataType.STRING(120), allowNull: false })
  name: string;

  @Unique
  @Column({ type: DataType.STRING(255), allowNull: false })
  email: string;

  @Column({ field: 'password_hash', type: DataType.STRING(255), allowNull: false })
  passwordHash: string;

  @Default(ROLES.MEMBER)
  @Column({ type: DataType.STRING(20), allowNull: false })
  role: UserRole;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @Column({ field: 'refresh_token_hash', type: DataType.STRING(255), allowNull: true })
  refreshTokenHash: string | null;

  @Column({ field: 'last_login_at', type: DataType.DATE, allowNull: true })
  lastLoginAt: Date | null;
}
