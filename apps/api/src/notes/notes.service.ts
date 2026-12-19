import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import type { AuthUser } from '../auth/auth.types';
import { Coach } from '../coachs/entities/coach.entity';
import {
  Relationship,
  RelationshipStatus,
} from '../relationships/entities/relationship.entity';
import { CoachNote } from './entities/coach-note.entity';

export interface CoachNoteView {
  id: string;
  athleteId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

interface NoteScope {
  coach: Coach;
  athlete: Athlete;
}

@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(
    @InjectRepository(CoachNote)
    private readonly noteRepository: Repository<CoachNote>,
    @InjectRepository(Coach)
    private readonly coachRepository: Repository<Coach>,
    @InjectRepository(Athlete)
    private readonly athleteRepository: Repository<Athlete>,
    @InjectRepository(Relationship)
    private readonly relationshipRepository: Repository<Relationship>,
  ) {}

  /**
   * The requester must be a coach with an accepted relationship with the
   * athlete. Unknown athlete → 404; no coach profile or no accepted
   * relationship → 403.
   */
  private async scope(
    athleteId: string,
    requester: AuthUser,
  ): Promise<NoteScope> {
    const athlete = await this.athleteRepository.findOne({
      where: { id: athleteId },
    });
    if (!athlete)
      throw new NotFoundException(`Athlete #${athleteId} not found`);

    const coach = await this.coachRepository.findOne({
      where: { user: { id: requester.id } },
    });
    if (!coach) {
      throw new ForbiddenException('Only coaches can manage athlete notes');
    }

    const relationship = await this.relationshipRepository.findOne({
      where: {
        coach: { id: coach.id },
        athlete: { id: athlete.id },
        status: RelationshipStatus.ACCEPTED,
      },
    });
    if (!relationship) {
      throw new ForbiddenException(
        'You can only keep notes on athletes you coach',
      );
    }
    return { coach, athlete };
  }

  /** The note must belong to this coach and this athlete, otherwise 404. */
  private async findOwnNote(
    noteId: string,
    { coach, athlete }: NoteScope,
  ): Promise<CoachNote> {
    const note = await this.noteRepository.findOne({
      where: {
        id: noteId,
        coach: { id: coach.id },
        athlete: { id: athlete.id },
      },
    });
    if (!note) throw new NotFoundException(`Note #${noteId} not found`);
    return note;
  }

  /** The requester's own notes on the athlete, newest first. */
  async findAll(
    athleteId: string,
    requester: AuthUser,
  ): Promise<CoachNoteView[]> {
    const { coach, athlete } = await this.scope(athleteId, requester);
    const notes = await this.noteRepository.find({
      where: { coach: { id: coach.id }, athlete: { id: athlete.id } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return notes.map((note) => toView(note, athlete.id));
  }

  async create(
    athleteId: string,
    requester: AuthUser,
    content: string,
  ): Promise<CoachNoteView> {
    const scope = await this.scope(athleteId, requester);
    const note = await this.noteRepository.save(
      this.noteRepository.create({ ...scope, content }),
    );
    this.logger.log(
      `[create] Note id=${note.id} by coach id=${scope.coach.id} on athlete id=${scope.athlete.id}`,
    );
    return toView(note, scope.athlete.id);
  }

  async update(
    athleteId: string,
    noteId: string,
    requester: AuthUser,
    content: string,
  ): Promise<CoachNoteView> {
    const scope = await this.scope(athleteId, requester);
    const note = await this.findOwnNote(noteId, scope);
    note.content = content;
    const saved = await this.noteRepository.save(note);
    return toView(saved, scope.athlete.id);
  }

  async remove(
    athleteId: string,
    noteId: string,
    requester: AuthUser,
  ): Promise<void> {
    const scope = await this.scope(athleteId, requester);
    const note = await this.findOwnNote(noteId, scope);
    await this.noteRepository.remove(note);
    this.logger.log(`[remove] Note id=${noteId} deleted`);
  }
}

function toView(note: CoachNote, athleteId: string): CoachNoteView {
  return {
    id: note.id,
    athleteId,
    content: note.content,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
}
