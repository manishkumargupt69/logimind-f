import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, AbstractControl } from '@angular/forms';
import { FORM_FIELD_LABELS } from '@/shared/constant-data';

import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { CheckboxModule } from 'primeng/checkbox';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { PanelModule } from 'primeng/panel';
import { AccordionModule } from 'primeng/accordion';
import { InputTextModule } from 'primeng/inputtext';
import { BranchCommunicationService } from '@/shared/services/branch-communication.service';
import { PartyService } from '@/pages/master/party/party.service';
import { Router, ActivatedRoute } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { MasterDataService } from '@/pages/booking-request/services/master-data.service';
import { BackButtonComponent } from '@/shared/components/back-button/back-button.component';

@Component({
  selector: 'app-config-form',
  templateUrl: './config-form.component.html',
  styleUrls: ['./config-form.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    CheckboxModule,
    ButtonModule,
    CardModule,
    PanelModule,
    AccordionModule,
    InputTextModule ,
   BackButtonComponent
  ]
})
export class ConfigFormComponent {
  @Input() initialConfig: any;
  isEditMode = false;
returnUrl: string = '/operations/config-list';
  configForm: FormGroup;
  fieldLabels = FORM_FIELD_LABELS['BookingForm'];
  get fieldKeys() {
    return Object.keys(this.fieldLabels);
  }
  formNameOptions = [
    { label: 'BookingForm', value: 'BookingForm' },
    { label: 'GHUForm', value: 'GHUForm' }
  ];
  operatorOptions = [
    { label: 'AND', value: 'AND' },
    { label: 'OR', value: 'OR' }
  ];
  conditionOperatorOptions = [
    { label: 'EQUALS', value: 'EQUALS' },
    { label: 'IN', value: 'IN' }
  ];

  get fieldDropdownOptions() {
    const formName = this.configForm.get('formName')?.value;
    if (!formName) return [];
    return Object.keys(FORM_FIELD_LABELS[formName] || {}).map(k => ({ label: FORM_FIELD_LABELS[formName][k], value: k }));
  }

  // Watch for formName changes and update fieldLabels accordingly
  ngOnInit() {
    this.configForm.get('formName')?.valueChanges.subscribe((formName: string) => {
      this.fieldLabels = FORM_FIELD_LABELS[formName] || {};
    });

    // Determine edit mode
    const navState = this.initialConfig || history.state?.initialConfig;
    this.isEditMode = !!(navState && navState.key);
    if (navState && navState.key) {
      console.log('Prefill config:', navState);
      this.patchForm(navState);
    } else {
      this.addField();
    }
  }

  patchForm(config: any) {
    // Patch formName
    this.configForm.patchValue({ formName: config.formName });
    this.fieldLabels = FORM_FIELD_LABELS[config.formName] || {};
    this.fields.clear();
    // Patch fields
    const fields = Array.isArray(config) ? config : [config];
    fields.forEach((field: any) => {
      const fieldGroup = this.fb.group({
        key: [field.key, Validators.required],
        visible: [field.visible],
        operator: ['AND'],
        conditions: this.fb.array([])
      });
      // Patch conditions: handle array of conditions
      if (Array.isArray(field.condition)) {
        field.condition.forEach((cond: any) => {
          let condValue = cond.value;
          if (Array.isArray(condValue)) {
            condValue = condValue.length > 0 ? condValue[0] : '';
          } else {
            condValue = condValue !== undefined ? condValue : '';
          }
          // Map 'EQUAL' to 'EQUALS' for dropdown compatibility
          let operatorValue = cond.operator === 'EQUAL' ? 'EQUALS' : cond.operator;
          (fieldGroup.get('conditions') as FormArray).push(this.fb.group({
            field: [cond.key, Validators.required],
            operator: [operatorValue],
            value: [condValue, Validators.required]
          }));
        });
      } else if (field.condition) {
        // Handle single condition object or nested conditions
        if (Array.isArray(field.condition.conditions)) {
          field.condition.conditions.forEach((cond: any) => {
            let condValue = cond.value;
            if (Array.isArray(condValue)) {
              condValue = condValue.length > 0 ? condValue[0] : '';
            } else {
              condValue = condValue !== undefined ? condValue : '';
            }
            (fieldGroup.get('conditions') as FormArray).push(this.fb.group({
              field: [cond.key, Validators.required],
              operator: [cond.operator],
              value: [condValue, Validators.required]
            }));
          });
        } else {
          let condValue = field.condition.value;
          if (Array.isArray(condValue)) {
            condValue = condValue.length > 0 ? condValue[0] : '';
          } else {
            condValue = condValue !== undefined ? condValue : '';
          }
          (fieldGroup.get('conditions') as FormArray).push(this.fb.group({
            field: [field.condition.key, Validators.required],
            operator: [field.condition.operator],
            value: [condValue, Validators.required]
          }));
        }
      }
      this.fields.push(fieldGroup);
    });
    // Removed extra closing curly brace here
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private messageService: MessageService,
    private partyService: PartyService,
    private masterDataService: MasterDataService
  ) {
    this.configForm = this.fb.group({
      formName: ['', Validators.required],
      fields: this.fb.array([])
    });
  }

