import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, AbstractControl } from '@angular/forms';

// Form-specific label maps
const BOOKING_FIELD_LABELS: Record<string, string> = {
  // Basic Info
  customerPRRef: 'Customer PR Ref',
  brDateTime: 'Booking Date/Time',
  customerId: 'Customer',
  customerCode: 'Customer Code',
  customerName: 'Customer Name',
  transportServiceTypeId: 'Transport Service Type',
  transportSubServiceId: 'Transport Sub Service',
  bookingBranchId: 'Booking Branch',
  servingBranchId: 'Serving Branch',
  deliveryBranchId: 'Delivery Branch',
  bookingLocationDisplay: 'Booking Location',
  brStatusId: 'Booking Status',
  customerContractId: 'Customer Contract',
  BookingService: 'Booking Service',
  // Consignor/Consignee
  consignorId: 'Consignor',
  consignorName: 'Consignor Name',
  consignorCode: 'Consignor Code',
  consignorAddress: 'Consignor Address',
  consignorEmail: 'Consignor Email',
  consignorMobile: 'Consignor Mobile',
  consigneeId: 'Consignee',
  consigneeName: 'Consignee Name',
  consigneeCode: 'Consignee Code',
  consigneeAddress: 'Consignee Address',
  consigneeEmail: 'Consignee Email',
  consigneeMobile: 'Consignee Mobile',
  // Dates
  pickupDateTime: 'Pickup Date/Time',
  edd: 'EDD',
  rdd: 'RDD',
  // Charges Array
  Charge: 'Charges',
  chargeTypeId: 'Charge Type',
  chargeRate: 'Charge Rate',
  chargeable: 'Chargeable',
  UOMId: 'UOM',
  chargeValue: 'Charge Value',
  taxRate: 'Tax Rate',
  taxValue: 'Tax Value',
  totalAmount: 'Total Amount',
  // Instructions Array
  instructions: 'Instructions',
  instructionType: 'Instruction Type',
  instructionName: 'Instruction Name',
  description: 'Description',
  isAutoPopulated: 'Auto Populated',
  // Shipment Details Array
  shipmentDetails: 'Shipment Details',
  ghuid: 'GHU ID',
  ghuDescription: 'GHU Description',
  ghuSrNo: 'GHU Sr No',
  ghuName: 'GHU Name',
  ghuCode: 'GHU Code',
  quantity: 'Quantity',
  weight: 'Weight',
  dimensions: 'Dimensions',
  volume: 'Volume',
  materialId: 'Material',
  goodsValue: 'Goods Value',
  hsnCode: 'HSN Code',
  isHazardous: 'Hazardous',
  // Invoice Array
  invoice: 'Invoice',
  invoiceNumber: 'Invoice Number',
  invoiceDate: 'Invoice Date',
  value: 'Invoice Value',
  eWaybill: 'E-Waybill',
  expiryDate: 'Expiry Date',
  // Documents Array
  documents: 'Documents',
  documentName: 'Document Name',
  documentType: 'Document Type',
  fileUpload: 'File Upload',
  attachmentUrl: 'Attachment URL',
  id: 'Document ID',
  // Service Jobs
  serviceJobsData: 'Service Jobs',
  // Misc
  packingTypeOptions: 'Packing Type',
  hazardousOptions: 'Hazardous Options',
  containsOptions: 'Contains Options',
};

const GHU_FIELD_LABELS: Record<string, string> = {
  // GHU Info
  ghuid: 'GHU ID',
  ghuDescription: 'GHU Description',
  ghuSrNo: 'GHU Sr No',
  ghuName: 'GHU Name',
  ghuCode: 'GHU Code',
  quantity: 'Quantity',
  weight: 'Weight',
  dimensions: 'Dimensions',
  volume: 'Volume',
  materialId: 'Material',
  goodsValue: 'Goods Value',
  hsnCode: 'HSN Code',
  isHazardous: 'Hazardous',
  packingType: 'Packing Type',
  contains: 'Contains',
  UOMId: 'UOM',
  riskCoverId: 'Risk Cover',
  customerId: 'Customer',
  customerContractId: 'Customer Contract',
  bookingBranchId: 'Booking Branch',
  servingBranchId: 'Serving Branch',
  deliveryBranchId: 'Delivery Branch',
  bookingLocationDisplay: 'Booking Location',
  // Charges Array
  Charge: 'Charges',
  chargeTypeId: 'Charge Type',
  chargeRate: 'Charge Rate',
  chargeable: 'Chargeable',
  chargeValue: 'Charge Value',
  taxRate: 'Tax Rate',
  taxValue: 'Tax Value',
  totalAmount: 'Total Amount',
  // Instructions Array
  instructions: 'Instructions',
  instructionType: 'Instruction Type',
  instructionName: 'Instruction Name',
  description: 'Description',
  isAutoPopulated: 'Auto Populated',
  // Invoice Array
  invoice: 'Invoice',
  invoiceNumber: 'Invoice Number',
  invoiceDate: 'Invoice Date',
  value: 'Invoice Value',
  eWaybill: 'E-Waybill',
  expiryDate: 'Expiry Date',
  // Documents Array
  documents: 'Documents',
  documentName: 'Document Name',
  documentType: 'Document Type',
  fileUpload: 'File Upload',
  attachmentUrl: 'Attachment URL',
  id: 'Document ID',
  // Service Jobs
  serviceJobsData: 'Service Jobs',
  // Misc
  packingTypeOptions: 'Packing Type Options',
  hazardousOptions: 'Hazardous Options',
  containsOptions: 'Contains Options',
};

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
import { MasterDataService } from '../services/master-data.service';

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
    InputTextModule

  ]
})
export class ConfigFormComponent {
  @Input() initialConfig: any;

  configForm: FormGroup;
  fieldLabels = BOOKING_FIELD_LABELS;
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
    return this.fieldKeys.map(k => ({ label: this.fieldLabels[k], value: k }));
  }

  // Watch for formName changes and update fieldLabels accordingly
  ngOnInit() {
    this.configForm.get('formName')?.valueChanges.subscribe((formName: string) => {
      if (formName === 'GHUForm') {
        this.fieldLabels = GHU_FIELD_LABELS;
      } else {
        this.fieldLabels = BOOKING_FIELD_LABELS;
      }
    });
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private messageService: MessageService,
    private partyService: PartyService,
    private masterDataService: MasterDataService,) {
    this.configForm = this.fb.group({
      formName: ['', Validators.required],
      fields: this.fb.array([])
    });
    this.addField();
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
    const payload = (config.length === 1 ? config[0] : config);
   this.masterDataService.getDynamicFormConfig(payload).subscribe((res:any)=>{
    console.log('Response from API:', res);
    this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Configuration saved successfully' });
   });  
  }
}
