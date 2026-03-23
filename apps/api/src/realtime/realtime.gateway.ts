import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  orgIds?: string[];
}

@WebSocketGateway({
  cors: {
    origin: process.env.APP_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        (client.handshake.headers?.authorization as string | undefined)?.replace('Bearer ', '');

      if (!token) {
        throw new WsException('No authentication token');
      }

      const payload = this.jwtService.verify<{ sub: string; email: string }>(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      client.userId = payload.sub;
      this.logger.log(`Client connected: ${client.id} (user: ${payload.sub})`);
    } catch {
      this.logger.warn(`Unauthorized connection attempt: ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:org')
  handleJoinOrg(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() orgId: string,
  ) {
    if (!client.userId) {
      throw new WsException('Not authenticated');
    }
    client.join(`org:${orgId}`);
    this.logger.log(`User ${client.userId} joined room org:${orgId}`);
    return { event: 'joined', room: `org:${orgId}` };
  }

  @SubscribeMessage('leave:org')
  handleLeaveOrg(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() orgId: string,
  ) {
    client.leave(`org:${orgId}`);
    return { event: 'left', room: `org:${orgId}` };
  }

  /**
   * Emit a new notification to a specific user.
   */
  emitNotification(userId: string, notification: unknown) {
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }

  /**
   * Emit a task update to all members of an org.
   */
  emitTaskUpdated(orgId: string, task: unknown) {
    this.server.to(`org:${orgId}`).emit('task:updated', task);
  }

  /**
   * Emit a project update to all members of an org.
   */
  emitProjectUpdated(orgId: string, project: unknown) {
    this.server.to(`org:${orgId}`).emit('project:updated', project);
  }
}
