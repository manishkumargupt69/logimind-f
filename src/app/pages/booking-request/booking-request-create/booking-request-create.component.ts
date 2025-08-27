import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Subject, takeUntil } from 'rxjs';
import { DecimalPipe } from '@angular/common';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { MultiSelectModule } from 'primeng/multiselect';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import { TableModule } from 'primeng/table';

// Services
import { BookingService, BookingRequest } from '../services/booking.service';
import { MasterDataService } from '../services/master-data.service';

interface StepItem {
  label: string;
  command: () => void;
}

@Component({
  selector: 'app-booking-request-create',
  templateUrl: './booking-request-create.component.html',
  styleUrls: ['./booking-request-create.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    SelectModule,
    DatePickerModule,
    CheckboxModule,
    MultiSelectModule,
    ConfirmDialogModule,
    ToastModule,
    TooltipModule,
    ProgressBarModule,
    TableModule
  ],
  providers: [
    ConfirmationService,
    MessageService
  ]
})
export class BookingRequestCreateComponent implements OnInit, OnDestroy {
  
  private destroy$ = new Subject<void>();
  
  // Form and step properties
  bookingForm!: FormGroup;
  currentStep = 1;
  totalSteps = 7;
  confirmSubmission = false;
  isEditMode = false;
  bookingId: string | null = null;
  
  // Editing properties
  editingInvoiceIndex: number | null = null;
  editingChargeIndex: number | null = null;
  editingShipmentIndex: number | null = null;
  editingInstructionIndex: number | null = null;
  
  // Temporary form groups for editing
  tempInvoiceForm!: FormGroup;
  tempChargeForm!: FormGroup;
  tempShipmentForm!: FormGroup;
  tempInstructionForm!: FormGroup;
  
  // Steps configuration
  steps: StepItem[] = [
    { label: 'Basic Info', command: () => this.goToStep(1) },
    { label: 'Consignor/Consignee', command: () => this.goToStep(2) },
    { label: 'Goods Info', command: () => this.goToStep(3) },
    { label: 'Documents', command: () => this.goToStep(4) },
    { label: 'Charges', command: () => this.goToStep(5) },
    { label: 'Other Info', command: () => this.goToStep(6) },
    { label: 'Review', command: () => this.goToStep(7) }
  ];
  
  // Dropdown options
  customerOptions: any[] = [];
  serviceTypeOptions: any[] = [];
  subServiceTypeOptions: any[] = [];
  additionalServicesOptions: any[] = [];
  cityOptions: any[] = [];
  stateOptions: any[] = [];
  postalCodeOptions: any[] = [];
  ghuOptions: any[] = [];
  instructionOptions: any[] = [];
  documentTypeOptions: any[] = [];
  chargeTypeOptions: any[] = [];
  riskCoverOptions: any[] = [];
  transportModeOptions: any[] = [];
  
  // Form arrays
  get ChargeArray(): FormArray {
    return this.bookingForm?.get('Charge') as FormArray || this.fb.array([]);
  }

  get instructionsArray(): FormArray {
    return this.bookingForm?.get('instructions') as FormArray || this.fb.array([]);
  }

  get shipmentDetailsArray(): FormArray {
    return this.bookingForm?.get('shipmentDetails') as FormArray || this.fb.array([]);
  }

  get invoiceArray(): FormArray {
    return this.bookingForm?.get('invoice') as FormArray || this.fb.array([]);
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private bookingService: BookingService,
    private masterDataService: MasterDataService
  ) { }

  ngOnInit(): void {
    // Initialize form first
    this.initializeForm();
    
    // Wait for next tick to ensure form is properly initialized
    setTimeout(() => {
      this.initializeOptions();
      this.generateBRNumber();
      this.initializeTempForms();
      
      // Ensure form is properly initialized
      if (this.bookingForm) {
        console.log('Form initialized successfully', this.bookingForm.value);
        console.log('Form controls:', Object.keys(this.bookingForm.controls));
      }
    }, 0);
  }

