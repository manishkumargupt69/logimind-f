import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BackButtonComponent } from '@/shared/components/back-button/back-button.component';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextarea } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';

// Services
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';

interface Job {
  jobCode: string;
  jobName: { codeValue: string; };
  description?: string;
  instructions?: string;
  isCompleted: boolean;
  completedAt?: Date;
  completedBy?: string;
  notes?: string;
}

interface ServiceJobMap {
  job: Job;
}

interface Service {
  serviceCode: string;
  serviceName: { codeValue: string; };
  serviceJobMap: ServiceJobMap[];
  isExpanded?: boolean;
  progress?: number;
}

interface StatusOption {
  label: string;
  value: boolean;
}

@Component({
  selector: 'app-service-jobs',
  templateUrl: './service-jobs.component.html',
  styleUrls: ['./service-jobs.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    ProgressBarModule,
    DialogModule,
    InputTextModule,
    InputTextarea,
    DropdownModule,
    ToastModule,
    ConfirmDialogModule,
    TooltipModule,
    BackButtonComponent
  ],
  providers: [MessageService, ConfirmationService]
})
export class ServiceJobsComponent implements OnInit {
 
  services: Service[] = [];
  editDialogVisible = false;
  editingJob: Job | null = null;
  statusOptions: StatusOption[] = [
    { label: 'Pending', value: false },
    { label: 'Completed', value: true }
  ];

  // Mock data
  private mockServices: Service[] = [
    {
      serviceCode: 'TRANS',
      serviceName: { codeValue: 'Transportation Service' },
      serviceJobMap: [
        {
          job: {
            jobCode: 'PACK',
            jobName: { codeValue: 'Packing' },
            description: 'Pack goods securely for transportation',
            instructions: 'Ensure proper packaging and labeling',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'LOAD',
            jobName: { codeValue: 'Loading' },
            description: 'Load goods onto transport vehicle',
            instructions: 'Follow loading guidelines and secure cargo',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'UNLOAD',
            jobName: { codeValue: 'Unloading' },
            description: 'Unload goods at destination',
            instructions: 'Carefully unload and verify goods',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'UNPACK',
            jobName: { codeValue: 'Unpacking' },
            description: 'Unpack and verify delivered goods',
            instructions: 'Check for damages and complete delivery',
            isCompleted: false
          }
        }
      ]
    },
    {
      serviceCode: 'WAREHOUSE',
      serviceName: { codeValue: 'Warehouse Management' },
      serviceJobMap: [
        {
          job: {
            jobCode: 'RECEIVE',
            jobName: { codeValue: 'Receiving' },
            description: 'Receive incoming goods',
            instructions: 'Verify received items against documentation',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'STORE',
            jobName: { codeValue: 'Storage' },
            description: 'Store goods in appropriate location',
            instructions: 'Follow storage guidelines and maintain organization',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'PICK',
            jobName: { codeValue: 'Picking' },
            description: 'Pick items for orders',
            instructions: 'Accurately pick items according to order specifications',
            isCompleted: false
          }
        }
      ]
    },
    {
      serviceCode: 'CUSTOMS',
      serviceName: { codeValue: 'Customs Clearance' },
      serviceJobMap: [
        {
          job: {
            jobCode: 'DOCS',
            jobName: { codeValue: 'Documentation' },
            description: 'Prepare customs documentation',
            instructions: 'Ensure all required documents are complete and accurate',
            isCompleted: false
          }
        },
        {
          job: {
            jobCode: 'CLEAR',
            jobName: { codeValue: 'Clearance' },
            description: 'Process customs clearance',
            instructions: 'Follow customs procedures and regulations',
            isCompleted: false
          }
        }
      ]
    }
  ];

