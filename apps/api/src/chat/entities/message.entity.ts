import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Relationship } from '../../relationships/entities/relationship.entity';
import { User } from '../../users/entities/user.entity';

/** A chat message exchanged inside an accepted coach / athlete relationship. */
@Entity()
@Index('IDX_message_relationship_sent_at', ['relationship', 'sentAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Relationship, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'relationship_id' })
  relationship: Relationship;

  @Index()
  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ type: 'timestamp', precision: 3 })
  sentAt: Date;

  @Column({ type: 'timestamp', precision: 3, nullable: true })
  readAt: Date | null;
}
