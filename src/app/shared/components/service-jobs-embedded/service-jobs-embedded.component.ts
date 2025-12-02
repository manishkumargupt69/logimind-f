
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
  @Input() BookingService: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  services: any[] = [];
  tableRows: any[] = [];
  expandedRow: number | null = null;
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

  ngOnInit(): void {
    this.services = this.BookingService || [];
    this.tableRows = this.buildTableRowsFromServices(this.services);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['BookingService'] && !changes['BookingService']?.firstChange) {
      this.services = this.BookingService || [];
      this.tableRows = this.buildTableRowsFromServices(this.services);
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
    const row = this.tableRows[this.selectedRowIndex];
    this.addJobFormData = {
      serviceName: row.serviceName,
      subServiceName: row.subServiceName,
      jobType: row.jobType,
      jobName: '',
      instruction: '',
      description: '',
      sequence: this.tableRows.length + 1
    };
    this.showAddJobDialog = true;
  }

  closeAddJobDialog() {
    this.showAddJobDialog = false;
  }

  addJob() {
    const { serviceName, subServiceName, jobType, jobName, instruction, description } = this.addJobFormData;
    let found = false;
    for (const service of this.services) {
      const sName = service.serviceName?.codeValue || service.serviceName || '';
      if (sName === serviceName && Array.isArray(service.SubService)) {
        for (const sub of service.SubService) {
          if ((sub.name || '') === subServiceName) {
            if (!Array.isArray(sub.JobMaster)) sub.JobMaster = [];
            const newJob = {
              jobName: jobName,
              jobType: jobType,
              mandatory: false,
              TaskMaster: [],
              instruction: instruction,
              description: description
            };
            let insertIdx = Number(this.addJobFormData.sequence) - 1;
            if (insertIdx < 0) insertIdx = 0;
            if (insertIdx > sub.JobMaster.length) insertIdx = sub.JobMaster.length;
            sub.JobMaster.splice(insertIdx, 0, newJob);
            
            found = true;
            break;
          }
        }
      }
      if (found) break;
    }
    this.tableRows = this.buildTableRowsFromServices(this.services);
    this.closeAddJobDialog();
  }

  private buildTableRowsFromServices(services: any[]): any[] {
    const rows: any[] = [];
    let rowId = 0;
    services.forEach(service => {
      const serviceName = service.serviceName?.codeValue || service.serviceName || '';
      const subServices = service.SubService || [];
      subServices.forEach((sub: any) => {
        const subServiceName = sub.name || '';
        const jobs = Array.isArray(sub.JobMaster) ? sub.JobMaster : [];
        if (!jobs || jobs.length === 0) {
          return;
        }
        jobs.forEach((job: any, jobIdx: number) => {
          rows.push({
            id: rowId++,
            serviceName,
            subServiceName,
            jobName: job.jobName?.codeValue || job.jobName || '',
            jobType: job.jobType || '',
            sequence: jobIdx + 1,
            mandatory: job.mandatory ?? false,
            tasks: Array.isArray(job.TaskMaster) ? job.TaskMaster : [],
            tasksCount: Array.isArray(job.TaskMaster) ? job.TaskMaster.length : 0
          });
        });
      });
    });
    return rows;
  }

  toggleRowTasks(index: number) {
    this.expandedRow = this.expandedRow === index ? null : index;
  }

  toggleServiceExpansion(service: any): void {
    service.isExpanded = !service.isExpanded;
  }

  goToBasicInfo(): void {
    this.navigateToStep.emit(1);
  }
  getTotalServices(): number {
    return this.services.length;
  }

  getTotalJobs(): number {
    let count = 0;
    for (const service of this.services) {
      if (service.SubService && Array.isArray(service.SubService)) {
        for (const subService of service.SubService) {
          if (subService.JobMaster && Array.isArray(subService.JobMaster)) {
            count += subService.JobMaster.length;
          }
        }
      }
    }
    return count;
  }

  // Returns total number of tasks (TaskMaster)
  getTotalTasks(): number {
    let count = 0;
    for (const service of this.services) {
      if (service.SubService && Array.isArray(service.SubService)) {
        for (const subService of service.SubService) {
          if (subService.JobMaster && Array.isArray(subService.JobMaster)) {
            for (const job of subService.JobMaster) {
              if (job.TaskMaster && Array.isArray(job.TaskMaster)) {
                count += job.TaskMaster.length;
              }
            }
          }
        }
      }
    }
    return count;
  }

  onJobTableDragStart(event: DragEvent, index: number): void {
    //console.log('HARD DragStart', index);
    this.jobTableDragIndex = index;
    this.jobTableDragging = index;
  }

  onJobTableDragOver(event: DragEvent): void {
    // console.log('HARD DragOver');
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onJobTableDrop(event: DragEvent, targetIndex: number): void {
    // console.log('HARD Drop', targetIndex);
    event.preventDefault();
    let dragIndex = this.jobTableDragIndex;
    // Try to get drag index from dataTransfer for robustness
    if (event.dataTransfer) {
      const dtIndex = event.dataTransfer.getData('application/x-job-index');
      if (dtIndex !== '' && !isNaN(Number(dtIndex))) {
        dragIndex = Number(dtIndex);
      }
    }
    if (dragIndex !== null && dragIndex !== targetIndex) {
      const draggedItem = this.tableRows[dragIndex];
      this.tableRows.splice(dragIndex, 1);
      this.tableRows.splice(targetIndex, 0, draggedItem);
      this.tableRows.forEach((row, idx) => row.sequence = idx + 1);
      this.tableRows = [...this.tableRows]; // Force change detection
      console.log('New tableRows order:', this.tableRows.map(r => r.id));
    }
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
  }

  onJobTableDragEnter(event: DragEvent, index: number): void {
    // console.log('HARD DragEnter', index);
    event.preventDefault();
    this.dragOverRow = index;
  }

  onJobTableDragLeave(event: DragEvent, index: number): void {
    //console.log('HARD DragLeave', index);
    this.dragOverRow = null;
  }

  onJobTableDragEnd(event: DragEvent): void {
    //console.log('HARD DragEnd');
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
  }
  trackById(index: number, item: any) {
    return item.id;
  }
}
