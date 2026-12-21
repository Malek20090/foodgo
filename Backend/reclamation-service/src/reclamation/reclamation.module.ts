import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reclamation } from './entities/reclamation.entity.js';
import { Message } from './entities/message.entity.js';
import { ReclamationService } from './reclamation.service.js';
import { ReclamationController } from './reclamation.controller.js';
import { OrderClient } from '../order/order.client.js';
import { ReclamationEventPublisher } from '../messaging/reclamation-event.publisher.js';
import { ChatGateway } from '../chat/chat.gateway.js';
import { ChatNotifier } from '../chat/chat.notifier.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reclamation, Message])],
  controllers: [ReclamationController],
  providers: [ReclamationService, OrderClient, ReclamationEventPublisher, ChatNotifier, ChatGateway],
})
export class ReclamationModule {}
