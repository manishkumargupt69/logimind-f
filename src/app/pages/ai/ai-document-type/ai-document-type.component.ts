import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import { AiService } from '../ai.service';

@Component({
  selector: 'app-ai-document-type',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './ai-document-type.component.html',
  styleUrl: './ai-document-type.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class AiDocumentTypeComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private aiService = inject(AiService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = true;
  showEdit = true;
  showDelete = true;
  showView = true;
  showSubDocumentForm = true;
  moduleName = 'AI';
  componentName = 'AI Document Type';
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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.aiService.getAiDocumentTypes(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      }
      this.setToolbarPermissions();
    });
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const mod = this.moduleName || 'AI';
    const comp = this.componentName || 'AI Document Type';
    const permissions = this.roleManagementService.getPermissionsForComponent(mod, comp);
    if (Array.isArray(permissions) && permissions.length > 0) {
      this.showView = permissions.includes('read');
      this.showAdd = permissions.includes('write') || permissions.includes('create');
      this.showEdit = permissions.includes('write') || permissions.includes('update');
      this.showDelete = permissions.includes('delete');
      this.showSubDocumentForm = permissions.includes('write') || permissions.includes('create') || permissions.includes('update');
    } else {
      this.showView = true;
      this.showAdd = true;
      this.showEdit = true;
      this.showDelete = true;
      this.showSubDocumentForm = true;
    }
  }

  onSubDocument(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a document type.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    const documentTypeId = selected?.id;

    if (!documentTypeId) {
      this.utilityService.showWarn('Invalid document type selected.');
      return;
    }

    const payload = {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filter: {
        documentTypeId: documentTypeId
      },
      filters: {
        documentTypeId: documentTypeId
      },
      include: {
        documentType: {
          select: {
            id: true,
            nameCode: true,
            name: true,
            code: true
          }
        }
      }
    };

    this.aiService.getAiSubDocumentTypes(payload).subscribe({
      next: (response) => {
        const subDocList = response?.data?.data || response?.data || [];
        if (Array.isArray(subDocList) && subDocList.length > 0) {
          const existingSubDoc = { ...subDocList[0] };
          const docTypeObj = existingSubDoc.documentType || selected;
          existingSubDoc.documentTypeId = existingSubDoc.documentTypeId || docTypeObj?.id || documentTypeId;
          existingSubDoc.documentTypeIdOptions = [{
            id: docTypeObj?.id || documentTypeId,
            name: docTypeObj?.name || docTypeObj?.nameCode || selected.name || selected.code || 'Document Type'
          }];

          this.router.navigate(['/ai/ai-sub-document-type/form'], {
            info: {
              master: 'ai-sub-document-type',
              initialValue: existingSubDoc,
              returnUrl: this.router.url
            }
          });
        } else {
          this.router.navigate(['/ai/ai-sub-document-type/form'], {
            info: {
              master: 'ai-sub-document-type',
              initialValue: {
                documentTypeId: documentTypeId,
                documentTypeIdOptions: [{
                  id: documentTypeId,
                  name: selected.name || selected.code || selected.nameCode || 'Document Type'
                }]
              },
              returnUrl: this.router.url
            }
          });
        }
      },
      error: (err) => {
        console.error('Error searching sub-document type:', err);
        this.router.navigate(['/ai/ai-sub-document-type/form'], {
          info: {
            master: 'ai-sub-document-type',
            initialValue: {
              documentTypeId: documentTypeId,
              documentTypeIdOptions: [{
                id: documentTypeId,
                name: selected.name || selected.code || selected.nameCode || 'Document Type'
              }]
            },
            returnUrl: this.router.url
          }
        });
      }
    });
  }

  getData(payload: any) {
    this.aiService.getAiDocumentTypes(this.buildPayload()).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (err) => {
        console.error('Error loading AI Document Types:', err);
      }
    });
  }

  addData() {
    this.router.navigate(['/ai/ai-document-type/form'], {
      info: {
        master: 'ai-document-type',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/ai/ai-document-type/form'], {
      info: {
        master: 'ai-document-type',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/ai/ai-document-type/form'], {
      info: {
        master: 'ai-document-type',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn('Please select at least one document type to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} document type(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.aiService.deleteAiDocumentType(idArray).subscribe({
          next: () => {
            this.utilityService.showSuccess('Document Type deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete error:', err);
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
