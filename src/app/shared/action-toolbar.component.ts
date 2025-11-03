import { NgIf, NgClass, NgStyle } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-action-toolbar',
  standalone: true,
  imports: [ButtonModule, TooltipModule, NgIf, NgClass, NgStyle],
  template: `
  <div class="action-toolbar flex items-center w-full" [ngClass]="{'custom-gap-large': !isMobile}" [ngStyle]="!isMobile ? {gap: '7.5rem'} : {gap: '0.5rem'}">
      <div class="flex gap-2">
        <button *ngIf="showAdd" pButton icon="pi pi-plus" class="icon-only-button bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="showAddLabel" tooltipPosition="top" [disabled]="!enableAdd" (click)="add.emit()"></button>
        <button *ngIf="showView" pButton icon="pi pi-eye" class="icon-only-button bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg px-5 py-2 transition-all" [pTooltip]="showViewLabel" tooltipPosition="top" [disabled]="!enableView" (click)="view.emit()"></button>
        <button *ngIf="showEdit" pButton icon="pi pi-pencil" class="icon-only-button bg-yellow-400 hover:bg-yellow-500 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="showEditLabel" tooltipPosition="top" [disabled]="!enableEdit" (click)="edit.emit()"></button>
        <button *ngIf="showDelete" pButton icon="pi pi-trash" class="icon-only-button bg-gray-500 hover:bg-gray-600 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="showDeleteLabel" tooltipPosition="top" [disabled]="!enableDelete" (click)="delete.emit()"></button>
        <button *ngIf="showCustomize" pButton icon="pi pi-table" class="icon-only-button bg-indigo-400 hover:bg-indigo-500 text-white rounded-lg px-5 py-2 transition-all" pTooltip="Customize Table" tooltipPosition="top" [disabled]="!enableCustomize" (click)="customize.emit()"></button>
        <button *ngIf="showClearFilters"
          pButton
          icon="pi pi-filter-slash"
          class="icon-only-button bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg px-5 py-2 transition-all"
          pTooltip="Clear Filters"
          tooltipPosition="top"
          [disabled]="!enableClearFilters"
          (click)="clearFilters.emit()">
        </button>
        <button *ngIf="showRetry" pButton icon="pi pi-refresh" class="icon-only-button bg-red-500 hover:bg-red-600 text-white rounded-lg px-5 py-2 transition-all" pTooltip="Retry" tooltipPosition="top" [disabled]="!enableRetry" (click)="retry.emit()"></button>
        <button *ngIf="showConfirmBr" pButton icon="pi pi-check-circle" label="Confirm BR" class="icon-only-button bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="'Confirm selected booking request'" tooltipPosition="top" [disabled]="!enableConfirmBr" (click)="confirmBr.emit()"></button>
        <button *ngIf="showConfirmCn" pButton icon="pi pi-check-circle" label="Confirm CN" class="icon-only-button bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="'Confirm selected CN request'" tooltipPosition="top" [disabled]="!enableConfirmCn" (click)="confirmCn.emit()"></button>
      </div>
<div class="flex ml-auto" [ngClass]="{'gap-5 pl-8': !isMobile}" [ngStyle]="isMobile ? {'padding-left': '0.5rem', 'gap': '0.5rem'} : {}">
  <ng-container *ngIf="!isMobile; else mobileAddRfq">
    <button *ngIf="showAddRfq" pButton class="rounded-lg px-7 py-2 font-bold transition-all" [style.background]="'#43a047'" 
      [style.color]="'#fff'" style="min-width:120px;" pTooltip="Add RFQ" tooltipPosition="top" [disabled]="!enableAddRfq" 
      (click)="addRfq.emit()"> + Add RFQ
    </button>
    <button *ngIf="showAddPo" pButton class="rounded-lg px-7 py-2 font-bold transition-all ml-2" [style.background]="'#1976d2'" 
      [style.color]="'#fff'" style="min-width:120px;" pTooltip="Add PO" tooltipPosition="top" [disabled]="!enableAddPo" 
      (click)="addPo.emit()"> + Add PO
    </button>
  </ng-container>
  <ng-template #mobileAddRfq>
    <button *ngIf="showAddRfq" pButton icon="pi pi-plus" class="icon-only-button rounded-lg px-5 py-2 transition-all" 
      [style.background]="'#43a047'" [style.color]="'#fff'" pTooltip="Add RFQ" tooltipPosition="top" [disabled]="!enableAddRfq" 
      (click)="addRfq.emit()">
    </button>
    <button *ngIf="showAddPo" pButton icon="pi pi-plus" class="icon-only-button rounded-lg px-5 py-2 transition-all ml-2" 
      [style.background]="'#1976d2'" [style.color]="'#fff'" pTooltip="Add PO" tooltipPosition="top" [disabled]="!enableAddPo" 
      (click)="addPo.emit()">
    </button>
  </ng-template>
</div>

  <div class="flex ml-auto" [ngClass]="{'gap-5 pl-8': !isMobile}" [ngStyle]="isMobile ? {'padding-left': '0.5rem', 'gap': '0.5rem'} : {}">
        <ng-container *ngIf="!isMobile; else mobileBtns">
          <button *ngIf="showDispatch" pButton class="rounded-lg px-7 py-2 font-bold transition-all" [style.background]="'#e53935'" [style.color]="'#fff'" style="min-width:120px;" pTooltip="Dispatch" tooltipPosition="top" [disabled]="!enableDispatch" (click)="dispatch.emit()">Dispatch</button>
          <button *ngIf="showReceive" pButton class="rounded-lg px-7 py-2 font-bold transition-all" [style.background]="'#43a047'" [style.color]="'#fff'" style="min-width:120px;" pTooltip="Receive" tooltipPosition="top" [disabled]="!enableReceive" (click)="receive.emit()">Receive</button>
        </ng-container>
        <ng-template #mobileBtns>
          <button *ngIf="showDispatch" pButton icon="pi pi-send" class="icon-only-button rounded-lg px-5 py-2 transition-all" [style.background]="'#e53935'" [style.color]="'#fff'" pTooltip="Dispatch" tooltipPosition="top" [disabled]="!enableDispatch" (click)="dispatch.emit()"></button>
          <button *ngIf="showReceive" pButton icon="pi pi-download" class="icon-only-button rounded-lg px-5 py-2 transition-all" [style.background]="'#43a047'" [style.color]="'#fff'" pTooltip="Receive" tooltipPosition="top" [disabled]="!enableReceive" (click)="receive.emit()"></button>
        </ng-template>
      </div>
    </div>
  `
})
export class ActionToolbarComponent {
  @Input() showAddPo = false;
  @Input() enableAddPo = false;
  @Output() addPo = new EventEmitter<void>();
  isMobile = window.innerWidth < 768;

