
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
  @Input() jobList: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  services: any[] = [];
  tableRows: any[] = [];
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

  incrementCounter() {
    this.show = !this.show;
    if (this.show) {
      this.tableRows = [...this.tableRows];
    } else {
      this.tableRows = [];
    }
  }

  ngOnInit(): void {
    this.services = this.BookingService || [];
    this.tableRows = this.jobList.length > 0 ? this.jobList : this.buildTableRowsFromServices(this.services);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['BookingService'] && !changes['BookingService']?.firstChange) {
      this.services = this.BookingService || [];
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
            bookingTask: Array.isArray(job.TaskMaster) ? job.TaskMaster : [],
            bookingJobLeg: Array.isArray(job.legs) ? job.legs : [],
            tasksCount: Array.isArray(job.TaskMaster) ? job.TaskMaster.length : 0
          });
        });
      });
    });
    return rows;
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

  getTotalLegs(): number {
    let count = 0;
    for (const service of this.services) {
      if (service.SubService && Array.isArray(service.SubService)) {
        for (const subService of service.SubService) {
          if (subService.JobMaster && Array.isArray(subService.JobMaster)) {
            for (const job of subService.JobMaster) {
              if (job.legs && Array.isArray(job.legs)) {
                count += job.legs.length;
              }
            }
          }
        }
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
      this.moveByIndex(this.tableRows, this.jobTableDragIndex, targetIndex);
      this.tableRows = [...this.tableRows];
    }
    this.jobTableDragIndex = null;
    this.jobTableDragging = null;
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

  getJobTablePayload() {
    interface TaskPayload {
      sequence: number;
      taskName: string;
      mandatory: boolean;
      description: string;
    }

    interface JobTableRow {
      sequence: number;
      serviceName: string;
      subServiceName: string;
      jobName: string;
      jobType: string;
      mandatory: boolean;
      tasks?: TaskPayload[];
    }

    const payload = this.tableRows.map((row: JobTableRow) => ({
      sequence: row.sequence,
      serviceName: row.serviceName,
      subServiceName: row.subServiceName,
      jobName: row.jobName,
      jobType: row.jobType,
      mandatory: row.mandatory,
      tasks: row.tasks?.map((t: TaskPayload) => ({
        sequence: t.sequence,
        taskName: t.taskName || (t as any).name,
        mandatory: t.mandatory,
        description: t.description
      })) || []
    }));
    return this.tableRows;
  }
}
