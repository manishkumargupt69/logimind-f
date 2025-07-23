import { Component } from '@angular/core';
import { IHeaderAngularComp } from 'ag-grid-angular';
import { IHeaderParams } from 'ag-grid-community';
import { CommonModule } from '@angular/common';  // <-- import this

@Component({
  selector: 'app-sort-always-header',
  standalone: true,               // <-- add standalone true if using Angular 14+
  imports: [CommonModule],        // <-- add CommonModule here
  template: `
    <div class="custom-header" (click)="onSortRequested()" style="display:flex; align-items:center; cursor:pointer;">
      <span>{{ params.displayName }}</span>
      <i [ngClass]="sortIcon" style="margin-left: 5px; font-size: 1.2em; color: #666;"></i>
    </div>
  `,
  styles: [`
    .pi {
      vertical-align: middle;
    }
  `]
})
export class SortAlwaysHeaderComponent implements IHeaderAngularComp {
  params!: IHeaderParams;
  sortIcon = 'pi pi-sort-alt';  // default unsorted icon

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
}