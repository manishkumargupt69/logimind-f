import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormGroup, FormArray, Validators, FormControl, FormBuilder } from '@angular/forms';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import {primeNgModules} from "@/importPrimeNg";
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from '../../../../../environment/environment';
import { 
  QUICK_CODE_ENDPOINTS,
  DRIVER_MASTER_ENDPOINTS,
  VEHICLE_ENDPOINTS 
  
} from '../../../../apiEndPoint';

@Component({
  selector: 'app-trip',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, primeNgModules],
  templateUrl: './trip.component.html',
  styleUrl: './trip.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TripComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonFunctionService = inject(CommonFunctionService);

  constructor(private fb: FormBuilder) { }

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAllocateResource = false;
  selectedTrip: any = {};
  resourceAllocationForm!: FormGroup;

  ownershipOptions: any[] = [];
  driverOptions: any[] = [];
  vehicleOptions: any[] = [];
  ownershipType:string = '';


  moduleName = '';
  componentName = '';
  openResourceAllocationDialog = false;

  columnDefs = [];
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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.orgService.getTrip(finalPayload);
  };

  ngOnInit(): void {
    // Get module/component name from query params or session storage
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
    this.showAllocateResource = permissions.includes('write');
  }

  getData(payload: any) {
    this.orgService.getTrip(this.buildPayload()).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: (err) => {
        console.error('Error fetching trip data:', err);
        this.utilityService.openSnackBar('Error fetching trip data.');
      }
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        vehicleType: true,
        status: true,
        driver: true,
        vehicle: true,
        cnTrackings: true,
        hubLoadings: true,
        hubReceivings: true
      }
    };
  }

  viewData(row: any) {
    if (!row) {
      this.orgService.getTrip(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  async addData() {
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/trip/trip-form'], {
      info: {
        master: 'trip',
        initialValue: selected,
        returnUrl: this.router.url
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
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} trip(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService.deleteTrip(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Trip(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
            this.utilityService.openSnackBar('Error deleting trip(s).');
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }


  addHandler(): void {

  }

  addEquipment(): void {

  }

  openAllocateResourceDialog(row: any): void {
    console.log('Opening Resource Allocation Dialog for row:', row);
    this.selectedTrip = row;
    this.openResourceAllocationDialog = true;
    this.initResourceAllocation();
  }

  initResourceAllocation(): void {
    console.log('Initializing Resource Allocation');
    this.resourceAllocationForm = this.fb.group({
      ownershipType: ['', [Validators.required]],
      vehicleId: ['', [Validators.required]],
      driverId: ['', [Validators.required]]
    });
    this.loadownershipType();
  }

  onVehicleFilter(event: any): void {
     this.loadVehicle(event?.filter ?? '');
  }
    
  private loadVehicle(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + VEHICLE_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 15,
        sortBy: 'vehicleNumber',
        sortOrder: 'asc',
        filters: {
          ownershipType: {
            codeValue: "Own"
          }
        }
      };

      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { ...payload.filters, vehicleNumber: { contains: searchTerm } };
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.vehicleOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.vehicleNumber,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          console.error('Error loading vehicle types:', error);
          this.vehicleOptions = [];
        });
  }

  onDriverFilter(event: any): void {
     this.loadDriver(event?.filter ?? '');
  }
    
  private loadDriver(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + DRIVER_MASTER_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 15,
        sortBy: 'nameCode',
        sortOrder: 'asc',
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { ...payload.filters, nameCode: { contains: searchTerm } };
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.driverOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.nameCode,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          console.error('Error loading vehicle types:', error);
          this.driverOptions = [];
        });
  }


  onOwnershipTypeFilter(event: any): void {
     this.loadownershipType(event?.filter ?? '');
  }
    
  private loadownershipType(searchTerm: string = ''): void {
      const endpoint = environment.baseUrl + QUICK_CODE_ENDPOINTS.GET_ALL;
      const payload: any = {
        page: 1,
        limit: 15,
        sortBy: 'codeValue',
        sortOrder: 'asc',
        filters:{codeType:"OwnershipType"}
      };
      if(searchTerm && searchTerm?.length<2){
        return;
      }
      if (searchTerm) {
        payload.filters = { ...payload.filters, codeValue: { contains: searchTerm } };
      }
      this.commonFunctionService.searchDropdown(endpoint, payload)
        .subscribe((response: any) => {
          this.ownershipOptions = (response?.data?.data || []).map((item: any) => ({
            label: item.codeValue,
            value: item.id,
            data: item
          }));
        }, (error: any) => {
          console.error('Error loading vehicle types:', error);
          this.ownershipOptions = [];
        });
  }

  onOwnershipTypeChange(event: any): void {
    console.log('Ownership Type changed:', event);
    this.ownershipType=this.ownershipOptions.find(option=>option.value===event?.value).label;
    this.resourceAllocationForm.get('vehicleId')?.reset();
    this.resourceAllocationForm.get('driverId')?.reset();
    if(this.ownershipType==='Own'){
      this.loadVehicle();
      this.loadDriver();
    }
  }

  submitResourceAllocation(): void {
    console.log('Submitting Resource Allocation');
    this.openResourceAllocationDialog = false;
    this.selectedTrip = null;
  }

  closeAllocateResourceDialog(): void {
    this.openResourceAllocationDialog = false;
    this.selectedTrip = null;
    this.ownershipType='';
    this.resourceAllocationForm.reset();
  }


}
