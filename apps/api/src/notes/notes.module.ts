import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Athlete } from '../athletes/entities/athlete.entity';
import { Coach } from '../coachs/entities/coach.entity';
import { Relationship } from '../relationships/entities/relationship.entity';
import { CoachNote } from './entities/coach-note.entity';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CoachNote, Coach, Athlete, Relationship]),
  ],
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
