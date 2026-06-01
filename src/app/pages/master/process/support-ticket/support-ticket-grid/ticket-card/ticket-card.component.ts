import { Component, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ticket-card',
  imports: [CommonModule, DatePipe],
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

  getStatusStyle(status: string): string {
    const map: Record<string, string> = {
      Draft:      'bg-slate-100 text-slate-600 border-slate-300',
      Assigned:   'bg-blue-50 text-blue-700 border-blue-200',
      InProgress: 'bg-amber-50 text-amber-700 border-amber-200',
      Testing:    'bg-purple-50 text-purple-700 border-purple-200',
      Resolved:   'bg-emerald-50 text-emerald-700 border-emerald-200',
      Closed:     'bg-red-50 text-red-600 border-red-200',
    };
    return map[status] || 'bg-slate-100 text-slate-500 border-slate-200';
  }

  getSeverityStyle(severity: string): string {
    const map: Record<string, string> = {
      Critical: 'bg-red-50 text-red-700 border-red-200',
      High:     'bg-orange-50 text-orange-700 border-orange-200',
      Medium:   'bg-yellow-50 text-yellow-700 border-yellow-200',
      Low:      'bg-slate-50 text-slate-600 border-slate-200',
    };
    return map[severity] || 'bg-slate-50 text-slate-500 border-slate-200';
  }
}

