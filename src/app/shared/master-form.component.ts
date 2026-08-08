import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, Input, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DynamicFormComponent } from './dynamic-form/dynamic-form.component';
import { MasterFieldConfigService } from './services/master-field-config.service';
import { MasterApiService } from './services/master-api.service';
import { UtilityService } from '../layout/service/utility.service';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DRIVER_COUNSELLING_ENDPOINTS, DRIVER_MASTER_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-master-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DynamicFormComponent],
  // providers: [MasterFieldConfigService],
  template: `
    <app-dynamic-form
      *ngIf="isAddMode||showPage"
      [fields]="fields"
      [initialValue]="initialValue"
      [submitLabel]="submitLabel"
      [returnUrl]="returnUrl"
      [master]="master"
      [isAddMode]="isAddMode"
      [isEditMode]="!isAddMode && !viewOnly"
      [isViewMode]="viewOnly"
      [showSubmitButton]="showSubmitButton"
      [viewOnly]="viewOnly"
      (formSubmit)="formSubmit($event)"
      (formSaveAndStay)="onFormSaveAndStay($event)"
      (formCancel)="formCancel()"
      (submitConfirmed)="onSubmitConfirmed($event)"
    ></app-dynamic-form>
  `
})
export class MasterFormComponent implements OnInit {
  @ViewChild(DynamicFormComponent) dynamicFormRef!: DynamicFormComponent;
  fields: any[] = [];
  initialValue: any = {};
  submitLabel = 'Save';
  returnUrl: string = '/dashboards';
  master: string = '';
  isAddMode: boolean = false;
  showSubmitButton: boolean = false;
  private isSubmitting = false;
  viewOnly: boolean = false;
  showPage: boolean = true;
  @Input() selectedData: any = null;
  @Input() masterType: string = '';
  @Input() isReadOnly: boolean = false;
  @Input() fromUrl: string = '';
  private readonly cdr: ChangeDetectorRef;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private configService: MasterFieldConfigService,
    private masterApiService: MasterApiService,
    private utilityService: UtilityService,
    cdr: ChangeDetectorRef
  ) {
    this.cdr = cdr;
    const nav: any = this.router.getCurrentNavigation();
    if (nav?.extras?.info) {
      // Handle navigation with extras (from Add/Edit/View buttons)
      this.master = nav.extras.info['master'] || this.masterType;
      const options = nav.extras.info['options'] || {};
      this.fields = this.configService.getFields(this.master) || [];
      this.initialValue = this.resolveLinkedFields(nav.extras.info['initialValue'] || this.selectedData || {});
      (this.fields as any[]).forEach((group: any) => {
        (group.fields as any[]).forEach((field: any) => {
          const idKey = field.config?.mappingIdKey || 'id';
          const labelKey = field.options?.optionLabel || 'nameCode';
          if (field.config?.type === 'multi-select') {
            this.initialValue = this.handleMultiSelect(
              this.initialValue,
              field.name,
              idKey,
              labelKey
            );
          }
        });
      });
      this.returnUrl = nav.extras.info['returnUrl'] || this.fromUrl || '/dashboards';
      this.viewOnly = !!nav.extras.info['viewOnly'] || this.isReadOnly;
      const action = (this.initialValue && Object.keys(this.initialValue).length) ? 'Update' : 'Save';
      this.isAddMode = !(this.initialValue && Object.keys(this.initialValue).length);
      this.submitLabel = `${action}`;
      this.showSubmitButton = !!options.showSubmitButton;
      const master = this.masterConfig[this.master] || {};
      if (Object.keys(master).length) this.getMasterData(master);
    } else {
      // Handle direct URL access - extract master from URL path
      const urlSegments = this.router.url.split('/');

      const masterIndex = urlSegments.findIndex(segment =>
        ['state', 'district', 'region', 'country', 'city', 'zone', 'subzone', 'postalCode', 'suburb', 'user-branch', 'mapping',
          'item', 'article', 'packing-material', 'equipment', 'customerContract', 'cusGhuMap', 'status', 'transaction',
          'client', 'user', 'company', 'role', 'roleComponent', 'component', 'application', 'sub-process', 'vehicle-event',
          'language', 'financialYear', 'activityMaster', 'processLevel', 'roleBasedDataSecurity', 'oda', 'systemLevel', 'job', 'access-management', 'accessManagement',
          'transport-route', 'service-network', 'branch', 'ship-point', 'driver', 'carrier', 'schedule', 'api', 'problem-type', 'product-model', 'ledgerConfig',
          'customer', 'vendor', 'billing-party', 'ghu', 'quick-code', 'prefix', 'vehicle-type', 'vehicle', 'instruction', 'employee', 'happay-master',
          'itemGroup', 'itemSubGroup', 'department', 'stockTrasnfer', 'defaultComponent', 'PR', 'rfq', 'stock transfer', 'trailer', 'tyre-item', 'tyre',
          'account-head', 'account-group', 'account-sub-group', 'account', 'store', 'workEngine', 'baytransfer', 'onHand', 'po', 'trip', 'codeType', 'tripAdvanceBudgetMatrix', 'dailyFuelRate', "skill", "mechanic", "work-item-skill-mapping", "preventive-schedule", "orm", "item-work-group", "sla-master", "tripExpense", "ai-document-type", "ai-sub-document-type"].includes(segment)
      );

      if (masterIndex !== -1) {
        this.master = urlSegments[masterIndex];
        this.fields = this.configService.getFields(this.master) || [];
        this.initialValue = {};
        this.isAddMode = true;
        this.submitLabel = `Add ${this.master.charAt(0).toUpperCase() + this.master.slice(1)}`;
        // For direct access, try to construct a reasonable return URL
        this.returnUrl = '/' + urlSegments.slice(0, masterIndex + 1).join('/');
      } else {
        const url = this.fromUrl || '/dashboards';
        //  this.router.navigate([url]);
      }
    }

    this.cdr.markForCheck();
  }
  ngOnInit() {
    if (this.selectedData?.id) {
      this.master = this.masterType;
      this.fields = this.configService.getFields(this.master) || [];
      this.initialValue = this.resolveLinkedFields(this.selectedData || {});
      this.returnUrl = this.fromUrl || '/dashboards';
      this.viewOnly = this.isReadOnly;
      const master = this.masterConfig[this.master] || {};
      this.returnUrl = this.fromUrl || this.returnUrl;
      if (Object.keys(master).length) this.getMasterData(master);
    }

    this.cdr.markForCheck();
  }

  handleMultiSelect(obj: any, arrayKey: string, idKey: string = 'id', labelKey?: string): any {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const value = obj[arrayKey];

    if (
      Array.isArray(value) &&
      value.length > 0 &&
      typeof value[0] === 'object' &&
      value[0] !== null
    ) {
      obj[arrayKey] = value
        .map(item => item?.[idKey])
        .filter(id => id !== undefined && id !== null)
        .map(String);
      if (labelKey) {
        const derivedBase = idKey.endsWith('Id') ? idKey.replace(/Id$/, '') : idKey;
        obj[`${arrayKey}Options`] = value.map(item => ({
          value: item?.[idKey],
          label: item?.[derivedBase]?.[labelKey],
          id: item?.[idKey],
          [labelKey]: item?.[derivedBase]?.[labelKey],
          data: { ...item?.[derivedBase], id: item?.[idKey], [labelKey]: item?.[derivedBase]?.[labelKey] }
        }));
      }
    }
    return obj;
  }

  private resolveLinkedFields(data: any): any {
    if (!data) return data;
    const flatFields = this.fields.reduce((acc: any[], group: any) => {
      if (group.fields && Array.isArray(group.fields)) {
        return acc.concat(group.fields);
      }
      return acc.concat(group);
    }, []);

    const getValueByPath = (obj: any, path: string) => {
      if (!obj || !path) return undefined;
      return path.split('.').reduce((acc: any, part: string) => {
        if (acc === undefined || acc === null) return undefined;
        return acc[part];
      }, obj);
    };

    flatFields.forEach((field: any) => {
      if (field.linkedField && (data[field.name] === undefined || data[field.name] === null || data[field.name] === '')) {
        const val = getValueByPath(data, field.linkedField);
        if (val !== undefined && val !== null) {
          data[field.name] = val;
        }
      }
    });
    return data;
  }


  masterConfig: any = {
    'ai-document-type': {
      endpoint: 'aiDocumentType/details-documentType'
    },
    'ai-sub-document-type': {
      endpoint: 'aiDocumentSubType/details-documentSubType',
      payload: {
        include: {
          documentType: {
            select: { id: true, name: true, code: true }
          }
        }
      },
      responseTransform: (data: any) => {
        if (data && data.documentType) {
          data.documentTypeId = data.documentType.id;
          data.documentTypeIdOptions = [{
            id: data.documentType.id,
            name: data.documentType.name
          }];
        }
        return data;
      }
    },
    'item': {
      endpoint: 'item/details-item',
      payload: {
        include: {
          oem: {
            select: {
              nameCode: true
            }
          },
          goodsService: {
            select: {
              codeValue: true
            }
          },
          itemType: {
            select: {
              codeValue: true
            }
          },
          purpose: {
            select: {
              codeValue: true
            }
          },
          workGroup: {
            select: {
              id: true,
              itemWorkGroup: {
                select: {
                  id: true,
                  codeValue: true
                }
              }
            }
          },
          workSubGroup: { select: { itemWorkSubGroup: { select: { codeValue: true } } } },
          itemGroup: {
            select: {
              nameCode: true
            }
          },
          itemSubGroup: {
            select: {
              nameCode: true
            }
          },
          invTrackingMethod: {
            select: {
              codeValue: true
            }
          },
          assetType: {
            select: {
              codeValue: true
            }
          },
          fsnCategory: {
            select: {
              codeValue: true
            }
          },
          depreciationMethod: {
            select: {
              codeValue: true
            }
          },
          hsnSacCode: {
            "select": {
              "hsnSacCode": true
            }
          },
          "usedInItemCode": {
            "select": {
              "nameCode": true
            }
          }
        }
      }
    },
    'tripExpense': {
      endpoint: 'tripExpenseRequest/details-tripExpenseRequest',
      payload: {
        include: {
          trip: true
        }
      }
    },
    'PR': {
      endpoint: 'pr/details-pr',
      payload: {
        include: {
          department: { select: { nameCode: true } },
          priority: { select: { codeValue: true } },
          status: { select: { codeValue: true } },
          itemGroup: { select: { nameCode: true } },
          requiredBranch: {
            select: {
              nameCode: true
            }
          },
          prDetails: {
            include: {
              itemSubGroup: { select: { nameCode: true } },
              item: { select: { nameCode: true } },
              preferredVendor: { select: { nameCode: true } }
            }
          }
        },
      }
    },
    'rfq': {
      endpoint: 'rfq/details-rfq',
      payload: {
        include: {
          status: { select: { codeValue: true } },
          department: { select: { nameCode: true } },
          itemGroup: { select: { nameCode: true } },
          deliveryLocation: { select: { nameCode: true } },
          prRfqLinks: {
            include: {
              pr: {
                select: { prNumber: true }
              }
            }
          },
          rfqSupplier: {
            include: {
              rfqResponse: true,
              vendor: { select: { nameCode: true, name: true, address1: true } }
            }
          },
          rfqItem: {
            include: {
              itemSubGroup: { select: { nameCode: true } },
              item: {
                select: {
                  nameCode: true,
                  hsnSacCode: true,
                }
              }
            }
          }
        },
      }
    },
    'po': {
      endpoint: 'po/details-po',
      payload: {
        include: {
          branch: { select: { nameCode: true } },
          deliveryStore: { select: { storeName: true } },
          vendor: { select: { nameCode: true } },
          itemNature: { select: { codeValue: true } },
          itemGroup: { select: { nameCode: true } },
          paymentTerm: { select: { name: true } },
          paymentMode: { select: { codeValue: true } },
          deliveryMode: { select: { codeValue: true } },
          status: { select: { codeValue: true } },
          poPaymentStatus: { select: { codeValue: true } },
          PODetails: {
            include: {
              lineStatus: { select: { codeValue: true } },
              itemSubGroup: { select: { nameCode: true } },
              item: {
                select: {
                  nameCode: true,
                  hsnSacCode: true,
                }
              }
            }
          }
        }
      }
    },
    'vendor': {
      endpoint: 'vendor/details-vendor',
      payload: {
        include: {
          company: { select: { nameCode: true } },
          postalCode: { select: { code: true } },
          state: { select: { nameCode: true } },
          city: { select: { name: true } },
          country: { select: { nameCode: true } },
          vendorTypes: {
            include: {
              type: { select: { codeValue: true } }
            }
          },
          associatedBranches: {
            include: { branch: { select: { nameCode: true } } }
          },
          status: { select: { codeValue: true } },
          vendorRating: { select: { codeValue: true } },
          vendorBranches: {
            include: {
              state: { select: { nameCode: true } },
            }
          },
          bankDetails: {
            include: {
              bankName: { select: { codeValue: true } }
            }
          }
        }
      }
    },
    'mechanic': {
      endpoint: 'mechanicMaster/details-mechanicMaster',
      payload: {
        include: {
          workGroup: {
            select: {
              id: true,
              description: true,
              itemWorkGroup: { select: { id: true, codeValue: true } }
            }
          },
          skillMatrix: {
            select: {
              id: true,
              skillLevel: { select: { id: true, codeValue: true } },
              workSubGroup: {
                select: {
                  id: true,
                  itemWorkSubGroup: { select: { id: true, codeValue: true } }
                }
              },
              fromDate: true,
              toDate: true
            }
          },
          employee: { select: { id: true, nameCode: true } }
        }
      },
      responseTransform: (data: any) => {
        if (data) {
          if (data.workGroup) {
            data.workGroupId = data.workGroup.id;
            data.workGroupIdOptions = [{
              id: data.workGroup.id,
              displayLabel: data.workGroup.description || data.workGroup.itemWorkGroup?.codeValue || ''
            }];
          }
          if (Array.isArray(data.skillMatrix)) {
            data.skillMatrix.forEach((item: any) => {
              if (item.workSubGroup) {
                item.workSubGroupId = item.workSubGroup.id;
                item.workSubGroupIdOptions = [{
                  id: item.workSubGroup.id,
                  codeValue: item.workSubGroup.itemWorkSubGroup?.codeValue
                }];
              }
            });
          }
        }
        return data;
      }
    },
    'work-item-skill-mapping': {
      endpoint: 'workItemSkillMapping/details-workItemSkillMapping',
      payload: {
        "include": {
          "workGroup": {
            "select": {
              "itemWorkGroup": {
                "select": {
                  "moduleName": true,
                  "codeType": true,
                  "codeValue": true,
                  "description": true
                }
              }
            }
          },
          "maintenanceWorkItems": {
            "select": {
              "workItemDescription": true,
              "workSubGroup": {
                "select": {
                  "id": true,
                  "itemWorkSubGroup": true
                }
              },
              "workItem": {
                "select": {
                  "id": true,
                  "itemId": true,
                  "itemCode": true,
                  "itemName": true,
                  "nameCode": true
                }
              },
              "skills": {
                "select": {
                  "skill": {
                    "select": {
                      "codeValue": true,
                      "id": true
                    }
                  }
                }
              },
              "maintenanceWorkGroup": true
            }
          }
        }
      },
      responseTransform: (data: any) => {
        if (data && Array.isArray(data.maintenanceWorkItems)) {
          data.maintenanceWorkItems.forEach((item: any) => {
            if (item.workSubGroup) {
              item.workSubGroupId = item.workSubGroup.id;
              item.workSubGroupIdOptions = [{
                id: item.workSubGroup.id,
                codeValue: item.workSubGroup.itemWorkSubGroup?.codeValue
              }];
            }
            if (item.workItem) {
              item.workItemId = item.workItem.id;
              item.workItemIdOptions = [{
                id: item.workItem.id,
                nameCode: item.workItem.nameCode || item.workItem.itemCode || item.workItem.itemName
              }];
            }
            if (item.skills && Array.isArray(item.skills)) {
              item.skills = item.skills.map((s: any) => ({
                id: s.skill?.id,
                codeValue: s.skill?.codeValue
              }));
            }
          });
        }
        return data;
      }
    },
    'preventive-schedule': {
      endpoint: 'pmScheduleHeader/details-pmScheduleHeader',
      payload: {
        include: {
          details: {
            select: {
              workItem: true,
              workGroup: {
                select: {
                  id: true,
                  itemWorkSubGroup: {
                    select: { id: true, codeValue: true }
                  }
                }
              },
              everyRunKm: true,
              periodDays: true,
              mandatory: true
            },
          }
        }
      },
      responseTransform: (data: any) => {
        if (data && Array.isArray(data.details)) {
          data.details.forEach((item: any) => {
            if (item.workGroup) {
              item.workGroupId = item.workGroup.id;
              item.workGroupIdOptions = [{
                id: item.workGroup.id,
                codeValue: item.workGroup.itemWorkSubGroup?.codeValue || ''
              }];
            }
            if (item.workItem) {
              item.workItemId = item.workItem.id;
              item.workItemIdOptions = [{
                id: item.workItem.id,
                nameCode: item.workItem.nameCode || item.workItem.itemName || item.workItem.itemCode || ''
              }];
            }
          });
        }
        return data;
      }
    },
    'orm': {
      endpoint: 'onRoadMaintenance/details-onRoadMaintenance',

      payload: {
        "include": {
          nearestCity: { "select": { "id": true, "nameCode": true } },
          "attachments": true,
          "parts": {
            "select": {
              "qty": true,
              "itemSubGroup": {
                "select": {
                  "nameCode": true,
                  "id": true
                }
              },
              "itemGroup": {
                "select": {
                  "nameCode": true,
                  "id": true
                }
              },
              "item": {
                "select": {
                  "nameCode": true,
                  "id": true
                }
              },
              "oldPartsRequired": true
            }
          },
          "ormNature": {
            "select": {
              "codeValue": true
            }
          },
          "ormType": {
            "select": {
              "codeValue": true
            }
          },
          "vehicle": {
            "select": {
              "fleetTraffic": {
                "select": {
                  "fleetTrafficName": true,
                  "fleetSupervisor": true,
                  "email": true
                }
              }
            }
          },
          "driver": {
            "select": {
              "id": true,
              "name": true,
              "code": true,
              "nameCode": true
            }
          },
          "workGroup": {
            "select": {
              "id": true,
              "itemWorkSubGroup": {
                "select": {
                  "id": true,
                  "codeValue": true,
                  "codeType": true
                }
              }
            }
          }
        }
      },
      responseTransform: (data: any) => {
        if (data) {
          if (data.workGroup) {
            data.workGroupId = data.workGroup.id;
            data.workGroupIdOptions = [{
              id: data.workGroup.id,
              codeValue: data.workGroup.itemWorkSubGroup?.codeValue || ''
            }];
          } else if (data.jobGroup) {
            data.workGroupId = data.jobGroup.id;
            data.workGroupIdOptions = [{
              id: data.jobGroup.id,
              codeValue: data.jobGroup.codeValue || ''
            }];
          }
          if (data.workItem) {
            data.workItemId = data.workItem.id;
            data.workItemIdOptions = [{
              id: data.workItem.id,
              nameCode: data.workItem.nameCode || data.workItem.itemName || data.workItem.itemCode || ''
            }];
          }
          if (data.nearestCity) {
            data.nearestCityId = data.nearestCity.id;
            data.nearestCityIdOptions = [{
              id: data.nearestCity.id,
              name: data.nearestCity.name || ''
            }];
          }
        }
        return data;
      }
    },
    'vehicle': {
      endpoint: 'vehicle/details-vehicle',
      payload: {
        include: {
          vehicleStatus: { select: { codeValue: true } },
          vehicleType: { select: { vehicleType: true } },
          segment: { select: { codeValue: true } },
          fleetTraffic: { select: { fleetTrafficName: true } },
          controllingLocation: { select: { nameCode: true } },
          vendor: { select: { id: true, nameCode: true } },
          company: { select: { id: true, nameCode: true } },
          documents: true,
          tyres: true,
          gpsDevices: {
            include: {
              vendor: { select: { nameCode: true } }
            }
          },
          insurances: {
            include: {
              insuranceVendor: { select: { nameCode: true } },
              claimStatus: { select: { codeValue: true } },
              insuranceType: { select: { codeValue: true } }
            }
          },
          ownershipHistories: true,
          preferredCustomers: {
            include: {
              customer: { select: { nameCode: true } }
            }
          }
        }
      }
    },
    'item-work-group': {
      endpoint: 'itemWorkGroup/details-itemWorkGroup',
      payload: {
        include: {}
      }
    },
    'driverCounselling': {
      endpoint: DRIVER_COUNSELLING_ENDPOINTS.GET_DETAIL,
      payload: {
        include: {
          vehicle: { select: { vehicleNumber: true } },
          docType: { select: { codeValue: true } },
          driver: { select: { nameCode: true } },
          documents: true
        }
      }
    },
    'driver': {
      endpoint: DRIVER_MASTER_ENDPOINTS.GET_DETAIL,
      payload: {
        include: {
          tempCity: { select: { name: true } },
          tempCountry: { select: { name: true } },
          tempState: { select: { name: true } },
          tempPincode: { select: { code: true } },
          permCity: { select: { name: true } },
          permCountry: { select: { name: true } },
          permState: { select: { name: true } },
          permPincode: { select: { code: true } },
          status: { select: { codeValue: true } },
          vehicleMaster: { select: { vehicleNumber: true } },
          licenseType: { select: { codeValue: true } },
          employmentType: { select: { codeValue: true } },
          documents: true
        }
      }
    },
    'skill': {
      endpoint: 'skillMaster/details-skillMaster',
      payload: {
        include: {
          "workGroup": {
            "include": {
              "itemWorkGroup": true
            }
          },
          details: {
            include: {
              workSubGroup: {
                include: {
                  itemWorkSubGroup: true
                }
              },
              skillSets: {
                include: {
                  skillSet: true
                }
              }
            }
          }
        }
      },
      responseTransform: (data: any) => {
        if (data) {
          if (data.workGroup) {
            data.workGroupIdOptions = [{
              id: data.workGroup.id,
              displayLabel: data.workGroup.description || data.workGroup.itemWorkGroup?.codeValue || '',
              description: data.workGroup.description,
              itemWorkGroup: data.workGroup.itemWorkGroup
            }];
          }
          if (Array.isArray(data.details)) {
            data.details.forEach((detail: any) => {
              if (detail.workSubGroup) {
                detail.workSubGroup = {
                  id: detail.workSubGroup.id,
                  codeValue: detail.workSubGroup.itemWorkSubGroup?.codeValue || '',
                  codeType: detail.workSubGroup.itemWorkSubGroup?.codeType || ''
                };
              }
              if (Array.isArray(detail.skillSets)) {
                detail.skillSets = detail.skillSets.map((ss: any) => ({
                  id: ss.skillSetId,
                  skillSetId: ss.skillSetId,
                  codeValue: ss.skillSet?.codeValue || '',
                  codeType: ss.skillSet?.codeType || 'SkillSet'
                }));
              }
            });
          }
        }
        return data;
      }
    }

  };

  getMasterData(master: any) {
    this.showPage = false;
    const id = this.initialValue?.id;
    if (!id) {
      this.cdr.markForCheck();
      return;
    }
    const { endpoint, payload } = master;
    this.getMaster(endpoint, id, payload).subscribe({
      next: (res) => {
        let data = res?.data?.data || {};
        if (master.responseTransform) {
          data = master.responseTransform(data);
        }
        this.initialValue = this.resolveLinkedFields(data);
        (this.fields as any[]).forEach((group: any) => {
          (group.fields as any[]).forEach((field: any) => {
            const idKey = field.config?.mappingIdKey || 'id';
            const labelKey = field.options?.optionLabel || 'nameCode';
            if (field.config?.type === 'multi-select') {
              this.initialValue = this.handleMultiSelect(
                this.initialValue,
                field.name,
                idKey,
                labelKey
              );
            }
          });
        });
        this.showPage = true;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error(`Error fetching master data`, err);
        this.showPage = true;
        this.cdr.markForCheck();
      }
    });
  }

  getMaster(endpoint: string, id: string, payload: any): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${endpoint}/${id}`,
      payload
    );
  }

  onFormSaveAndStay(value: any) {
    if (this.isSubmitting) { return; }
    this.isSubmitting = true;
    this.masterApiService.addMaster(this.master, value).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        this.dynamicFormRef?.onReset();
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isSubmitting = false;
        this.cdr.markForCheck();
      }
    });
  }

  formSubmit(value: any) {
    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const id = this.initialValue?.id;

    if (id) {
      // Update existing record
      this.masterApiService.updateMaster(this.master, id, value).subscribe({
        next: (res: any) => {
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    } else {
      // Add new record
      this.masterApiService.addMaster(this.master, value).subscribe({
        next: (res: any) => {
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    }
  }

  //  Submit button handler 
  onSubmitConfirmed(value: any) {
    if (this.isAddMode) {
      this.isSubmitting = true;
      this.masterApiService.addMaster(this.master, value).subscribe({
        next: (res: any) => {
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    }
    else {
      this.isSubmitting = true;
      this.masterApiService.updateMaster(this.master, this.initialValue?.id, value).subscribe({
        next: (res: any) => {
          this.router.navigate([this.getMasterListRoute()]);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    }
  }
  formCancel() {
    this.router.navigate([this.getMasterListRoute()]);
  }

  private getMasterListRoute(): string {
    const masterRouteMap: { [key: string]: string } = {
      'zone': '/operations/geo/zone',
      'subzone': '/operations/geo/sub-zone',
      'city': '/masterData/operation/city',
      'state': '/masterData/operation/state',
      'country': '/masterData/operation/country',
      'region': '/operations/geo/region',
      'suburb': '/operations/geo/suburb',
      'postalCode': '/operations/geo/postal-code',
      'role': '/masterData/global/role',
      'roleComponent': '/masterData/global/role-component',
      'component': '/masterData/global/menu-master',
      'defaultComponent': '/masterData/global/menu-permission',
      'userBranch': '/master/org/user-branch',
      'systemLevel': '/master/config/master-configs',
      'oda': '/masterData/operation/oda',
      'processLevel': '/master/config/master-configs',
      'roleBasedDataSecurity': '/master/config/master-configs',
      'language': '/master/config/master-configs',
      'financialYear': '/master/config/master-configs',
      'activityMaster': '/masterData/operation/activity',
      'job': '/master/config/job',
      'access-management': '/master/config/access-management',
      'accessManagement': '/master/config/master-configs',
      'stationary': '/master/config/stationary',
      'consignor-consignee': '/master/config/consignor-consignee',
      'material': '/master/config/material',
      'service': '/master/config/service',
      'quickCode': '/masterData/global/quick-code',
      'client': '/masterData/global/client',
      'company': '/masterData/admin/company',
      'user': '/master/org/user',
      'branch': '/masterData/admin/branch',
      'ship-point': '/masterData/operation/ship-point',
      'customer': '/masterData/creditControl/customer',
      'vendor': '/masterData/account/vendor',
      'billing-party': '/masterData/creditControl/billing-party',
      'customerContract': '/masterData/creditControl/customer-contract',
      'payment-terms': '/masterData/creditControl/paymentTerm',
      'ghu': '/masterData/inventory/ghu',
      'cusGhuMap': '/masterData/creditControl/cus-ghu-map',
      'item': '/masterData/inventory/item',
      'article': '/masterData/inventory/article',
      'service-job-map': '/master/config/service-job-map',
      'customerGroup': '/masterData/creditControl/customer-group',
      'prefix': '/masterData/admin/document-numbering',
      'vehicle-type': '/masterData/fleet/vehicle-type',
      'vehicle': '/masterData/fleet/vehicle',
      'trailer': '/masterData/fleet/trailer',
      'instruction': '/masterData/operation/instruction',
      'department': '/masterData/global/department',
      'PR': '/procurement/purchaserequisition',
      'rfq': '/procurement/rfq',
      'account-head': '/masterData/finance/account-head',
      'account-group': '/masterData/finance/account-group',
      'account-sub-group': '/masterData/finance/account-sub-group',
      'account': '/masterData/finance/account',
      'store': '/masterData/inventory/store',
      'workEngine': '/master/config/master-configs',
      'baytransfer': '/master/org/bayMaster',
      'onHand': '/masterData/inventory/onhand',
      'po': '/procurement/po',
      'trip': '/master/org/trip',
      'codeType': '/masterData/global/quick-code',
      'fleetTraffic': '/masterData/fleet/fleet-traffic',
      'HSN Code': '/masterData/inventory/hsncode',
      'employee': '/master/config/employee',
      'gsrn': '/procurement/gsrn',
      'dailyFuelRate': '/masterData/fleet/daily-fuel-rate',
      'tripAdvanceBudgetMatrix': '/masterData/fleet/trip-advance-budget-matrix',
      'carrier': '/master/config/carrier',
      'schedule': '/master/config/schedule',
      'application': '/masterData/supportTicket/application',
      'sub-process': '/masterData/supportTicket/support-ticket-setup',
      'status': '/master/config/master-configs',
      'api': '/ai/api-module',
      'problem-type': '/masterData/supportTicket/problem-type',
      'vehicle-event': '/masterData/fleet/vehicle-event',
      'transaction': '/master/config/master-configs',
      'mapping': '/masterData/fleet/vehicle-mapping',
      'driverCounselling': '/masterData/fleet/driverCounselling',
      'autoMailConfig': '/master/config/auto-mail-config',
      'skill': '/master/skill',
      'mechanic': '/masterData/fleet-maintenance/mechanic',
      'work-item-skill-mapping': '/masterData/fleet-maintenance/work-item-skill-mapping',
      'preventive-schedule': '/masterData/fleet-maintenance/preventive-schedule',
      'orm': '/fleet-maintenance/orm',
      'item-work-group': '/masterData/fleet-maintenance/item-work-group',
      'product-model': '/masterData/fleet/product-model',
      'ledgerConfig': '/masterData/finance/ledger-config',
      'happay-master': '/masterData/fleet/happay-master',
      'tyre-item': '/masterData/fleet-maintenance/tyre-item',
      'tyre': '/masterData/fleet-maintenance/tyre-master',
      'inventory-status': '/masterData/global/inventory-status',
      'stock-status': '/masterData/global/stock-status',
      'ai-document-type': '/ai/ai-document-type',
      'ai-sub-document-type': '/ai/ai-sub-document-type'
    };

    return masterRouteMap[this.master] || this.returnUrl;
  }
}
