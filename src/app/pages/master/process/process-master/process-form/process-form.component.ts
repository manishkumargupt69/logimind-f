import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CheckboxModule } from 'primeng/checkbox';
import { ProcessService } from '../../process.service';

@Component({
  selector: 'app-process-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule],
  templateUrl: './process-form.component.html',
  styleUrl: './process-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ProcessFormComponent {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  eventsOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private processService: ProcessService,
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required]
    });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.processService.detailProcess(state.row.id, {}).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          name: data.name || '',
          description: data.description || ''
        });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }


  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateProcess();
    }
  }

  onCancel() {
    this.router.navigate(['/master/process/process']);
  }

  onUpdateProcess() {
    if (this.editForm.valid) {
      const id = window?.history?.state?.row?.id;
      const data = {
        name: this.editForm.value.name,
        description: this.editForm.value.description
      };
      if (id) {
        this.processService.updateProcess(id, data).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Process updated successfully');
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      } else {
        this.processService.addProcess(data).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Process added successfully');
            this.router.navigate(['/master/process/process']);
          },
          error: (err: any) => {
            const errorMessage = err?.error?.message;
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      }
    }
  }

}
