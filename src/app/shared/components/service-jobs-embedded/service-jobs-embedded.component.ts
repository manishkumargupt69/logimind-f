
import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-service-jobs-embedded',
  templateUrl: './service-jobs-embedded.component.html',
  styleUrls: ['./service-jobs-embedded.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TooltipModule,
    TableModule,
    FormsModule,
  ]
})
export class ServiceJobsEmbeddedComponent implements OnInit, OnChanges {
  jobTableDragIndex: number | null = null;
  jobTableDragging: number | null = null;
  dragOverRow: number | null = null;
  @Input() bookingJobs: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  @Output() bookingJobsChange = new EventEmitter<any[]>();
  bookingJobsTable: any[] = [];
  expandedTask: number | null = null;
  expandedLeg: number | null = null;
  selectedRowIndex: number | null = null;
  showAddJobDialog: boolean = false;
  addJobFormData: any = {
    serviceName: '',
    subServiceName: '',
    jobType: '',
    jobName: '',
    instruction: '',
    description: '',
    sequence: 1
  };

  show: boolean = false;

  ngOnInit(): void {
    this.bookingJobsTable = this.bookingJobs.length > 0 ? this.bookingJobs : [];
  }

  updateBookingJobs() {
    this.bookingJobsTable.forEach((job) => {
      job.status = 'Not due';
      if(job.sequence === 1){
        job.status = 'Pending';
      }
    });
    const updated = [...this.bookingJobsTable];
    this.bookingJobsChange.emit(updated);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['bookingJobs']?.firstChange) {
      this.updateBookingJobs();
    }
  }

  onRowSelect(index: number, event: Event) {
    if ((event.target as HTMLInputElement).checked) {
      this.selectedRowIndex = index;
    } else {
      this.selectedRowIndex = null;
    }
  }

  openAddJobDialog() {
    if (this.selectedRowIndex === null) return;
    const row = this.bookingJobsTable[this.selectedRowIndex];
    this.addJobFormData = {
      serviceName: row.serviceName,
      subServiceName: row.subServiceName,
      jobType: row.jobType,
      jobName: '',
      instructions: '',
      descriptions: '',
      bookingTask: [],
      sequence: this.bookingJobsTable.length + 1
    };
    this.showAddJobDialog = true;
  }

  closeAddJobDialog() {
    this.showAddJobDialog = false;
  }

  addJob() {
    let sequence = this.addJobFormData.sequence && this.addJobFormData.sequence > this.bookingJobsTable.length + 1 ? this.bookingJobsTable.length + 1 : this.addJobFormData.sequence || this.bookingJobsTable.length + 1;
    if(sequence < 0) {
      return;
    }
    this.addJobFormData.sequence = this.bookingJobsTable.length+1;
    this.bookingJobsTable.push(this.addJobFormData);
    if(sequence != this.bookingJobsTable.length){
        this.moveByIndex(this.bookingJobsTable, this.bookingJobsTable.length-1, sequence - 1);
    }
    this.updateBookingJobs();
    this.closeAddJobDialog();
  }

  toggleRowTasks(index: number) {
    this.expandedTask = this.expandedTask === index ? null : index;
  }

  toggleRowLegs(index: number) {
    this.expandedLeg = this.expandedLeg === index ? null : index;
  }

  toggleServiceExpansion(service: any): void {
    service.isExpanded = !service.isExpanded;
  }

  goToBasicInfo(): void {
    this.navigateToStep.emit(1);
  }

  getTotalServices(): number {
    const uniqueNames = new Set(
    this.bookingJobsTable
      .filter(row => row.serviceName != null)
      .map(row => row.serviceName)
    );
    return uniqueNames.size;
  }

  getTotalJobs(): number {
    return this.bookingJobsTable.length;
  }

  // Returns total number of tasks (TaskMaster)
  getTotalTasks(): number {
    let count = 0;
    for (const job of this.bookingJobsTable) {
      if (job.bookingTask && Array.isArray(job.bookingTask)) {
        count += job.bookingTask.length;
      }
    }
    return count;
  }

  onJobTableDragStart(event: DragEvent, index: number): void {
    this.jobTableDragIndex = index;
    this.jobTableDragging = index;
  }

  onJobTableDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  sortBySequence(arr: any[]): any[] {
    return arr.sort((a, b) => a.sequence - b.sequence);
  }

  moveByIndex(arr: any[], fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;

    const fromSeq = arr[fromIndex].sequence;
    const toSeq = arr[toIndex].sequence;

    const fromId = arr[fromIndex].id;
    const toId = arr[toIndex].id;

    const movingUp = fromIndex > toIndex;

    for (const item of arr) {
      // ---- MOVING UP (ex: 8 → 4) ----
      if (movingUp) {
        // Sequence shift
        if (item.sequence === fromSeq) {
          item.sequence = toSeq;
        } else if (item.sequence >= toSeq && item.sequence < fromSeq) {
          item.sequence += 1;
        }

        // ID shift (same pattern, independent values)
        if (item.id === fromId) {
          item.id = toId;
        } else if (item.id >= toId && item.id < fromId) {
          item.id += 1;
        }
      }

      // ---- MOVING DOWN (ex: 4 → 8) ----
      else {
        // Sequence shift
        if (item.sequence === fromSeq) {
          item.sequence = toSeq;
        } else if (item.sequence > fromSeq && item.sequence <= toSeq) {
          item.sequence -= 1;
        }

        // ID shift (same pattern)
        if (item.id === fromId) {
          item.id = toId;
        } else if (item.id > fromId && item.id <= toId) {
          item.id -= 1;
        }
      }
    }

    // Sort final list by sequence
    arr.sort((a, b) => a.sequence - b.sequence);
  }

  onJobTableDrop(event: DragEvent, targetIndex: number): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.jobTableDragIndex !== null && this.jobTableDragIndex !== targetIndex) {
      this.moveByIndex(this.bookingJobsTable, this.jobTableDragIndex, targetIndex);
      this.bookingJobsTable = [...this.bookingJobsTable];
    }
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
    this.updateBookingJobs();
  }

  onJobTableDragEnter(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dragOverRow = index;
  }

  onJobTableDragLeave(event: DragEvent, index: number): void {
    this.dragOverRow = index;
  }

  onJobTableDragEnd(event: DragEvent): void {
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
    this.dragOverRow = null;
  }

  trackById(index: number, item: any) {
    return item.id;
  }

}
