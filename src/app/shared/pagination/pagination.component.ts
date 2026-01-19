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
  <button
    pButton
    label="Prev"
    (click)="changePage(currentPage - 1)"
    [disabled]="currentPage === 1"
    class="p-button-sm pagination-nav-btn"
  ></button>

  <ng-container *ngFor="let p of pages">
    <!-- Numbered Page Button -->
 <button
  *ngIf="p !== '...'; else ellipsisTemplate"
  pButton
  [label]="p.toString()"
  (click)="pageClicked(p)"
  [class.p-button-info]="p === currentPage"
  [class.p-button-secondary]="p !== currentPage"
  class="p-button-sm"
></button>



    <!-- Ellipsis Placeholder -->
    <ng-template #ellipsisTemplate>
      <button
        pButton
        label="..."
        disabled
        class="p-button-sm p-button-text"
      ></button>
    </ng-template>
  </ng-container>

  <button
    pButton
    label="Next"
    (click)="changePage(currentPage + 1)"
    [disabled]="currentPage === totalPages"
    class="p-button-sm pagination-nav-btn"
  ></button>
</div>

  `,
  styles: [`
    .pagination-container {
      display: flex;
      justify-content: center;
      align-items: center;
      // gap: 4px;
      // margin-top: 12px;
    padding: 5px 12px;
    font-size: 14px;
    cursor: pointer;
    border: none;
    border-radius: 4px;
    display: flex;
    align-items: center;
    gap: 6px;

  button.p-button-text[disabled] {
  opacity: 0.7;
  cursor: default;
  pointer-events: none;
    color: var(--topbar-menu-button-text-color);
    background: var(--topbar-menu-button-bg);
    border: 1px solid var(--topbar-menu-button-bg);
}

    }
    .pagination-nav-btn {
      color: var(--topbar-menu-button-text-color);
      background: var(--topbar-menu-button-bg);
      border: 1px solid var(--topbar-menu-button-bg);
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

get pages(): (number | string)[] {
  const total = this.totalPages;
  const current = this.currentPage;
  const delta = 1;
  const range: (number | string)[] = [];
  const rangeWithDots: (number | string)[] = [];

  let l: number | null = null;

  for (let i = 1; i <= total; i++) {
    if (
      i === 1 ||
      i === total ||
      (i >= current - delta && i <= current + delta)
    ) {
      range.push(i);
    }
  }

  for (let i of range) {
    if (l !== null) {
      if ((i as number) - l === 2) {
        rangeWithDots.push(l + 1);
      } else if ((i as number) - l > 2) {
        rangeWithDots.push('...');
      }
    }
    rangeWithDots.push(i);
    l = i as number;
  }

  return rangeWithDots;
}


pageClicked(p: string | number) {
  if (typeof p === 'number') {
    this.changePage(p);
  }
}
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.pageChange.emit(page);
    }
  }
}
