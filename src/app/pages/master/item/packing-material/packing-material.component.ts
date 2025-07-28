import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from 'src/app/shared/master-form-events.service';
import { MasterFieldConfigService } from 'src/app/shared/master-field-config.service';
import { take } from 'rxjs';
import { MasterService } from '../../master.service';

@Component({
  selector: 'app-packing-material',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './packing-material.component.html',
  styleUrl: './packing-material.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class PackingMaterialComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  // packingMaterialForm!: FormGroup;
  items: any[] = [];
  articles: any[] = [];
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

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'packingMaterial') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'packingMaterial') {
        this.handleFormCancel();
      }
    });
    // this.packingMaterialForm.get('itemName')?.valueChanges.subscribe((ItemName: any) => {
    //   const selectedItem = this.items.find(g => g.itemName === ItemName);
    //   console.log("selectedItem", selectedItem);
    //   if (selectedItem) {
    //     this.packingMaterialForm.patchValue({ itemCode: selectedItem.itemCode });
    //   } else {
    //     this.packingMaterialForm.patchValue({ itemCode: '' });
    //   }
    // });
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
      include: { articleMaster: true }
    };
    this.itemService.getPackingMaterial(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
    this.masterService.getOptions('article/search-article', {}).subscribe(response => {
      this.articles = response?.data?.data || [];
    });
    this.masterService.getOptions('item/search-item', {}).subscribe(response => {
      this.items = response?.data?.data || [];
    });
  }

  async addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'packingMaterial',
        initialValue: {},
        options: { items: this.items, articles: this.articles },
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
    this.router.navigate(['/master-form'], {
      info: {
        master: 'packingMaterial',
        initialValue: selected,
        options: { items: this.items, articles: this.articles },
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
      message: 'Are you sure you want to delete this packing material?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deletePackingMaterial(id).subscribe({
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
      this.itemService.updatePackingMaterial(id, payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/packing-material']);
        }
      });
    } else {
      // Add
      this.itemService.addPackingMaterial(payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/packing-material']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/item/packing-material']);
  }
}
