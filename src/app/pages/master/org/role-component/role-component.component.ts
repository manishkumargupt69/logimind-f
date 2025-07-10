import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';

@Component({
  selector: 'app-role-component',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './role-component.component.html',
  styleUrl: './role-component.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class RoleComponentComponent {

      private router = inject(Router);
      private confirmationService = inject(ConfirmationService);
      private utilityService = inject(UtilityService);
      private orgService = inject(OrgService);
    
      rowData: any[] = [];
      totalItems: number = 0;
      lastPayload: any = { page: 1, limit: 10, search: '' };
    
      columnDefs = [
        {
          field: 'componentId',
          headerName: 'Component Name',
          valueGetter: (params: any) => params.data?.component?.componentName,
          filter: true,
          sortable: true
        },
        {
          field: 'roleId',
          headerName: 'Role Name',
          valueGetter: (params: any) => params.data?.role?.roleName,
          filter: true,
          sortable: true
        }
      ];
      defaultColDef = {
        resizable: true,
        editable: true,
        sortable: true,
        filter: true,
        flex: 1,
        minWidth: 150
      };
    
      // theme = themeQuartz.withParams({ accentColor: 'blue' });
      gridOptions = {
        rowSelection: {
          mode: 'multiRow',
          checkboxes: true,
          headerCheckbox: true
        }
      };
    
      ngOnInit() {
        this.getData(this.lastPayload);
      }
    
      onTablePayload(payload: any) {
        this.lastPayload = payload;
        this.getData(payload);
      }
    
      getData(payload: any) {
        const apiPayload = {
          page: payload.page,
          limit: payload.limit,
          ...(payload.search ? { search: { name: payload.search } } : {}),
          include : { component:true, role:true }
        };
        this.orgService.getRoleComponent(apiPayload).subscribe(response => {
          this.rowData = response?.data?.data || [];
          this.totalItems = response?.data?.totalRecords || 0;
        });
      }
    
      addData() {
        this.router.navigate(['/role-component-form']);
      }
    
      editData(row: any) {
        if (row) {
          this.utilityService.openSnackBar('Please select a row to edit.');
        } else {
          this.router.navigate(['/role-component-form'], { queryParams: { id: row.id } });
        }
      }
    
      confirmDelete(id: any) {
        console.log('Delete called with id:', id);
        if (!id) {
          this.utilityService.openSnackBar('Please select a row to delete.');
          return;
        }
        this.confirmationService.confirm({
          message: 'Are you sure you want to delete this role component?',
          header: 'Delete Confirmation',
          icon: 'pi pi-exclamation-triangle',
          accept: () => {
            this.orgService.deleteRoleComponent(id).subscribe({
              next: (response) => {
                this.getData(this.lastPayload);
              },
              error: (err) => {
                console.error('Delete API error:', err);
              }
            });
          }
        });
      }
    
  }