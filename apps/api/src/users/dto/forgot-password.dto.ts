import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NormalizeEmail } from '../../utils/normalize-email';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'john@example.com',
    description: 'Email address of the account to recover',
  })
  @NormalizeEmail()
  @IsEmail()
  email: string;
}