  private initializeTempForms(): void {
    this.tempInvoiceForm = this.fb.group({
      invoiceNumber: ['', Validators.required],
      invoiceDate: [null, Validators.required],
      value: [null, [Validators.required, Validators.min(0)]],
      eWaybill: ['', Validators.required],
      expiryDate: [null]
    });

    this.tempChargeForm = this.fb.group({
      chargeTypeId: ['', Validators.required],
      chargeRate: [0, [Validators.required, Validators.min(0)]],
      chargeValue: [0, [Validators.required, Validators.min(0)]]
    });

    this.tempShipmentForm = this.fb.group({
      articleId: ['', Validators.required],
      packingTypeId: ['', Validators.required],
      quantity: [0, [Validators.required, Validators.min(1)]],
      weight: [0, [Validators.required, Validators.min(0.1)]],
      volume: [0, [Validators.required, Validators.min(0.1)]],
      material: ['', Validators.required],
      isHazardous: [false],
      isTempControlled: [false],
      goodsValue: [0, [Validators.required, Validators.min(0)]],
      hsnCode: ['', Validators.required],
      ghuCode: ['', Validators.required]
    });

    this.tempInstructionForm = this.fb.group({
      instructionTypeId: ['', Validators.required],
      name: ['', Validators.required],
      description: ['', Validators.required]
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    try {
      this.bookingForm = this.fb.group({
        // Basic Info
        brNumber: ['', Validators.required],
        customerRef: [''],
        brDate: [new Date(), Validators.required],
        customerCode: ['', Validators.required],
        customerName: ['', Validators.required],
        customerMobile: ['', Validators.required],
        customerEmail: ['', [Validators.required, Validators.email]],
        customerAddress: ['', Validators.required],
        customerPRNo: ['', Validators.required],
        customerPRRef: [''],
        customerId: ['', Validators.required],
        customerContractId: [''],
        serviceType: ['', Validators.required],
        subServiceType: ['', Validators.required],
        additionalServices: [[]],
        transportServiceTypeId: ['', Validators.required],
        
        // Dates
        pickupDateTime: ['', Validators.required],
        rdd: ['', Validators.required],
        edd: [''],
        
        // Flags
        isHazardous: [false],
        isContracted: [false],
        isWalkinCustomer: [false],
        
        // Risk Cover
        riskCoverId: ['', Validators.required],
        riskCoverAmount: [0, [Validators.required, Validators.min(0)]],
        riskCover: ['', Validators.required],
        
        // Transport
        transportMode: ['', Validators.required],
        
        // Instructions
        shippingInstructions: [''],
        
        // Consignor/Consignee
        consignorConsigneeId: [''],
        consignorName: ['', Validators.required],
        consignorMobile: ['', Validators.required],
        consignorEmail: ['', [Validators.required, Validators.email]],
        consignorAddress: ['', Validators.required],
        consignorAddress1: ['', Validators.required],
        consignorAddress2: [''],
        consignorCity: ['', Validators.required],
        consignorState: ['', Validators.required],
        consignorPostalCode: ['', Validators.required],
        
        consigneeName: ['', Validators.required],
        consigneeAddress1: ['', Validators.required],
        consigneeAddress2: [''],
        consigneeCity: ['', Validators.required],
        consigneeState: ['', Validators.required],
        consigneePostalCode: ['', Validators.required],
        
        // Shipment Details - These are now handled through the shipmentDetails array
        
        // Arrays
        Charge: this.fb.array([]),
        freightCharge: [0, [Validators.required, Validators.min(0)]],
        cgstAmount: [0, [Validators.required, Validators.min(0)]],
        sgstAmount: [0, [Validators.required, Validators.min(0)]],
        igstAmount: [0, [Validators.required, Validators.min(0)]],
        taxAmount: [0, [Validators.required, Validators.min(0)]],
        TotalAmount: [0, [Validators.required, Validators.min(0)]],
        
        instructions: this.fb.array([]),
        shipmentDetails: this.fb.array([]),
        invoice: this.fb.array([]),
        
        // Invoice and Charge fields are now handled through their respective arrays
        
        // Other
        isGCGenerated: [false],
        serviceNetworkId: ['', Validators.required],
        brStatus: ['Draft']
      });
      
      console.log('Form created successfully with controls:', Object.keys(this.bookingForm.controls));
      
      // Initialize with at least one shipment detail
      if (this.shipmentDetailsArray.length === 0) {
        this.addShipmentDetail();
      }
    } catch (error) {
      console.error('Error initializing form:', error);
    }
  }

  private initializeOptions(): void {
    // Customer options
    this.customerOptions = [
      { code: 'CUST001', name: 'ABC Logistics Ltd' },
      { code: 'CUST002', name: 'XYZ Transport Co' },
      { code: 'CUST003', name: 'Global Shipping Inc' }
    ];

    // Service type options
    this.serviceTypeOptions = [
      { label: 'FTL - Full Truck Load', value: 'FTL' },
      { label: 'PTL - Partial Truck Load', value: 'PTL' },
      { label: 'LTL - Less Than Truck Load', value: 'LTL' },
      { label: 'Express', value: 'Express' }
    ];

    // Sub service type options
    this.subServiceTypeOptions = [
      { label: 'Door to Door', value: 'Door to Door' },
      { label: 'Door to Hub', value: 'Door to Hub' },
      { label: 'Hub to Door', value: 'Hub to Door' },
      { label: 'Hub to Hub', value: 'Hub to Hub' }
    ];

    // Additional services options
    this.additionalServicesOptions = [
      { id: '1', name: 'Packing' },
      { id: '2', name: 'Loading' },
      { id: '3', name: 'Storage' },
      { id: '4', name: 'Unloading' },
      { id: '5', name: 'Unpacking' }
    ];

    // Location options
    this.cityOptions = [
      { label: 'Mumbai', value: 'Mumbai' },
      { label: 'Delhi', value: 'Delhi' },
      { label: 'Bangalore', value: 'Bangalore' },
      { label: 'Chennai', value: 'Chennai' },
      { label: 'Kolkata', value: 'Kolkata' }
    ];

    this.stateOptions = [
      { label: 'Maharashtra', value: 'Maharashtra' },
      { label: 'Delhi', value: 'Delhi' },
      { label: 'Karnataka', value: 'Karnataka' },
      { label: 'Tamil Nadu', value: 'Tamil Nadu' },
      { label: 'West Bengal', value: 'West Bengal' }
    ];

    this.postalCodeOptions = [
      { label: '400001', value: '400001' },
      { label: '110001', value: '110001' },
      { label: '560001', value: '560001' },
      { label: '600001', value: '600001' },
      { label: '700001', value: '700001' }
    ];

    // GHU options
    this.ghuOptions = [
      { label: 'GHU001 - Standard Box', value: 'GHU001' },
      { label: 'GHU002 - Pallet', value: 'GHU002' },
      { label: 'GHU003 - Container', value: 'GHU003' },
      { label: 'GHU004 - Loose', value: 'GHU004' }
    ];

    // Instruction options
    this.instructionOptions = [
      { label: 'Handle with Care', value: 'Handle with Care' },
      { label: 'Keep Dry', value: 'Keep Dry' },
      { label: 'This Side Up', value: 'This Side Up' },
      { label: 'Fragile', value: 'Fragile' },
      { label: 'Do Not Stack', value: 'Do Not Stack' }
    ];

    // Document type options
    this.documentTypeOptions = [
      { label: 'Invoice', value: 'Invoice' },
      { label: 'eWayBill', value: 'eWayBill' },
      { label: 'Packing List', value: 'Packing List' },
      { label: 'Certificate of Origin', value: 'Certificate of Origin' },
      { label: 'Insurance Certificate', value: 'Insurance Certificate' }
    ];

    // Charge type options
    this.chargeTypeOptions = [
      { label: 'Freight Charges', value: 'Freight Charges' },
      { label: 'Handling Charges', value: 'Handling Charges' },
      { label: 'Insurance Charges', value: 'Insurance Charges' },
      { label: 'Customs Charges', value: 'Customs Charges' },
      { label: 'Documentation Charges', value: 'Documentation Charges' }
    ];

    // Risk cover options
    this.riskCoverOptions = [
      { label: 'Carrier', value: 'Carrier' },
      { label: 'Customer', value: 'Customer' }
    ];

    // Transport mode options
    this.transportModeOptions = [
      { label: 'Road', value: 'Road' },
      { label: 'Rail', value: 'Rail' },
      { label: 'Air', value: 'Air' },
      { label: 'Sea', value: 'Sea' }
    ];
  }

  private generateBRNumber(): void {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const brNumber = `BR-${year}${month}${day}-${random}`;
    this.bookingForm.patchValue({ 
      brNumber,
      brDate: date
    });
  }

  // Document management - removed as it's now handled by invoice array
  // addDocument(): void {
  //   const documentGroup = this.fb.group({
  //     documentType: ['', Validators.required],
  //     documentNumber: ['', Validators.required],
  //     documentValue: [null, [Validators.required, Validators.min(0)]],
  //     expiryDate: [null]
  //   });
  //   this.documentsArray.push(documentGroup);
  // }

  // removeDocument(index: number): void {
  //   if (this.documentsArray.length > 1) {
  //     this.documentsArray.removeAt(index);
  //   }
  // }

  // Common array management functions
  private addArrayItem(
    formGroup: FormGroup, 
    editingIndex: number | null,
    defaultValues: any,
    itemName: string
  ): void {
    editingIndex = -1; // -1 indicates adding new
    formGroup.patchValue(defaultValues);
  }

  private editArrayItem(
    array: FormArray,
    formGroup: FormGroup,
    editingIndex: number,
    itemName: string
  ): void {
    const control = array.at(editingIndex);
    const currentValues = this.getFormGroupValues(control);
    formGroup.patchValue(currentValues);
  }

  private saveArrayItem(
    array: FormArray,
    formGroup: FormGroup,
    editingIndex: number | null,
    validators: { [key: string]: any[] },
    itemName: string
  ): void {
    if (formGroup.valid) {
      if (editingIndex !== null && editingIndex >= 0) {
        // Update existing item
        const control = array.at(editingIndex);
        control.patchValue(formGroup.value);
      } else {
        // Add new item
        const newGroup = this.createFormGroup(formGroup.value, validators);
        array.push(newGroup);
      }
      
      this.cancelArrayEdit(formGroup, editingIndex, itemName);
      this.showSuccessMessage(`${itemName} saved successfully!`);
    } else {
      this.showErrorMessage('Please fill all required fields');
    }
  }

  private cancelArrayEdit(
    formGroup: FormGroup,
    editingIndex: number | null,
    itemName: string
  ): void {
    editingIndex = null;
    formGroup.reset();
  }

  private removeArrayItem(array: FormArray, index: number, minItems: number = 1): void {
    if (array.length > minItems) {
      array.removeAt(index);
    }
  }

  private getFormGroupValues(control: any): any {
    const values: any = {};
    if (control instanceof FormGroup) {
      Object.keys(control.controls).forEach(key => {
        values[key] = control.get(key)?.value || null;
      });
    }
    return values;
  }

  private createFormGroup(values: any, validators: { [key: string]: any[] }): FormGroup {
    const group: { [key: string]: any } = {};
    Object.keys(values).forEach(key => {
      group[key] = [values[key], validators[key] || []];
    });
    return this.fb.group(group);
  }

  private showSuccessMessage(message: string): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Success',
      detail: message
    });
  }

  private showErrorMessage(message: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Validation Error',
      detail: message
    });
  }

  // Charge management
  addCharge(): void {
    this.editingChargeIndex = -1; // -1 indicates adding new
    this.tempChargeForm.reset();
    this.tempChargeForm.patchValue({
      chargeTypeId: '',
      chargeRate: 0,
      chargeValue: 0
    });
  }

  editCharge(index: number): void {
    this.editArrayItem(
      this.ChargeArray,
      this.tempChargeForm,
      index,
      'Charge'
    );
    this.editingChargeIndex = index;
  }

  saveCharge(): void {
    const validators = {
      chargeTypeId: [Validators.required],
      chargeRate: [Validators.required, Validators.min(0)],
      chargeValue: [Validators.required, Validators.min(0)]
    };
    this.saveArrayItem(
      this.ChargeArray,
      this.tempChargeForm,
      this.editingChargeIndex,
      validators,
      'Charge'
    );
  }

  cancelChargeEdit(): void {
    this.cancelArrayEdit(this.tempChargeForm, this.editingChargeIndex, 'Charge');
    this.editingChargeIndex = null;
  }

  removeCharge(index: number): void {
    this.removeArrayItem(this.ChargeArray, index, 1);
  }

  // Instruction management
  addInstruction(): void {
    const instructionGroup = this.createFormGroup({
      instructionTypeId: '',
      name: '',
      description: ''
    }, {
      instructionTypeId: [Validators.required],
      name: [Validators.required],
      description: [Validators.required]
    });
    this.instructionsArray.push(instructionGroup);
  }

  removeInstruction(index: number): void {
    this.removeArrayItem(this.instructionsArray, index, 1);
  }

  // Shipment detail management
  addShipmentDetail(): void {
    const shipmentGroup = this.createFormGroup({
      articleId: '',
      packingTypeId: '',
      quantity: 0,
      weight: 0,
      volume: 0,
      material: '',
      isHazardous: false,
      isTempControlled: false,
      goodsValue: 0,
      hsnCode: '',
      ghuCode: '' // Added this field
    }, {
      articleId: [Validators.required],
      packingTypeId: [Validators.required],
      quantity: [Validators.required, Validators.min(1)],
      weight: [Validators.required, Validators.min(0.1)],
      volume: [Validators.required, Validators.min(0.1)],
      material: [Validators.required],
      isHazardous: [],
      isTempControlled: [],
      goodsValue: [Validators.required, Validators.min(0)],
      hsnCode: [Validators.required],
      ghuCode: [Validators.required] // Added validation
    });
    this.shipmentDetailsArray.push(shipmentGroup);
  }

  removeShipmentDetail(index: number): void {
    this.removeArrayItem(this.shipmentDetailsArray, index, 1);
  }

  // Invoice management
  addInvoice(): void {
    this.editingInvoiceIndex = -1; // -1 indicates adding new
    this.tempInvoiceForm.reset();
    this.tempInvoiceForm.patchValue({
      invoiceNumber: '',
      invoiceDate: null,
      value: null,
      eWaybill: '',
      expiryDate: null
    });
  }

  editInvoice(index: number): void {
    this.editArrayItem(
      this.invoiceArray,
      this.tempInvoiceForm,
      index,
      'Invoice'
    );
    this.editingInvoiceIndex = index;
  }

  saveInvoice(): void {
    const validators = {
      invoiceNumber: [Validators.required],
      invoiceDate: [Validators.required],
      value: [Validators.required, Validators.min(0)],
      eWaybill: [Validators.required],
      expiryDate: []
    };
    this.saveArrayItem(
      this.invoiceArray,
      this.tempInvoiceForm,
      this.editingInvoiceIndex,
      validators,
      'Invoice'
    );
  }

  cancelInvoiceEdit(): void {
    this.cancelArrayEdit(this.tempInvoiceForm, this.editingInvoiceIndex, 'Invoice');
    this.editingInvoiceIndex = null;
  }

  removeInvoice(index: number): void {
    this.removeArrayItem(this.invoiceArray, index, 1);
  }

  getChargeTypeLabel(chargeTypeId: string): string {
    const chargeType = this.chargeTypeOptions.find(option => option.value === chargeTypeId);
    return chargeType ? chargeType.label : chargeTypeId;
  }

  // Step navigation
  nextStep(): void {
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
      this.scrollToTop();
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.scrollToTop();
    }
  }

  onStepChange(event: any): void {
    const targetStep = event.index + 1;
    this.currentStep = targetStep;
    this.scrollToTop();
  }

  goToStep(step: number): void {
    if (step >= 1 && step <= this.totalSteps) {
      this.currentStep = step;
      this.scrollToTop();
    }
  }

  private validateCurrentStep(): boolean {
    const currentStepFields = this.getStepFields(this.currentStep);
    let isValid = true;
    
    currentStepFields.forEach(fieldName => {
      const control = this.bookingForm.get(fieldName);
      if (control && control.invalid) {
        control.markAsTouched();
        isValid = false;
      }
    });
    
    if (!isValid) {
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields in the current step'
      });
    }
    
    return isValid;
  }

  private validateStepsUpTo(targetStep: number): boolean {
    for (let step = 1; step < targetStep; step++) {
      const stepFields = this.getStepFields(step);
      let stepValid = true;
      
      stepFields.forEach(fieldName => {
        const control = this.bookingForm.get(fieldName);
        if (control && control.invalid) {
          stepValid = false;
        }
      });
      
      if (!stepValid) {
        this.messageService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: `Please complete step ${step} before proceeding`
        });
        return false;
      }
    }
    return true;
  }

  private getStepFields(step: number): string[] {
    const stepFields: { [key: number]: string[] } = {
      1: ['customerRef', 'brDate', 'customerCode', 'serviceType', 'subServiceType'],
      2: ['consignorName', 'consignorAddress1', 'consignorCity', 'consignorState', 'consignorPostalCode',
          'consigneeName', 'consigneeAddress1', 'consigneeCity', 'consigneeState', 'consigneePostalCode'],
      3: ['ghuCode', 'material', 'quantity', 'weight', 'volume', 'goodsValue'],
      4: [], // Documents are validated individually
      5: [], // Charges are validated individually
      6: ['riskCover', 'rdd', 'transportMode'],
      7: [] // Review step
    };
    return stepFields[step] || [];
  }

  // Form submission
  onSubmit(): void {
    if (this.confirmSubmission) {
      this.confirmationService.confirm({
        message: 'Are you sure you want to submit this booking request? You can submit even with incomplete fields.',
        header: 'Confirm Submission',
        icon: 'pi pi-exclamation-triangle',
        accept: () => {
          this.submitBookingRequest();
        }
      });
    } else {
      // Allow submission without confirmation if form is incomplete
      if (!this.bookingForm.valid) {
        this.confirmationService.confirm({
          message: 'Form is incomplete. Do you want to submit anyway?',
          header: 'Submit Incomplete Form',
          icon: 'pi pi-exclamation-triangle',
          accept: () => {
            this.submitBookingRequest();
          }
        });
      } else {
        this.messageService.add({
          severity: 'warn',
          summary: 'Confirmation Required',
          detail: 'Please confirm the submission before proceeding'
        });
      }
    }
  }

  private submitBookingRequest(): void {
    const formData = this.bookingForm.value;
    
    // Clean up the form data to match the required payload structure
    const cleanedData = this.cleanFormData(formData);
    
    // Use the booking service to submit
    this.bookingService.createBooking(cleanedData).subscribe({
      next: (response) => {
        if (response.success) {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Booking request submitted successfully!'
          });
          
          // Navigate to list or view the created BR
          setTimeout(() => {
            this.router.navigate(['/operations/booking-request/list']);
          }, 2000);
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Failed to submit booking request'
          });
        }
      },
      error: (error) => {
        console.error('Error submitting booking:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to submit booking request. Please try again.'
        });
      }
    });
  }

  // Helper methods for summary display
  getTotalWeight(): number {
    let totalWeight = 0;
    if (this.shipmentDetailsArray && this.shipmentDetailsArray.length > 0) {
      this.shipmentDetailsArray.controls.forEach((control: any) => {
        totalWeight += control.get('weight')?.value || 0;
      });
    }
    return totalWeight;
  }

  getTotalVolume(): number {
    let totalVolume = 0;
    if (this.shipmentDetailsArray && this.shipmentDetailsArray.length > 0) {
      this.shipmentDetailsArray.controls.forEach((control: any) => {
        totalVolume += control.get('volume')?.value || 0;
      });
    }
    return totalVolume;
  }

  private cleanFormData(formData: any): any {
    // Remove fields that should not be at root level
    const cleanedData = { ...formData };
    
    // Remove fields that are now handled through arrays
    delete cleanedData.ghuCode;
    delete cleanedData.material;
    delete cleanedData.quantity;
    delete cleanedData.weight;
    delete cleanedData.volume;
    delete cleanedData.hsnCode;
    delete cleanedData.goodsValue;
    delete cleanedData.hazardous;
    delete cleanedData.fragile;
    
    // Remove invoice fields that are now handled through invoice array
    delete cleanedData.invoiceNumber;
    delete cleanedData.invoiceDate;
    delete cleanedData.value;
    delete cleanedData.eWaybill;
    delete cleanedData.expiryDate;
    
    // Remove charge fields that are now handled through Charge array
    delete cleanedData.chargeTypeId;
    delete cleanedData.chargeRate;
    delete cleanedData.chargeValue;
    
    // Remove other fields that shouldn't be at root level
    delete cleanedData.riskCover;
    delete cleanedData.transportMode;
    delete cleanedData.shippingInstructions;
    
    // Ensure arrays are properly structured
    if (cleanedData.shipmentDetails && cleanedData.shipmentDetails.length > 0) {
      // Map the shipment details to match the required structure
      cleanedData.shipmentDetails = cleanedData.shipmentDetails.map((detail: any) => ({
        articleId: detail.articleId,
        packingTypeId: detail.packingTypeId,
        quantity: detail.quantity,
        weight: detail.weight,
        volume: detail.volume,
        material: detail.material,
        isHazardous: detail.isHazardous,
        isTempControlled: detail.isTempControlled,
        goodsValue: detail.goodsValue,
        hsnCode: detail.hsnCode,
        ghuCode: detail.ghuCode
      }));
    } else {
      // If no shipment details exist, create one from the root-level fields
      // This handles the case where the user fills the goods information form
      if (cleanedData.ghuCode || cleanedData.material || cleanedData.quantity || 
          cleanedData.weight || cleanedData.volume || cleanedData.hsnCode || 
          cleanedData.goodsValue || cleanedData.hazardous) {
        
        cleanedData.shipmentDetails = [{
          articleId: '', // This should be selected by user
          packingTypeId: '', // This should be selected by user
          quantity: cleanedData.quantity || 0,
          weight: cleanedData.weight || 0,
          volume: cleanedData.volume || 0,
          material: cleanedData.material || '',
          isHazardous: cleanedData.hazardous || false,
          isTempControlled: false,
          goodsValue: cleanedData.goodsValue || 0,
          hsnCode: cleanedData.hsnCode || '',
          ghuCode: cleanedData.ghuCode || ''
        }];
      }
    }
    
    return cleanedData;
  }

  saveAsDraft(): void {
    const formData = this.bookingForm.value;
    
    // Mark form as draft before saving
    formData.brStatus = 'Draft';
    
    // Clean up the form data before saving as draft
    const cleanedData = this.cleanFormData(formData);
    
    // Use the booking service to save as draft
    this.bookingService.saveAsDraft(cleanedData).subscribe({
      next: (response) => {
        if (response.success) {
          this.messageService.add({
            severity: 'info',
            summary: 'Draft Saved',
            detail: 'Booking request saved as draft successfully!'
          });
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Failed to save draft'
          });
        }
      },
      error: (error) => {
        console.error('Error saving draft:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to save draft. Please try again.'
        });
      }
    });
  }

  // Helper methods for review step
  getCustomerName(): string {
    const customerCode = this.bookingForm.get('customerCode')?.value;
    const customer = this.customerOptions.find(c => c.code === customerCode);
    return customer ? customer.name : '';
  }
  
  getFormCompletionStatus(): { completed: number; total: number; percentage: number } {
    const controls = this.bookingForm.controls;
    const totalFields = Object.keys(controls).length;
    let completedFields = 0;
    
    Object.keys(controls).forEach(key => {
      const control = controls[key];
      if (control.value !== null && control.value !== '' && control.value !== false) {
        completedFields++;
      }
    });
    
    return {
      completed: completedFields,
      total: totalFields,
      percentage: Math.round((completedFields / totalFields) * 100)
    };
  }

  getLocationName(type: 'consignor' | 'consignee'): string {
    const city = this.bookingForm.get(`${type}City`)?.value;
    const state = this.bookingForm.get(`${type}State`)?.value;
    return city && state ? `${city}, ${state}` : '';
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
