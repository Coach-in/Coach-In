import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Athlete } from '../../athletes/entities/athlete.entity';
import { Coach } from '../../coachs/entities/coach.entity';

/** A private note written by a coach about one of their athletes. */
@Entity()
@Index('IDX_coach_note_coach_athlete_created_at', [
  'coach',
  'athlete',
  'createdAt',
])
export class CoachNote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Coach, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'coach_id' })
  coach: Coach;

  @Index()
  @ManyToOne(() => Athlete, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'athlete_id' })
  athlete: Athlete;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ type: 'timestamp', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp', precision: 3 })
  updatedAt: Date;
}
