import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { TicketManagerService } from '../support-ticket-grid.component';
import { ProcessService } from '@/pages/master/process/process.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ticket-chat',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ticket-chat.component.html',
  styleUrl: './ticket-chat.component.scss'
})
export class TicketChatComponent {
  /** Shared ticket manager service instance passed from the parent */
  @Input({ required: true }) ticketManager!: TicketManagerService;

  @Output() ticketUpdated = new EventEmitter<void>();

  private processService = inject(ProcessService);
  private utilityService = inject(UtilityService);

  chatMessageControl = new FormControl('', Validators.required);

  aria = {
    chatInputPlaceholder: 'Type a message...'
  };

  private currentUserId: string = '';

  constructor() {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    this.currentUserId = userData?.id || userData?.userId || '';
  }

  isMyMessage(msg: any): boolean {
    return msg.senderId === this.currentUserId;
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? parts[0][0] + parts[parts.length - 1][0]
      : parts[0][0];
  }

  sendChatMessage(): void {
    const msg = this.chatMessageControl.value?.trim();
    if (!msg) return;

    const ticket = this.ticketManager.selectedTicket();
    if (!ticket) return;

    const formData = new FormData();
    formData.append('data', JSON.stringify({
      remarks: msg
    }));

    this.processService.updateSupportTicket(ticket.id, formData).subscribe({
      next: () => {
        this.chatMessageControl.setValue('');

        // Direct immediate refetch of chat API data
        this.processService.getTicketChat(ticket.id).subscribe((res: any) => {
          const msgs = res?.data || [];
          this.ticketManager.chatMessagesMap.update(map => ({
            ...map,
            [ticket.id]: msgs
          }));
        });

        this.ticketUpdated.emit();
      },
      error: (err: any) => {
        this.utilityService.showWarn('Failed to send message.');
      }
    });
  }
}
