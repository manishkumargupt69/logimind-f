import { Component, inject, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';

interface BookingTaskInstruction {
  id: string;
  remarks: string | null;
  instruction?: {
    id: string;
    name: string;
    code: string;
    nameCode: string;
    description: string;
    instructionType?: {
      id: string;
      codeValue: string;
    };
  };
}

interface BookingTaskAction {
  id: string;
  actionType: string;
  actionText: string;
  mandatory: boolean;
}

interface BookingTask {
  id: string;
  sequence: number;
  name: string;
  mandatory: boolean;
  status: string;
  remarks: string | null;
  taskInstructions?: BookingTaskInstruction[];
  taskActions?: BookingTaskAction[];
}

interface BookingJobRow {
  id: string;
  serviceName?: string;
  subServiceName?: string;
  jobName?: string;
  bookingTask?: BookingTask[];
}

@Component({
  selector: 'app-non-transport-job-execution',
  standalone: true,
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule,
    DialogModule,
    TableModule
  ],
  templateUrl: './non-transport-job-execution.component.html',
  styleUrl: './non-transport-job-execution.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class NonTransportJobExecutionComponent {
  private router = inject(Router);
  private roleManagementService = inject(RoleManagementService);
  private configService = inject(ConfigService);
  private bookingService = inject(BookingService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);


  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showPlanning = false;
  planningDialogVisible = false;
  selectedPlanningRow: BookingJobRow | null = null;
  instructionDialogVisible = false;
  actionDialogVisible = false;
  selectedInstructionTask: BookingTask | null = null;
  selectedActionTask: BookingTask | null = null;

  moduleName = '';
  componentName = '';

  columnDefs: any[] = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => this.configService.getJob(payload);

  constructor(private route: ActivatedRoute) {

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
    this.setToolbarPermissions();
  }

  executeJob(selectedRow: any): void {
    if (!selectedRow) {
      this.utilityService.showWarn(this.t('errorMessages.selectAtLeastOneRecord', 'Please select at least one record.'));
      return;
    }
    const selectedRows = Array.isArray(selectedRow) ? selectedRow : [selectedRow];
    if (selectedRows.length !== 1) {
      this.utilityService.showWarn(this.t('errorMessages.selectSingleRecordOnly', 'Please select exactly one record.'));
      return;
    }

    if (selectedRows[0]?.id) {
      const payload = {
        select: {
          serviceName: true,
          subServiceName: true,
          jobName: true,
          jobLocation: true,
          jobType: true,
          descriptions: true,
          sequence: true,
          mandatory: true,
          totalPackages: true,
          totalWeight: true,
          totalVolume: true,
          totalDistance: true,
          status: true,

          jobEquipments: {
            select: {
              remark: true,
              quantity: true,
              equipmentId: true,
              uom: true,
              equipment: {
                select: {
                  nameCode: true
                }
              },
              location: {
                select: {
                  codeValue: true
                }
              }
            }
          },

          jobResources: {
            select: {
              resourceType: true,
              baseQty: true,
              roleId: true,
              qty: true,
              remark: true,
              baseUom: true,
              role: {
                select: {
                  nameCode: true
                }
              }
            }
          },

          materialIssues: {
            select: {
              uom: true,
              quantity: true,
              itemId: true,
              item: {
                select: {
                  nameCode: true
                }
              }
            }
          },

          jobInstructions: {
            select: {
              description: true,
              instruction: {
                select: {
                  nameCode: true
                }
              }
            }
          },

          bookingTask: {
            select: {
              name: true,
              sequence: true,
              mandatory: true,
              status: true,

              taskActions: {
                select: {
                  actionType: true,
                  actionText: true,
                  mandatory: true
                }
              },

              taskInstructions: {
                select: {
                  remarks: true
                }
              }
            }
          },

          bookingRequest: {
            select: {
              bookingNo: true,
              customerPRRef: true,

              customerName: true,
              customerCode: true,

              consignorName: true,
              consignorCode: true,
              consignorAddress: true,

              consigneeName: true,
              consigneeCode: true,
              consigneeMobile: true,
              consigneeEmail: true,
              consigneeAddress: true,

              rdd: true,
              edd: true,

              totalPackages: true,
              totalWeight: true,
              totalVolume: true,
              totalDistance: true,

              isGCGenerated: true,
              isHazordous: true,
              submit: true,

              brStatus: {
                select: {
                  codeValue: true
                }
              },

              bookingBranch: {
                select: {
                  nameCode: true
                }
              },

              servingBranch: {
                select: {
                  nameCode: true
                }
              },

              deliveryBranch: {
                select: {
                  nameCode: true
                }
              },

              customerContract: {
                select: {
                  nameCode: true
                }
              },

              customer: {
                select: {
                  nameCode: true
                }
              },

              articles: {
                select: {
                  articleName: true,
                  packingRequired: true,
                  quantity: true,
                  unitPrice: true,
                  totalPrice: true,

                  article: {
                    select: {
                      packingMaterials: {
                        select: {
                          requiredUom: true,
                          requiredQty: true,
                          stockedUom: true,
                          stockedQty: true,
                          stockedToRequiredRatio: true,

                          item: {
                            select: {
                              nameCode: true
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      };

      this.bookingService.getBookingJobById(selectedRows[0].id, payload).subscribe((response) => {
        this.selectedPlanningRow = response?.data?.data || null;
        this.instructionDialogVisible = false;
        this.actionDialogVisible = false;
        this.selectedInstructionTask = null;
        this.selectedActionTask = null;
        this.planningDialogVisible = true;
      });
    }

  }

  closePlanningDialog(): void {
    this.planningDialogVisible = false;
    this.selectedPlanningRow = null;
    this.instructionDialogVisible = false;
    this.actionDialogVisible = false;
    this.selectedInstructionTask = null;
    this.selectedActionTask = null;
  }

  openInstructionsDialog(task: BookingTask): void {
    this.selectedInstructionTask = task;
    this.instructionDialogVisible = true;
  }

  closeInstructionsDialog(): void {
    this.instructionDialogVisible = false;
    this.selectedInstructionTask = null;
  }

  openActionsDialog(task: BookingTask): void {
    this.selectedActionTask = task;
    this.actionDialogVisible = true;
  }

  closeActionsDialog(): void {
    this.actionDialogVisible = false;
    this.selectedActionTask = null;
  }

  startTask(task: BookingTask): void {
    this.utilityService.showInfo(
      this.t('info.taskStartTriggered', `Start clicked for task ${task.sequence}: ${task.name}`)
    );
  }

  endTask(task: BookingTask): void {
    this.utilityService.showInfo(
      this.t('info.taskEndTriggered', `End clicked for task ${task.sequence}: ${task.name}`)
    );
  }

  hasTasks(): boolean {
    return Array.isArray(this.selectedPlanningRow?.bookingTask) && this.selectedPlanningRow!.bookingTask!.length > 0;
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  addData(): void {
    const navInfo = {
      master: 'non-transport-job-planning',
      initialValue: {},
      returnUrl: this.router.url
    };

    this.router.navigate(['/operations/non-transport-job-planning/add'], {
      info: navInfo,
      state: { info: navInfo }
    });
  }

  private setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = false
    this.showAdd = false;
    this.showEdit = false;
    this.showDelete = false;
    this.showPlanning = permissions.includes('write');
  }

  private getData(payload: any): void {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      filters: { jobType: 'NON_TRANSPORT', status: 'Due' }
    };

    this.bookingService.getAllBookingExecutionPlan(apiPayload).subscribe((response) => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }
}
