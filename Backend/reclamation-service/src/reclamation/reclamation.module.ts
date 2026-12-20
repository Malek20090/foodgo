import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reclamation } from './entities/reclamation.entity.js';
import { Message } from './entities/message.entity.js';
import { ReclamationService } from './reclamation.service.js';
import { ReclamationController } from './reclamation.controller.js';
import { OrderClient } from '../order/order.client.js';
import { ReclamationEventPublisher } from '../messaging/reclamation-event.publisher.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reclamation, Message])],
  controllers: [ReclamationController],
  providers: [ReclamationService, OrderClient, ReclamationEventPublisher],
})
export class ReclamationModule {}
