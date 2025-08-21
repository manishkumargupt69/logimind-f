import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmationService } from 'primeng/api';
import { NetworkService } from '../network.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';

@Component({
  selector: 'app-ship-point',
  standalone:true,
  providers:[ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './ship-point.component.html',
  styleUrl: './ship-point.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ShipPointComponent {

        private router = inject(Router);
        private confirmationService = inject(ConfirmationService);
        private utilityService = inject(UtilityService);
        private networkService = inject(NetworkService);
        private NetworkService = inject(NetworkService);
        private formEvents = inject(MasterFormEventsService);
        rowData: any[] = [];
        totalItems: number = 0;
        lastPayload: any = { page: 1, limit: 10, search: '' };
      
        columnDefs = [];
        defaultColDef = {
          resizable: true,
          editable: true,
          sortable: true,
          filter: true,
          flex: 1,
          minWidth: 150
        };
      exportFn = (payload: any) => this.networkService.getShipPoint(payload);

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
          this.formEvents.formSubmit$.subscribe((event:any) => {
            if (event.master === 'ship-point') {
              this.handleFormSubmit(event.value, event?.id);
            }
          });
          
          this.formEvents.formCancel$.subscribe(event => {
            if (event.master === 'ship-point') {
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
        include: { type: true,state:true,city:true,postalCode:true}
          };
          this.networkService.getShipPoint(apiPayload).subscribe(response => {
            this.rowData = response?.data?.data || [];
            this.totalItems = response?.data?.totalRecords || 0;
          });
        }
      
        addData() {
          this.router.navigate(['master/network/ship-point/ship-point-form'],{
            info: {
              master: 'ship-point',
              initialValue: {},
              returnUrl: this.router.url
            }
          });
        }
      
        editData(row: any) {
          if (!row) {
            this.utilityService.openSnackBar('Please select a row to edit.');
            return
          }
           // Before navigating, resolve your options:
        const selected = Array.isArray(row) ? row[0] : row;
        console.log(selected, 'row');
        this.router.navigate(['master/network/ship-point/ship-point-form'], {
          info: {
            master: 'ship-point',
            initialValue: selected,
            returnUrl: this.router.url
          }
        });
        }
        confirmDelete(ids: string | string[]) {
          const idArray = Array.isArray(ids) ? ids : [ids];
        
          if (idArray.length === 0) {
            this.utilityService.openSnackBar('Please select at least one ship point to delete.');
            return;
          }
        
          this.confirmationService.confirm({
            message: `Are you sure you want to delete ${idArray.length} ship point(s)?`,
            header: 'Delete Confirmation',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
              this.networkService.deleteShipPoint(idArray).subscribe({
                next: () => {
                  this.getData(this.lastPayload);
                  this.utilityService.openSnackBar('Ship point(s) deleted successfully.');
                },
                error: (err) => {
                  console.error('Delete API error:', err);
                  this.utilityService.openSnackBar('Error deleting ship point(s).');
                }
              });
            }
          });
        }
        handleFormSubmit(value: any, id: any) {
          // Remove keys with null or undefined values
          const payload = Object.fromEntries(
            Object.entries(value).filter(([_, v]) => v !== null && v !== undefined)
          );
        
          console.log(payload, 'payload');
        
          if (id) {
            // Update
            this.NetworkService.updateShipPoint(id, payload).subscribe({
              next: () => {
                this.utilityService.openSnackBar('Data Updated Successfully.');
                this.router.navigate(['master/network/ship-point']);
              }, error: (err) => {
                  this.utilityService.openSnackBar(err.error.message);
                },
            });
          } else {
            // Add
            this.NetworkService.addShipPoint(payload).subscribe({
              next: () => {
                          this.utilityService.openSnackBar('Data Create Successfully.');
                this.router.navigate(['master/network/ship-point']);
              }, error: (err) => {
                  this.utilityService.openSnackBar(err.error.message);
                },
            });
          }
        }
        
        
          handleFormCancel() {
            this.router.navigate(['master/network/ship-point']);
          }        
 
        
}
