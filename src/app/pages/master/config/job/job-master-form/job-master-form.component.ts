import { Component, inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../config.service';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-job-master-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule],
  templateUrl: './job-master-form.component.html',
  styleUrl: './job-master-form.component.scss'
})
export class JobMasterFormComponent implements OnInit {
  showDeleteDialog: boolean = false;
  deleteTarget: { task: any, index: number } | null = null;

  confirmDeleteJobRole(task: any, index: number): void {
    this.deleteTarget = { task, index };
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteJobRole(this.deleteTarget.task, this.deleteTarget.index);
      this.showDeleteDialog = false;
      this.deleteTarget = null;
    }
  }

  handleDeleteCancelled(): void {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
  }
  addNewJobRoleRow(): void {
    if (!Array.isArray(this.model.taskMaster)) {
      this.model.taskMaster = [];
    }
    // Prevent adding if last row is empty
    if (this.model.taskMaster.length > 0) {
      const last = this.model.taskMaster[this.model.taskMaster.length - 1];
      if (!last.name || !last.title || !last.description || !last.sequence) {
        this.utilityService.openSnackBar('Please fill in all fields in the previous row before adding a new one.');
        return;
      }
    }
    let nextSequence = 1;
    if (this.model.taskMaster.length > 0) {
      const maxSeq = Math.max(...this.model.taskMaster.map((t: any) => parseInt(t.sequence, 10) || 0));
      nextSequence = maxSeq + 1;
    }
    this.model.taskMaster.push({
      name: '',
      title: '',
      description: '',
      sequence: nextSequence,
      madatory: false,
      editing: true
    });
  }

  deleteJobRole(task: any, index: number): void {
    this.http.delete(environment.baseUrl + 'task/delete-task/' + task.id).subscribe({
      next: (res: any) => {
        if (Array.isArray(this.model.taskMaster)) {
          this.model.taskMaster.splice(index, 1);
        }
        this.utilityService.showSnackBar('Task deleted successfully');
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to delete task.';
      }
    });
  }

  editJobRoleRow(task: any): void {
    task.editing = true;
  }

  cancelJobRoleEdit(task: any): void {
    if (!task.id) {
      // Remove if it's a new unsaved row
      this.model.taskMaster = this.model.taskMaster.filter((t: any) => t !== task);
    } else {
      task.editing = false;
    }
  }
  mainFormErrorMessage: string = '';
  errorMessage: string = '';
  private router = inject(Router);

  showAddJobDialog: boolean = false;
  quickCodeOptions: any[] = [];
  selectedQuickCode: any = null;
  newJobDescription: string = '';
  private utilityService = inject(UtilityService);
  selectedJobRoles: any[] = [];
  editingJobRole: any = null;
  private http = inject(HttpClient);

  optionsMap: { [key: string]: any[] } = {
    jobId: [],
    jobRoles: []
  };

  openAddJobDialog() {
    this.showAddJobDialog = true;
    this.loadQuickCodeOptions();
  }

  closeAddJobDialog() {
    this.showAddJobDialog = false;
    this.errorMessage = '';
    this.selectedQuickCode = null;
    this.newJobDescription = '';
  }

  loadQuickCodeOptions() {
    const url = environment.baseUrl + 'quick/search-generalCode';
    const payload = { filters: { codeType: 'JobMaster' } };
    this.http.post(url, payload).subscribe((response: any) => {
      this.quickCodeOptions = response?.data?.data || [];
    });
  }

  saveNewJob() {
    const url = environment.baseUrl + 'job/add-job';
    const payload = {
      jobName: this.selectedQuickCode,
      description: this.newJobDescription
    };
    this.http.post(url, payload).subscribe({
      next: () => {
        this.closeAddJobDialog();
        this.errorMessage = '';
        // Optionally reload job options or show a success message
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to add job.';
      }
    });
  }

  model: any = { jobId: '', jobRoles: [] };

  onJobChange(): void {
    const jobOptions = this.optionsMap && this.optionsMap['jobId'] ? this.optionsMap['jobId'] : [];
    const selected = jobOptions.find((j: any) => j.id === this.model?.jobId);
    this.model.taskMaster = selected && selected.TaskMaster ? selected.TaskMaster : [];
  }
  loading: boolean = true;
  editingRow: any = null;
  showAddJobRoleDialog: boolean = false;

  ngOnInit(): void {
    this.fetchJobs();
    this.loading = false;
  }

  fetchJobs() {
    const payload = {
      page: 1,
      limit: 50,
      include: {
        TaskMaster: true,
        jobName: true
      }
    };
    this.http.post(environment.baseUrl + 'job/search-job', payload).subscribe((res: any) => {
      this.optionsMap['jobId'] = res?.data?.data || [];
    });
  }

  goBack() {
    this.router.navigate(['/master/config/job']);
  }
  saveJobRoleEdit(task: any): void {
    // Validate required fields
    if (!task.name || !task.title || !task.description || !task.sequence) {
      this.utilityService.openSnackBar('All fields are mandatory. Please fill in all fields before saving.');
      return;
    }
    task.editing = false;
    const payload = {
      name: task.name,
      title: task.title,
      description: task.description,
      sequence: parseInt(task.sequence, 10),
      madatory: !!task.madatory,
      jobMasterId: this.model.jobId
    };
    if (!task.id) {
      // New row, call add-task
      this.http.post(environment.baseUrl + 'task/add-task', payload).subscribe({
        next: (res: any) => {
          if (res?.data?.id) {
            task.id = res.data.id;
          }
          this.utilityService.showSnackBar('Task added successfully');
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Failed to add task.';
        }
      });
    } else {
      // Existing row, call update-task
      this.http.put(environment.baseUrl + 'task/update-task/' + task.id, payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSnackBar('Task updated successfully');
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Failed to update task.';
        }
      });
    }
  }
}
