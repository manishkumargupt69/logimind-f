import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

interface Task {
  taskCode: string;
  taskName: string;
  description?: string;
}

interface Job {
  jobCode: string;
  jobName: { codeValue: string };
  description?: string;
  instructions?: string;
  tasks?: Task[];
}

interface ServiceJobMap {
  job: Job;
}

interface Service {
  serviceCode: string;
  serviceName: { codeValue: string };
  serviceJobMap: ServiceJobMap[];
  isExpanded?: boolean;
}

@Component({
  selector: 'app-service-jobs-embedded',
  templateUrl: './service-jobs-embedded.component.html',
  styleUrls: ['./service-jobs-embedded.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TooltipModule
  ]
})
export class ServiceJobsEmbeddedComponent implements OnInit, OnChanges {
  @Input() additionalServices: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  
  services: Service[] = [];

  ngOnInit(): void {
    this.loadServices();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['additionalServices'] && !changes['additionalServices']?.firstChange) {
      this.loadServices();
    }
  }

  loadServices(): void {
    // Use the additional services data directly from the API
    this.services = this.additionalServices.map(service => ({
      serviceCode: service.serviceCode,
      serviceName: service.serviceName,
      serviceJobMap: service.serviceJobMap || [],
      isExpanded: false
    }));
  }

  toggleServiceExpansion(service: Service): void {
    service.isExpanded = !service.isExpanded;
  }

  getTotalServices(): number {
    return this.services.length;
  }

  getTotalJobs(): number {
    return this.services.reduce((total, service) => total + service.serviceJobMap.length, 0);
  }

  getTotalTasks(): number {
    return this.services.reduce((total, service) => 
      total + service.serviceJobMap.reduce((jobTotal, jobMap) => 
        jobTotal + (jobMap.job.tasks?.length || 0), 0), 0);
  }

  getTotalTasksForService(service: Service): number {
    return service.serviceJobMap.reduce((total, jobMap) => 
      total + (jobMap.job.tasks?.length || 0), 0);
  }

  trackByServiceCode(index: number, service: Service): string {
    return service.serviceCode;
  }

  trackByJobCode(index: number, jobMap: ServiceJobMap): string {
    return jobMap.job.jobCode;
  }

  trackByTaskCode(index: number, task: Task): string {
    return task.taskCode;
  }

  goToBasicInfo(): void {
    this.navigateToStep.emit(1);
  }
}
