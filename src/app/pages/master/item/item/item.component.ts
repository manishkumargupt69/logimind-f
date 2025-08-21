import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';

@Component({
  selector: 'app-item',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './item.component.html',
  styleUrl: './item.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ItemsComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  oem: any[] = [];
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

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
exportFn = (payload: any) => this.itemService.getItem(payload);

  ngOnInit() {
    this.getData(this.lastPayload);
    
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'item') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'item') {
        this.handleFormCancel();
      }
    });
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
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: { oem: true ,  goodsService: true,itemType:true,purpose:true,workGroup:true,workSubGroup:true,itemGroup:true,invTrackingMethod:true,preferredVendor:true,assetType:true,fsnCategory:true}
    };
    this.itemService.getItem(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
    this.masterService.getOptions('oem/search-oem', {}).subscribe(response => {
      this.oem = response?.data?.data || [];
    });
  }

  async addData() {
    this.router.navigate(['/master/item/item/item-form'], {
      info: {
        master: 'item',
        initialValue: {},
        options: { oem: this.oem },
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
    this.router.navigate(['/master/item/item/item-form'], {
      info: {
        master: 'item',
        initialValue: selected,
        options: { oem: this.oem },
        returnUrl: this.router.url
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
    message: `Are you sure you want to delete ${idArray.length} item(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.itemService.deleteItem(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Item(s) deleted successfully.');
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  });
}


handleFormSubmit(value: any, id: any) {
  // Remove null, undefined, and empty string values
  const cleanedPayload = Object.fromEntries(
    Object.entries(value).filter(
      ([_, v]) => v !== null && v !== undefined && v !== ''
    )
  );

  if (id) {
    this.itemService.updateItem(id, cleanedPayload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Updated Successfully');
        this.router.navigate(['/master/item/item']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  } else {
    this.itemService.addItem(cleanedPayload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Created Successfully');
        this.router.navigate(['/master/item/item']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  }
}


  handleFormCancel() {
    this.router.navigate(['/master/item/item']);
  }

}
