import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeoServiceService } from '../../geo-location/geo-service.service';
import { DropdownModule } from 'primeng/dropdown';
import { QuickCodeService } from '../../quickCode/quick-code.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-access-management',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule],
  templateUrl: './acess-management.component.html',
  styleUrl: './acess-management.component.scss'
})
export class AccessManagementComponent implements OnInit {
  selectedTable: string | null = null;
  selectedUser: string | null = null;

  tableList: string[] = [];
  filteredTableList: string[] = [];
  tableFilter: string = '';
  tableFilterTouched: boolean = false;

  userList: Array<{ id: string; name: string }> = [];
  filteredUserList: Array<{ id: string; name: string }> = [];
  userFilter: string = '';
  userFilterTouched: boolean = false;
  tableDropdownOptions: Array<{ label: string; value: string }> = [];

  columns: Array<{ field: string; headerName: string; selected: boolean }> = [];

  loadingTables = false;
  loadingUsers = false;
  loadingColumns = false;
  loadingSave = false;

  columnsError = false;

  // Removed alertMessage and alertClass, using snackbar instead

  userRoleDisplay = 'Users'; // <-- Default label for user section

  private quickCodeService = inject(QuickCodeService);
  private geoService = inject(GeoServiceService);
  private utilityService = inject(UtilityService);
  private router = inject(Router);

  goBack() {
    this.router.navigate(['/master/config/access-management-table']);
  }

  ngOnInit(): void {

    const loginInfo = JSON.parse(localStorage.getItem('loginInfo') || '{}');
    const user = loginInfo?.userData;

    if (user) {
      const simplifiedUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
        isAdmin: user.isAdmin
      };

      localStorage.setItem('currentUser', JSON.stringify(simplifiedUser));
    }

