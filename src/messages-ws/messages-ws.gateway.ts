import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { MessagesWsService } from './messages-ws.service';
import { Server, Socket } from 'socket.io';
import { NewMessageDto } from './dtos/new-message.dto';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from 'src/auth/interfaces';

@WebSocketGateway( {
  cors: {
    origin: '*',
  },
})
export class MessagesWsGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer() wss: Server;
  constructor(
    private readonly messagesWsService: MessagesWsService,
    private readonly jwtService: JwtService
  ) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.headers.authorization as string;
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify(token);
      await this.messagesWsService.registerClient(client, payload.id);
    } catch (error) {
      client.disconnect();
      return;
    }

    //console.log({payload});


    

    this.wss.emit('clients-updated', this.messagesWsService.getConnectedClients());
    //console.log('Client connected: ', this.messagesWsService.getConnectedClients());
  }
  handleDisconnect(client: Socket) {
    this.messagesWsService.removeClient(client.id);
    this.wss.emit('clients-updated', this.messagesWsService.getConnectedClients());
    //console.log('Client connected: ', this.messagesWsService.getConnectedClients());
  }

  @SubscribeMessage('message-from-client')
  handleMessageFromClient(client: Socket, payload: NewMessageDto) {

    // Emite unicamente al cliente que lo emitió
    // client.emit('message-from-server', {
    //   fullName: 'Soy yo, el server',
    //   message: payload.message || 'no-message',
    // });


    // Emite a todos los clientes menos al que lo emitió
    // client.broadcast.emit('message-from-server', {
    //   fullName: 'Soy yo, el server',
    //   message: payload.message || 'no-message',
    // });

    // Emite a todos los clientes incluyendo al que lo emitió
    this.wss.emit('message-from-server', {
      fullName: this.messagesWsService.getUserFullName(client.id) || 'unknown',
      message: payload.message || 'no-message',
    });
    
  }
}
