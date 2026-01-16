import { Component } from '@angular/core';
import { IHeaderAngularComp } from 'ag-grid-angular';
import { IHeaderParams } from 'ag-grid-community';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sort-always-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="custom-header">
      <div class="header-left" (click)="onSortRequested()" title="Click to sort">
        <span class="header-text">{{ params.displayName }}</span>
        <i [ngClass]="sortIcon" class="sort-icon"></i>
      </div>
      <div *ngIf="isFilterEnabled()" class="header-right" (click)="onMenuClicked($event)" title="Filter">
        <i class="pi pi-filter filter-icon"></i>
      </div>
    </div>
  `,
  styles: [`
    /* Completely remove AG Grid default flex on label container */
    ::ng-deep .ag-header-cell-label {
      display: block !important;
      padding: 0 !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }

    .custom-header {
      display: flex !important;
      align-items: center !important;
      width: 100% !important;
      padding: 0 8px !important;
      box-sizing: border-box !important;
      user-select: none;
    }

    .header-left {
      display: flex !important;
      align-items: center !important;
      cursor: pointer !important;
      user-select: none !important;
      /* flex-grow 1 to take all space except filter icon */
      flex-grow: 1 !important;
      overflow: hidden;
    }

    .header-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sort-icon {
      margin-left: 6px !important;
      font-size: 0.8em !important;
      color: var(--topbar-item-text-color) !important;
      pointer-events: none !important;
      flex-shrink: 0 !important;
    }

    .header-right {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      cursor: pointer !important;
      width: 24px !important;
      min-width: 24px !important;
      margin-left: auto !important; /* force right edge */
      user-select: none !important;
      flex-shrink: 0 !important;
    }

    .filter-icon {
      font-size: 0.8em !important;
      color: var(--topbar-item-text-color) !important;
    }
  `]
})
export class SortAlwaysHeaderComponent implements IHeaderAngularComp {
  params!: IHeaderParams;
  sortIcon = 'pi pi-sort-alt';

  agInit(params: IHeaderParams): void {
    this.params = params;
    this.updateSortIcon();

    this.params.column.addEventListener('sortChanged', () => {
      this.updateSortIcon();
    });
  }

  refresh(params: IHeaderParams): boolean {
    this.params = params;
    this.updateSortIcon();
    return true;
  }

  updateSortIcon() {
    const sort = this.params.column.getSort();
    if (sort === 'asc') {
      this.sortIcon = 'pi pi-sort-amount-up';
    } else if (sort === 'desc') {
      this.sortIcon = 'pi pi-sort-amount-down';
    } else {
      this.sortIcon = 'pi pi-sort-alt';
    }
  }

  onSortRequested() {
    this.params.progressSort();
  }

  onMenuClicked(event: MouseEvent) {
    event.stopPropagation();
    this.params.showColumnMenu(event.currentTarget as HTMLElement);
  }

  isFilterEnabled(): boolean {
    return !!this.params.column.getColDef().filter;
  }
}
