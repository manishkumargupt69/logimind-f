import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ProcurementService } from '../procurement.service';

@Component({
  selector: 'app-pr-table',
  standalone: true,
  imports: [CommonModule, TableModule],
  templateUrl: './pr-table.component.html',
  styleUrl: './pr-table.component.scss'
})
export class PrTableComponent {
  private utilityService = new UtilityService();
  tableData: any[] = [];

  prRow: any = null;

  constructor(private router: Router, private purchasingService: ProcurementService) {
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

  onConvertToRfq(row: any) {
    // Map payload as per requirements
    const payload: any = {
      rfqNumber: '', // Set as needed, required by backend
      rfqResponse: '',
      rfqContactName: '',
      rfqContactEmail: '',
      rfqContactPhone: '',
      prid: this.prRow?.id,

      rfqDate: new Date().toISOString(),
      itemGroupId: row?.itemGroupId,
      departmentId: this.prRow?.departmentId,
      deliveryLocationId: this.prRow?.requiredBranchId || '',
      rfqItem: [
        {
          itemCode: row?.itemCode,
          itemSubGroupId: row?.itemSubGroupId,
          itemId: row?.itemId,
          specifications: row?.specifications,
          uom: row?.uom,
          quantity: row?.qty || row.quantity,
          remarks: row?.remarks || ''
        }
      ]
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