  get fields(): FormArray {
    return this.configForm.get('fields') as FormArray;
  }

  // Helper to get conditions as FormArray for a field
  getConditions(field: AbstractControl): FormArray {
    return field.get('conditions') as FormArray;
  }

  addField() {
    this.fields.push(this.fb.group({
      key: ['', Validators.required],
     
      visible: [true],
      operator: ['AND'],
      conditions: this.fb.array([this.createCondition()])
    }));
  }

  removeField(index: number) {
    this.fields.removeAt(index);
  }

  createCondition(): FormGroup {
    return this.fb.group({
      field: ['', Validators.required],
      operator: ['EQUALS'],
      value: ['', Validators.required]
    });
  }

  addCondition(fieldIndex: number) {
    (this.fields.at(fieldIndex).get('conditions') as FormArray).push(this.createCondition());
  }

  removeCondition(fieldIndex: number, condIndex: number) {
    (this.fields.at(fieldIndex).get('conditions') as FormArray).removeAt(condIndex);
  }

  saveConfig() {
    // Transform the form value to the requested nested structure
    const formValue = this.configForm.value;
    const config = formValue.fields.map((field: any) => {
      // Build nested condition structure
      let condition = undefined;
      if (field.conditions && field.conditions.length > 0) {
        // If only one condition, just use it
        if (field.conditions.length === 1) {
          const cond = field.conditions[0];
          condition = {
            operator: cond.operator,
            key: cond.field,
            value: Array.isArray(cond.value) ? cond.value : [cond.value]
          };
        } else {
          // Multiple conditions: nest under the field.operator (AND/OR)
          condition = {
            operator: field.operator,
            conditions: field.conditions.map((cond: any) => ({
              operator: cond.operator,
              key: cond.field,
              value: Array.isArray(cond.value) ? cond.value : [cond.value]
            }))
          };
        }
      }
      return {
        formName: formValue.formName,
        key: field.key,
        visible: field.visible,
        condition
      };
    });
    console.log('Saved Config:', config);
    // If only one field, emit as object, else as array
    let payload = (config.length === 1 ? config[0] : config);
    // If editing, call update API; else, call create API
    const editConfig = window.history.state?.initialConfig || this.initialConfig;
    const isEdit = !!editConfig;
    if (isEdit && editConfig.id) {
      // Attach id to payload for update
      
        this.masterDataService.updateConfigFormList(payload , editConfig?.id).subscribe((res: any) => {
        console.log('Response from Update API:', res);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Configuration updated successfully' });
      });
      
     
    } else {
      this.masterDataService.getDynamicFormConfig(payload).subscribe((res: any) => {
        console.log('Response from Create API:', res);
        this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Configuration saved successfully' });
      });
    }
  }
}
