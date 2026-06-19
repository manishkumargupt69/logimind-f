import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import type { DropdownOption } from '../../job-sheet.interfaces';

@Component({
  selector: 'app-step5-mechanic',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step5-mechanic.component.html'
})
export class Step5MechanicComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input({ required: true }) formArray!: FormArray;
  @Input({ required: true }) mechanicForm!: FormGroup;
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() filteredMechanicOptions: DropdownOption[] = [];
  @Input() showMechanicFormPanel = false;
  @Input() selectedMechanicDetails: any = null;
  @Input() missingSkillGroups: string[] = [];
  @Input() isReadOnly = false;

  @Output() openAddMechanicDialog = new EventEmitter<void>();
  @Output() closeMechanicDialog = new EventEmitter<void>();
  @Output() saveMechanicDialog = new EventEmitter<void>();
  @Output() mechanicWorkGroupChange = new EventEmitter<void>();
  @Output() mechanicFilter = new EventEmitter<any>();
  @Output() mechanicSelect = new EventEmitter<any>();
  @Output() removeMechanic = new EventEmitter<number>();
}