    this.setUserRoleLabel();
    this.fetchTableNames();
    this.fetchUsers();
  }

  setUserRoleLabel() {
    const userData = JSON.parse(localStorage.getItem('currentUser') || '{}');

    if (userData?.role?.toUpperCase() === 'SUPERADMIN') {
      this.userRoleDisplay = 'Admins';
    } else if (userData?.role?.toUpperCase() === 'ADMIN') {
      this.userRoleDisplay = 'Users';
    } else {
      this.userRoleDisplay = 'Users';
    }
  }

  fetchTableNames() {
    this.loadingTables = true;
    const payload = {
      filters: { codeType: 'Table' },
      select: { codeValue: true },
      page: 1,
      limit: 1000000
    };

    this.quickCodeService.getQuickCode(payload).subscribe({
      next: (res: any) => {
        this.loadingTables = false;
        const items = res?.data?.data || res?.data || [];
        this.tableList = items.map((item: any) => item.codeValue).filter((v: string) => !!v);
        this.tableDropdownOptions = this.tableList.map(t => ({ label: t, value: t }));
        this.filteredTableList = [...this.tableList];
      },
      error: (err: any) => {
        this.loadingTables = false;
        this.utilityService.openSnackBar('Failed to load tables.', 'error');
      }
    });
  }

  filterTables() {
    this.tableFilterTouched = true;
    const filter = this.tableFilter.toLowerCase();
    this.filteredTableList = this.tableList.filter(table =>
      table.toLowerCase().includes(filter)
    );
    if (this.selectedTable && !this.selectedTable.toLowerCase().includes(filter)) {
      this.selectedTable = null;
      this.columns = [];
    }
  }

  selectTable(table: string) {
    this.selectedTable = table;
    this.tableFilter = table;
    this.tableFilterTouched = false;
    this.onTableChange();
  }

  onTableInputBlur() {
    if (!this.selectedTable || this.tableFilter !== this.selectedTable) {
      this.selectedTable = null;
      this.columns = [];
    }
  }

  fetchUsers() {
    this.loadingUsers = true;
    this.geoService.getAllUsers().subscribe({
      next: (res: any) => {
        this.loadingUsers = false;

        let allUsers = res?.data?.data || [];

        // Get current user role
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const currentUserRole = (currentUser.role || '').toUpperCase();

        if (currentUserRole === 'SUPERADMIN') {
          // Show only users with role ADMIN
          this.userList = allUsers.filter((user: any) => (user.role || '').toUpperCase() === 'ADMIN');
        } else if (currentUserRole === 'ADMIN') {
          this.userList = allUsers.filter((user: any) => (user.role || '').toUpperCase() === 'USER');
        } else {
          this.userList = [];
        }

        this.filteredUserList = [...this.userList];
      },
      error: (err: any) => {
        this.loadingUsers = false;
        this.utilityService.openSnackBar('Failed to load users.', 'Close', 'snackbar-error');
      }
    });
  }


  filterUsers() {
    this.userFilterTouched = true;
    const filter = this.userFilter.toLowerCase();
    this.filteredUserList = this.userList.filter(user =>
      user.name.toLowerCase().includes(filter)
    );
    if (this.selectedUser) {
      const selectedUserObj = this.userList.find(u => u.id === this.selectedUser);
      if (!selectedUserObj || !selectedUserObj.name.toLowerCase().includes(filter)) {
        this.selectedUser = null;
      }
    }
  }

  selectUser(user: { id: string; name: string }) {
    this.selectedUser = user.id;
    this.userFilter = user.name;
    this.userFilterTouched = false;
  }

  onUserInputBlur() {
    const selectedUserObj = this.userList.find(u => u.id === this.selectedUser);
    if (!selectedUserObj || this.userFilter !== selectedUserObj.name) {
      this.selectedUser = null;
    }
  }

  onTableChange() {
    if (!this.selectedTable || !this.selectedUser) {
      this.columns = [];
      return;
    }

    this.columnsError = false;
    this.loadingColumns = true;
    this.columns = [];

    // Step 1: Get admin's columns for the table
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    const adminPayload = { tableName: this.selectedTable || '', targetUserId: currentUser.id };
    this.geoService.getEffectiveSettingByTableName(adminPayload).subscribe({
      next: (adminRes: any) => {
        const adminSettings = adminRes?.data?.settings || [];

        // Step 2: Get selected user's columns for the table
        const userPayload = { tableName: this.selectedTable || '', targetUserId: this.selectedUser };
        this.geoService.getEffectiveSettingByTableName(userPayload).subscribe({
          next: (userRes: any) => {
            this.loadingColumns = false;
            const userSettings = userRes?.data?.settings || [];
            const userFields = userSettings.map((col: any) => col.field);
            const adminFields = adminSettings.map((col: any) => col.field);


            // Only show admin's columns, tick those the user already has
            this.columns = adminSettings.map((col: any) => {
              const isPrefilled = userFields.includes(col.field);
              if (isPrefilled) {
              }
              return {
                ...col,
                selected: isPrefilled
              };
            });
          },
          error: (err: any) => {
            this.loadingColumns = false;
            this.utilityService.openSnackBar('Failed to load user columns.', 'error');
          }
        });
      },
      error: (err: any) => {
        this.loadingColumns = false;
        this.utilityService.openSnackBar('Failed to load admin columns.', 'error');
      }
    });
  }


  onUserOrTableChanged() {

    if (this.selectedUser && this.selectedTable) {
      this.onTableChange();
    } else {
    }
  }



  validateColumns() {
    this.columnsError = !this.hasSelectedColumns();
  }

  hasSelectedColumns() {
    return this.columns.some(col => col.selected);
  }

  onSave() {
    this.columnsError = !this.hasSelectedColumns();

    if (!this.selectedTable || !this.selectedUser || this.columnsError) {
      this.utilityService.openSnackBar('Please fill all mandatory fields and select at least one column.', 'error');
      return;
    }

    // Send the full column object for selected columns, matching the API structure
    const selectedColumns = this.columns
      .filter(col => col.selected)
      .map(col => {
        // Remove 'selected' property and keep all others
        const { selected, ...rest } = col;
        return rest;
      });

    const payload = {
      tableName: this.selectedTable,
      settings: selectedColumns,
      targetUserId: this.selectedUser
    };

    this.loadingSave = true;
    this.geoService.saveTableSetting(payload).subscribe({
      next: (res: any) => {
        this.loadingSave = false;
        this.utilityService.openSnackBar(res.message, 'success');

        // Reset all fields after success
        this.selectedTable = null;
        this.tableFilter = '';
        this.tableFilterTouched = false;

        this.selectedUser = null;
        this.userFilter = '';
        this.userFilterTouched = false;

        this.columns = [];
        this.columnsError = false;

        // Redirect to main component after a short delay so snackbar is visible
        setTimeout(() => {
          this.goBack();
        },);
      },
      error: (err: any) => {
        this.loadingSave = false;
        // this.utilityService.openSnackBar('Failed to save settings. Please try again.', 'error');

      }
    });
  }


  // Check if all columns are selected
  areAllColumnsSelected(): boolean {
    return this.columns.length > 0 && this.columns.every(col => col.selected);
  }
  // Toggle select/deselect all columns
  toggleSelectAllColumns(event: Event) {
    const input = event.target as HTMLInputElement;
    const checked = input.checked;
    this.columns.forEach(col => (col.selected = checked));
    this.validateColumns();
  }


}