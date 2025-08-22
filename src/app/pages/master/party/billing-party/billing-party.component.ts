import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { PartyService } from '../party.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { Select } from 'primeng/select';

@Component({
  selector: 'app-billing-party',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './billing-party.component.html',
  styleUrl: './billing-party.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BillingPartyComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private partyService = inject(PartyService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);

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

  exportFn = (payload: any) => this.partyService.getBillingParty(payload);

  ngOnInit() {
    this.getData(this.lastPayload);

    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'billing-party') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });

    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'billing-party') {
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
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        postalCode: { select: { code: true } },
        state: { select: { name: true } },
        city: { select: { name: true } },
        country: { select: { name: true } },

      }
    };
    
    this.partyService.getBillingParty(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/party/billing-party/billing-party-form'], {
      info: {
        master: 'billing-party',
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

    this.router.navigate(['/master/party/billing-party/billing-party-form'], {
      info: {
        master: 'billing-party',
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
      this.utilityService.openSnackBar('Please select at least one billing party to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} billing party(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.partyService.deleteBillingParty(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Billing Party(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      },
    });
  }

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      this.partyService.updateBillingParty(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/party/billing-party']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      this.partyService.addBillingParty(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Created Successfully');
          this.router.navigate(['/master/party/billing-party']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/party/billing-party']);
  }
}
