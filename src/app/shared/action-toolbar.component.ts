import { NgIf, NgClass, NgStyle } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { I } from 'node_modules/@angular/cdk/a11y-module.d-DBHGyKoh';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-action-toolbar',
  standalone: true,
  imports: [ButtonModule, TooltipModule, NgIf, NgClass, NgStyle],
  template: `
  <div class="action-toolbar flex items-center w-full" [ngClass]="{'custom-gap-large': !isMobile}" [ngStyle]="!isMobile ? {gap: '.5rem'} : {gap: '0.5rem'}">
      <div class="flex gap-2">
        <button *ngIf="showAdd" pButton icon="pi pi-plus" class="icon-only-button bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="showAddLabel" tooltipPosition="top" [disabled]="!enableAdd" (click)="add.emit()"></button>
        <button *ngIf="showView" pButton icon="pi pi-eye" class="icon-only-button bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg px-5 py-2 transition-all" [pTooltip]="showViewLabel" tooltipPosition="top" (click)="view.emit()"></button>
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
        <!-- Add RFQ, Add PO, Response buttons styled and positioned like Confirm BR, no icon -->
        <button *ngIf="showAddRfq" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Add RFQ" tooltipPosition="top" [disabled]="!enableAddRfq" (click)="addRfq.emit()">
          <i class="pi pi-plus" style="margin-right: 8px;"></i> Add RFQ
        </button>
        <button *ngIf="showAddPo" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="RFQ Response" tooltipPosition="top" [disabled]="!enableAddPo" (click)="addPo.emit()">
          <i class="pi pi-plus" style="margin-right: 8px;"></i> RFQ Response
        </button>
        <button *ngIf="showAddApproval" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Approval" tooltipPosition="top" [disabled]="!enableAddApproval" (click)="addApproval.emit()">
          <i class="pi pi-plus" style="margin-right: 8px;"></i> Approve
        </button>
        <button *ngIf="showRejectApproval" pButton class="bg-red-600 hover:bg-red-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Reject" tooltipPosition="top" [disabled]="!enableRejectApproval" (click)="rejectApproval.emit()">
          <i class="pi pi-times" style="margin-right: 8px;"></i> Reject
        </button>
        <button *ngIf="showAddCodeType" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Add CodeType" tooltipPosition="top" [disabled]="!enableAddCodeType" (click)="addCodeType.emit()">
          <i class="pi pi-plus" style="margin-right: 8px;"></i> Add CodeType
        </button>

        <button *ngIf="showUpsert" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" [pTooltip]="upsertButtonLabel" tooltipPosition="top" [disabled]="!enableUpsert" (click)="upsert.emit()">
          <i [class]="upsertButtonIcon" style="margin-right: 8px;"></i> {{upsertButtonLabel || ''}}
        </button>

        <button *ngIf="showSubEvent" pButton class="bg-green-600 hover:bg-green-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" [pTooltip]="subEventButtonLabel" tooltipPosition="top" [disabled]="!enableSubEvent" (click)="subEvent.emit()">
          <i [class]="subEventButtonIcon" style="margin-right: 8px;"></i> {{subEventButtonLabel || ''}}
        </button>
        
        <button *ngIf="button1Show" [label]="button1Label" [icon]="button1Icon" pButton class="icon-only-button bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg px-5 py-2 transition-all" style="min-width:120px;" [pTooltip]="button1Tooltip" tooltipPosition="top" [disabled]="!button1Enable" (click)="button1Function.emit()">
        </button>

        <button *ngIf="button2Show" [label]="button2Label" [icon]="button2Icon" pButton class="icon-only-button bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg px-5 py-2 transition-all" style="min-width:120px;" [pTooltip]="button2Tooltip" tooltipPosition="top" [disabled]="!button2Enable" (click)="button2Function.emit()">
        </button>

        <button *ngIf="showResponse" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Response" tooltipPosition="top" [disabled]="!enableResponse" (click)="response.emit()">
          <i class="pi pi-reply" style="margin-right: 8px;"></i> Response
        </button>
        <button *ngIf="showConfirmBr" pButton icon="pi pi-check-circle" label="Confirm BR" class="icon-only-button bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="'Confirm selected booking request'" tooltipPosition="top" [disabled]="!enableConfirmBr" (click)="confirmBr.emit()"></button>
        <button *ngIf="showConfirmCn" pButton icon="pi pi-check-circle" label="Confirm CN" class="icon-only-button bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 transition-all" [pTooltip]="'Confirm selected CN request'" tooltipPosition="top" [disabled]="!enableConfirmCn" (click)="confirmCn.emit()"></button>
      </div>

  <div class="flex" [ngClass]="{'gap-2': !isMobile}" [ngStyle]="isMobile ? {'gap': '0.5rem'} : {}">
        <ng-container *ngIf="!isMobile; else mobileBtns">
          <button *ngIf="showDispatch" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Dispatch" tooltipPosition="top" [disabled]="!enableDispatch" (click)="dispatch.emit()">
            <i class="pi pi-send" style="margin-right: 8px;"></i> Dispatch
          </button>
          <button *ngIf="showReceive" pButton class="bg-primary hover:bg-blue-700 text-white rounded-lg px-5 py-2 font-bold transition-all" style="min-width:120px;" pTooltip="Receive" tooltipPosition="top" [disabled]="!enableReceive" (click)="receive.emit()">
            <i class="pi pi-inbox" style="margin-right: 8px;"></i> Receive
          </button>
        </ng-container>
        <ng-template #mobileBtns>
          <button *ngIf="showDispatch" pButton icon="pi pi-send" class="icon-only-button rounded-lg px-5 py-2 transition-all" [style.background]="'#e53935'" [style.color]="'#fff'" pTooltip="Dispatch" tooltipPosition="top" [disabled]="!enableDispatch" (click)="dispatch.emit()"></button>
          <button *ngIf="showReceive" pButton icon="pi pi-download" class="icon-only-button rounded-lg px-5 py-2 transition-all" [style.background]="'#43a047'" [style.color]="'#fff'" pTooltip="Receive" tooltipPosition="top" [disabled]="!enableReceive" (click)="receive.emit()"></button>
        </ng-template>
      </div>
    </div>
  `,
  styles: [`
    :host ::ng-deep .action-toolbar button,
    :host ::ng-deep .action-toolbar .p-button,
    :host ::ng-deep .action-toolbar .p-component {
      padding: 2px 8px !important;
      font-size: 13px !important;
      min-width: 60px !important;
      height: 32px !important;
      border-radius: 6px !important;
    }
    :host ::ng-deep .action-toolbar .icon-only-button {
      padding: 2px 6px !important;
      min-width: 28px !important;
      height: 32px !important;
    }
    :host ::ng-deep .action-toolbar i.pi {
      font-size: 14px !important;
      margin-right: 4px !important;
    }
    :host ::ng-deep .action-toolbar .font-bold {
      font-weight: 500 !important;
    }
  `]
})
export class ActionToolbarComponent {
  @Input() showAddCodeType = false;
  @Input() enableAddCodeType = false;
  @Output() addCodeType = new EventEmitter<void>();

