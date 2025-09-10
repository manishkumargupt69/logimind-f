import { Component, OnInit, OnDestroy, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, FormControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Subject, takeUntil } from 'rxjs';
import { DecimalPipe } from '@angular/common';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { BackButtonComponent } from '@/shared/components/back-button/back-button.component';
import { ServiceJobsEmbeddedComponent } from '@/shared/components/service-jobs-embedded/service-jobs-embedded.component';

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
import { DialogModule } from 'primeng/dialog';

// Services
import { BookingService, BookingRequest } from '../services/booking.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { PartyService } from '@/pages/master/party/party.service';
import { MasterDataService } from '../services/master-data.service';
import { BranchCommunicationService } from '@/shared/services/branch-communication.service';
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
    TableModule,
    DialogModule,
    BackButtonComponent,
    ServiceJobsEmbeddedComponent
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
  totalSteps = 8;
  isEditMode = false;
  bookingId: string | null = null;
  
  // Editing properties
  editingInvoiceIndex: number | null = null;
  editingChargeIndex: number | null = null;
  editingShipmentIndex: number | null = null;
  editingInstructionIndex: number | null = null;
  editingDocumentIndex: number | null = null;
  
  // Temporary form groups for editing
  tempInvoiceForm!: FormGroup;
  tempChargeForm!: FormGroup;
  tempShipmentForm!: FormGroup;
  tempInstructionForm!: FormGroup;
  tempDocumentForm!: FormGroup;
  
  // Steps configuration
  steps: StepItem[] = [
    { label: 'Basic Info', command: () => this.goToStep(1) },
    { label: 'Goods Info', command: () => this.goToStep(2) },
    { label: 'Charges', command: () => this.goToStep(3) },
    { label: 'Instructions', command: () => this.goToStep(4) },
    { label: 'Invoice', command: () => this.goToStep(5) },
    { label: 'Documents', command: () => this.goToStep(6) },
    { label: 'Service Jobs', command: () => this.goToStep(7) },
    { label: 'Review', command: () => this.goToStep(8) }
  ];
  
  // Dropdown options
  transportServiceTypeOptions: any[] = [];
  riskCoverOptions: any[] = [];
  articleOptions: any[] = [];
  materialMasterOptions: any[] = [];
  eWaybillOptions: any[] = [];
  servingBranchOptions: any[] = [];
  selectedBranch: string = '';
 
  packingTypeOptions: any[] = [];
  instructionOptions: any[] = [];
  chargeTypeOptions: any[] = [];
  customerOptions: any[] = [];
  subServiceTypeOptions: any[] = [];
  additionalServicesOptions: any[] = [];
  ghuOptions: any[] = [];
  uomOptions: any[] = [];
  hazardousOptions: any[] = [];
  bookingTypeForOptions: any[] = [];
  // locationOptions: any[] = []; // Removed as booking location now comes from localStorage
  consignorOptions: any[] = [];
  consigneeOptions: any[] = [];
  customerContractId: any[] = [];
    deliveryBranchOptions: any[] = [];
  taxRateOptions: any[] = [];
  documentTypeOptions: any[] = [];
  
  // Additional Services Reorder
  selectedAdditionalServices: any[] = [];
  draggedItemIndex: number | null = null;
  
  // Booking Location Display
  bookingLocationDisplay: string = '';
  
  // Service Jobs properties
  serviceJobsData: any[] = [];

  // Document preview properties
  documentPreviewVisible: boolean = false;
  previewedDocument: FormGroup | null = null;
  textFileContent: string = '';

  // Date restrictions
  today: Date = new Date();

  // Dimension properties
  dimensions = {
    length: 0,
    width: 0,
    height: 0
  };

  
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

  get documentsArray(): FormArray {
    return this.bookingForm?.get('documents') as FormArray || this.fb.array([]);
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private bookingService: BookingService,
    private configService: ConfigService,
    private partyService: PartyService,
    private masterDataService: MasterDataService,
    private branchCommunicationService: BranchCommunicationService
  ) { }

  ngOnInit(): void {
    // Check for edit mode from query parameters
    this.route.queryParams.subscribe(params => {
      if (params['mode'] === 'edit' && params['id']) {
        this.isEditMode = true;
        this.bookingId = params['id'];
        console.log('Edit mode activated for booking ID:', this.bookingId);
      }
    });

    // Set booking location from local storage first
    this.setBookingLocationFromStorage();
    
    // Initialize form after setting location
    this.initializeForm();
    
    // Initialize temp forms immediately
    this.initializeTempForms();
    
    // Subscribe to branch changes from topbar
    this.branchCommunicationService.branchChange$
      .pipe(takeUntil(this.destroy$))
      .subscribe(branchCode => {
        this.updateBookingLocation(branchCode);
      });
    
    // Wait for next tick to ensure form is properly initialized
    setTimeout(() => {
      this.initializeOptions();
      
      // Load booking data if in edit mode
      if (this.isEditMode && this.bookingId) {
        this.loadBookingForEdit();
      }
      
      // Ensure form is properly initialized
      if (this.bookingForm) {
        console.log('Form initialized successfully', this.bookingForm.value);
        console.log('Form controls:', Object.keys(this.bookingForm.controls));
      }
    }, 0);
  }

  private setBookingLocationFromStorage(): void {
    try {
      const selectedBranch = localStorage.getItem('selectedBranch');
      if (selectedBranch) {
        this.updateBookingLocation(selectedBranch);
      } else {
        this.bookingLocationDisplay = 'Location not set';
        console.warn('selectedBranch not found in localStorage');
      }
    } catch (error) {
      console.error('Error reading booking location from localStorage:', error);
      this.bookingLocationDisplay = 'Error loading location';
    }
  }

  private updateBookingLocation(branchCode: string): void {
    try {
      this.bookingLocationDisplay = branchCode;
      // Update the form control value
      if (this.bookingForm) {
        this.bookingForm.patchValue({ 
          bookingLocation: branchCode,
          bookingBranchId: branchCode  // Set the booking branch ID with the branch code
        });
      }
      console.log('Booking location updated to:', branchCode);
    } catch (error) {
      console.error('Error updating booking location:', error);
      this.bookingLocationDisplay = 'Error updating location';
    }
  }

  private loadBookingForEdit(): void {
    if (!this.bookingId) return;
    
    // For now, we'll use mock data. In a real implementation, you would call your API
    const mockBookingData = {
      brNumber: 'BR-2024-001',
      customerRef: 'CUST-REF-001',
      brDate: new Date('2024-01-15'),
      customerCode: 'CUST001',
      transportServiceTypeId: 'service-1',
      subServiceType: 'sub-service-1',
      additionalServices: ['service-1', 'service-2'],
      consignorId: 'consignor-1',
      consignorName: 'ABC Logistics Ltd',
      consignorAddress: '123 Main St, Mumbai',
      consignorContact: '+91-9876543210',
      consignorEmail: 'abc@logistics.com',
      consigneeId: 'consignee-1',
      consigneeName: 'XYZ Transport Co',
      consigneeAddress: '456 Business Ave, Delhi',
      consigneeContact: '+91-9876543211',
      consigneeEmail: 'xyz@transport.com',
      origin: 'Mumbai',
      destination: 'Delhi',
      transportMode: 'Road',
      bookingLocation: 'MUMBAI',
      // Add other fields as needed
    };

    // Patch the form with the booking data
    this.bookingForm.patchValue(mockBookingData);
    
    console.log('Booking data loaded for edit:', mockBookingData);
    this.messageService.add({
      severity: 'info',
      summary: 'Edit Mode',
      detail: 'Booking data loaded for editing'
    });
  }

  private initializeTempForms(): void {
    this.tempInvoiceForm = this.fb.group({
      invoiceNumber: ['', Validators.required],
      invoiceDate: [null, Validators.required],
      value: [null, [Validators.min(0)]],
      eWaybill: [null],
      expiryDate: [null]
    });

    this.tempChargeForm = this.fb.group({
      chargeTypeId: ['', Validators.required],
      chargeRate: [0, [Validators.min(0)]],
      chargeable: [0, [Validators.min(0)]], // Chargeable
      uom: ['', Validators.required], // UOM
      chargeValue: [0, [Validators.min(0)]], // Readonly, calculated
      taxRate: [0, [Validators.min(0)]], // Tax Rate
      taxValue: [0, [Validators.min(0)]], // Tax Value - Readonly, calculated
      totalAmount: [0, [Validators.min(0)]] // Total Amount - Readonly, calculated
    });

    this.tempShipmentForm = this.fb.group({
     
      ghu: ['', Validators.required], // GHU (renamed from packingTypeId)
      bookingTypeFor: ['', Validators.required], // Booking Type For
      ghuDescription: ['' ], // GHU Description
      quantity: [0, [Validators.min(1)]],
      weight: [0, [Validators.min(0.1)]],
      dimensions: [''], // LxWxH
      volume: [0, [Validators.min(0.1)]],
      ghuSerialNo: [''], // GHU S.No.
      contains: [''], // Contains (renamed from material)
      goodsValue: [0, [Validators.min(0)]],
      hsnCode: [''], // HSN Code - Optional
      isHazardous: [''] // Hazardous (Y/N)
    });

    this.tempInstructionForm = this.fb.group({
      instructionTypeId: ['', Validators.required],
      name: ['', Validators.required],
      description: ['']
    });

    this.tempDocumentForm = this.fb.group({
      documentName: ['', Validators.required],
      documentType: ['', Validators.required],
      fileUpload: [null, Validators.required],
      description: [''],
      uploadDate: [new Date()]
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
        pickupDate: [new Date(), Validators.required], // Default System Date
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
        servingBranchId: [[]], 
        deliveryBranchId: [[]], //
        bookingBranchId: [this.bookingLocationDisplay || ''], // Will be updated by updateBookingLocation 
        rdd: ['', Validators.required], // RDD (User Enterable, Can't be earlier than EDD)
        riskCoverId: ['', Validators.required], // Risk Cover (Carrier or Customer)
        brStatus: ['Draft'], // BR Status (Display only – Draft)
        
        // Arrays
        Charge: this.fb.array([]),
        instructions: this.fb.array([]),
        shipmentDetails: this.fb.array([]),
        invoice: this.fb.array([]),
        documents: this.fb.array([]),
             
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
    // this.loadArticleOptions();
    this.loadTransportServiceTypeOptions();
    this.loadConsignorConsigneeOptions();
    this.loadGHUOptions();
    this.loadServiveTypeOptions();
    this.loadEwaybillOptions();
  
    // Initialize contract options with "Select Customer First" message
    this.customerContractId = [
      { label: 'Select Customer First', value: '', disabled: true }
    ];
    this.deliveryBranchOptions = [
      { label: 'Select Consignor First', value: '', disabled: true }
    ];
    this.servingBranchOptions = [
      { label: 'Select Consignee First', value: '', disabled: true }
    ];
  


    // Hazardous options
    this.hazardousOptions = [
      { label: 'Yes', value: 'Y' },
      { label: 'No', value: 'N' }
    ];

    // Booking Type For options
    this.bookingTypeForOptions = [
      { label: 'HHG', value: 'HHG' },
      { label: 'Commercial', value: 'Commercial' }
    ];


    // Location options - removed as booking location now comes from localStorage
    // this.locationOptions = [
    //   { label: 'Mumbai', value: 'MUM' },
    //   { label: 'Delhi', value: 'DEL' },
    //   { label: 'Bangalore', value: 'BLR' },
    //   { label: 'Chennai', value: 'CHE' },
    //   { label: 'Kolkata', value: 'KOL' }
    // ];

    // // Tax Rate Options (India Tax Slabs)
    // this.taxRateOptions = [
    //   { label: '0%', value: 0 },
    //   { label: '5%', value: 5 },
    //   { label: '12%', value: 12 },
    //   { label: '18%', value: 18 },
    //   { label: '28%', value: 28 }
    // ];

    // Document Type Options
    this.documentTypeOptions = [
      { label: 'Invoice', value: 'Invoice' },
      { label: 'Packing List', value: 'Packing List' },
      { label: 'Bill of Lading', value: 'Bill of Lading' },
      { label: 'Certificate of Origin', value: 'Certificate of Origin' },
      { label: 'Insurance Certificate', value: 'Insurance Certificate' },
      { label: 'Commercial Invoice', value: 'Commercial Invoice' },
      { label: 'Customs Declaration', value: 'Customs Declaration' },
      { label: 'Other', value: 'Other' }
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
    
    // Add value change listeners for calculations
    this.addChargeCalculationListeners();
  }

  editCharge(index: number): void {
    this.editArrayItem(
      this.ChargeArray,
      this.tempChargeForm,
      index,
      'Charge'
    );
    this.editingChargeIndex = index;
    
    // Add value change listeners for calculations
    this.addChargeCalculationListeners();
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
      bookingTypeFor: '',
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
      ghuDescription: [],
      quantity: [ Validators.min(1)],
      weight: [Validators.min(0.1)],
      dimensions: [],
      volume: [Validators.min(0.1)],
      ghuSerialNo: [],
      contains: [],
      goodsValue: [Validators.min(0)],
      hsnCode: [],
      isHazardous: []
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
      eWaybill: null,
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

  // Document management
  addDocument(): void {
    this.editingDocumentIndex = -1;
    this.tempDocumentForm.reset();
    this.tempDocumentForm.patchValue({
      uploadDate: new Date()
    });
  }

  editDocument(index: number): void {
    this.editingDocumentIndex = index;
    const document = this.documentsArray.at(index);
    this.tempDocumentForm.patchValue({
      documentName: document.get('documentName')?.value,
      documentType: document.get('documentType')?.value,
      description: document.get('description')?.value,
      uploadDate: document.get('uploadDate')?.value
    });
  }

  saveDocument(): void {
    if (this.tempDocumentForm.valid) {
      const formData = this.tempDocumentForm.value;
      
      if (this.editingDocumentIndex === -1) {
        // Add new document
        this.documentsArray.push(this.fb.group({
          documentName: [formData.documentName, Validators.required],
          documentType: [formData.documentType, Validators.required],
          fileUpload: [formData.fileUpload],
          description: [formData.description],
          uploadDate: [formData.uploadDate || new Date()]
        }));
      } else if (this.editingDocumentIndex !== null) {
        // Edit existing document
        const documentControl = this.documentsArray.at(this.editingDocumentIndex);
        documentControl.patchValue({
          documentName: formData.documentName,
          documentType: formData.documentType,
          description: formData.description
        });
      }
      
      this.cancelDocumentEdit();
    }
  }

  cancelDocumentEdit(): void {
    this.editingDocumentIndex = null;
    this.tempDocumentForm.reset();
  }

  removeDocument(index: number): void {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this document?',
      accept: () => {
        this.documentsArray.removeAt(index);
      }
    });
  }

  onFileUpload(event: any, controlName: string): void {
    const file = event.target.files[0];
    if (file) {
      this.tempDocumentForm.patchValue({
        [controlName]: file
      });
    }
  }

  // Drag and drop methods for additional services
  onDrop(event: DragEvent, dropIndex: number): void {
    event.preventDefault();
    event.stopPropagation();
    
    // Remove drag-over class from all items
    const allItems = document.querySelectorAll('.service-item');
    allItems.forEach(item => item.classList.remove('drag-over'));
    
    if (this.draggedItemIndex !== null && this.draggedItemIndex !== dropIndex) {
      // Reorder the array
      const services = [...this.selectedAdditionalServices];
      const draggedService = services[this.draggedItemIndex];
      
      // Remove the dragged item
      services.splice(this.draggedItemIndex, 1);
      
      // Adjust drop index if dragging down (since we removed an item above)
      const adjustedDropIndex = this.draggedItemIndex < dropIndex ? dropIndex - 1 : dropIndex;
      
      // Insert at new position
      services.splice(adjustedDropIndex, 0, draggedService);
      
      this.selectedAdditionalServices = services;
      
      // Update the form control with the new order
      const newValues = services.map(service => service.value);
      this.bookingForm.patchValue({
        additionalServices: newValues
      });
    }
    
    this.draggedItemIndex = null;
  }

  // File utility methods
  getFileSize(file: File): string {
    if (!file) return '';
    
    const bytes = file.size;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  downloadDocument(document: any): void {
    // Implementation for document download
    console.log('Downloading document:', document);
    // You can implement actual download logic here
  }

  // Document preview methods
  previewDocument(document: FormGroup): void {
    this.previewedDocument = document;
    this.documentPreviewVisible = true;
    
    // Load text file content if it's a text file
    const file = document.get('fileUpload')?.value;
    if (file && this.isTextFile(file)) {
      this.loadTextFileContent(file);
    }
  }

  closeDocumentPreview(): void {
    this.documentPreviewVisible = false;
    this.previewedDocument = null;
    this.textFileContent = '';
  }

  isPDFFile(file: File): boolean {
    return file && file.type === 'application/pdf';
  }

  isImageFile(file: File): boolean {
    return file && file.type.startsWith('image/');
  }

  isTextFile(file: File): boolean {
    return file && (
      file.type === 'text/plain' || 
      file.type === 'text/html' || 
      file.type === 'text/css' || 
      file.type === 'text/javascript' ||
      file.name.endsWith('.txt') ||
      file.name.endsWith('.html') ||
      file.name.endsWith('.css') ||
      file.name.endsWith('.js')
    );
  }

  isPreviewableFile(file: File): boolean {
    return this.isPDFFile(file) || this.isImageFile(file) || this.isTextFile(file);
  }

  getDocumentPreviewUrl(file: File): string {
    if (!file) return '';
    return URL.createObjectURL(file);
  }

  loadTextFileContent(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.textFileContent = e.target?.result as string || '';
    };
    reader.readAsText(file);
  }

  // Helper methods for displaying labels
  getArticleLabel(value: string): string {
    const option = this.articleOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getMaterialMasterLabel(value: string): string {
    const option = this.materialMasterOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getBookingTypeForLabel(value: string): string {
    const option = this.bookingTypeForOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  }

  getContainsLabel(value: string): string {
    // This method will determine which label to use based on the booking type
    // For now, we'll check both article and material master options
    const articleOption = this.articleOptions.find(opt => opt.value === value);
    if (articleOption) return articleOption.label;
    
    const materialOption = this.materialMasterOptions.find(opt => opt.value === value);
    if (materialOption) return materialOption.label;
    
    return value;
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
           1: ['brNumber', 'customerRef', 'brDate', 'customerCode', 'transportServiceTypeId', 'subServiceType', 'additionalServices', 'consignorId', 'consignorName', 'consignorAddress', 'consigneeId', 'consigneeName', 'consigneeAddress', 'customerContractId', 'edd', 'rdd', 'riskCoverId', 'brStatus', 'pickupDate', 'isHazardous', 'isContracted', 'isWalkinCustomer', 'riskCoverAmount', 'serviceNetworkId', 'servingBranchId', 'deliveryBranchId', 'bookingBranchId'],
          2: ['shipmentDetails'], // Goods info - handled through array
          3: ['Charge'], // Charges - handled through array
          4: ['instructions'], // Instructions - handled through array
          5: ['invoice'], // Invoice - handled through array
          6: ['documents'], // Documents - handled through array
          7: [], // Service Jobs - no form validation needed
      8: [] // Review step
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
    
    if (this.isEditMode && this.bookingId) {
      // Update existing booking
      this.bookingService.updateBooking(this.bookingId, formData).subscribe({
        next: (response) => {
          if (response.success) {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Booking request updated successfully!'
            });
            
            // Navigate to list
            setTimeout(() => {
              this.router.navigate(['/operations/booking-request/list']);
            }, 2000);
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: response.message || 'Failed to update booking request'
            });
          }
        },
        error: (error) => {
          console.error('Error updating booking:', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to update booking request. Please try again.'
          });
        }
      });
    } else {
      // Create new booking
      this.bookingService.createBooking(formData).subscribe({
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

  saveAsDraft(): void {
    const formData = this.bookingForm.value;
    
    // Send form data directly without cleaning
    this.bookingService.saveAsDraft(formData).subscribe({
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
    const controls = this.bookingForm?.controls;
    const totalFields = Object.keys(controls)?.length;
    let completedFields = 0;
    console.log(Object.keys(controls) , "controls")
    
    Object.keys(controls).forEach(key => {
      const control = controls[key];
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
      
      // Reload booking branch options when consignor changes
      this.loadDeliveryBranchOptions();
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
      
      // Reload serving branch options when consignee changes
      this.loadServingBranchOptions();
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

  loadMaterialMasterOptions(): void {
    const payload = {
      "page": 1,
      "limit": 100,
    }
    this.configService.getMaterials(payload).subscribe((response:any) => {
      this.materialMasterOptions = response.data.data?.map((item: any) => ({
        label: `${item.materialName} - ${item.hsnCode}`,
        value: item.id
      }));
    });
  }

  loadEwaybillOptions(): void {
    const payload = {
      "DOCKNO": "RJ32GC0655",
      "VehicleNo": "MH14LB0684"
    };
    this.masterDataService.getEwayBillDetails(payload).subscribe((response: any) => {
      // Map the response data to dropdown options
      // Adjust the mapping based on the actual API response structure
      this.eWaybillOptions = response.data?.map((item: any) => ({
        label: item.ewaybillNumber || item.eWaybill || item.ewaybill || item.name || item.value,
        value: item.ewaybillNumber || item.eWaybill || item.ewaybill || item.id || item.value
      })) || [];
    });
  }

  loadServingBranchOptions(): void {
    // Get postalCodeId from selected consignee
    const selectedConsigneeId = this.bookingForm.get('consigneeId')?.value;
    
    if (!selectedConsigneeId) {
      this.servingBranchOptions = [
        { label: 'Select Consignee First', value: '', disabled: true }
      ];
      return;
    }

    // Find the selected consignee to get postalCodeId
    const selectedConsignee = this.consigneeOptions.find(option => option.value === selectedConsigneeId);
    
    if (!selectedConsignee || !selectedConsignee.data?.postalCodeId) {
      this.servingBranchOptions = [
        { label: 'Select Consignee First', value: '', disabled: true }
      ];
      return;
    }

    const payload = {
        filters: {
          postalCodeId: selectedConsignee.data.postalCodeId
        } 
    };

    this.masterDataService.getLocationBranch(payload).subscribe((response: any) => {
      // Map the response data to dropdown options
      // Adjust the mapping based on the actual API response structure
      this.servingBranchOptions = response.data?.data?.map((item: any) => ({
        label: `${item?.branchName} - ${item?.branchCode}` ,
        value: item?.id
      })) || [];
       // If there's only one delivery branch, prefill it
       if (this.servingBranchOptions.length > 0) {
        this.bookingForm.patchValue({
          servingBranchId: this.servingBranchOptions[0].value
        });
      }
    });
  }

  loadDeliveryBranchOptions(): void {
    // Get postalCodeId from selected consignor
    const selectedConsignorId = this.bookingForm.get('consignorId')?.value;
    
    if (!selectedConsignorId) {
      this.deliveryBranchOptions = [
        { label: 'Select Consignor First', value: '', disabled: true }
      ];
      return;
    }

    // Find the selected consignor to get postalCodeId
    const selectedConsignor = this.consignorOptions.find(option => option.value === selectedConsignorId);
    
    if (!selectedConsignor || !selectedConsignor.data?.postalCodeId) {
      this.deliveryBranchOptions = [
        { label: 'Select Consignor First', value: '', disabled: true }
      ];
      return;
    }
    const payload = {
      filters: {
        postalCodeId: selectedConsignor?.data?.postalCodeId
      } 
  };
    this.masterDataService.getLocationBranch(payload).subscribe((response: any) => {
      // Map the response data to dropdown options
      // Adjust the mapping based on the actual API response structure
      this.deliveryBranchOptions = response?.data?.data?.map((item: any) => ({
        label: `${item?.branchName} - ${item?.branchCode}`,
        value: item?.id
      })) || [];
      // If there's only one delivery branch, prefill it
      if (this.deliveryBranchOptions.length >0) {
        this.bookingForm.patchValue({
          deliveryBranchId: this.deliveryBranchOptions[0].value
        });
      }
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
        "limit": 50,
        "select": {
          "serviceCode": true,
          "id": true,
          "serviceName": {
            "select": {
              "codeValue": true
            }
          },
          "serviceJobMap": {
            "select": {
              "job": {
                "select": {
                  "jobCode": true,
                  "description": true,
                  "instructions": true,
                  "jobName": {
                    "select": {
                      "codeValue": true
                    }
                  }
                }
              }
      }
      
      }
      }
    }
    this.masterDataService.getServiceType(payload).subscribe((response:any) => {
      // Store full service data for service jobs component
      this.serviceJobsData = response?.data?.data || [];
      
      // Map for additional services dropdown
      this.additionalServicesOptions = response?.data?.data?.map((item: any) => ({
        label: `${item?.serviceName?.codeValue} - ${item?.serviceCode}`,
        value: item.id,
        data: item // Store full item data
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

  onBookingTypeForChange(event: any): void {
    // Clear the contains field when booking type changes
    this.tempShipmentForm.patchValue({
      contains: ''
    });
    
    // Load appropriate options based on booking type
    if (event.value === 'HHG') {
      this.loadArticleOptions();
    } else if (event.value === 'Commercial') {
      this.loadMaterialMasterOptions();
    }
  }

  getContainsOptions(): any[] {
    const bookingType = this.tempShipmentForm.get('bookingTypeFor')?.value;
    if (bookingType === 'HHG') {
      return this.articleOptions;
    } else if (bookingType === 'Commercial') {
      return this.materialMasterOptions;
    }
    return [];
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
      this.selectedAdditionalServices = event?.value.map((id: string) => {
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
      event.dataTransfer.setData('text/plain', index.toString());
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDragEnter(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    
    const target = event.currentTarget as HTMLElement;
    const targetIndex = Array.from(target.parentElement?.children || []).indexOf(target);
    
    // Only add drag-over class if it's not the same item being dragged
    if (this.draggedItemIndex !== null && this.draggedItemIndex !== targetIndex) {
      target.classList.add('drag-over');
    }
  }

  onDragLeave(event: DragEvent): void {
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('drag-over');
  }

  onDragEnd(event: DragEvent): void {
    // Clean up visual feedback
    const target = event.currentTarget as HTMLElement;
    target.classList.remove('drag-over');
    
    // Remove drag-over class from all items
    const allItems = document.querySelectorAll('.service-item');
    allItems.forEach(item => item.classList.remove('drag-over'));
    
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
    const payload3= { filters: { codeType: 'UOM' } }
    const payload4= { filters: { codeType: 'ChargeType' } }
    const payload5= { filters: { codeType: 'TaxRate' } }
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
     this.masterDataService.getQuickCode(payload3).subscribe((response:any) => {
       this.uomOptions = response.data.data?.map((item: any) => ({
         label: `${item.codeValue}`,
         value: item.id
       }));
     });
     this.masterDataService.getQuickCode(payload4).subscribe((response:any) => {
       this.chargeTypeOptions = response.data.data?.map((item: any) => ({
         label: `${item.codeValue}`,
         value: item.id
       }));
     });
     this.masterDataService.getQuickCode(payload5).subscribe((response:any) => {
       this.taxRateOptions = response.data.data?.map((item: any) => ({
         label: `${item.codeValue}%`,
         value: item.id
       }));
     });
   }

   // Charge calculation methods
   private addChargeCalculationListeners(): void {
     // Listen to chargeable changes
     this.tempChargeForm.get('chargeable')?.valueChanges.subscribe(value => {
       this.calculateChargeValue();
     });

     // Listen to charge rate changes
     this.tempChargeForm.get('chargeRate')?.valueChanges.subscribe(value => {
       this.calculateChargeValue();
     });

     // Listen to charge value changes
     this.tempChargeForm.get('chargeValue')?.valueChanges.subscribe(value => {
       this.calculateTaxValue();
     });

     // Listen to tax rate changes
     this.tempChargeForm.get('taxRate')?.valueChanges.subscribe(value => {
       this.calculateTaxValue();
     });

     // Listen to tax value changes
     this.tempChargeForm.get('taxValue')?.valueChanges.subscribe(value => {
       this.calculateTotalAmount();
     });
   }

   private calculateChargeValue(): void {
     const chargeable = this.tempChargeForm.get('chargeable')?.value || 0;
     const chargeRate = this.tempChargeForm.get('chargeRate')?.value || 0;
     const chargeValue = (chargeable * chargeRate) / 100;
     
     this.tempChargeForm.patchValue({
       chargeValue: chargeValue
     }, { emitEvent: false });
  }

  onTaxRateChange(event: any): void {
    // Explicitly trigger tax calculation when tax rate changes
    this.calculateTaxValue();
  }

  private calculateTaxValue(): void {
     const chargeValue = this.tempChargeForm.get('chargeValue')?.value || 0;
     const taxRate = this.tempChargeForm.get('taxRate')?.value || 0;
     const taxValue = this.roundToDecimals((chargeValue * taxRate) / 100, 3);
     
     this.tempChargeForm.patchValue({
       taxValue: taxValue
     }, { emitEvent: false });
     
     this.calculateTotalAmount();
   }

  private calculateTotalAmount(): void {
    const chargeValue = this.tempChargeForm.get('chargeValue')?.value || 0;
    const taxValue = this.tempChargeForm.get('taxValue')?.value || 0;
    const totalAmount = this.roundToDecimals(chargeValue + taxValue, 3);
    
    this.tempChargeForm.patchValue({
      totalAmount: totalAmount
    }, { emitEvent: false });
  }

   // Charge summary calculation methods
   getTotalChargeValue(): number {
     let total = 0;
     if (this.ChargeArray && this.ChargeArray.length > 0) {
       this.ChargeArray.controls.forEach((control: any) => {
         total += control.get('chargeValue')?.value || 0;
       });
     }
     return total;
   }

   getTotalTaxValue(): number {
     let total = 0;
     if (this.ChargeArray && this.ChargeArray.length > 0) {
       this.ChargeArray.controls.forEach((control: any) => {
         total += control.get('taxValue')?.value || 0;
       });
     }
     return total;
   }

     getTotalChargeAmount(): number {
    let total = 0;
    if (this.ChargeArray && this.ChargeArray.length > 0) {
      this.ChargeArray.controls.forEach((control: any) => {
        total += control.get('totalAmount')?.value || 0;
      });
    }
    return this.roundToDecimals(total, 3);
  }
  getSelectedServicesData(): any[] {
    // Use the reordered services from drag and drop
    return this.selectedAdditionalServices.map(selectedService => {
      // Find the full service data from serviceJobsData
      return this.serviceJobsData.find(service => service.id === selectedService.value) || selectedService.data;
    }).filter(service => service); // Remove any undefined entries
  }

  // Common utility function for rounding to specified decimal places
  roundToDecimals(value: number, decimalPlaces: number = 3): number {
    const multiplier = Math.pow(10, decimalPlaces);
    return Math.round(value * multiplier) / multiplier;
  }

  // Common function to limit decimal places in input
  limitDecimalPlaces(event: any, decimalPlaces: number = 3): void {
    const value = event.target.value;
    const regex = new RegExp(`^\\d*\\.?\\d{0,${decimalPlaces}}$`);
    
    if (!regex.test(value)) {
      // If input doesn't match pattern, revert to previous valid value
      event.target.value = event.target.getAttribute('data-prev-value') || '';
    } else {
      // Store current valid value
      event.target.setAttribute('data-prev-value', value);
    }
  }

  // Dimension calculation methods
  onDimensionChange(dimension: 'length' | 'width' | 'height', event: any, lengthInput: HTMLInputElement, widthInput: HTMLInputElement, heightInput: HTMLInputElement): void {
    const value = parseFloat(event.target.value) || 0;
    this.dimensions[dimension] = value;
    
    // Update the hidden form control
    this.updateDimensionsFormControl();
  }

  getCalculatedVolume(): number {
    return this.dimensions.length * this.dimensions.width * this.dimensions.height;
  }

  getDimensionsString(): string {
    if (this.dimensions.length > 0 || this.dimensions.width > 0 || this.dimensions.height > 0) {
      return `${this.dimensions.length} × ${this.dimensions.width} × ${this.dimensions.height}`;
    }
    return '';
  }

  private updateDimensionsFormControl(): void {
    // Find the current shipment form and update its dimensions and volume controls
    const shipmentArray = this.bookingForm.get('shipmentDetails') as FormArray;
    if (shipmentArray && shipmentArray.length > 0) {
      const currentIndex = shipmentArray.length - 1;
      const currentShipment = shipmentArray.at(currentIndex) as FormGroup;
      if (currentShipment) {
        const volume = this.getCalculatedVolume();
        currentShipment.patchValue({
          dimensions: this.getDimensionsString(),
          volume: volume > 0 ? volume : null
        });
      }
    }
  }
}


