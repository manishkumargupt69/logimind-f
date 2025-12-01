
import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';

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
    DragDropModule
  ]
})
export class ServiceJobsEmbeddedComponent implements OnInit, OnChanges {
  @Input() BookingService: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  services: any[] = [];
  drop(event: CdkDragDrop<any[]>) {
    moveItemInArray(this.services, event.previousIndex, event.currentIndex);
  }
  // Hardcoded raw data (flattened) provided by user
  private readonly HARDCODED_RAW: any[] = [
    {
      serviceName: 'Service A',
      subServiceName: 'SubService A1',
      jobName: 'Job A1-1',
      jobType: 'Type 1',
      sequence: 1,
      mandatory: true,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Description of Task 1' },
        { taskName: 'Task 2', sequence: 2, mandatory: false, description: 'Description of Task 2' }
      ]
    },
    {
      serviceName: 'Service A',
      subServiceName: 'SubService A2',
      jobName: 'Job A2-1',
      jobType: 'Type 2',
      sequence: 2,
      mandatory: false,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Task 1 details' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Task 2 details' },
        { taskName: 'Task 3', sequence: 3, mandatory: false, description: 'Task 3 details' }
      ]
    },
    {
      serviceName: 'Service B',
      subServiceName: 'SubService B1',
      jobName: 'Job B1-1',
      jobType: 'Type 1',
      sequence: 1,
      mandatory: true,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Do first step' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Do second step' }
      ]
    },
    {
      serviceName: 'Service B',
      subServiceName: 'SubService B2',
      jobName: 'Job B2-1',
      jobType: 'Type 3',
      sequence: 2,
      mandatory: false,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: false, description: 'Initial task' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Follow-up task' },
        { taskName: 'Task 3', sequence: 3, mandatory: true, description: 'Final task' }
      ]
    },
    {
      serviceName: 'Service C',
      subServiceName: 'SubService C1',
      jobName: 'Job C1-1',
      jobType: 'Type 2',
      sequence: 1,
      mandatory: true,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Step one' },
        { taskName: 'Task 2', sequence: 2, mandatory: false, description: 'Step two' }
      ]
    },
    {
      serviceName: 'Service C',
      subServiceName: 'SubService C2',
      jobName: 'Job C2-1',
      jobType: 'Type 1',
      sequence: 2,
      mandatory: false,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Task A' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Task B' }
      ]
    },
    {
      serviceName: 'Service D',
      subServiceName: 'SubService D1',
      jobName: 'Job D1-1',
      jobType: 'Type 3',
      sequence: 1,
      mandatory: true,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Initialize' },
        { taskName: 'Task 2', sequence: 2, mandatory: false, description: 'Process' },
        { taskName: 'Task 3', sequence: 3, mandatory: true, description: 'Validate' }
      ]
    },
    {
      serviceName: 'Service D',
      subServiceName: 'SubService D2',
      jobName: 'Job D2-1',
      jobType: 'Type 2',
      sequence: 2,
      mandatory: false,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: false, description: 'Prepare' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Execute' }
      ]
    },
    {
      serviceName: 'Service E',
      subServiceName: 'SubService E1',
      jobName: 'Job E1-1',
      jobType: 'Type 1',
      sequence: 1,
      mandatory: true,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Check prerequisites' },
        { taskName: 'Task 2', sequence: 2, mandatory: true, description: 'Run main job' }
      ]
    },
    {
      serviceName: 'Service E',
      subServiceName: 'SubService E2',
      jobName: 'Job E2-1',
      jobType: 'Type 3',
      sequence: 2,
      mandatory: false,
      tasks: [
        { taskName: 'Task 1', sequence: 1, mandatory: true, description: 'Task alpha' },
        { taskName: 'Task 2', sequence: 2, mandatory: false, description: 'Task beta' },
        { taskName: 'Task 3', sequence: 3, mandatory: true, description: 'Task gamma' }
      ]
    }
  ];
  // Flattened rows for table display
  tableRows: any[] = [];
  // Drag handled by Angular CDK
  // Toggle expanded row to show tasks
  expandedRow: number | null = null;

  ngOnInit(): void {
    const raw = (this.BookingService && this.BookingService.length) ? this.BookingService : this.HARDCODED_RAW;
    this.services = this.buildServicesFromRaw(raw);
    this.tableRows = this.buildTableRowsFromRaw(raw);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['BookingService']) {
      const raw = (this.BookingService && this.BookingService.length) ? this.BookingService : this.HARDCODED_RAW;
      this.services = this.buildServicesFromRaw(raw);
      this.tableRows = this.buildTableRowsFromRaw(raw);
    }
  }

  // Transform flattened raw items into the nested structure used by the template
  private buildServicesFromRaw(raw: any[]): any[] {
    const servicesMap = new Map<string, any>();

    for (const item of raw) {
      const serviceName = item.serviceName || 'Unknown Service';
      const subName = item.subServiceName || 'General';

      if (!servicesMap.has(serviceName)) {
        servicesMap.set(serviceName, {
          serviceName: { codeValue: serviceName },
          serviceCode: (serviceName || '').replace(/\s+/g, '-').toUpperCase(),
          SubService: [],
          isExpanded: false
        });
      }

      const serviceObj = servicesMap.get(serviceName);

      let subObj = serviceObj.SubService.find((s: any) => s.name === subName);
      if (!subObj) {
        subObj = { name: subName, description: '', JobMaster: [] };
        serviceObj.SubService.push(subObj);
      }

      const jobObj: any = {
        jobName: { codeValue: item.jobName || 'Unnamed Job' },
        jobCode: item.jobType || `JOB-${item.sequence || 0}`,
        description: item.description || '',
        status: item.status || 'Pending',
        TaskMaster: []
      };

      if (Array.isArray(item.tasks)) {
        for (const t of item.tasks) {
          jobObj.TaskMaster.push({
            title: t.taskName || t.title || 'Unnamed Task',
            sequence: t.sequence || 0,
            status: t.status || (t.mandatory ? 'Pending' : 'Pending'),
            description: t.description || ''
          });
        }
      }

      subObj.JobMaster.push(jobObj);
    }

    return Array.from(servicesMap.values());
  }

  // Build flat rows for table; each raw item becomes one row
  private buildTableRowsFromRaw(raw: any[]): any[] {
    // initialize sequence to current row position (1-based)
    return raw.map((item, idx) => ({
      id: idx,
      serviceName: item.serviceName || '',
      subServiceName: item.subServiceName || '',
      jobName: item.jobName || '',
      jobType: item.jobType || '',
      sequence: idx + 1,
      mandatory: !!item.mandatory,
      tasks: Array.isArray(item.tasks) ? item.tasks : [],
      tasksCount: Array.isArray(item.tasks) ? item.tasks.length : 0
    }));
  }

  // CDK drop handler
  dropTable(event: CdkDragDrop<any[]>) {
    console.log('drop event', event.previousIndex, event.currentIndex);
    if (event.previousIndex === event.currentIndex) return;
    moveItemInArray(this.tableRows, event.previousIndex, event.currentIndex);
    // update sequence to reflect new order
    this.tableRows = this.tableRows.map((r, i) => ({ ...r, id: i, sequence: i + 1 }));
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
  // Returns total number of services
  getTotalServices(): number {
    return this.services.length;
  }

  // Returns total number of jobs (JobMaster)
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
}
