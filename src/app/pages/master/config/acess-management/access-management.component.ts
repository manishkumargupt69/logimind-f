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
  template: `
    <div class="container">
      <!-- Header row with back button and title -->
      <div class="flex items-center gap-4 mb-4">
        <button type="button"
          (click)="goBack()"
          class="p-button p-button-outlined p-button-rounded p-button-primary flex items-center justify-center"
          style="width:40px; height:40px; min-width:40px; min-height:40px; border-radius:50%;">
          <i class="pi pi-arrow-left text-xl text-blue-700"></i>
        </button>
        <div class="px-6 py-3 rounded-md border-l-4 flex items-center bg-blue-50 border-blue-400 text-blue-700">
          <span class="text-base font-semibold tracking-wide">
            Table Access
          </span>
        </div>
      </div>
      <form (ngSubmit)="onSave()" #accessForm="ngForm" novalidate>
          <div class="mandatory-note">
               All three fields are mandatory to fill.
                                                      </div>
 <div class="steps-grid">
  <section class="step">

      <h3>{{ userRoleDisplay }}</h3>

           <p-dropdown
  [options]="userList"
  [(ngModel)]="selectedUser"
  optionLabel="name"
  optionValue="id"
  placeholder="Select a user"
  [filter]="true"
  filterPlaceholder="Search users..."
  [disabled]="loadingUsers"
  name="userSelect"
  class="search-input"
    (onChange)="onUserOrTableChanged()"

  (onBlur)="userFilterTouched = true"
      [appendTo]="'body'"

/>
<div class="error" *ngIf="!selectedUser && userFilterTouched">
  User selection is required.
</div>
<div *ngIf="loadingUsers" class="loader">Loading users...</div>

          </section>
          <!-- Step 1: Select Table with Search -->
          <section class="step">
            <h3> Tables</h3>

          <p-dropdown
  [options]="tableDropdownOptions"
  [(ngModel)]="selectedTable"
  name="tableSelect"
  placeholder="Select a table"
  [filter]="true"
  filterPlaceholder="Search tables..."
  [disabled]="loadingTables"
  class="search-input"
  (onChange)="onUserOrTableChanged()"
  (onBlur)="tableFilterTouched = true"
    [appendTo]="'body'"

/>

<div class="error" *ngIf="!selectedTable && tableFilterTouched">
  Table selection is required.
</div>

<div *ngIf="loadingTables" class="loader">Loading tables...</div>

          </section>

  

          <!-- Step 3: Select Columns -->
          <!-- <section class="step">
            <h3>Step 3: Select Columns</h3>
            <div *ngIf="loadingColumns" class="loader">Loading columns...</div>
            <div *ngIf="!loadingColumns && columns.length === 0 && selectedTable" class="info">
              No columns found for this table.
            </div>
            <div class="columns-list" *ngIf="columns.length > 0">
              <label *ngFor="let col of columns" class="checkbox-label">
                <input
                  type="checkbox"
                  [(ngModel)]="col.selected"
                  name="column_{{ col.field }}"
                  (change)="validateColumns()"
                />
                {{ col.headerName }}
              </label>
            </div>
            <div class="error" *ngIf="columnsError">
              Please select at least one column.
            </div>
          </section> -->
<section class="step">
  <h3>Step 3: Select Columns</h3>
  <div *ngIf="loadingColumns" class="loader">Loading columns...</div>
  <div *ngIf="!loadingColumns && columns.length === 0 && selectedTable" class="info">
    No columns found for this table.
  </div>

  <!-- Select All checkbox -->
  <div *ngIf="columns.length > 0" class="select-all-container" style="margin-bottom: 12px;">
    <label class="checkbox-label">
    <input
  type="checkbox"
  [checked]="areAllColumnsSelected()"
  (change)="toggleSelectAllColumns($event)"
/>

      Select All
    </label>
  </div>

  <div class="columns-list" *ngIf="columns.length > 0">
    <label *ngFor="let col of columns" class="checkbox-label">
      <input
        type="checkbox"
        [(ngModel)]="col.selected"
        name="column_{{ col.field }}"
        (change)="validateColumns()"
      />
      {{ col.headerName }}
    </label>
  </div>
  <div class="error" *ngIf="columnsError">
    Please select at least one column.
  </div>
</section>

        </div>

        <button
          type="submit"
          [disabled]="
            !selectedTable ||
            !selectedUser ||
            !hasSelectedColumns() ||
            loadingSave
          "
          class="save-btn"
        >
          {{ loadingSave ? 'Saving...' : 'Save' }}
        </button>
      </form>

    </div>
  `,
  styles: [`
    /* container and general styles */
    .container {
      /* Remove stacking context to allow snackbar to overlay */
      position: static !important;
      z-index: auto !important;
      margin-left: 0px;
      margin: 30px auto;   
      max-width: 900px;
      padding: 30px 40px;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 15px rgb(0 0 0 / 0.1);
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    /* Ensure snackbar is always visible above header */
    ::ng-deep .mat-snack-bar-container.snackbar-success,
    ::ng-deep .mat-snack-bar-container.snackbar-error,
    ::ng-deep .mat-snack-bar-container.snackbar-light {
      z-index: 9999 !important;
      position: fixed !important;
      top: 0 !important;
      left: 50% !important;
      right: auto !important;
      bottom: auto !important;
      transform: translateX(-50%) !important;
      min-width: 300px !important;
      max-width: 80vw !important;
      pointer-events: all !important;
      display: block !important;
    }
    /* Optional: style for success/error */
    ::ng-deep .mat-snack-bar-container.snackbar-success {
      background: #43a047 !important;
      color: #fff !important;
    }
    ::ng-deep .mat-snack-bar-container.snackbar-error {
      background: #e53935 !important;
      color: #fff !important;
    }
    ::ng-deep .mat-snack-bar-container.snackbar-light {
      background: #fff !important;
      color: #333 !important;
      border: 1px solid #ccc;
    }

    h2 {
      text-align: center;
      margin-bottom: 24px;
      color: #2c3e50;
    }

    form {
      display: flex;
      flex-direction: column;
    }

    .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 30px;
      margin-bottom: 20px;
    }

    .step {
      background: #f7f9fc;
      padding: 20px;
      border-radius: 8px;
      box-shadow: inset 0 0 10px #e2e8f0;
      display: flex;
      flex-direction: column;
    }

    .step h3 {
      margin-bottom: 12px;
      color: #34495e;
      border-bottom: 2px solid #2980b9;
      padding-bottom: 8px;
    }

    /* Custom searchable dropdown styles */
    .search-input {
      width: 100%;
      padding: 8px 12px;
      margin-bottom: 8px;
      border-radius: 6px;
      border: 1.8px solid #bdc3c7;
      font-size: 1rem;
      outline-offset: 2px;
    }
    .search-input:disabled {
      background-color: #f0f0f0;
      cursor: not-allowed;
    }

    .dropdown {
      border: 1px solid #ccc;
      border-radius: 6px;
      max-height: 160px;
      overflow-y: auto;
      background: white;
      cursor: pointer;
      user-select: none;
    }
    .dropdown.disabled {
      opacity: 0.6;
      pointer-events: none;
    }

    .dropdown-item {
      padding: 10px 14px;
      border-bottom: 1px solid #eee;
    }
    .dropdown-item:hover {
      background-color: #2980b9;
      color: white;
    }
    .dropdown-item.selected {
      background-color: #1f6391;
      color: white;
    }

    .columns-list {
      max-height: 200px;
      overflow-y: auto;
      border: 1px solid #ddd;
      padding: 12px;
      border-radius: 6px;
      background: white;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      margin-bottom: 8px;
      font-weight: 500;
      cursor: pointer;
    }
    .checkbox-label input[type="checkbox"] {
      margin-right: 8px;
      width: 18px;
      height: 18px;
    }

    .save-btn {
      background-color: #2980b9;
      color: white;
      font-weight: 600;
      padding: 14px 0;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 1.1rem;
      transition: background-color 0.3s;
      margin-top: 20px;
    }
    .save-btn:disabled {
      background-color: #a3b4c6;
      cursor: not-allowed;
    }
    .save-btn:hover:not(:disabled) {
      background-color: #1f6391;
    }

    .error {
      color: #e74c3c;
      font-size: 0.875rem;
      margin-top: 6px;
    }
    .info {
      font-style: italic;
      color: #7f8c8d;
      margin-top: 6px;
    }
    .loader {
      font-style: italic;
      color: #3498db;
      margin-top: 6px;
    }

   
h2 {
  text-align: center;
  margin-bottom: 24px;
  color: #2c3e50;

  font-size: 2.5rem;  
  font-weight: 700;   
  letter-spacing: 1.2px; 
}
.mandatory-note {
  background-color: #fff0f0;     
  border-left: 4px solid #e74c3c;  
  padding: 12px 16px;
  margin-bottom: 20px;
  font-size: 1rem;
  color: #e74c3c;              
  font-weight: 600;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  user-select: none;
}

    /* Responsive */
    @media (max-width: 900px) {
      .container {
        margin-left: 0;
        padding: 20px;
      }
      .steps-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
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