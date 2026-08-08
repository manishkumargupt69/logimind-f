import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule, FormArray } from '@angular/forms';
import { MasterListComponent } from '@/shared/master-list.component';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { environment } from 'src/environment/environment';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CalendarModule } from 'primeng/calendar';
import { TableModule } from 'primeng/table';
import type { ColDef } from 'ag-grid-community';

@Component({
  selector: 'app-mechanic-work-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MasterListComponent,
    DialogModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    DatePickerModule,
    CalendarModule,
    TableModule
  ],
  templateUrl: './mechanic-work-screen.component.html',
  styleUrl: './mechanic-work-screen.component.scss'
})
export class MechanicWorkScreenComponent implements OnInit {
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private fleetMaintenanceService = inject(FleetMaintenanceService);

  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly tableKey = 'MECHANIC-WORK';

  rowData: any[] = [];
  columnDefs: ColDef[] = [];
  selectedRow: any = null;
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  showStartDialog = false;
  showHoldDialog = false;
  showResumeDialog = false;
  showEndDialog = false;

  startForm: FormGroup;
  holdForm: FormGroup;
  resumeForm: FormGroup;
  endForm: FormGroup;
  maxDate = new Date();

  materialsList: any[] = [];
  isLoadingMaterials = false;

  constructor() {
    this.startForm = this.fb.group({
      startDate: [new Date(), Validators.required],
      remarks: ['']
    });

    this.holdForm = this.fb.group({
      remarks: ['', Validators.required]
    });

    this.resumeForm = this.fb.group({
      remarks: ['']
    });

    this.endForm = this.fb.group({
      endDate: [new Date(), Validators.required],
      remarks: [''],
      materials: this.fb.array([])
    });
  }

  get materialsFormArray(): FormArray {
    return this.endForm.get('materials') as FormArray;
  }

  ngOnInit(): void {
    this.initializeColumns();
    this.loadJobSheets();
  }

  private initializeColumns(): void {
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.selectedRow = null;
    this.loadJobSheets();
  }

