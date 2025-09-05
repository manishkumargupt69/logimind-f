import { NgIf } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-action-toolbar',
  standalone: true,
  imports: [ButtonModule, TooltipModule, NgIf],
  template: `
    <div class="action-toolbar" style="display: flex; gap: 8px; align-items: center;">
      <button *ngIf="showAdd" pButton icon="pi pi-plus" class="icon-only-button" [pTooltip]="showAddLabel" tooltipPosition="top" [disabled]="!enableAdd" (click)="add.emit()"></button>
      <button *ngIf="showView" pButton icon="pi pi-eye" class="icon-only-button" [pTooltip]="showViewLabel" tooltipPosition="top" [disabled]="!enableView" (click)="view.emit()"></button>
      <button *ngIf="showEdit" pButton icon="pi pi-pencil" class="icon-only-button" [pTooltip]="showEditLabel" tooltipPosition="top" [disabled]="!enableEdit" (click)="edit.emit()"></button>
      <button *ngIf="showDelete" pButton icon="pi pi-trash" class="icon-only-button" [pTooltip]="showDeleteLabel" tooltipPosition="top" [disabled]="!enableDelete" (click)="delete.emit()"></button>
      <button *ngIf="showCustomize" pButton icon="pi pi-table" class="icon-only-button" pTooltip="Customize Table" tooltipPosition="top" [disabled]="!enableCustomize" (click)="customize.emit()"></button>
      <button *ngIf="showClearFilters"
        pButton
        icon="pi pi-filter-slash"
        class="icon-only-button"
        pTooltip="Clear Filters"
        tooltipPosition="top"
        [disabled]="!enableClearFilters"
        (click)="clearFilters.emit()">
</button>

    </div>
  `
})
export class ActionToolbarComponent {
  @Input() showAdd = true;
  @Input() showView = true;
  @Input() showEdit = true;
  @Input() showDelete = true;
  @Input() showAddLabel = 'Add';
  @Input() showViewLabel = 'View';
  @Input() showEditLabel = 'Edit';
  @Input() showDeleteLabel = 'Delete';
  @Input() showCustomize = true;

  @Input() enableAdd = false;
  @Input() enableView = true;
  @Input() enableEdit = false;
  @Input() enableDelete = false;
  @Input() enableCustomize = true;

@Input() showClearFilters = true;
@Input() enableClearFilters = true;


  @Output() add = new EventEmitter<void>();
  @Output() view = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();
  @Output() delete = new EventEmitter<void>();
  @Output() customize = new EventEmitter<void>();

  @Output() clearFilters = new EventEmitter<void>();

}
