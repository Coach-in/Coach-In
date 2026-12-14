import { CreateUserWithProfileDto } from './dto/create-user-with-profile.dto';
import { CreateAthleteDto } from '../athletes/dto/create-athlete.dto';
import { CreateCoachDto } from '../coachs/dto/create-coach.dto';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiExtraModels,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { LoginUserDto } from './dto/login-user.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.types';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../utils/types/jwt.types';
import { Public } from '../auth/public.decorator';
import { PaginationQueryDto } from '../utils/pagination';
import { LoginThrottleGuard } from '../auth/login-throttle.guard';
import { PasswordResetThrottleGuard } from '../auth/password-reset-throttle.guard';

@ApiTags('Users')
@ApiExtraModels(CreateUserWithProfileDto, CreateAthleteDto, CreateCoachDto)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('auth/signup')
  @ApiOperation({ summary: 'Register a new user (athlete or coach)' })
  @ApiBody({
    description:
      'User registration payload. Use role="athlete" or role="coach" and fill the matching profile field.',
    schema: {
      oneOf: [
        {
          title: 'Athlete signup',
          properties: {
            email: { type: 'string', format: 'email' },
            username: { type: 'string' },
            password: { type: 'string', minLength: 8 },
            role: { type: 'string', enum: ['athlete'] },
            athleteProfile: {
              type: 'object',
              properties: {
                age: { type: 'number', minimum: 0 },
                goals: { type: 'string' },
                tagNames: { type: 'array', items: { type: 'string' } },
              },
              required: ['age'],
            },
          },
          required: ['email', 'username', 'password', 'role', 'athleteProfile'],
        },
        {
          title: 'Coach signup',
          properties: {
            email: { type: 'string', format: 'email' },
            username: { type: 'string' },
            password: { type: 'string', minLength: 8 },
            role: { type: 'string', enum: ['coach'] },
            coachProfile: {
              type: 'object',
              properties: {
                specialty: { type: 'string' },
                bio: { type: 'string' },
                tagNames: { type: 'array', items: { type: 'string' } },
              },
              required: ['specialty'],
            },
          },
          required: ['email', 'username', 'password', 'role', 'coachProfile'],
        },
        {
          title: 'Admin signup',
          properties: {
            email: { type: 'string', format: 'email' },
            username: { type: 'string' },
            password: { type: 'string', minLength: 8 },
            role: { type: 'string', enum: ['admin'] },
          },
          required: ['email', 'username', 'password', 'role'],
        },
      ],
    },
    examples: {
      athlete: {
        summary: 'Athlete signup',
        value: {
          email: 'athlete@example.com',
          username: 'john_athlete',
          password: 'password123',
          role: 'athlete',
          athleteProfile: {
            age: 22,
            goals: 'Improve endurance',
            tagNames: ['Football', 'Casual'],
          },
        },
      },
      coach: {
        summary: 'Coach signup',
        value: {
          email: 'coach@example.com',
          username: 'jane_coach',
          password: 'password123',
          role: 'coach',
          coachProfile: {
            specialty: 'Strength & Conditioning',
            bio: '10 years of experience in professional sports',
            tagNames: ['Football', 'Advanced'],
          },
        },
      },
      admin: {
        summary: 'Admin signup',
        value: {
          email: 'admin@example.com',
          username: 'admin_user',
          password: 'password123',
          role: 'admin',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description:
      'Returns the created user object, the role profile (athlete or coach) with their tags, and a JWT access token.',
    content: {
      'application/json': {
        examples: {
          athlete: {
            summary: 'Athlete created',
            value: {
              user: {
                id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
                email: 'athlete@example.com',
                username: 'john_athlete',
                role: 'athlete',
              },
              athlete: {
                id: 'b1c2d3e4-1234-5678-abcd-ef0123456789',
                age: 22,
                goals: 'Improve endurance',
                tags: [
                  {
                    id: 'tag-uuid-1',
                    name: 'Football',
                    category: { id: 'cat-uuid-1', name: 'Sport' },
                  },
                  {
                    id: 'tag-uuid-2',
                    name: 'Casual',
                    category: { id: 'cat-uuid-2', name: 'Experience level' },
                  },
                ],
              },
              token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature',
            },
          },
          coach: {
            summary: 'Coach created',
            value: {
              user: {
                id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
                email: 'coach@example.com',
                username: 'jane_coach',
                role: 'coach',
              },
              coach: {
                id: 'c1d2e3f4-1234-5678-abcd-ef0123456789',
                specialty: 'Strength & Conditioning',
                bio: '10 years of experience in professional sports',
                tags: [
                  {
                    id: 'tag-uuid-1',
                    name: 'Football',
                    category: { id: 'cat-uuid-1', name: 'Sport' },
                  },
                  {
                    id: 'tag-uuid-3',
                    name: 'Advanced',
                    category: { id: 'cat-uuid-2', name: 'Experience level' },
                  },
                ],
              },
              token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature',
            },
          },
          admin: {
            summary: 'Admin created',
            value: {
              user: {
                id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
                email: 'admin@example.com',
                username: 'admin_user',
                role: 'admin',
              },
              admin: {
                id: 'd1e2f3a4-1234-5678-abcd-ef0123456789',
              },
              token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature',
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input',
    schema: {
      example: {
        statusCode: 400,
        message: ['email must be an email'],
        error: 'Bad Request',
      },
    },
  })
  @Public()
  async create(
    @Body() createUserWithProfileDto: CreateUserWithProfileDto,
    @CurrentUser() requester?: AuthUser,
  ) {
    return await this.usersService.create(createUserWithProfileDto, requester);
  }

  @Post('auth/login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login and get a JWT token' })
  @ApiBody({
    type: LoginUserDto,
    examples: {
      athlete: {
        summary: 'Login as athlete',
        value: { email: 'athlete@example.com', password: 'password123' },
      },
      coach: {
        summary: 'Login as coach',
        value: { email: 'coach@example.com', password: 'password123' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description:
      'Returns the authenticated user object and a JWT access token.',
    content: {
      'application/json': {
        example: {
          user: {
            id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
            email: 'athlete@example.com',
            username: 'john_athlete',
            role: 'athlete',
          },
          token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password',
    schema: {
      example: {
        statusCode: 401,
        message: 'Invalid password',
        error: 'Unauthorized',
      },
    },
  })
  @Public()
  @UseGuards(LoginThrottleGuard)
  async login(@Body() loginUserDto: LoginUserDto) {
    return await this.usersService.login(loginUserDto);
  }

  @Post('auth/forgot-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send a password reset link by email' })
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      default: {
        summary: 'Request a reset link',
        value: { email: 'athlete@example.com' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description:
      'Always returns the same message, whether or not an account exists for this email.',
    schema: {
      example: {
        message:
          'If an account exists for this email, a reset link has been sent',
      },
    },
  })
  @ApiResponse({
    status: 429,
    description: 'Too many password reset requests',
    schema: {
      example: {
        statusCode: 429,
        message: 'Too many password reset requests, try again later',
      },
    },
  })
  @Public()
  @UseGuards(PasswordResetThrottleGuard)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    await this.usersService.requestPasswordReset(forgotPasswordDto.email);
    return {
      message:
        'If an account exists for this email, a reset link has been sent',
    };
  }

  @Post('auth/reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Set a new password using a reset token' })
  @ApiBody({
    type: ResetPasswordDto,
    examples: {
      default: {
        summary: 'Reset the password',
        value: {
          token: 'q3Wq2mJ0m0yWc8mXQ1l0y3vVZ4n0aG1xk8J5vXr2b7E',
          password: 'N3wStr0ngP@ss',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Password updated, the user must log in again',
    schema: { example: { message: 'Password reset successfully' } },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired reset token',
    schema: {
      example: {
        statusCode: 400,
        message: 'Invalid or expired reset token',
        error: 'Bad Request',
      },
    },
  })
  @Public()
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return await this.usersService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.password,
    );
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  @ApiResponse({
    status: 200,
    description: 'Returns the authenticated user',
    schema: {
      example: {
        id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
        email: 'athlete@example.com',
        username: 'john_athlete',
        role: 'athlete',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Token missing or invalid',
    schema: {
      example: {
        statusCode: 401,
        message: 'Token is missing or invalid',
        error: 'Unauthorized',
      },
    },
  })
  async findMe(@CurrentUser() user: AuthUser) {
    return await this.usersService.findOneId(user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({
    status: 200,
    description: 'Returns a list of all users',
    schema: {
      example: [
        {
          id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
          email: 'john@example.com',
          username: 'john_doe',
        },
        {
          id: 'b4e3d2c1-8765-4321-dcba-fe9876543210',
          email: 'jane@example.com',
          username: 'jane_doe',
        },
      ],
    },
  })
  @Roles(UserRole.ADMIN)
  async findAll(@Query() page: PaginationQueryDto) {
    return await this.usersService.findAll(page);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiParam({
    name: 'id',
    example: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
    description: 'UUID of the user',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the user',
    schema: {
      example: {
        id: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
        email: 'john@example.com',
        username: 'john_doe',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
    schema: {
      example: {
        statusCode: 404,
        message: 'User not found',
        error: 'Not Found',
      },
    },
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() requester: AuthUser,
  ) {
    return await this.usersService.findOneAs(id, requester);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a user by ID' })
  @ApiParam({
    name: 'id',
    example: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
    description: 'UUID of the user',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({
    status: 200,
    description: 'User successfully updated',
    schema: {
      example: {
        message:
          'User a3f2c1d4-1234-5678-abcd-ef0123456789 updated successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
    schema: {
      example: {
        statusCode: 404,
        message: 'User not found',
        error: 'Not Found',
      },
    },
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() requester: AuthUser,
  ) {
    return await this.usersService.update(id, updateUserDto, requester);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a user by ID' })
  @ApiParam({
    name: 'id',
    example: 'a3f2c1d4-1234-5678-abcd-ef0123456789',
    description: 'UUID of the user',
  })
  @ApiResponse({
    status: 200,
    description: 'User successfully deleted',
    schema: {
      example: {
        message:
          'User a3f2c1d4-1234-5678-abcd-ef0123456789 deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
    schema: {
      example: {
        statusCode: 404,
        message: 'User not found',
        error: 'Not Found',
      },
    },
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() requester: AuthUser,
  ) {
    return await this.usersService.remove(id, requester);
  }
}
