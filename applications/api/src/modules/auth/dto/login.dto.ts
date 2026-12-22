import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@mail.com', format: 'email' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  password: string;
}
