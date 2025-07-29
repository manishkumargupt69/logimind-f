import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeneralCodeService } from '../../generalCode/general-code.service';
import { GeoServiceService } from '../../geo-location/geo-service.service';
import { DropdownModule } from 'primeng/dropdown';

@Component({
  selector: 'app-access-management',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule],
  template: `
    <div class="container">
      <h2>Table Access</h2>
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

      <!-- Alert messages -->
      <div *ngIf="alertMessage" [class]="alertClass" class="alert-msg">
        {{ alertMessage }}
      </div>
    </div>
  `,
  styles: [`
    /* container and general styles */
    .container {
      margin-left: 0px;
       margin: 30px auto;   
      max-width: 900px;
      padding: 30px 40px;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 15px rgb(0 0 0 / 0.1);
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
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

    .alert-msg {
      margin-top: 24px;
      padding: 14px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 1rem;
      text-align: center;
    }
    .alert-success {
      background-color: #2ecc71;
      color: white;
    }
    .alert-error {
      background-color: #e74c3c;
      color: white;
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

  alertMessage = '';
  alertClass = '';

  userRoleDisplay = 'Users'; // <-- Default label for user section

  private generalCodeService = inject(GeneralCodeService);
  private geoService = inject(GeoServiceService);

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

    this.generalCodeService.getGeneralCode(payload).subscribe({
      next: (res: any) => {
        this.loadingTables = false;
        const items = res?.data?.data || res?.data || [];
        this.tableList = items.map((item: any) => item.codeValue).filter((v: string) => !!v);
        this.tableDropdownOptions = this.tableList.map(t => ({ label: t, value: t }));
        this.filteredTableList = [...this.tableList];
      },
      error: (err: any) => {
        this.loadingTables = false;
        this.showAlert('Failed to load tables.', 'error');
        console.error('❌ Failed to load tables:', err);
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
        this.showAlert('Failed to load users.', 'error');
        console.error('❌ Failed to load users:', err);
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

  // onTableChange() {
  //   if (!this.selectedTable) {
  //     this.columns = [];
  //     return;
  //   }

  //   this.columnsError = false;
  //   this.loadingColumns = true;
  //   this.columns = [];

  //   this.geoService.getEffectiveSettingByTableName({ tableName: this.selectedTable }).subscribe({
  //     next: (res: any) => {
  //       this.loadingColumns = false;
  //       const settings = res?.data?.settings || [];

  //       this.columns = settings.map((col: any) => ({
  //         ...col,
  //         selected: false
  //       }));
  //     },
  //     error: (err: any) => {
  //       this.loadingColumns = false;
  //       this.showAlert('Failed to load columns.', 'error');
  //       console.error('❌ Failed to load columns:', err);
  //     }
  //   });
  // }
onTableChange() {
  if (!this.selectedTable || !this.selectedUser) {
    this.columns = [];
    return;
  }

  this.columnsError = false;
  this.loadingColumns = true;
  this.columns = [];

  const payload = {
    tableName: this.selectedTable,
    targetUserId: this.selectedUser
  };

  this.geoService.getEffectiveSettingByTableName(payload).subscribe({
    next: (res: any) => {
      this.loadingColumns = false;
      const settings = res?.data?.settings || [];

      console.log('🟡 Selected Table:', this.selectedTable);
      console.log('🟡 Selected User:', this.selectedUser);
      console.log('🟢 API response columns:', settings);

      this.columns = settings.map((col: any) => ({
        field: col.field,
        headerName: col.headerName || col.name || col.field,
        selected: false
      }));

      console.log('🧩 Final mapped columns:', this.columns);
    },
    error: (err: any) => {
      this.loadingColumns = false;
      this.showAlert('Failed to load columns.', 'error');
      console.error('❌ Failed to load columns:', err);
    }
  });
}


onUserOrTableChanged() {
  console.log('🧪 User changed:', this.selectedUser);
  console.log('🧪 Table changed:', this.selectedTable);

  if (this.selectedUser && this.selectedTable) {
    console.log('✅ Both selected. Calling onTableChange...');
    this.onTableChange();
  } else {
    console.log('⛔ Missing user or table. Skipping column load.');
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
    this.showAlert('Please fill all mandatory fields and select at least one column.', 'error');
    return;
  }

  const selectedColumns = this.columns.filter(col => col.selected);

  const payload = {
    tableName: this.selectedTable,
    settings: selectedColumns,
    targetUserId: this.selectedUser
  };

  this.loadingSave = true;
  this.geoService.saveTableSetting(payload).subscribe({
    next: (res: any) => {
      this.loadingSave = false;
      this.showAlert(res.message, 'success');

      // Reset all fields after success
      this.selectedTable = null;
      this.tableFilter = '';
      this.tableFilterTouched = false;

      this.selectedUser = null;
      this.userFilter = '';
      this.userFilterTouched = false;

      this.columns = [];
      this.columnsError = false;
    },
    error: (err: any) => {
      this.loadingSave = false;
      this.showAlert('Failed to save settings. Please try again.', 'error');
      console.error('❌ Save failed:', err);
    }
  });
}

  showAlert(message: string, type: 'success' | 'error') {
    this.alertMessage = message;
    this.alertClass = type === 'success' ? 'alert-success' : 'alert-error';

    setTimeout(() => {
      this.alertMessage = '';
      this.alertClass = '';
    }, 4500);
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