import {
  Column, CreateDateColumn, Entity, OneToMany,
  PrimaryGeneratedColumn, UpdateDateColumn, type Relation,
} from 'typeorm';
import { ReclamationStatus } from './enums.js';
import { Message } from './message.entity.js';

@Entity('reclamation')
export class Reclamation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  orderId!: number;

  @Column({ length: 36 })
  clientId!: string; // le "sub" du token Keycloak

  @Column({ length: 100 })
  type!: string; // ex. "Plat manquant", "Retard de livraison"

  @Column({ type: 'enum', enum: ReclamationStatus, default: ReclamationStatus.OUVERTE })
  status!: ReclamationStatus;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => Message, (m) => m.reclamation, { cascade: true })
  messages!: Relation<Message[]>;
}