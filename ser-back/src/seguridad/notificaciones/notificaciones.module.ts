import { Module } from '@nestjs/common';
import { NotificacionesResolver } from './notificaciones.resolver.js';
import { NotificacionesService } from './notificaciones.service.js';

@Module({
  providers: [NotificacionesResolver, NotificacionesService],
  exports: [NotificacionesService],
})
export class NotificacionesModule {}
