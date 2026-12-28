import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ReclamationService } from './reclamation.service.js';
import { CreateReclamationDto } from './dto/create-reclamation.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { ReclamationStatus } from './entities/enums.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import { Roles } from '../common/roles.decorator.js';
import { RolesGuard } from '../common/roles.guard.js';
import { JwtAuthGuard } from '../common/jwt-auth.guard.js';
import { Public } from '../common/public.decorator.js';
import type { AuthenticatedUser } from '../common/authenticated-user.js';

// Préfixe global /api/reclamations (main.ts) : les chemins ci-dessous viennent après.
// Sécurité : JWT Keycloak obligatoire (401), puis contrôle des rôles (403).
@ApiTags('Réclamations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ReclamationController {
  constructor(private readonly service: ReclamationService) {}

  // L'ordre compte : "ping" et "me" doivent être déclarés avant ":id".

  @Get('ping')
  @Public()
  @ApiOperation({ summary: 'Test : renvoie "pong" (sans token)' })
  ping(): string {
    return 'pong';
  }

  @Get('me')
  @Roles('CLIENT')
  @ApiOperation({ summary: 'CLIENT : mes réclamations' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.service.findMine(user);
  }

  @Post()
  @Roles('CLIENT')
  @ApiOperation({ summary: 'CLIENT : créer une réclamation sur une commande' })
  create(@Body() dto: CreateReclamationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'ADMIN : toutes les réclamations' })
  @ApiQuery({ name: 'status', enum: ReclamationStatus, required: false })
  findAll(@Query('status', new ParseEnumPipe(ReclamationStatus, { optional: true })) status?: ReclamationStatus) {
    return this.service.findAll(status);
  }

  @Get(':id')
  @Roles('CLIENT', 'ADMIN')
  @ApiOperation({ summary: 'Détail d’une réclamation (propriétaire ou ADMIN)' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'ADMIN : changer le statut (OUVERTE → EN_COURS → RESOLUE / REJETEE)' })
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStatusDto) {
    return this.service.updateStatus(id, dto.status);
  }

  @Post(':id/messages')
  @Roles('CLIENT', 'ADMIN')
  @ApiOperation({ summary: 'Envoyer un message dans le chat (propriétaire ou ADMIN)' })
  addMessage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.addMessage(id, dto.text, user);
  }

  @Patch(':id/messages/:messageId')
  @Roles('CLIENT', 'ADMIN')
  @ApiOperation({ summary: 'Modifier son propre message (chat ouvert)' })
  updateMessage(
    @Param('id', ParseIntPipe) id: number,
    @Param('messageId', ParseIntPipe) messageId: number,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateMessage(id, messageId, dto.text, user);
  }

  @Delete(':id/messages/:messageId')
  @HttpCode(204)
  @Roles('CLIENT', 'ADMIN')
  @ApiOperation({ summary: 'Supprimer son propre message (chat ouvert)' })
  deleteMessage(
    @Param('id', ParseIntPipe) id: number,
    @Param('messageId', ParseIntPipe) messageId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.deleteMessage(id, messageId, user);
  }
}
