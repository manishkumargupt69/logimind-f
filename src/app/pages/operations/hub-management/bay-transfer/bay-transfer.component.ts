import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

interface TransferItem {
  fromBay: string;
  toBay: string;
  consignmentNumber: string;
  date: string;
}

@Component({
  selector: 'app-bay-transfer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule
  ],
  templateUrl: './bay-transfer.component.html',
  styleUrls: ['./bay-transfer.component.scss']
})
export class BayTransferComponent implements OnInit {
  transferList: TransferItem[] = [];
  fromBay: string = '';
  toBay: string = '';
  consignmentNumber: string = '';

  ngOnInit(): void {
    // Static data
    this.transferList = [
      { fromBay: 'Bay1', toBay: 'Bay2', consignmentNumber: 'CN3001', date: '2025-10-10' },
      { fromBay: 'Bay2', toBay: 'Bay3', consignmentNumber: 'CN3002', date: '2025-10-11' }
    ];
  }

  onTransfer() {
    // Demo: just alert
    alert('Bay transfer done!');
  }
}
