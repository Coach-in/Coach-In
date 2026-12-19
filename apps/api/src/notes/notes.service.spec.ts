import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { AuthUser } from '../auth/auth.types';
import { Coach } from '../coachs/entities/coach.entity';
import {
  Relationship,
  RelationshipStatus,
} from '../relationships/entities/relationship.entity';
import { UserRole } from '../utils/types/jwt.types';
import { CoachNote } from './entities/coach-note.entity';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;

  const coach = { id: 'coach-1' } as Coach;
  const athlete = { id: 'athlete-1' } as Athlete;
  const coachAuth: AuthUser = {
    id: 'user-c',
    email: 'jane@example.com',
    role: UserRole.COACH,
  };

  const note = (id: string, content = `note ${id}`): CoachNote => ({
    id,
    coach,
    athlete,
    content,
    createdAt: new Date('2026-12-19T10:00:00.000Z'),
    updatedAt: new Date('2026-12-19T10:00:00.000Z'),
  });

  const noteRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((input: Partial<CoachNote>) => input),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const coachRepository = { findOne: jest.fn() };
  const athleteRepository = { findOne: jest.fn() };
  const relationshipRepository = { findOne: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    athleteRepository.findOne.mockResolvedValue(athlete);
    coachRepository.findOne.mockResolvedValue(coach);
    relationshipRepository.findOne.mockResolvedValue({ id: 'rel-1' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotesService,
        { provide: getRepositoryToken(CoachNote), useValue: noteRepository },
        { provide: getRepositoryToken(Coach), useValue: coachRepository },
        { provide: getRepositoryToken(Athlete), useValue: athleteRepository },
        {
          provide: getRepositoryToken(Relationship),
          useValue: relationshipRepository,
        },
      ],
    }).compile();

    service = module.get(NotesService);
  });

  describe('access rules', () => {
    const calls: [string, () => Promise<unknown>][] = [
      ['findAll', () => service.findAll('athlete-1', coachAuth)],
      ['create', () => service.create('athlete-1', coachAuth, 'x')],
      ['update', () => service.update('athlete-1', 'n-1', coachAuth, 'x')],
      ['remove', () => service.remove('athlete-1', 'n-1', coachAuth)],
    ];

    it.each(calls)('%s: 404 for an unknown athlete', async (_name, call) => {
      athleteRepository.findOne.mockResolvedValue(null);
      await expect(call()).rejects.toThrow(NotFoundException);
    });

    it.each(calls)(
      '%s: 403 when the requester has no coach profile',
      async (_name, call) => {
        coachRepository.findOne.mockResolvedValue(null);
        await expect(call()).rejects.toThrow(ForbiddenException);
      },
    );

    it.each(calls)(
      '%s: 403 without an accepted relationship',
      async (_name, call) => {
        relationshipRepository.findOne.mockResolvedValue(null);
        await expect(call()).rejects.toThrow(ForbiddenException);
        expect(noteRepository.save).not.toHaveBeenCalled();
        expect(noteRepository.remove).not.toHaveBeenCalled();
      },
    );

    it('looks for an accepted relationship between this coach and athlete', async () => {
      noteRepository.find.mockResolvedValue([]);
      await service.findAll('athlete-1', coachAuth);

      expect(coachRepository.findOne).toHaveBeenCalledWith({
        where: { user: { id: coachAuth.id } },
      });
      expect(relationshipRepository.findOne).toHaveBeenCalledWith({
        where: {
          coach: { id: 'coach-1' },
          athlete: { id: 'athlete-1' },
          status: RelationshipStatus.ACCEPTED,
        },
      });
    });
  });

  it("lists only the coach's own notes on the athlete, newest first", async () => {
    noteRepository.find.mockResolvedValue([note('n-2'), note('n-1')]);

    const result = await service.findAll('athlete-1', coachAuth);

    expect(noteRepository.find).toHaveBeenCalledWith({
      where: { coach: { id: 'coach-1' }, athlete: { id: 'athlete-1' } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    expect(result).toEqual([
      {
        id: 'n-2',
        athleteId: 'athlete-1',
        content: 'note n-2',
        createdAt: new Date('2026-12-19T10:00:00.000Z'),
        updatedAt: new Date('2026-12-19T10:00:00.000Z'),
      },
      expect.objectContaining({ id: 'n-1' }),
    ]);
  });

  it('creates a note for the coach and athlete', async () => {
    noteRepository.save.mockResolvedValue(note('n-1', 'hello'));

    const result = await service.create('athlete-1', coachAuth, 'hello');

    expect(noteRepository.create).toHaveBeenCalledWith({
      coach,
      athlete,
      content: 'hello',
    });
    expect(result).toEqual(
      expect.objectContaining({
        id: 'n-1',
        athleteId: 'athlete-1',
        content: 'hello',
      }),
    );
  });

  describe('update', () => {
    it('updates the content of an own note', async () => {
      noteRepository.findOne.mockResolvedValue(note('n-1'));
      noteRepository.save.mockImplementation((n: CoachNote) =>
        Promise.resolve(n),
      );

      const result = await service.update(
        'athlete-1',
        'n-1',
        coachAuth,
        'edited',
      );

      expect(noteRepository.findOne).toHaveBeenCalledWith({
        where: {
          id: 'n-1',
          coach: { id: 'coach-1' },
          athlete: { id: 'athlete-1' },
        },
      });
      expect(result.content).toBe('edited');
    });

    it("404 for a note that is not the coach's or not on this athlete", async () => {
      noteRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update('athlete-1', 'n-other', coachAuth, 'edited'),
      ).rejects.toThrow(NotFoundException);
      expect(noteRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes an own note', async () => {
      const existing = note('n-1');
      noteRepository.findOne.mockResolvedValue(existing);

      await service.remove('athlete-1', 'n-1', coachAuth);

      expect(noteRepository.remove).toHaveBeenCalledWith(existing);
    });

    it('404 for an unknown note', async () => {
      noteRepository.findOne.mockResolvedValue(null);

      await expect(
        service.remove('athlete-1', 'n-1', coachAuth),
      ).rejects.toThrow(NotFoundException);
      expect(noteRepository.remove).not.toHaveBeenCalled();
    });
  });
});
