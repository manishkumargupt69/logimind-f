import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { PartyService } from '../party.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { MasterService } from '../../master.service';

@Component({
  selector: 'app-customer',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './customer.component.html',
  styleUrl: './customer.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CustomerComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);

  cities: any[] = [];
  quick: any[] = []
  states: any[] = [];
  postalCodes: any[] = [];
  countries: any[] = [];
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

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

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'customer') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'customer') {
        this.handleFormCancel();
      }
    });

  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {})
    };
      this.partyService.getCustomer(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      this.masterService.getOptions('city/search-city',{}).subscribe(response => {
        this.cities = response?.data?.data || [];
      });
      this.masterService.getOptions('state/search-state',{}).subscribe(response => {
        this.states = response?.data?.data || [];
      });
      this.masterService.getOptions('postalCode/search-postalCode', {}).subscribe(response => {
        this.postalCodes = response?.data?.data || [];
      });
      this.masterService.getOptions('country/search-country', {}).subscribe(response => {
        this.countries = response?.data?.data || [];
      });
      this.masterService.getOptions('quick/search-generalCode', {
        filters: { codeType: 'Company Type' },
        select: { codeValue: true }
      }).subscribe(response => {
        this.quick = response?.data?.data || [];
      });
  }

  async addData() {
    this.router.navigate(['/master/party/customer/customer-form'], {
      info: {
        master: 'customer',
        initialValue: {},
        options: { cities: this.cities, states: this.states, postalCodes: this.postalCodes, countries: this.countries, quick: this.quick },
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['/master/party/customer/customer-form'], {
      info: {
        master: 'customer',
        initialValue: selected,
        options: { cities: this.cities, states: this.states, postalCodes: this.postalCodes, countries: this.countries, quick: this.quick },
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(id: any) {
    console.log('Delete called with id:', id);
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this vendor?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteCustomer(id).subscribe({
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

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.partyService.updateCustomer(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/party/customer']);
        }
      });
    } else {
      // Add
      this.partyService.addCustomer(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/party/customer']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/party/customer']);
  }


}