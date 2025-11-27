import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { CnTrackingService } from '../cn-tracking.service';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-cn-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule,InputTextModule ,ButtonModule ],
  providers: [CnTrackingService],
  templateUrl: './cn-tracking.component.html',
  styleUrls: ['./cn-tracking.component.scss']
})
export class CnTrackingComponent {
  showAllDetails: boolean = false;
  onViewDetail() {
    this.showAllDetails = !this.showAllDetails;
  }
  onGcInput() {
    if (this.gcNumber) {
      // this.packageNumber = '';
      this.trackingTimeline = [];
      this.searched = false;
    } else {
      this.trackingTimeline = [];
      this.searched = false;
    }
  }

  // onPackageInput() {
  //   if (this.packageNumber) {
  //     this.gcNumber = '';
  //     this.trackingTimeline = [];
  //     this.searched = false;
  //   } else {
  //     this.trackingTimeline = [];
  //     this.searched = false;
  //   }
  // }
  gcNumber: string = '';
  // packageNumber: string = '';
  trackingTimeline: any[] = [];
  loading = false;
  searched = false;
  selectedStep: number | null = null;

  constructor(private trackingService: CnTrackingService) {}

  onStepHover(index: number) {
    this.selectedStep = index;
  }

  onStepLeave() {
  this.selectedStep = null;
  this.showAllDetails = false;
  }

  onGcSearch() {
    // this.packageNumber = '';
    this.searched = false;
    this.trackingTimeline = [];
    this.loading = true;
    this.selectedStep = null;
    const gcPayload = { page: 1, limit: 10, filters: { cnNumber: this.gcNumber } ,include :{fromBranch:true,toLocation:true}};
    this.trackingService.getCnTrackingInfo(gcPayload).subscribe({
      next: (res: any) => {
        this.trackingTimeline = Array.isArray(res?.data?.data) ? res.data.data : [];
        this.loading = false;
        this.searched = true;
      },
      error: () => {
        this.trackingTimeline = [];
        this.loading = false;
        this.searched = true;
      }
    });
  }

  // onPackageSearch() {
  //   this.gcNumber = '';
  //   this.searched = false;
  //   this.trackingTimeline = [];
  //   this.loading = true;
  //   const pkgPayload = { page: 1, limit: 10, filters: { packageNumber: this.packageNumber } };
  //   this.trackingService.getPackageTrackingInfo(pkgPayload).subscribe({
  //     next: (res: any) => {
  //       this.trackingTimeline = Array.isArray(res?.data?.data) ? res.data.data : [];
  //       this.loading = false;
  //       this.searched = true;
  //     },
  //     error: () => {
  //       this.trackingTimeline = [];
  //       this.loading = false;
  //       this.searched = true;
  //     }
  //   });
  // }
}