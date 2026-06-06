import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterListComponent } from '@/shared/master-list.component';
import { OrgService } from '../org.service';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { PartyService } from '@/pages/master/party/party.service';
import { environment } from '../../../../../environment/environment';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { DatePickerModule } from 'primeng/datepicker';
import { CalendarModule } from 'primeng/calendar';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-trip-execution',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    InputTextModule,
    DropdownModule,
    ButtonModule,
    ReactiveFormsModule,
    CommonModule,
    UiLabelPipe,
    DatePickerModule,
    CalendarModule
  ],
  templateUrl: './trip-execution.component.html',
  styleUrl: './trip-execution.component.scss',
})
export class TripExecutionComponent implements OnInit {

  private roleManagementService = inject(RoleManagementService);

  // ─── Table State ──────────────────────────────────────────────────────────────
  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1, limit: 25, search: '', sortBy: '', sortOrder: '',
  };

  // ─── Module / Component ───────────────────────────────────────────────────────
  moduleName = '';
  componentName = '';

  // ─── Grid Config ──────────────────────────────────────────────────────────────
  columnDefs: any[] = [];
  defaultColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };
  gridOptions = {
    rowSelection: { mode: 'multiRow', checkboxes: true, headerCheckbox: true },
  };

  // ─── Trip Event Dialog ────────────────────────────────────────────────────────
  showTripEventDialog = false;
  tripEventForm: FormGroup;
  selectedTrip: any = null;
  filteredEventOptions: any[] = [];

  // ─── Start / End / Cancel Dialogs ───────────────────────────────────────────
  showStartTripDialog = false;
  showEndTripDialog = false;
  showCancelTripDialog = false;
  showStartTrip = false;
  showEndTrip = false;
  showCancelTrip = false;
  showCancelTripFilter = false;
  isStartingTrip = false;
  isEndingTrip = false;
  isCancellingTrip = false;
  showTripExecution = false;
  showTripExecutionDialog = false;
  showTripEvent = false;
  startTripForm: FormGroup;
  endTripForm: FormGroup;
  cancelTripForm: FormGroup;

  private uiLabelPipe = inject(UiLabelPipe);

  exportFn = (payload: any) => {
    return this.orgService.getTrip(this.buildPayload(payload));
  };

  constructor(
    private route: ActivatedRoute,
    private orgService: OrgService,
    private partyService: PartyService,
    private utilityService: UtilityService,
    private commonFunctionService: CommonFunctionService,
    private fb: FormBuilder,
  ) {
    this.tripEventForm = this.fb.group({
      eventName: ['', Validators.required],
      eventDate: ['', Validators.required],
      remark: ['']
    });

    this.startTripForm = this.fb.group({
      startDate: [null, Validators.required],
      remark: ['']
    });

    this.endTripForm = this.fb.group({
      endDate: [null, Validators.required],
      remark: ['']
    });

    this.cancelTripForm = this.fb.group({
      reason: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.setToolbarPermissions();
    this.getData(this.lastPayload);
  }


  setToolbarPermissions(): void {
      const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
      this.showStartTrip = permissions.includes('write');
      this.showEndTrip = permissions.includes('write');
      this.showCancelTrip = permissions.includes('write');
      this.showCancelTripFilter = permissions.includes('write');
      this.showTripExecution = permissions.includes('write') || permissions.includes('update');
      this.showTripEvent = permissions.includes('write') || permissions.includes('update');
  }


  openTripExecutionDialog(event: any): void {
    const selected = Array.isArray(event) ? event[0] : event;
    
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }
    this.selectedTrip = selected;
    this.showTripExecutionDialog = true;
  }

  closeTripExecutionDialog(): void {
    this.showTripExecutionDialog = false;
    this.selectedTrip = null;
  }

  viewCancelledTrips(event: any): void {
    const payload = { filters: { isCancelled: true } };
    this.getData(payload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any): void {
    const payloadObj = this.buildPayload();
    payloadObj.filters = { ...payloadObj.filters, ...(payload?.filters || {}) };

    this.orgService.getTrip(payloadObj).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (err) => {
        console.error('Error fetching trip execution data:', err);
        this.utilityService.showError('Error fetching trip data.');
      },
    });
  }

  private resolveSelectedRow(row: any): any {
    return Array.isArray(row) ? row[0] : row;
  }

  private toOptionalDate(value: any): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  openStartTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.startTripForm.reset({
      startDate: this.toOptionalDate(selected?.startDate),
      remark: ''
    });
    this.showStartTripDialog = true;
  }

  closeStartTripDialog(): void {
    this.showStartTripDialog = false;
    this.isStartingTrip = false;
    this.startTripForm.reset({ startDate: null, remark: '' });
  }

  confirmStartTrip(): void {
    if (this.startTripForm.invalid) {
      this.startTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please select start date');
      return;
    }

    const payloadValue = this.startTripForm.value;
    const payload: { startDate: string; remark?: string } = {
      startDate: new Date(payloadValue.startDate).toISOString()
    };
    const remark = payloadValue.remark?.trim();
    if (remark) payload.remark = remark;

    this.isStartingTrip = true;
    this.orgService.startTrip(this.selectedTrip.id, payload).subscribe({
      next: (res: any) => {
        this.isStartingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip started successfully');
        this.closeStartTripDialog();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isStartingTrip = false;
        this.utilityService.showError(err?.error?.message || 'Start trip failed');
      }
    });
  }

  openEndTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.endTripForm.reset({
      endDate: this.toOptionalDate(selected?.endDate),
      remark: ''
    });
    this.showEndTripDialog = true;
  }

  closeEndTripDialog(): void {
    this.showEndTripDialog = false;
    this.isEndingTrip = false;
    this.endTripForm.reset({ endDate: null, remark: '' });
  }

  confirmEndTrip(): void {
    if (this.endTripForm.invalid) {
      this.endTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please select end date');
      return;
    }

    const payloadValue = this.endTripForm.value;
    const payload: { endDate: string; remark?: string } = {
      endDate: new Date(payloadValue.endDate).toISOString()
    };
    const remark = payloadValue.remark?.trim();
    if (remark) payload.remark = remark;

    this.isEndingTrip = true;
    this.orgService.endTrip(this.selectedTrip.id, payload).subscribe({
      next: (res: any) => {
        this.isEndingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip ended successfully');
        this.closeEndTripDialog();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isEndingTrip = false;
        this.utilityService.showError(err?.error?.message || 'End trip failed');
      }
    });
  }

  openCancelTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.cancelTripForm.reset({ reason: '' });
    this.showCancelTripDialog = true;
  }

  closeCancelTripDialog(): void {
    this.showCancelTripDialog = false;
    this.isCancellingTrip = false;
    this.cancelTripForm.reset({ reason: '' });
  }

  confirmCancelTrip(): void {
    if (this.cancelTripForm.invalid) {
      this.cancelTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please enter a reason');
      return;
    }

    const reason = this.cancelTripForm.get('reason')?.value?.trim();
    this.isCancellingTrip = true;
    this.orgService.cancelTrip(this.selectedTrip.id, { reason }).subscribe({
      next: (res: any) => {
        this.isCancellingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip cancelled successfully');
        this.closeCancelTripDialog();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isCancellingTrip = false;
        this.utilityService.showError(err?.error?.message || 'Cancel failed');
      }
    });
  }

  openTripEventDialog(row: any): void {
    if (!row) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToUpdate', 'Please select a row to update.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedTrip = selected;
    const tripEvents = selected.tripEvents || [];

    if (tripEvents.length === 0) {
      this.loadEvents(null);
    } else {
      const latestEvent = tripEvents.reduce((prev: any, curr: any) => {
        return new Date(curr.eventDate) > new Date(prev.eventDate) ? curr : prev;
      });
      this.loadEvents(latestEvent.eventId);
    }

    this.showTripEventDialog = true;
  }

  loadEvents(latestEventId: string | null): void {
    const payload: any = {
      include: {
        prerequisite: {
          include: {
            event: {
              select: { nameCode: true }
            }
          }
        },
        eventName: {
          select: { codeValue: true }
        }
      }
    };

    if (latestEventId) {
      payload.filters = {
        prerequisite: {
          some: {
            prerequisiteId: latestEventId
          }
        }
      };
    } else {
      payload.filters = {
        prerequisite: {
          none: {}
        }
      };
    }

    this.partyService.getEvent(payload).subscribe({
      next: (response) => {
        const events = response?.data?.data || [];
        this.filteredEventOptions = events.map((event: any) => ({
          label: event.eventName?.codeValue || event.nameCode,
          value: event.id
        }));
      },
      error: (err) => {
        this.utilityService.showError('Error loading events.');
        this.filteredEventOptions = [];
      }
    });
  }

  submitTripEvent(): void {
    if (this.tripEventForm.invalid) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    const payload = {
      tripId: this.selectedTrip.id,
      eventId: this.tripEventForm.get('eventName')?.value,
      eventDate: this.tripEventForm.get('eventDate')?.value,
      remark: this.tripEventForm.get('remark')?.value || '',
    };

    this.orgService.addTripEvent(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Trip Event added successfully');
        this.closeTripEventDialog();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message || 'Error adding trip event';
        this.utilityService.showError(errorMessage);
      }
    });
  }

  closeTripEventDialog(): void {
    this.showTripEventDialog = false;
    this.tripEventForm.reset();
    this.selectedTrip = null;
    this.filteredEventOptions = [];
  }

  buildPayload(extra = {}): any {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      filters:{
        status:{codeValue:{in: ['Started', 'Ended', 'Released','Cancelled']}},
        isCancelled: false
      },
      "include": {
        "tripEvents": true,
        routeSegment:true,
        "status": {
          "select": {
            "codeValue": true
          }
        },
        "vehicleType": {
          "select": {
            "vehicleType": true,
            "capacity": true
          }
        },
        "vendor": {
          "select": {
            "id": true,
            "name": true,
            "code": true
          }
        },
        "vehicle": {
          "select": {
            "vehicleNumber": true
          }
        },
        "driver": {
          "select": {
            "nameCode": true
          }
        },
        "tripHandlers": {
          "include": {
            "bid": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    vendor: true,
                    "bidSupplierResponses": true
                  }
                }
              }
            },
            "details": {
              "include": {
                "role": {
                  "select": {
                    "id": true,
                    "roleName": true
                  }
                },
                handlerInfo: {
                  select: {
                    employeeName: true,
                    empCode: true,
                    employeeContact: true,
                    vendorEmployeeId: true,
                    employeeId: true
                  }
                }
              }
            }
          }
        },
        "tripEquipments": {
          "include": {
            "bid": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    vendor: true,
                    "bidSupplierResponses": true
                  }
                }
              }
            },
            "details": {
              "include": {
                "equipment": {
                  "select": {
                    "id": true,
                    "itemId": true,
                    "nameCode": true
                  }
                },
                "equipmentInfo": {
                  "select": {
                    "operatorName": true,
                    "operatorContact": true,
                    "equipmentSrNo": true,
                  }
                }
              }
            }
          }
        },
        "bid": {
          "where": {
            "tripHandler": null,
            "tripEquipment": null
          },
          "include": {
            "bidSuppliers": {
              "include": {
                vendor: true,
                "bidSupplierResponses": true
              }
            }
          }
        },
        "tripSheet": {
          "include": {
            "vehicle": {
              "select": {
                "id": true,
                "vehicleNumber": true,
              }
            },
            "driver": {
              "select": {
                "id": true,
                "nameCode": true
              }
            }
          }
        }
      }
    };
  }
}
