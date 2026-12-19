import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../utils/types/jwt.types';
import { NoteContentDto } from './dto/note-content.dto';
import { NotesService } from './notes.service';

const noteExample = {
  id: 'note-uuid-1234',
  athleteId: 'athlete-uuid-1234',
  content: 'Genou droit sensible sur les squats profonds, limiter la charge.',
  createdAt: '2026-12-19T10:00:00.000Z',
  updatedAt: '2026-12-19T10:00:00.000Z',
};

const athleteIdParam = {
  name: 'athleteId',
  description: 'Athlete profile id (not the user id)',
};
const noteIdParam = { name: 'noteId', description: 'Note id' };
const forbidden = {
  status: 403,
  description:
    'Not a coach, or no accepted relationship with this athlete (athletes and admins included)',
};

@ApiTags('Coach notes')
@ApiBearerAuth('access-token')
@Roles(UserRole.COACH)
@Controller('athletes/:athleteId/notes')
export class NotesController {
  private readonly logger = new Logger(NotesController.name);

  constructor(private readonly notesService: NotesService) {}

  @Get()
  @ApiOperation({
    summary: 'List your private notes on an athlete (coach only)',
    description:
      'Only the notes written by the requesting coach, newest first. Notes are never visible to the athlete or to other coaches.',
  })
  @ApiParam(athleteIdParam)
  @ApiResponse({ status: 200, schema: { example: [noteExample] } })
  @ApiResponse(forbidden)
  @ApiResponse({ status: 404, description: 'Athlete not found' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ) {
    this.logger.debug(`[GET /athletes/${athleteId}/notes] Received request`);
    return this.notesService.findAll(athleteId, user);
  }

  @Post()
  @ApiOperation({ summary: 'Add a note on an athlete (coach only)' })
  @ApiParam(athleteIdParam)
  @ApiResponse({ status: 201, schema: { example: noteExample } })
  @ApiResponse({ status: 400, description: 'Empty or too long content' })
  @ApiResponse(forbidden)
  @ApiResponse({ status: 404, description: 'Athlete not found' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Body() dto: NoteContentDto,
  ) {
    this.logger.debug(`[POST /athletes/${athleteId}/notes] Received request`);
    return this.notesService.create(athleteId, user, dto.content);
  }

  @Patch(':noteId')
  @ApiOperation({ summary: 'Edit one of your notes (coach only)' })
  @ApiParam(athleteIdParam)
  @ApiParam(noteIdParam)
  @ApiResponse({ status: 200, schema: { example: noteExample } })
  @ApiResponse({ status: 400, description: 'Empty or too long content' })
  @ApiResponse(forbidden)
  @ApiResponse({
    status: 404,
    description: 'Athlete not found, or not one of your notes on this athlete',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
    @Body() dto: NoteContentDto,
  ) {
    this.logger.debug(
      `[PATCH /athletes/${athleteId}/notes/${noteId}] Received request`,
    );
    return this.notesService.update(athleteId, noteId, user, dto.content);
  }

  @Delete(':noteId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete one of your notes (coach only)' })
  @ApiParam(athleteIdParam)
  @ApiParam(noteIdParam)
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse(forbidden)
  @ApiResponse({
    status: 404,
    description: 'Athlete not found, or not one of your notes on this athlete',
  })
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
  ): Promise<void> {
    this.logger.debug(
      `[DELETE /athletes/${athleteId}/notes/${noteId}] Received request`,
    );
    await this.notesService.remove(athleteId, noteId, user);
  }
}
