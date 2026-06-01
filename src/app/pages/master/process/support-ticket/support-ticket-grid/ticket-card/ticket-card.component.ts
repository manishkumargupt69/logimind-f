import { Component, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ticket-card',
  imports: [CommonModule],
  templateUrl: './ticket-card.component.html',
  styleUrl: './ticket-card.component.scss'
})
export class TicketCardComponent {

  ticket = input.required<any>();
  isSelected = input<boolean>(false);
  cardClick = output<string>();

  onCardClick() {
    this.cardClick.emit(this.ticket().id);
  }

  getTypeStyle(type: string) {
    const map: Record<string, { bg: string, text: string, border: string }> = {
      BUG: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
      ENHANCEMENT: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
      DATA_REQUEST: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' }
    };
    return map[type] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };
  }

  getPriorityColor(priority: string) {
    const map: Record<string, string> = {
      High: 'text-amber-600',
      Medium: 'text-indigo-600',
      Low: 'text-slate-500'
    };
    return map[priority] || 'text-slate-500';
  }
}

