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
        <span>{{ params.displayName }}</span>
        <i [ngClass]="sortIcon" class="sort-icon"></i>
      </div>
      <div class="header-right" *ngIf="isFilterEnabled()" (click)="onMenuClicked($event)" title="Filter">
        <i class="pi pi-filter filter-icon"></i>
      </div>
    </div>
  `,
  styles: [`
    .custom-header {
      display: flex !important;
      width: 100% !important;
      align-items: center !important;
      justify-content: space-between !important;
      padding: 0 5px;
      box-sizing: border-box;
    }

    .header-left {
      display: flex !important;
      align-items: center !important;
      cursor: pointer;
      flex-grow: 1;
      user-select: none;
    }

    .sort-icon {
      margin-left: 5px;
      font-size: 1.2em;
      color: #666;
      pointer-events: none;
    }

    .header-right {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      cursor: pointer;
      width: 24px;
      min-width: 24px;
      user-select: none;
    }

    .filter-icon {
      font-size: 1.2em;
      color: #666;
    }

    /* Prevent AG Grid's default flex rules from overriding */
    ::ng-deep .ag-header-cell-label {
      display: block !important;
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