  @Input() showUpsert = false;
  @Input() upsertButtonLabel: string = '';
  @Input() upsertButtonIcon: string = 'pi pi-plus';
  @Input() enableUpsert = false;
  @Output() upsert = new EventEmitter<void>();

  @Input() button1Show = false;
  @Input() button1Label: string = '';
  @Input() button1Icon: string = 'pi pi-plus';
  @Input() button1Tooltip: string = '';
  @Input() button1Enable = false;
  @Output() button1Function = new EventEmitter<void>();

  @Input() button2Show = false;
  @Input() button2Label: string = '';
  @Input() button2Icon: string = 'pi pi-plus';
  @Input() button2Tooltip: string = '';
  @Input() button2Enable = false;
  @Output() button2Function = new EventEmitter<void>();

  @Input() showResponse = false;
  @Input() enableResponse = false;
  @Output() response = new EventEmitter<void>();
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

  @Input() showAddApproval = false;
  @Input() enableAddApproval = false;
  @Input() showSubEvent = false;
  @Input() subEventButtonLabel: string = 'Sub-Event';
  @Input() subEventButtonIcon: string = 'pi pi-plus';
  @Input() enableSubEvent = true;
  @Output() subEvent = new EventEmitter<void>();
  @Output() addApproval = new EventEmitter<void>();
  @Input() showRejectApproval = false;
  @Input() enableRejectApproval = false;
  @Output() rejectApproval = new EventEmitter<void>();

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
