import {
  Column, CreateDateColumn, Entity, ManyToOne,
  PrimaryGeneratedColumn, type Relation,
} from 'typeorm';
import { MessageSender } from './enums.js';
import { Reclamation } from './reclamation.entity.js';

@Entity('message')
export class Message {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'enum', enum: MessageSender })
  from!: MessageSender;

  @Column({ length: 36 })
  senderId!: string; // le "sub" de celui qui écrit

  @Column({ type: 'text' })
  text!: string;

  @Column({ default: false })
  edited!: boolean; // true si l'auteur a modifié son message

  @CreateDateColumn()
  at!: Date;

  @ManyToOne(() => Reclamation, (r) => r.messages, { onDelete: 'CASCADE' })
  reclamation!: Relation<Reclamation>;
}