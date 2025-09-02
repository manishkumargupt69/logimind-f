import { Component, OnInit, OnDestroy, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, FormControl } from '@angular/forms';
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
import { ConfigService } from '@/pages/master/config/config.service';
import { PartyService } from '@/pages/master/party/party.service';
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
  totalSteps = 6;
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
    { label: 'Goods Info', command: () => this.goToStep(2) },
    { label: 'Documents', command: () => this.goToStep(3) },
    { label: 'Charges', command: () => this.goToStep(4) },
    { label: 'Instructions', command: () => this.goToStep(5) },
    { label: 'Review', command: () => this.goToStep(6) }
  ];
  
  // Dropdown options
  transportServiceTypeOptions: any[] = [];
  riskCoverOptions: any[] = [];
  articleOptions: any[] = [];
  packingTypeOptions: any[] = [];
  instructionOptions: any[] = [];
  chargeTypeOptions: any[] = [];
  customerOptions: any[] = [];
  subServiceTypeOptions: any[] = [];
  additionalServicesOptions: any[] = [];
  ghuOptions: any[] = [];
  uomOptions: any[] = [];
  hazardousOptions: any[] = [];
  locationOptions: any[] = [];
  consignorOptions: any[] = [];
  consigneeOptions: any[] = [];
  customerContractId: any[] = [];
  
  // Additional Services Reorder
  selectedAdditionalServices: any[] = [];
  draggedItemIndex: number | null = null;
  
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
    private configService: ConfigService,
    private partyService: PartyService,
    private masterDataService: MasterDataService
  ) { }

  ngOnInit(): void {
    // Initialize form first
    this.initializeForm();
    
    // Wait for next tick to ensure form is properly initialized
    setTimeout(() => {
      this.initializeOptions();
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
      chargeable: [0, [Validators.required, Validators.min(0)]], // Chargeable
      uom: ['', Validators.required], // UOM
      chargeValue: [0, [Validators.required, Validators.min(0)]], // Readonly, calculated
      taxRate: [0, [Validators.required, Validators.min(0)]], // Tax Rate
      taxValue: [0, [Validators.required, Validators.min(0)]], // Tax Value - Readonly, calculated
      totalAmount: [0, [Validators.required, Validators.min(0)]] // Total Amount - Readonly, calculated
    });

    this.tempShipmentForm = this.fb.group({
     
      ghu: ['', Validators.required], // GHU (renamed from packingTypeId)
      ghuDescription: ['', Validators.required], // GHU Description
      quantity: [0, [Validators.required, Validators.min(1)]],
      weight: [0, [Validators.required, Validators.min(0.1)]],
      dimensions: ['', Validators.required], // LxWxH
      volume: [0, [Validators.required, Validators.min(0.1)]],
      ghuSerialNo: ['', Validators.required], // GHU S.No.
      contains: ['', Validators.required], // Contains (renamed from material)
      goodsValue: [0, [Validators.required, Validators.min(0)]],
      hsnCode: [''], // HSN Code - Optional
      isHazardous: ['', Validators.required] // Hazardous (Y/N)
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
        // Basic Information - in exact sequence as specified
        brNumber: ['BR-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 1000)], // System Generated
        customerRef: ['', Validators.required], // Should be Unique for same customer
        brDate: [new Date(), Validators.required], // Default System Date
        customerCode: ['', Validators.required], // Customer Code/Name
        transportServiceTypeId: ['', Validators.required], // Transportation Service Type
        subServiceType: ['', Validators.required], // Transportation Sub Service Type
        additionalServices: [[], Validators.required], // Additional Services - Multiple Selection
        consignorId: ['', Validators.required], // Consignor ID (for API)
         consignorName: ['', Validators.required], // Consignor Name (display)
         consignorAddress: ['', Validators.required], // Consignor Address
         consigneeId: ['', Validators.required], // Consignee ID (for API)
         consigneeName: ['', Validators.required], // Consignee Name (display)
         consigneeAddress: ['', Validators.required], // Consignee Address
        customerContractId: [[], Validators.required], // Customer Contract (Display)
        edd: [null], // EDD (Display only-System Calculated)
        rdd: ['', Validators.required], // RDD (User Enterable, Can't be earlier than EDD)
        riskCoverId: ['', Validators.required], // Risk Cover (Carrier or Customer)
        brStatus: ['Draft'], // BR Status (Display only – Draft)
        bookingLocation: ['', Validators.required], // Booking Location
        
        // Arrays
        Charge: this.fb.array([]),
        instructions: this.fb.array([]),
        shipmentDetails: this.fb.array([]),
        invoice: this.fb.array([]),
             
      });
      
      
      // Arrays start empty - no automatic initialization
    } catch (error) {
      console.error('Error initializing form:', error);
    }
  }

  private initializeOptions(): void {
    // Transport service type options
    

    // Sub service type options
    

    // Customer options will be loaded from API
    this.loadCustomerOptions();
    this.loadArticleOptions();
    this.loadTransportServiceTypeOptions();
    this.loadConsignorConsigneeOptions();
    this.loadGHUOptions();
    this.loadServiveTypeOptions();
  
    // Initialize contract options with "Select Customer First" message
    this.customerContractId = [
      { label: 'Select Customer First', value: '', disabled: true }
    ];
  

    // UOM options
    this.uomOptions = [
      { label: 'Per KG', value: 'Per KG' },
      { label: 'Per Piece', value: 'Per Piece' },
      { label: 'Per CFT', value: 'Per CFT' },
      { label: 'Per Ton', value: 'Per Ton' },
      { label: 'Per Trip', value: 'Per Trip' }
    ];

    // Hazardous options
    this.hazardousOptions = [
      { label: 'Yes', value: 'Y' },
      { label: 'No', value: 'N' }
    ];


    // Location options
    this.locationOptions = [
      { label: 'Mumbai', value: 'MUM' },
      { label: 'Delhi', value: 'DEL' },
      { label: 'Bangalore', value: 'BLR' },
      { label: 'Chennai', value: 'CHE' },
      { label: 'Kolkata', value: 'KOL' }
    ];

    // Risk cover options
    this.riskCoverOptions = [
      { label: 'Carrier', value: 'Carrier' },
      { label: 'Customer', value: 'Customer' }
    ];
    
  
   

    // Packing type options (keeping for backward compatibility)
    this.packingTypeOptions = [
      { label: 'Box', value: 'Box' },
      { label: 'Pallet', value: 'Pallet' },
      { label: 'Carton', value: 'Carton' },
      { label: 'Bag', value: 'Bag' },
      { label: 'Basket', value: 'Basket' }
    ];

    // Instruction options
    this.instructionOptions = [
      { label: 'Handle with Care', value: 'Handle with Care' },
      { label: 'Keep Dry', value: 'Keep Dry' },
      { label: 'This Side Up', value: 'This Side Up' },
      { label: 'Fragile', value: 'Fragile' },
      { label: 'Do Not Stack', value: 'Do Not Stack' }
    ];

    // Charge type options
    this.chargeTypeOptions = [
      { label: 'Freight Charges', value: 'Freight Charges' },
      { label: 'Handling Charges', value: 'Handling Charges' },
      { label: 'Insurance Charges', value: 'Insurance Charges' },
      { label: 'Customs Charges', value: 'Customs Charges' },
      { label: 'Documentation Charges', value: 'Documentation Charges' }
    ];

    // Load consignor and consignee options
   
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
      
      // Reset the form
      formGroup.reset();
      
      // Reset the appropriate editing index based on itemName
      if (itemName === 'Instruction') {
        this.editingInstructionIndex = null;
      } else if (itemName === 'Shipment') {
        this.editingShipmentIndex = null;
      } else if (itemName === 'Charge') {
        this.editingChargeIndex = null;
      } else if (itemName === 'Invoice') {
        this.editingInvoiceIndex = null;
      }
      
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
    // Note: This method only resets the form, the actual editingIndex is set to null in the calling method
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
    const defaultValues = {
      chargeTypeId: '',
      chargeRate: 0,
      chargeable: 0,
      uom: '',
      chargeValue: 0,
      taxRate: 0,
      taxValue: 0,
      totalAmount: 0
    };
    this.addArrayItem(this.tempChargeForm, this.editingChargeIndex, defaultValues, 'Charge');
    this.editingChargeIndex = -1; // -1 indicates adding new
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
      chargeable: [Validators.required, Validators.min(0)],
      uom: [Validators.required],
      chargeValue: [Validators.required, Validators.min(0)],
      taxRate: [Validators.required, Validators.min(0)],
      taxValue: [Validators.required, Validators.min(0)],
      totalAmount: [Validators.required, Validators.min(0)]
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
    const defaultValues = {
      instructionTypeId: '',
      name: '',
      description: ''
    };
    this.addArrayItem(this.tempInstructionForm, this.editingInstructionIndex, defaultValues, 'Instruction');
    this.editingInstructionIndex = -1; // -1 indicates adding new
  }

  editInstruction(index: number): void {
    this.editArrayItem(
      this.instructionsArray,
      this.tempInstructionForm,
      index,
      'Instruction'
    );
    this.editingInstructionIndex = index;
  }

  saveInstruction(): void {
    const validators = {
      instructionTypeId: [Validators.required],
      name: [Validators.required],
      description: [Validators.required]
    };
    this.saveArrayItem(
      this.instructionsArray,
      this.tempInstructionForm,
      this.editingInstructionIndex,
      validators,
      'Instruction'
    );
  }

  cancelInstructionEdit(): void {
    this.cancelArrayEdit(this.tempInstructionForm, this.editingInstructionIndex, 'Instruction');
    this.editingInstructionIndex = null;
  }

  removeInstruction(index: number): void {
    this.removeArrayItem(this.instructionsArray, index, 1);
  }

  // Helper method to safely get form controls from shipment array
  getShipmentControl(shipment: any, controlName: string): FormControl {
    return shipment.get(controlName) as FormControl;
  }

  // Shipment detail management
  addShipmentDetail(): void {
    const defaultValues = {
  
      ghu: '',
      ghuDescription: '',
      quantity: 0,
      weight: 0,
      dimensions: '',
      volume: 0,
      ghuSerialNo: '',
      contains: '',
      goodsValue: 0,
      hsnCode: '',
      isHazardous: ''
    };
    this.addArrayItem(this.tempShipmentForm, this.editingShipmentIndex, defaultValues, 'Shipment');
    this.editingShipmentIndex = -1; // -1 indicates adding new
  }

  editShipmentDetail(index: number): void {
    this.editArrayItem(
      this.shipmentDetailsArray,
      this.tempShipmentForm,
      index,
      'Shipment'
    );
    this.editingShipmentIndex = index;
  }

  saveShipmentDetail(): void {
    const validators = {
     
      ghu: [Validators.required],
      ghuDescription: [Validators.required],
      quantity: [Validators.required, Validators.min(1)],
      weight: [Validators.required, Validators.min(0.1)],
      dimensions: [Validators.required],
      volume: [Validators.required, Validators.min(0.1)],
      ghuSerialNo: [Validators.required],
      contains: [Validators.required],
      goodsValue: [Validators.required, Validators.min(0)],
      hsnCode: [],
      isHazardous: [Validators.required]
    };
    this.saveArrayItem(
      this.shipmentDetailsArray,
      this.tempShipmentForm,
      this.editingShipmentIndex,
      validators,
      'Shipment'
    );
  }

  cancelShipmentEdit(): void {
    this.cancelArrayEdit(this.tempShipmentForm, this.editingShipmentIndex, 'Shipment');
    this.editingShipmentIndex = null;
  }

  removeShipmentDetail(index: number): void {
    this.removeArrayItem(this.shipmentDetailsArray, index, 1);
  }

  // Invoice management
  addInvoice(): void {
    const defaultValues = {
      invoiceNumber: '',
      invoiceDate: null,
      value: null,
      eWaybill: '',
      expiryDate: null
    };
    this.addArrayItem(this.tempInvoiceForm, this.editingInvoiceIndex, defaultValues, 'Invoice');
    this.editingInvoiceIndex = -1; // -1 indicates adding new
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

  // Helper methods for displaying labels
  getArticleLabel(value: string): string {
    const option = this.articleOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getGHULabel(value: string): string {
    const option = this.ghuOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getPackingTypeLabel(value: string): string {
    const option = this.packingTypeOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getUOMLabel(value: string): string {
    const option = this.uomOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getHazardousLabel(value: string): string {
    const option = this.hazardousOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getInstructionTypeLabel(value: string): string {
    const option = this.instructionOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getTransportServiceTypeLabel(value: string): string {
    const option = this.transportServiceTypeOptions.find(opt => opt.value === value);
    return option ? option.label : value;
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
             1: ['brNumber', 'customerRef', 'brDate', 'customerCode', 'transportServiceTypeId', 'subServiceType', 'additionalServices', 'consignorId', 'consignorName', 'consignorAddress', 'consigneeId', 'consigneeName', 'consigneeAddress', 'customerContractId', 'edd', 'rdd', 'riskCoverId', 'brStatus', 'bookingLocation', 'pickupDateTime', 'isHazardous', 'isContracted', 'isWalkinCustomer', 'riskCoverAmount', 'serviceNetworkId'],
      2: ['shipmentDetails'], // Goods info - handled through array
      3: ['invoice'], // Documents - handled through array
      4: ['Charge'], // Charges - handled through array
      5: ['instructions'], // Instructions - handled through array
      6: [] // Review step
    };
    return stepFields[step] || [];
  }

  // Form submission
  onSubmit(): void {
    if (this.bookingForm.valid) {
      // Form is complete and valid, submit directly
      this.submitBookingRequest();
    }  else {
      // Form is incomplete and user hasn't confirmed
      this.confirmationService.confirm({
        message: 'Form is incomplete. Do you want to submit anyway?',
        header: 'Submit Incomplete Form',
        icon: 'pi pi-exclamation-triangle',
        accept: () => {
          this.submitBookingRequest();
        }
      });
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

  getTotalGoodsValue(): number {
    let totalValue = 0;
    if (this.shipmentDetailsArray && this.shipmentDetailsArray.length > 0) {
      this.shipmentDetailsArray.controls.forEach((control: any) => {
        totalValue += control.get('goodsValue')?.value || 0;
      });
    }
    return totalValue;
  }

  getTotalInvoiceValue(): number {
    let totalValue = 0;
    if (this.invoiceArray && this.invoiceArray.length > 0) {
      this.invoiceArray.controls.forEach((control: any) => {
        totalValue += control.get('value')?.value || 0;
      });
    }
    return totalValue;
  }

  private cleanFormData(formData: any): any {
    const cleanedData = { ...formData };
    
    // Remove fields that are not in the specified JSON structure
    delete cleanedData.brNumber;
    delete cleanedData.brDate;
    delete cleanedData.serviceType;
    delete cleanedData.transportMode;
    delete cleanedData.shippingInstructions;
    delete cleanedData.consignorAddress1;
    delete cleanedData.consignorAddress2;
    delete cleanedData.consignorCity;
    delete cleanedData.consignorState;
    delete cleanedData.consignorPostalCode;
    delete cleanedData.consigneeAddress1;
    delete cleanedData.consigneeAddress2;
    delete cleanedData.consigneeCity;
    delete cleanedData.consigneeState;
    delete cleanedData.consigneePostalCode;
    delete cleanedData.ghuCode;
    delete cleanedData.material;
    delete cleanedData.quantity;
    delete cleanedData.weight;
    delete cleanedData.volume;
    delete cleanedData.hsnCode;
    delete cleanedData.goodsValue;
    delete cleanedData.hazardous;
    delete cleanedData.riskCover;
    
    // Remove charge fields that are now handled through Charge array
    delete cleanedData.chargeTypeId;
    delete cleanedData.chargeRate;
    delete cleanedData.chargeValue;
    
    // Remove invoice fields that are now handled through invoice array
    delete cleanedData.invoiceNumber;
    delete cleanedData.invoiceDate;
    delete cleanedData.value;
    delete cleanedData.eWaybill;
    delete cleanedData.expiryDate;
    
    return cleanedData;
  }

  saveAsDraft(): void {
    const formData = this.bookingForm.value;
    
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
  getFormCompletionStatus(): { completed: number; total: number; percentage: number } {
    const controls = this.bookingForm.controls;
    const totalFields = Object.keys(controls)?.length;
    let completedFields = 0;
    console.log(Object.keys(controls) , "controls")
    
    Object.keys(controls).forEach(key => {
      const control = controls[key];
      console.log(control.value ,control, "control")
      if (control instanceof FormArray) {
        // For array fields, consider them complete if they have items or are optional
        if (key === 'Charge' || key === 'instructions' || key === 'shipmentDetails' || key === 'invoice') {
          // These arrays are optional, so consider them complete
          completedFields++;
        } else if (control?.length > 0) {
          // Other arrays are complete if they have items
          completedFields++;
        }
      } else if (control.value !== null && control.value !== '' && control.value !== false) {
        // For regular fields, check if they have values
        completedFields++;
      }
    });
    
    return {
      completed: completedFields,
      total: totalFields,
      percentage: Math.round((completedFields / totalFields) * 100)
    };
  }

  // Helper method to check if a field is required
  isFieldRequired(fieldName: string): boolean {
    const control = this.bookingForm.get(fieldName);
    if (!control) return false;
    
    // Check if the control has Validators.required
    const validators = control.validator;
    if (validators) {
      // Check if required validator exists
      const hasRequired = control.hasValidator(Validators.required);
      return hasRequired;
    }
    
    return false;
  }

  // Helper method to check if a temp form field is required
  isTempFieldRequired(formGroup: FormGroup, fieldName: string): boolean {
    const control = formGroup.get(fieldName);
    if (!control) return false;
    
    // Check if the control has Validators.required
    const validators = control?.validator;
    if (validators) {
      // Check if required validator exists
      const hasRequired = control.hasValidator(Validators.required);
      return hasRequired;
    }
    
    return false;
  }

  private scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Upload BR via XLS
  uploadBRViaXLS(): void {
    // TODO: Implement file upload functionality
    this.messageService.add({
      severity: 'info',
      summary: 'Upload Feature',
      detail: 'XLS upload functionality will be implemented soon.'
    });
  }

  // Load customer options from API
  private loadCustomerOptions(): void {
    const payload = {
      "page": 1,
      "limit": 50,
      "sortBy": "createdAt",
      "sortOrder": "desc",
    
      "include": {
        "country": true
      },
      "select": {
        "id": true,
        "name": true
      }
    }
    
    this.partyService.getCustomer(payload).subscribe({
      next: (response) => {
        if (response && response.data) {
          this.customerOptions = response.data.data.map((item: any) => ({
            label: `${item.code} - ${item.name}`,
            value: item.id,
            data: item
          }));
        }
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        // Fallback to empty array if API fails
        this.customerOptions = [];
      }
    });
  }

  // Load consignor and consignee options from API
  private loadConsignorConsigneeOptions(): void {
    // Load consignors
    const payload = {
      filters: {
        type: "CONSIGNOR"
      }
    }
    this.configService.getConsignorConsignee(payload).subscribe({
      next: (response) => {
        if (response && response.data) {
          this.consignorOptions = response.data.data?.map((item: any) => ({
            label: `${item.contactPerson}`,
            value: item.id,
            data: item
          }));
        }
      },
      error: (error) => {
        console.error('Error loading consignors:', error);
      }
    });

    // Load consignees
    const payload2 = {
      filters: {
        type: "CONSIGNEE"
      }
    }
    this.configService.getConsignorConsignee(payload2).subscribe({
      next: (response) => {
        if (response && response.data) {
          this.consigneeOptions = response.data?.data?.map((item: any) => ({
            label: `${item.contactPerson}`,
            value: item.id,
            data: item
          }));
        }
      },
      error: (error) => {
        console.error('Error loading consignees:', error);
      }
    });
  }

  // Handle consignor selection and auto-fill address
  onConsignorChange(event: any): void {
    const selectedOption = this.consignorOptions.find(opt => opt.value === event.value);
    if (selectedOption && selectedOption.data) {
      this.bookingForm.patchValue({
        consignorId: selectedOption.value,
        consignorName: selectedOption.data.locationName,
        consignorAddress: selectedOption.data.address
      });
    }
  }

  // Handle consignee selection and auto-fill address
  onConsigneeChange(event: any): void {
    const selectedOption = this.consigneeOptions.find(opt => opt.value === event.value);
    if (selectedOption && selectedOption.data) {
      this.bookingForm.patchValue({
        consigneeId: selectedOption.value,
        consigneeName: selectedOption.data.locationName,
        consigneeAddress: selectedOption.data.address
      });
    }
  }

  loadArticleOptions(): void {
    const payload = {
      "page": 1,
      "limit": 100,
    }
    this.masterDataService.getArticle(payload).subscribe((response:any) => {
      this.articleOptions = response.data.data?.map((item: any) => ({
        label: `${item.articleName} - ${item.articleCode}`,
        value: item.id
      }));
    });
  }
  loadGHUOptions(): void {
    const payload = {
      "page": 1,
      "limit": 100,
    }
    this.masterDataService.getGHUs(payload).subscribe((response:any) => {
      this.ghuOptions = response.data.data?.map((item: any) => ({
        label: `${item.name} - ${item?.code}`,
        value: item.id
      }));
    });
  }
  loadServiveTypeOptions(): void {
    const payload = {
      "page": 1,
      "limit": 100,
      include: {
        serviceName: true
      }
    }
    this.masterDataService.getServiceType(payload).subscribe((response:any) => {
      this.additionalServicesOptions = response?.data?.data?.map((item: any) => ({
        label: `${item.serviceName?.codeValue} - ${item?.serviceCode}`,
        value: item.id
      }));
    });
  }

  onGHUChange(event: any): void {
    const selectedOption = this.ghuOptions.find(opt => opt.value === event.value);
    console.log(selectedOption, "selectedOption")
    if (selectedOption && selectedOption?.label) {
      console.log(selectedOption?.label, "selectedOption")
      this.tempShipmentForm.patchValue({
        ghuDescription: selectedOption?.label
      });
    }
  }

 

  onCustomerChange(event: any): void {
    const selectedOption = this.customerOptions.find(opt => opt.value === event.value);
    if (selectedOption && selectedOption.data) {
      // Update customerCode with the selected customer ID
      this.bookingForm.patchValue({
        customerCode: selectedOption.value
      });
      
      // Filter contract options based on selected customer
      this.loadContractOptionsByCustomer(selectedOption.value);
    }
  }

  // Additional Services Reorder Methods
  onAdditionalServicesChange(event: any): void {
    if (event.value && event.value.length > 0) {
      this.selectedAdditionalServices = event.value.map((id: string) => {
        const option = this.additionalServicesOptions.find(opt => opt.value === id);
        return option || { value: id, label: id };
      });
    } else {
      this.selectedAdditionalServices = [];
    }
  }

  onDragStart(event: DragEvent, index: number): void {
    this.draggedItemIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDragEnter(event: DragEvent): void {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.classList.add('drag-over');
  }

  onDragLeave(event: DragEvent): void {
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('drag-over');
  }

  onDrop(event: DragEvent, dropIndex: number): void {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('drag-over');
    
    if (this.draggedItemIndex !== null && this.draggedItemIndex !== dropIndex) {
      // Reorder the array
      const services = [...this.selectedAdditionalServices];
      const draggedService = services[this.draggedItemIndex];
      services.splice(this.draggedItemIndex, 1);
      services.splice(dropIndex, 0, draggedService);
      
      this.selectedAdditionalServices = services;
      
      // Update the form control with the new order
      const newValues = services.map(service => service.value);
      this.bookingForm.patchValue({
        additionalServices: newValues
      });
    }
    
    this.draggedItemIndex = null;
  }

  removeService(index: number): void {
    this.selectedAdditionalServices.splice(index, 1);
    
    // Update the form control
    const newValues = this.selectedAdditionalServices.map(service => service.value);
    this.bookingForm.patchValue({
      additionalServices: newValues
    });
  }

  loadContractOptionsByCustomer(customerId: string): void {
    const payload = {
      "page": 1,
      "limit": 100,
      "filters": {
        "customerId": customerId
      }
    }
    this.masterDataService.getContract(payload).subscribe((response:any) => {
      // Clear the initial "Select Customer First" message and load actual contracts
      this.customerContractId = response?.data?.data?.map((item: any) => ({
        label: `${item.contractName} - ${item?.contractCode}`,
        value: item.id,
        data: item
      })) || [];
      
      // If there's only one contract for this customer, prefill it
      if (this.customerContractId.length === 1) {
        this.bookingForm.patchValue({
          customerContractId: this.customerContractId[0].value
        });
      }
    });
  }
  loadTransportServiceTypeOptions(): void {
   const payload= { filters: { codeType: 'TransportServiceType' } }
   const payload2= { filters: { codeType: 'SubServiceType' } }
    this.masterDataService.getQuickCode(payload).subscribe((response:any) => {
      this.transportServiceTypeOptions = response.data.data?.map((item: any) => ({
        label: `${item.codeValue}`,
        value: item.id
      }));
    });
    this.masterDataService.getQuickCode(payload2).subscribe((response:any) => {
      this.subServiceTypeOptions = response.data.data?.map((item: any) => ({
        label: `${item.codeValue}`,
        value: item.id
      }));
    });
  }
}

