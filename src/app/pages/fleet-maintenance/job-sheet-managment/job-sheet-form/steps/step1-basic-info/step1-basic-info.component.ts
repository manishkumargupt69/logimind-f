import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import type { DropdownOption } from '../../job-sheet.interfaces';
import type { VehicleDropdowType } from '../../job-sheet-facade.service';

@Component({
  selector: 'app-step1-basic-info',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step1-basic-info.component.html'
})
export class Step1BasicInfoComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input({ required: true }) formGroup!: FormGroup;
  @Input() locationOptions: DropdownOption[] = [];
  @Input() jobSheetTypeOptions: DropdownOption[] = [];
  @Input() vehicleOptions: VehicleDropdowType[] = [];
  @Input() workshopTypeOptions: DropdownOption[] = [];
  @Input() workshopOptions: DropdownOption[] = [];
  @Input() supervisorOptions: DropdownOption[] = [];
  @Input() tyreSupervisorOptions: DropdownOption[] = [];
  @Input() storeOptions: DropdownOption[] = [];
  @Input() vehicleInfo: any = null;
  @Input() driverInfo: any = null;
  @Input() lastKm = 0;
  @Input() kmRun = 0;
  @Input() minExpectedCompletionDate: Date | null = null;
  @Input() isReadOnly = false;

  @Output() locationFilter = new EventEmitter<any>();
  @Output() locationChange = new EventEmitter<any>();
  @Output() vehicleSelect = new EventEmitter<any>();
  @Output() vehicleFilter = new EventEmitter<any>();
  @Output() workshopFilter = new EventEmitter<any>();
  @Output() vehicleInDateSelect = new EventEmitter<Date>();
  @Output() storeFilter = new EventEmitter<any>();
  @Output() storeChange = new EventEmitter<any>();
}
