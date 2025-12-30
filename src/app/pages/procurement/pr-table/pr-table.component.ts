import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormGroup,FormsModule, FormArray, Validators, FormControl, FormBuilder } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ProcurementService } from '../procurement.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import {primeNgModules} from "@/importPrimeNg";
import { 
  PR_ENDPOINTS
} from '@/apiEndPoint';

@Component({
  selector: 'app-pr-table',
  standalone: true,
  imports: [CommonModule, TableModule,primeNgModules, FormsModule],
  templateUrl: './pr-table.component.html',
  styleUrl: './pr-table.component.scss'
})
export class PrTableComponent implements OnInit {
  private utilityService = new UtilityService();
  private commonFunctionService = inject(CommonFunctionService);
  tableData: any[] = [];
  searchForm!: FormGroup;
  itemGroupOptions: any[] = [];
  selectedRows: any[] = [];

  prRow: any = null;

  constructor(private router: Router, private fb: FormBuilder, private purchasingService: ProcurementService) {
    // Try to get navigation state data
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras?.state || (window.history.state && window.history.state) || {};

    if (state && state.prRow) {
      this.prRow = state.prRow;

      // Only show required fields in table, but keep all data in prRow
      const prDetails = this.prRow.prDetails || [];
      this.tableData = prDetails.map((item: any) => ({
        ...item,
        itemCode: item.itemCode || item.item?.itemCode || '',
        itemName: item.item?.nameCode || '',
        itemGroup: item?.itemGroup?.nameCode || '',
        itemSubGroup: item?.itemSubGroup?.nameCode || '',
        uom: item.uom || item?.uom?.nameCode || '',
        prQty: item.qty || item.quantity || '',
        specifications: item.specifications || ''
      }));
    }
  }

  ngOnInit(): void {
    this.searchForm = this.fb.group({
      items: [''],
    });
    this.initializeOptions();
  }

  initializeOptions(): void {
    this.loadItemGroups();
  }

  onItemGroupFilter(event: any): void {
    this.loadItemGroups(event?.filter ?? '');
  }
  
  private loadItemGroups(searchTerm: string = ''): void {
        const endpoint = environment.baseUrl + PR_ENDPOINTS.GET_UNIQUE_ITEM_GROUP;
        const payload: any = {
          
        };
        if(searchTerm && searchTerm?.length<2){
          return;
        }
        if (searchTerm) {
          payload.filters = { itemGroup: { contains: searchTerm } };
        }
        if (payload.filter) {
          delete payload.filter;
        }
        this.commonFunctionService.getApi(endpoint, payload)
          .subscribe((response: any) => {
            this.itemGroupOptions = (response?.data || []).map((item: any) => ({
              label: item.nameCode,
              value: item.id,
              data: item
            }));
          }, (error: any) => {
            this.itemGroupOptions = [];
          });
  }

  onSearchPR() {
    const endpoint = environment.baseUrl + PR_ENDPOINTS.GET_APPROVED_PR;
    const payload: any = {
      items: this.searchForm.get('items')?.value ? [this.searchForm.get('items')?.value] : []
    };
    this.commonFunctionService.postApi(endpoint, payload)
      .subscribe((response: any) => {
        this.tableData = response?.data || [];
      }, (error: any) => {
        this.tableData = [];
      });
  }

  onSubmit() {
  if (this.selectedRows.length === 0) {
      this.utilityService.openSnackBar('No rows selected for RFQ conversion.');
      return;
    } else {
     console.log(this.selectedRows);
      let row = this.selectedRows[0];
      const payload: any = {
        rfqNumber: '', 
        rfqResponse: '',
        rfqContactName: '',
        rfqContactEmail: '',
        rfqContactPhone: '',
        prid: this.prRow?.id,
        rfqDate: new Date().toISOString(),
        itemGroupId: row?.itemGroupId,
        departmentId: this.prRow?.departmentId,
        deliveryLocationId: this.prRow?.requiredBranchId || '',
        rfqItem: this.selectedRows.map(row => ({
            itemCode: row?.itemCode,
            itemSubGroupId: row?.itemSubGroup?.id,
            itemId: row?.item?.id,
            specifications: row?.specifications,
            uom: row?.uom,
            quantity: row.quantity,
            remarks: row?.remarks || ''
          }))
      };
      this.purchasingService.addRfq(payload).subscribe({
        next: (res: any) => {
          this.utilityService.openSnackBar(res.message);
          this.router.navigate(['/procurement/purchaserequisition']);
        },
        error: (err: any) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

}