  loadJobSheets(): void {
    const payload: any = {
      page: this.lastPayload.page || 1,
      limit: this.lastPayload.limit || 10,
      "include": {
        "status": {
          "select": {
            "codeValue": true
          }
        },
        "workSubGroup": {
          "select": {
            "itemWorkSubGroupName": true,
            "itemWorkSubGroup": true
          }
        },
        "workItem": {
          "nameCode": true
        },
        "jobSheet": {
          "vehicleNumber": true,
          "vehicleInDate": true,
          "locationName": true
        }
      },
    };

    if (this.lastPayload.search) {
      payload.search = this.lastPayload.search;
    }
    if (this.lastPayload.sortBy) {
      payload.sortBy = this.lastPayload.sortBy;
      payload.sortOrder = this.lastPayload.sortOrder || 'asc';
    }
    if (this.lastPayload.filters) {
      payload.filters = this.lastPayload.filters;
    }

    this.fleetMaintenanceService.searchJobSheets(payload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || response?.data?.total || response?.data?.pagination?.total || response?.totalRecords || 0;
        this.cdr.markForCheck();
      },
      error: () => {
        this.utilityService.showError('Failed to load mechanic work data');
      }
    });
  }

  get button1Enable(): boolean {
    return !!this.selectedRow && !this.selectedRow.endDate && !this.selectedRow.startDate;
  }

  private getNormalizedStatus(status?: string): string {
    return (status || '').toLowerCase().replace(/\s+/g, '');
  }

  get button2Enable(): boolean {
    const status = this.getNormalizedStatus(this.selectedRow?.status?.codeValue);
    return !!this.selectedRow && !this.selectedRow.endDate && !!this.selectedRow.startDate && (status === 'started' || status === 'resumed' || status === 'onhold');
  }

  get button3Enable(): boolean {
    const status = this.getNormalizedStatus(this.selectedRow?.status?.codeValue);
    return !!this.selectedRow && !this.selectedRow.endDate && !!this.selectedRow.startDate && (status === 'started' || status === 'resumed');
  }

  get button4Enable(): boolean {
    const status = this.getNormalizedStatus(this.selectedRow?.status?.codeValue);
    return !!this.selectedRow && !this.selectedRow.endDate && !!this.selectedRow.startDate && status === 'onhold';
  }

  onSelectionChanged(event: any): void {
    const selected = Array.isArray(event) ? event[0] : event;
    this.selectedRow = selected || null;
    this.cdr.markForCheck();
  }

  onStartAction(): void {
    if (!this.selectedRow) {
      return;
    }

    const now = new Date();
    this.maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    this.startForm.reset();
    this.startForm.patchValue({
      startDate: now,
      remarks: ''
    });
    this.showStartDialog = true;
    this.cdr.markForCheck();
  }

  onHoldAction(): void {
    const status = this.getNormalizedStatus(this.selectedRow?.status?.codeValue);
    if (!this.selectedRow || (status !== 'started' && status !== 'resumed')) {
      return;
    }

    this.holdForm.reset({ remarks: '' });
    this.showHoldDialog = true;
    this.cdr.markForCheck();
  }

  onResumeAction(): void {
    const status = this.getNormalizedStatus(this.selectedRow?.status?.codeValue);
    if (!this.selectedRow || status !== 'onhold') {
      return;
    }

    this.resumeForm.reset({ remarks: '' });
    this.showResumeDialog = true;
    this.cdr.markForCheck();
  }

  onEndAction(): void {
    if (!this.selectedRow) {
      return;
    }

    const status = this.getNormalizedStatus(this.selectedRow.status?.codeValue);
    if (status !== 'started' && status !== 'resumed' && status !== 'onhold') {
      this.utilityService.showWarn(this.t('errorMessages.mustBeStartedOrOnHoldToEnd', 'Work item must be in Started or On Hold status to end it.'));
      return;
    }

    const now = new Date();
    this.maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    this.endForm.reset();
    this.endForm.patchValue({
      endDate: now,
      remarks: ''
    });
    this.materialsFormArray.clear();
    this.materialsList = [];
    this.isLoadingMaterials = true;

    this.showEndDialog = true;
    this.cdr.markForCheck();

    this.fleetMaintenanceService.getWorkItemMaterials(this.selectedRow.id).subscribe({
      next: (response) => {
        this.isLoadingMaterials = false;
        this.materialsList = response?.data?.materials || [];

        if (this.materialsList.length > 0) {
          this.materialsList.forEach((m) => {
            this.materialsFormArray.push(this.fb.group({
              id: [m.id],
              itemName: [m.item?.itemName || ''],
              itemCode: [m.item?.itemCode || ''],
              approvedQty: [m.approvedQty || 0],
              availableQty: [m.availableQty || 0],
              issuedQty: [m.issuedQty || 0],
              consumedQty: [null, [Validators.required, Validators.min(0)]]
            }));
          });
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingMaterials = false;
        this.cdr.markForCheck();
      }
    });
  }

  closeStartDialog(): void {
    this.showStartDialog = false;
    this.cdr.markForCheck();
  }

  closeHoldDialog(): void {
    this.showHoldDialog = false;
    this.cdr.markForCheck();
  }

  closeResumeDialog(): void {
    this.showResumeDialog = false;
    this.cdr.markForCheck();
  }

  closeEndDialog(): void {
    this.showEndDialog = false;
    this.cdr.markForCheck();
  }

  private formatDateTimeForApi(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const pad = (n: number) => n.toString().padStart(2, '0');

    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());
    const seconds = pad(d.getSeconds());

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  submitStart(): void {
    if (this.startForm.invalid || !this.selectedRow) {
      this.startForm.markAllAsTouched();
      return;
    }

    const { startDate, remarks } = this.startForm.value;
    const payload = {
      startDate: this.formatDateTimeForApi(startDate),
      remarks
    };

    this.fleetMaintenanceService.startWork(this.selectedRow.id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.taskStartTriggered', 'Work item started successfully.'));
        this.showStartDialog = false;
        this.loadJobSheets();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || 'Failed to start work.');
      }
    });
  }

  submitHold(): void {
    if (this.holdForm.invalid || !this.selectedRow) {
      this.holdForm.markAllAsTouched();
      return;
    }

    const { remarks } = this.holdForm.value;
    const payload = { remarks };

    this.fleetMaintenanceService.holdWork(this.selectedRow.id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.taskEndTriggered', 'Work item placed on hold.'));
        this.showHoldDialog = false;
        this.loadJobSheets();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || 'Failed to hold work.');
      }
    });
  }

  submitResume(): void {
    if (this.resumeForm.invalid || !this.selectedRow) {
      this.resumeForm.markAllAsTouched();
      return;
    }

    const { remarks } = this.resumeForm.value;
    const payload = { remarks };

    this.fleetMaintenanceService.resumeWork(this.selectedRow.id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.taskStartTriggered', 'Work item resumed successfully.'));
        this.showResumeDialog = false;
        this.loadJobSheets();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || 'Failed to resume work.');
      }
    });
  }

  submitEnd(): void {
    if (this.endForm.invalid || !this.selectedRow) {
      this.endForm.markAllAsTouched();
      return;
    }

    const { endDate, remarks } = this.endForm.value;
    const payload: any = {
      endDate: this.formatDateTimeForApi(endDate),
      remarks
    };

    if (this.materialsList && this.materialsList.length > 0) {
      const materialsPayload = this.materialsFormArray.controls.map((control: any) => ({
        id: control.value.id,
        consumedQty: control.value.consumedQty
      }));
      payload.materials = materialsPayload;
      payload.consumedQty = materialsPayload.reduce((sum, item) => sum + (item.consumedQty || 0), 0);
    }

    this.fleetMaintenanceService.endWork(this.selectedRow.id, payload).subscribe({
      next: () => {
        this.utilityService.showSuccess(this.t('info.taskEndTriggered', 'Work item completed successfully.'));
        this.showEndDialog = false;
        this.loadJobSheets();
      },
      error: (err) => {
        this.utilityService.showError(err?.error?.message || 'Failed to end work.');
      }
    });
  }
}