  constructor() {
    window.addEventListener('resize', () => {
      this.isMobile = window.innerWidth < 768;
    });
  }
  @Input() showAdd = true;
  @Input() showView = true;
  @Input() showEdit = true;
  @Input() showDelete = true;
  @Input() showAddLabel = 'Add';
  @Input() showViewLabel = 'View';
  @Input() showEditLabel = 'Edit';
  @Input() showDeleteLabel = 'Delete';
  @Input() showCustomize = true;
  @Input() showConfirmBr = false;
  @Input() enableConfirmBr = false;
  @Input() showConfirmCn = false;
  @Input() enableConfirmCn = false;
  @Input() showAddRfq = false;
  @Input() enableAddRfq = false;

  @Input() showDispatch = false;
  @Input() showReceive = false;
  @Input() enableDispatch = true;
  @Input() enableReceive = true;

  @Input() enableAdd = false;
  @Input() enableView = true;
  @Input() enableEdit = false;
  @Input() enableDelete = false;
  @Input() enableCustomize = true;

  @Input() showRetry = false;
  @Input() enableRetry = true;
  @Output() retry = new EventEmitter<void>();
  @Input() showClearFilters = true;
  @Input() enableClearFilters = true;

  @Output() add = new EventEmitter<void>();
  @Output() view = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();
  @Output() delete = new EventEmitter<void>();
  @Output() customize = new EventEmitter<void>();

  @Output() confirmBr = new EventEmitter<void>();
  @Output() confirmCn = new EventEmitter<void>();

  @Output() addRfq = new EventEmitter<void>();

  @Output() dispatch = new EventEmitter<void>();
  @Output() receive = new EventEmitter<void>();
  @Output() clearFilters = new EventEmitter<void>();
}
