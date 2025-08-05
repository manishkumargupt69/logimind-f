// src/app/shared/pagination/pagination.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  template: `
    <div class="pagination-container" *ngIf="totalPages > 1">
      <button pButton label="Prev" (click)="changePage(currentPage - 1)" [disabled]="currentPage === 1" class="p-button-sm"></button>
      <button
        *ngFor="let p of pages"
        pButton
        [label]="p.toString()"
        (click)="changePage(p)"
        [class.p-button-info]="p === currentPage"
        [class.p-button-secondary]="p !== currentPage"
        class="p-button-sm"
      ></button>
      <button pButton label="Next" (click)="changePage(currentPage + 1)" [disabled]="currentPage === totalPages" class="p-button-sm"></button>
    </div>
  `,
  styles: [`
    .pagination-container {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 4px;
      margin-top: 12px;
    }
  `]
})
export class PaginationComponent {
  @Input() totalItems = 0;
  @Input() currentPage = 1;
  @Input() itemsPerPage = 10;

  @Output() pageChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }

  get pages(): number[] {
    const total = this.totalPages;
    const current = this.currentPage;
  
    const visiblePages = 5;
    const half = Math.floor(visiblePages / 2);
  
    let start = current - half;
    let end = current + half;
  
    if (start < 1) {
      start = 1;
      end = Math.min(visiblePages, total);
    }
  
    if (end > total) {
      end = total;
      start = Math.max(1, total - visiblePages + 1);
    }
  
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }
  

  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.pageChange.emit(page);
    }
  }
}
