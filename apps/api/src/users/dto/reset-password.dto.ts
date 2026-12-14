import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'q3Wq2mJ0m0yWc8mXQ1l0y3vVZ4n0aG1xk8J5vXr2b7E',
    description: 'Reset token received by email',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token: string;

  @ApiProperty({
    example: 'Str0ngP@ss',
    description: 'New password (min 8 characters)',
  })
  @IsString()
  @MinLength(8)
  password: string;
}