  constructor(
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) { }

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.services = this.mockServices.map(service => ({
      ...service,
      isExpanded: false,
      progress: this.calculateServiceProgress(service.serviceJobMap)
    }));
  }

  private calculateServiceProgress(serviceJobMap: ServiceJobMap[]): number {
    if (serviceJobMap.length === 0) return 0;
    const completedJobs = serviceJobMap.filter(item => item.job.isCompleted).length;
    return Math.round((completedJobs / serviceJobMap.length) * 100);
  }

  getTotalJobs(): number {
    return this.services.reduce((total, service) => total + service.serviceJobMap.length, 0);
  }

  getCompletedJobs(): number {
    return this.services.reduce((total, service) => {
      return total + service.serviceJobMap.filter(item => item.job.isCompleted).length;
    }, 0);
  }

  getOverallProgress(): number {
    const totalJobs = this.getTotalJobs();
    if (totalJobs === 0) return 0;
    const completedJobs = this.getCompletedJobs();
    return Math.round((completedJobs / totalJobs) * 100);
  }

  toggleServiceExpansion(service: Service): void {
    service.isExpanded = !service.isExpanded;
  }

  getServiceStatusColor(service: Service): string {
    if (service.progress === 100) return 'status-completed';
    if (service.progress && service.progress > 50) return 'status-in-progress';
    if (service.progress && service.progress > 0) return 'status-started';
    return 'status-not-started';
  }

  getServiceStatusText(service: Service): string {
    if (service.progress === 100) return 'Completed';
    if (service.progress && service.progress > 50) return 'In Progress';
    if (service.progress && service.progress > 0) return 'Started';
    return 'Not Started';
  }

  editJob(job: Job): void {
    this.editingJob = { ...job };
    this.editDialogVisible = true;
  }

  toggleJobStatus(job: Job): void {
    job.isCompleted = !job.isCompleted;
    
    if (job.isCompleted) {
      job.completedAt = new Date();
      job.completedBy = 'Current User'; // In real app, get from auth service
      this.messageService.add({
        severity: 'success',
        summary: 'Job Completed',
        detail: `${job.jobName.codeValue} has been marked as completed.`
      });
    } else {
      job.completedAt = undefined;
      job.completedBy = undefined;
      this.messageService.add({
        severity: 'info',
        summary: 'Job Pending',
        detail: `${job.jobName.codeValue} has been marked as pending.`
      });
    }

    // Update service progress
    this.updateServiceProgress(job);
  }

  private updateServiceProgress(job: Job): void {
    // Find the service that contains this job and update its progress
    this.services.forEach(service => {
      const hasJob = service.serviceJobMap.some(item => item.job.jobCode === job.jobCode);
      if (hasJob) {
        service.progress = this.calculateServiceProgress(service.serviceJobMap);
      }
    });
  }

  cancelEdit(): void {
    this.editDialogVisible = false;
    this.editingJob = null;
  }

  saveJob(): void {
    if (this.editingJob) {
      // Find and update the job in the services array
      this.services.forEach(service => {
        const jobIndex = service.serviceJobMap.findIndex(item => item.job.jobCode === this.editingJob!.jobCode);
        if (jobIndex !== -1 && this.editingJob) {
          service.serviceJobMap[jobIndex].job = { 
            jobCode: this.editingJob.jobCode,
            jobName: this.editingJob.jobName,
            description: this.editingJob.description,
            instructions: this.editingJob.instructions,
            isCompleted: this.editingJob.isCompleted,
            completedAt: this.editingJob.completedAt,
            completedBy: this.editingJob.completedBy,
            notes: this.editingJob.notes
          };
          service.progress = this.calculateServiceProgress(service.serviceJobMap);
        }
      });

      this.messageService.add({
        severity: 'success',
        summary: 'Job Updated',
        detail: `${this.editingJob.jobName.codeValue} has been updated successfully.`
      });

      this.editDialogVisible = false;
      this.editingJob = null;
    }
  }

  // TrackBy functions for performance
  trackByServiceCode(index: number, service: Service): string {
    return service.serviceCode;
  }

  trackByJobCode(index: number, jobMap: ServiceJobMap): string {
    return jobMap.job.jobCode;
  }
}
