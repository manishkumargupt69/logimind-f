import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TicketManagerService } from '../support-ticket-grid.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ticket-chat',
  imports: [CommonModule],
  templateUrl: './ticket-chat.component.html',
  styleUrl: './ticket-chat.component.scss'
})
export class TicketChatComponent {
  /** Shared ticket manager service instance passed from the parent */
  @Input({ required: true }) ticketManager!: TicketManagerService;
}
