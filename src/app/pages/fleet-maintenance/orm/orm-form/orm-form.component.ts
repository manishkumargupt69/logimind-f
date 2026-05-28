import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from '@/shared/dynamic-form/dynamic-form.component';
import { FleetMaintenanceService } from '../../fleet-maintenance.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-orm-form',
  standalone: true,
  imports: [CommonModule, DynamicFormComponent],
  templateUrl: './orm-form.component.html'
})
export class OrmFormComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fleetService = inject(FleetMaintenanceService);
  private utilityService = inject(UtilityService);

  /** ViewChild setter — fires when DynamicFormComponent appears (handles *ngIf showPage) */
  private _dynamicFormInitialized = false;
  @ViewChild(DynamicFormComponent)
  set dynamicFormRef(ref: DynamicFormComponent) {
    if (ref && !this._dynamicFormInitialized) {
      this._dynamicFormInitialized = true;
      // Defer one tick so the child's ngOnInit (form build + option load) runs first
      setTimeout(() => {
        this.setupTripSheetAutoFill(ref);
        this.setupSupervisorAutoFill(ref);
      }, 0);
    }
  }

  fields: any[] = [];
  initialValue: any = {};
  submitLabel = 'Save';
  returnUrl = '/fleet-maintenance/orm';
  viewOnly = false;
  isAddMode = true;
  showSubmitButton = true;
  showPage = false;
  ormId: string | null = null;

  private navInfo: any = null;

  constructor() {
    const nav: any = this.router.getCurrentNavigation();
    if (nav?.extras?.info) {
      this.navInfo = nav.extras.info;
    }
  }

  ngOnInit(): void {
    this.setupFieldsConfig();
    this.resolveNavigationState();
  }

  private resolveNavigationState(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const queryId = this.route.snapshot.queryParams['id'];

    if (this.navInfo) {
      // Navigated via OrmComponent table buttons
      this.initialValue = this.navInfo.initialValue || {};
      this.returnUrl = this.navInfo.returnUrl || this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/orm';
      this.viewOnly = !!this.navInfo.viewOnly;
      this.isAddMode = !(this.initialValue && Object.keys(this.initialValue).length);
      this.submitLabel = this.isAddMode ? 'Save' : 'Update';

      const id = this.initialValue?.id || routeId || queryId;
      if (id) {
        this.loadDetail(id);
      } else {
        this.showPage = true;
      }
    } else {
      // Direct access via URL or query parameters
      this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/fleet-maintenance/orm';
      const urlSegments = this.router.url.split('/');
      const queryMode = this.route.snapshot.queryParams['mode'];
      this.viewOnly = urlSegments.includes('view') || queryMode === 'view' || this.route.snapshot.queryParams['viewOnly'] === 'true';
      this.ormId = routeId || queryId;
      this.isAddMode = !this.ormId;
      this.submitLabel = this.isAddMode ? 'Save' : 'Update';

      if (this.ormId) {
        this.loadDetail(this.ormId);
      } else {
        this.showPage = true;
      }
    }
  }

  private loadDetail(id: string): void {
    this.showPage = false;
    const payload = {
      include: {
        parts: {
          include: {
            item: {
              include: {
                itemSubGroup: true
              }
            }
          }
        },
        ormNature: true,
        vehicle: true,
        ormType: true,
        status: true,
        jobGroup: true
      }
    };
    this.fleetService.getOrmDetail(id, payload).subscribe({
      next: (res) => {
        const rawDetail = res?.data?.data || res?.data || res || {};
        // Robust mapping of nested/flat keys to align form controls
        const detail = { ...rawDetail };
        if (detail.ormType && !detail.ormTypeId) {
          detail.ormTypeId = typeof detail.ormType === 'object' ? detail.ormType.id : detail.ormType;
        }
        if (detail.ormNature && !detail.ormNatureId) {
          detail.ormNatureId = typeof detail.ormNature === 'object' ? detail.ormNature.id : detail.ormNature;
        }
        if (detail.jobGroup && !detail.jobGroupId) {
          detail.jobGroupId = typeof detail.jobGroup === 'object' ? detail.jobGroup.id : detail.jobGroup;
        }
        if (detail.status && !detail.statusId) {
          detail.statusId = typeof detail.status === 'object' ? detail.status.id : detail.status;
        }
        if (detail.vehicle && !detail.vehicleNumber) {
          detail.vehicleNumber = detail.vehicle.vehicleNumber;
        }
        if (detail.vehicle && !detail.vehicleId) {
          detail.vehicleId = detail.vehicle.id || detail.vehicleId;
        }
        if (detail.driver && !detail.driverName) {
          detail.driverName = detail.driver.nameCode || detail.driver.name;
        }
        if (detail.driver && !detail.driverId) {
          detail.driverId = detail.driver.id || detail.driverId;
        }
        if (detail.tripSheet && !detail.tripsheetNo) {
          detail.tripsheetNo = detail.tripSheet.tripSheetNumber;
        }
        if (detail.parts && Array.isArray(detail.parts)) {
          detail.parts = detail.parts.map((part: any) => {
            const mapped = { ...part };
            if (part.item) {
              if (!mapped.itemId) mapped.itemId = part.item.id;
              if (!mapped.itemName) mapped.itemName = part.item.name || part.item.nameCode || part.item.itemName;
              if (part.item.itemSubGroup) {
                if (!mapped.itemSubGroupId) mapped.itemSubGroupId = part.item.itemSubGroup.id;
                mapped.itemSubGroup = part.item.itemSubGroup;
                if (part.item.itemSubGroup.itemGroupId && !mapped.itemGroupId) {
                  mapped.itemGroupId = part.item.itemSubGroup.itemGroupId;
                }
              }
            }
            return mapped;
          });
        }

        this.initialValue = detail;
        this.showPage = true;
      },
      error: () => {
        this.utilityService.showError('Failed to load ORM details.');
        this.showPage = true;
      }
    });
  }

  private formatDateToStandard(dateInput: any): string {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);

    const pad = (num: number) => String(num).padStart(2, '0');

    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  formSubmit(value: any): void {
    const id = this.initialValue?.id || this.ormId;

    // Merge initialValue to preserve properties like statusId, ormNumber, etc.
    const payload = {
      ...this.initialValue,
      ...value
    };

    // Format dates to "YYYY-MM-DD HH:mm:ss" format for backend compatibility
    if (payload.ormDate) {
      payload.ormDate = this.formatDateToStandard(payload.ormDate);
    }
    if (payload.ormCreationDateTime) {
      payload.ormCreationDateTime = this.formatDateToStandard(payload.ormCreationDateTime);
    }

    // Clean parts array to remove the options key from each item before sending to API
    if (payload.parts && Array.isArray(payload.parts)) {
      payload.parts = payload.parts.map((part: any) => {
        const cleanedPart = { ...part };
        delete cleanedPart.options;
        return cleanedPart;
      });
    }

    if (id) {
      this.fleetService.updateOrm(id, payload).subscribe({
        next: () => {
          this.utilityService.showSuccess('ORM Updated Successfully');
          this.router.navigate([this.returnUrl]);
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || 'Failed to update ORM.');
        }
      });
    } else {
      this.fleetService.addOrm(payload).subscribe({
        next: () => {
          this.utilityService.showSuccess('ORM Created Successfully');
          this.router.navigate([this.returnUrl]);
        },
        error: (err) => {
          this.utilityService.showError(err?.error?.message || 'Failed to create ORM.');
        }
      });
    }
  }

  formCancel(): void {
    this.router.navigate([this.returnUrl]);
  }

  /**
   * Subscribes to tripSheetId changes and auto-fills the read-only vehicle/driver
   * fields from the nested data already present in the loaded trip sheet option.
   * Retries if options haven't settled yet (handles async load timing).
   */
  private setupTripSheetAutoFill(dynForm: DynamicFormComponent): void {
    const tripSheetCtrl = dynForm.form?.get('tripSheetId');
    if (!tripSheetCtrl) return;

    const applyFill = (tripSheetId: string) => {
      const options: any[] = dynForm.fieldOptions['tripSheetId'] || [];
      const selected = options.find((opt: any) => opt.id === tripSheetId);
      if (!selected) return false;

      dynForm.form?.get('vehicleId')?.setValue(selected.vehicleId || '', { emitEvent: false });
      dynForm.form?.get('vehicleNumber')?.setValue(selected.vehicle?.vehicleNumber || '', { emitEvent: false });
      dynForm.form?.get('tripsheetNo')?.setValue(selected.tripSheetNumber || '', { emitEvent: false });
      // Store driver UUID in driverId control (for API payload) and show name in driverName
      dynForm.form?.get('driverId')?.setValue(selected.driverId || selected.driver?.id || '', { emitEvent: false });
      dynForm.form?.get('driverName')?.setValue(selected.driver?.nameCode || '', { emitEvent: false });
      // Auto-fill tripId from ongoing trip (where endDate is null or undefined)
      const ongoingTrip = (selected.trips || []).find((trip: any) => !trip.endDate);
      const tripId = ongoingTrip?.id || selected.tripId || '';
      dynForm.form?.get('tripId')?.setValue(tripId, { emitEvent: false });

      if (!tripId) {
        this.utilityService.showWarn('The selected vehicle does not have an active/ongoing trip. ORM requires a trip.');
      }
      return true;
    };

    const fillWithRetry = (tripSheetId: string, retries = 5, delay = 300) => {
      if (!tripSheetId) {
        dynForm.form?.get('vehicleId')?.setValue('', { emitEvent: false });
        dynForm.form?.get('vehicleNumber')?.setValue('', { emitEvent: false });
        dynForm.form?.get('tripsheetNo')?.setValue('', { emitEvent: false });
        dynForm.form?.get('driverId')?.setValue('', { emitEvent: false });
        dynForm.form?.get('driverName')?.setValue('', { emitEvent: false });
        dynForm.form?.get('tripId')?.setValue('', { emitEvent: false });
        return;
      }
      if (!applyFill(tripSheetId) && retries > 0) {
        setTimeout(() => fillWithRetry(tripSheetId, retries - 1, delay), delay);
      }
    };

    tripSheetCtrl.valueChanges.subscribe((val: string) => fillWithRetry(val));

    // Edit mode: re-apply after options have loaded
    const initialId = tripSheetCtrl.value;
    if (initialId) {
      fillWithRetry(initialId);
    }
  }

  private setupSupervisorAutoFill(dynForm: DynamicFormComponent): void {
    const supervisorCtrl = dynForm.form?.get('vehicleSupervisorId');
    if (!supervisorCtrl) return;

    const applySupervisorFill = (supervisorId: string) => {
      const options: any[] = dynForm.fieldOptions['vehicleSupervisorId'] || [];
      const selected = options.find((opt: any) => opt.id === supervisorId);
      if (!selected) return false;

      dynForm.form?.get('vehicleSupervisorName')?.setValue(selected.nameCode || selected.name || '', { emitEvent: false });
      return true;
    };

    const fillWithRetry = (supervisorId: string, retries = 5, delay = 300) => {
      if (!supervisorId) {
        dynForm.form?.get('vehicleSupervisorName')?.setValue('', { emitEvent: false });
        return;
      }
      if (!applySupervisorFill(supervisorId) && retries > 0) {
        setTimeout(() => fillWithRetry(supervisorId, retries - 1, delay), delay);
      }
    };

    supervisorCtrl.valueChanges.subscribe((val: string) => fillWithRetry(val));

    // Edit mode: re-apply after options have loaded
    const initialId = supervisorCtrl.value;
    if (initialId) {
      fillWithRetry(initialId);
    }
  }

  private setupFieldsConfig(): void {
    this.fields = [
      {
        group: 'group.vehicleDetails',
        fields: [
          {
            name: 'tripSheetId',
            label: 'label.vehicle',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'select',
              editable: true,
              validations: { required: true },
              errorMessages: { required: 'Vehicle selection is required' }
            },
            placeholder: 'Select Vehicle',
            options: {
              type: 'dynamic',
              endpoint: 'tripSheet/search-tripSheet',
              payload: {
                sortBy: 'vehicle.vehicleNumber',
                sortOrder: 'asc',
                filters: {
                  toDate: null
                },
                include: {
                  vehicle: { select: { vehicleNumber: true, vehicleTypeId: true } },
                  driver: { select: { nameCode: true, id: true } },
                  status: { select: { codeValue: true } },
                  trips: { select: { id: true, endDate: true, startDate: true } }
                },
                toJSON(): any {
                  const serialized: any = {
                    sortBy: this.sortBy,
                    sortOrder: this.sortOrder,
                    include: this.include
                  };
                  if (this.filters) {
                    const newFilters = { ...this.filters } as any;
                    if (newFilters.vehicleNumberDisplay) {
                      const searchTerm = newFilters.vehicleNumberDisplay.contains;
                      delete newFilters.vehicleNumberDisplay;
                      newFilters.vehicle = {
                        vehicleNumber: { contains: searchTerm }
                      };
                    }
                    serialized.filters = newFilters;
                  }
                  return serialized;
                }
              },
              responseTransform: (res: any) => {
                const data = res?.data?.data || res?.data || res || [];
                return data.map((item: any) => ({
                  ...item,
                  vehicleNumberDisplay: item.vehicle?.vehicleNumber || item.vehicleNumber || 'Unknown Vehicle'
                }));
              },
              optionLabel: 'vehicleNumberDisplay',
              optionValue: 'id'
            }
          },
          {
            name: 'tripsheetNo',
            label: 'label.tripsheetNo',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'vehicleNumber',
            label: 'label.vehicle',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'vehicleId',
            label: 'label.vehicle',
            colClass: 'col-span-12 md:col-span-4',
            hide: true,
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'tripId',
            label: 'label.trip',
            colClass: 'col-span-12 md:col-span-4',
            hide: true,
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'driverId',
            label: 'label.driver',
            colClass: 'col-span-12 md:col-span-4',
            hide: true,
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'driverName',
            label: 'label.driverName',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled from Trip Sheet'
          },
          {
            name: 'vehicleSupervisorId',
            label: 'label.vehicleSupervisor',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'select',
              editable: true
            },
            placeholder: 'Select Vehicle Supervisor',
            options: {
              type: 'dynamic',
              endpoint: 'employee/search-employee',
              payload: {
                sortBy: 'nameCode',
                sortOrder: 'asc',
                filters: { designation: { codeValue: 'MaintainanceSuperviser' } }
              },
              optionLabel: 'nameCode',
              optionValue: 'id'
            }
          },
          {
            name: 'vehicleSupervisorName',
            label: 'label.vehicleSupervisorName',
            colClass: 'col-span-12 md:col-span-4',
            hide: true,
            config: {
              type: 'text',
              editable: false
            },
            placeholder: 'Auto-filled'
          }
        ]
      },
      {
        group: 'group.ormDetails',
        fields: [
          {
            name: 'ormDate',
            label: 'label.ormDate',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'date',
              editable: true,
              validations: { required: true },
              errorMessages: { required: 'ORM Date is required' }
            },
            placeholder: 'Select Date'
          },
          {
            name: 'ormTypeId',
            label: 'label.ormType',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'select',
              editable: true,
              validations: { required: true },
              errorMessages: { required: 'ORM Type is required' }
            },
            placeholder: 'Select ORM Type',
            options: {
              type: 'dynamic',
              endpoint: 'quick/search-generalCode',
              payload: {
                filters: { codeType: 'ORMType' },
                sortBy: 'codeValue',
                sortOrder: 'asc'
              },
              optionLabel: 'codeValue',
              optionValue: 'id'
            }
          },
          {
            name: 'jobGroupId',
            label: 'label.jobGroup',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'select',
              editable: true,
              validations: { required: true },
              errorMessages: { required: 'Job Group is required' }
            },
            placeholder: 'Select Job Group',
            options: {
              type: 'dynamic',
              endpoint: 'quick/search-generalCode',
              payload: {
                filters: { codeType: 'MechanicWorkGroup' },
                sortBy: 'codeValue',
                sortOrder: 'asc'
              },
              optionLabel: 'codeValue',
              optionValue: 'id'
            }
          },
          {
            name: 'ormNatureId',
            label: 'label.ormNature',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'select',
              editable: true
            },
            placeholder: 'Select ORM Nature',
            options: {
              type: 'dynamic',
              endpoint: 'quick/search-generalCode',
              payload: {
                filters: { codeType: 'ORMNature' },
                sortBy: 'codeValue',
                sortOrder: 'asc'
              },
              optionLabel: 'codeValue',
              optionValue: 'id'
            }
          },
          {
            name: 'ormPlace',
            label: 'label.ormPlace',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'text',
              editable: true
            },
            placeholder: 'ORM Place'
          },
          {
            name: 'approxAmount',
            label: 'label.approxAmount',
            colClass: 'col-span-12 md:col-span-4',
            config: {
              type: 'number',
              editable: true
            },
            placeholder: 'Approx Amount'
          },
          {
            name: 'driverComments',
            label: 'label.driverComments',
            colClass: 'col-span-12',
            config: {
              type: 'text',
              editable: true
            },
            placeholder: 'Driver Comments'
          },
          {
            name: 'fleetSupervisorRemarks',
            label: 'label.fleetSupervisorRemarks',
            colClass: 'col-span-12 md:col-span-6',
            config: {
              type: 'text',
              editable: true
            },
            placeholder: 'Fleet Supervisor Remarks'
          },
          {
            name: 'maintenanceSupervisorRemarks',
            label: 'label.maintenanceSupervisorRemarks',
            colClass: 'col-span-12 md:col-span-6',
            config: {
              type: 'text',
              editable: true
            },
            placeholder: 'Maintenance Supervisor Remarks'
          },
          {
            name: 'remark',
            label: 'label.remarks',
            colClass: 'col-span-12',
            config: {
              type: 'textarea',
              editable: true
            },
            placeholder: 'Remarks'
          }
        ]
      },
      {
        group: 'group.partsList',
        fields: [
          {
            name: 'parts',
            label: 'label.partsList',
            colClass: 'col-span-12',
            config: {
              type: 'tabular',
              editable: true,
              tabular: {
                columns: [
                  {
                    name: 'itemGroupId',
                    label: 'label.itemGroup',
                    colClass: 'col-span-4',
                    type: 'select',
                    unique: true,
                    config: {
                      editable: true,
                      validations: { required: true },
                      errorMessages: { required: 'Item Group is required' }
                    },
                    options: {
                      type: 'dynamic',
                      endpoint: 'itemGroup/search-itemGroup',
                      payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                      optionLabel: 'nameCode',
                      optionValue: 'id'
                    },
                    placeholder: 'Select Item Group'
                  },
                  {
                    name: 'itemSubGroupId',
                    label: 'label.itemSubGroup',
                    colClass: 'col-span-4',
                    type: 'select',
                    unique: true,
                    config: {
                      editable: true
                    },
                    options: {
                      type: 'dependent',
                      endpoint: 'itemSubGroup/search-itemSubGroup',
                      parentField: 'itemGroupId',
                      payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                      optionLabel: 'nameCode',
                      optionValue: 'id'
                    },
                    placeholder: 'Select Item Sub Group'
                  },
                  {
                    name: 'itemId',
                    label: 'label.item',
                    colClass: 'col-span-4',
                    type: 'select',
                    unique: true,
                    config: {
                      editable: true,
                      validations: { required: true },
                      errorMessages: { required: 'Item is required' }
                    },
                    options: {
                      type: 'dependent',
                      endpoint: 'item/search-item',
                      parentField: 'itemSubGroupId',
                      payload: { sortBy: 'nameCode', sortOrder: 'asc' },
                      optionLabel: 'nameCode',
                      optionValue: 'id'
                    },
                    placeholder: 'Select Item'
                  },
                  {
                    name: 'qty',
                    label: 'label.qty',
                    colClass: 'col-span-4',
                    type: 'number',
                    validations: { required: true, min: 1 },
                    errorMessages: { required: 'Qty is required' },
                    placeholder: 'e.g. 1'
                  },
                  {
                    name: 'oldPartsRequired',
                    label: 'label.oldPartsRequired',
                    type: 'checkbox',
                    hidden: true,
                    config: {
                      defaultValue: true
                    }
                  }
                ],
                allowAdd: true,
                allowEdit: true,
                allowDelete: true
              }
            }
          }
        ]
      }
    ];
  }
}
