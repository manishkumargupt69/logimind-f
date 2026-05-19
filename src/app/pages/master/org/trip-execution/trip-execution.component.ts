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
    DatePickerModule
  ],
  templateUrl: './trip-execution.component.html',
  styleUrl: './trip-execution.component.scss',
})
export class TripExecutionComponent implements OnInit {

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
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any): void {
    this.orgService.getTrip(this.buildPayload()).subscribe({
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
      // filters:{
      //   status:{codeValue:'Released'}
      // },
      "include": {
        "tripEvents": true,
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
            "nameCode": true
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
                "vehicleCode": true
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
