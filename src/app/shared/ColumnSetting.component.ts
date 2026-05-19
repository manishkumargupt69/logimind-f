import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';

export interface ColumnSetting {
  field: string;
  headerName: string;
  visible: boolean;
  order?: number;
  sortable?: boolean;
  filter?: boolean | string;
  filterType?: string;
  filterValues?: string[];
  width?: number | null;
  isNested?: boolean;
  isHyperLink?: boolean;
  isHtml?: boolean;
  nestedHeaders?: { field: string; headerName: string }[];
  isDate?: boolean;
}

@Component({
  selector: 'app-column-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, InputTextModule, CheckboxModule, ButtonModule],
  template: `
    <p-dialog [(visible)]="visible" [modal]="true" header="Customize Columns" [style]="{ width: '500px' }" (onHide)="onClose()">
      <div *ngFor="let col of columnSettings" class="field" style="margin-bottom: 10px;">
<p-checkbox [(ngModel)]="col.visible" binary="true" [style]="{ 'margin-right': '10px' }"></p-checkbox>
        <span style="width: 100px; display: inline-block;">{{ col.field }}</span>
        <input pInputText [(ngModel)]="col.headerName" placeholder="Column label" />
      </div>

      <ng-template pTemplate="footer">
        <button pButton label="Cancel" icon="pi pi-times" (click)="onClose()" class="p-button-text"></button>
        <button pButton label="Save" icon="pi pi-check" (click)="onSave()" [disabled]="!columnSettings.length"></button>
      </ng-template>
    </p-dialog>
  `
})
export class ColumnSettingsComponent {
  @Input() visible = false;
  @Input() columnSettings: ColumnSetting[] = [];
  @Input() tableName = '';

  @Output() save = new EventEmitter<ColumnSetting[]>();
  @Output() close = new EventEmitter<void>();

  onSave() {
    this.save.emit(this.columnSettings);
  }

  onClose() {
    this.close.emit();
  }
}