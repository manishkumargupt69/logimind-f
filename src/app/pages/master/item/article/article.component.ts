import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil } from 'rxjs';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
@Component({
  selector: 'app-article',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './article.component.html',
  styleUrl: './article.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ArticleComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService)


  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', orderBy: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
  exportFn = (payload: any) => this.itemService.getArticle(payload);
  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        // Store in session storage for persistence
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        // If no query params, try to get from session storage
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.getData(this.lastPayload);
    this.setToolbarPermissions();

  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }
  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }
  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : { sortBy: 'createdAt' }),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : { sortOrder: 'desc' }),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        articleCategory: { select: { codeValue: true } },
        articleLocation: { select: { codeValue: true } },
        dimensionUom: { select: { codeValue: true } },
        volumeUom: { select: { codeValue: true } },
        skills: {
          include: {
            skill: { select: { codeValue: true } }
          }
        },
        packingMaterials: {
          include: {
            item: { select: { nameCode: true } },
            requiredUom: { select: { codeValue: true } },
            stockedUom: { select: { codeValue: true } }
          }
        }
      }
    };

    this.itemService.getArticle(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/item/article/article-form'], {
      info: {
        master: 'article',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  normalizeMultiSelectFields<T extends Record<string, any>>(
    data: T,
    fieldMap: {
      [fieldName: string]: {
        idKey: string;
        nameKey: string;
      };
    }
  ): T {
    const cloned: Record<string, any> = { ...data };

    for (const fieldName in fieldMap) {
      const config = fieldMap[fieldName];
      const rawArray = cloned[fieldName];

      if (Array.isArray(rawArray)) {
        const { idKey, nameKey } = config;

        const normalized = rawArray
          .map((item: any) => {
            const id = this.deepGet(item, idKey);
            const name = this.deepGet(item, nameKey);
            return id && name ? { id, name } : null;
          })
          .filter(Boolean);

        cloned[fieldName] = normalized;
      }
    }

    return cloned as T;
  }

  private deepGet(obj: any, path: string): any {
    return path.split('.').reduce((acc, key) => {
      if (acc && typeof acc === 'object') {
        return acc[key];
      }
      return undefined;
    }, obj);
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    // Normalize ONLY the skills field here
    const normalized = this.normalizeMultiSelectFields(selected, {
      skills: {
        idKey: 'skill.id',
        nameKey: 'skill.codeValue'  // or 'skill.description' if you prefer
      }
    });

    this.router.navigate(['/master/item/article/article-form'], {
      info: {
        master: 'article',
        initialValue: normalized,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    // Normalize ONLY the skills field here
    const normalized = this.normalizeMultiSelectFields(selected, {
      skills: {
        idKey: 'skill.id',
        nameKey: 'skill.codeValue'  // or 'skill.description' if you prefer
      }
    });

    this.router.navigate(['/master/item/article/article-form'], {
      info: {
        master: 'ghu',
        initialValue: normalized,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  confirmDelete(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} article(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteArticle(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Article(s) deleted successfully.');
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting article(s).');
          }
        });
      }
    });
  }



  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
