
import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';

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
  @Input() BookingService: any[] = [];
  @Output() navigateToStep = new EventEmitter<number>();
  services: any[] = [];

  ngOnInit(): void {
    this.services = this.BookingService || [];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['BookingService'] && !changes['BookingService']?.firstChange) {
      this.services = this.BookingService || [];
    }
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
