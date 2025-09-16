import { Component, OnInit, OnDestroy, effect } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, FormControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Subject, takeUntil } from 'rxjs';
import { DecimalPipe } from '@angular/common';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { BackButtonComponent } from '@/shared/components/back-button/back-button.component';
import { ServiceJobsEmbeddedComponent } from '@/shared/components/service-jobs-embedded/service-jobs-embedded.component';
import { FileUploadComponent, FileUploadConfig, UploadedFile } from '@/shared/components/file-upload';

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
    BackButtonComponent,
    ServiceJobsEmbeddedComponent,
    FileUploadComponent,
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
  private chargeCalculationDestroy$ = new Subject<void>();
  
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
  transportSubServiceIdOptions: any[] = [];
  additionalServicesOptions: any[] = [];
  ghuOptions: any[] = [];
  uomOptions: any[] = [];
  hazardousOptions: any[] = [];
  // locationOptions: any[] = []; // Removed as booking location now comes from localStorage
  consignorOptions: any[] = [];
  consigneeOptions: any[] = [];
  customerContractId: any[] = [];
    deliveryBranchOptions: any[] = [];
  taxRateOptions: any[] = [];
  documentTypeOptions: any[] = [];
  containsOptions: any[] = [];
  
  // Additional Services Reorder
  selectedAdditionalServices: any[] = [];
  draggedItemIndex: number | null = null;
  
  // Booking Location Display
  bookingLocationDisplay: string = '';
  
  // Service Jobs properties
  serviceJobsData: any[] = [];
  
  // Display arrays for tables (to prevent real-time updates during editing)
  displayShipmentDetailsArray: any[] = [];
  displayChargeArray: any[] = [];
  displayInstructionsArray: any[] = [];
  displayInvoiceArray: any[] = [];
  displayDocumentArray: any[] = [];

  // Document upload properties (removed - using custom WhatsApp-like file selection)

  // Current document details being worked on
  currentDocumentDetails: any = null;

  // File Upload Configuration
  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  // File Upload Data
  uploadedFiles: UploadedFile[] = [];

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
    private sanitizer: DomSanitizer,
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
        // Form initialized successfully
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
      customerPRRef: 'CUST-REF-001',
      brDateTime: new Date('2024-01-15'),
      customerCode: 'CUST001',
      customerName: 'APML',
      transportServiceTypeId: 'service-1',
      transportSubServiceId: 'sub-service-1',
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
      ghuDescription: ['' ], // GHU Description
      quantity: [0, [Validators.min(1)]],
      weight: [0, [Validators.min(0)]],
      dimensions: [''], // LxWxH
      volume: [0, [Validators.min(0)]],
      ghuSerialNo: [''], // GHU S.No.
      contains: [''], // Contains (renamed from material)
      goodsValue: [0, [Validators.min(0)]],
      hsnCode: [''], // HSN Code - Optional
      isHazardous: [''] // Hazardous (Y/N)
    });

    this.tempInstructionForm = this.fb.group({
      instructionTypeId: ['', Validators.required],
      name: ['', Validators.required],
      description: [''],
      isAutoPopulated: [false] // Flag to distinguish auto-populated vs manual instructions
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
    this.chargeCalculationDestroy$.next();
    this.chargeCalculationDestroy$.complete();
  }

  // Document upload methods (removed - using custom WhatsApp-like file selection)

  // Document utility methods for file upload component

  // File upload document actions (different from existing document methods)
  previewFileDocument(doc: any) {
    if (doc.signedUrl) {
      window.open(doc.signedUrl, '_blank');
    } else if (doc.objectURL) {
      window.open(doc.objectURL, '_blank');
    }
  }

  downloadFileDocument(doc: any) {
    if (doc.signedUrl) {
      window.open(doc.signedUrl, '_blank');
    } else if (doc.objectURL) {
      const link = document.createElement('a');
      link.href = doc.objectURL;
      link.download = doc.fileName;
      link.click();
    }
  }

  removeFileDocument(index: number) {
    this.displayDocumentArray.splice(index, 1);
    this.bookingForm.patchValue({
      documents: [...this.displayDocumentArray]
    });
  }

  // Save document with files

  // Save document details first
  saveDocumentDetails() {
    if (this.tempDocumentForm.valid) {
      this.currentDocumentDetails = { ...this.tempDocumentForm.value };
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Document details saved. Now upload files.'
      });
    }
  }

  // Edit document details
  editDocumentDetails() {
    if (this.currentDocumentDetails) {
      this.tempDocumentForm.patchValue(this.currentDocumentDetails);
      this.currentDocumentDetails = null;
    }
  }

  // Save complete document (details + files)
  saveCompleteDocument() {
    if (this.currentDocumentDetails && this.displayDocumentArray.length > 0) {
      const documentData = {
        ...this.currentDocumentDetails,
        files: this.displayDocumentArray,
        uploadDate: new Date()
      };

      // Add to documents array
      this.documentsArray.push(this.fb.group({
        documentType: [documentData.documentType],
        documentName: [documentData.documentName],
        description: [documentData.description],
        files: [documentData.files],
        uploadDate: [documentData.uploadDate]
      }));

      // Clear everything
      this.clearDocumentForm();
      this.currentDocumentDetails = null;
      
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Complete document saved successfully'
      });
    }
  }

  // Clear document form and files
  clearDocumentForm() {
    this.tempDocumentForm.reset();
    this.displayDocumentArray = [];
    this.bookingForm.patchValue({ documents: [] });
  }

  // Get document type label
  getDocumentTypeLabel(documentType: string): string {
    const option = this.documentTypeOptions.find(opt => opt.value === documentType);
    return option ? option.label : documentType;
  }


  // File Upload Event Handlers
  onFilesChange(files: UploadedFile[]) {
    this.uploadedFiles = files;
    this.updateDocumentsArray();
  }

  onFilePreview(file: UploadedFile) {
    // Handle file preview if needed
    console.log('Preview file:', file.name);
  }

  onFileDownload(file: UploadedFile) {
    // Handle file download if needed
    console.log('Download file:', file.name);
  }

  onFileDelete(fileId: string) {
    // Handle file deletion if needed
    console.log('Delete file:', fileId);
  }

  private updateDocumentsArray() {
    // Convert uploaded files to document form array format
    const documentsArray = this.bookingForm.get('documents') as FormArray;
    documentsArray.clear();

    this.uploadedFiles.forEach(file => {
      const documentGroup = this.fb.group({
        documentNumber: [file.documentNumber || file.name],
        documentType: [file.documentType || ''],
        description: [file.description || ''],
        fileUpload: [file],
        uploadDate: [new Date()]
      });
      documentsArray.push(documentGroup);
    });
  }

  private initializeForm(): void {
    try {
      this.bookingForm = this.fb.group({
        // Basic Information - in exact sequence as specified
        brNumber: ['BR-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 1000)], // System Generated
        customerPRRef: ['', Validators.required], // Should be Unique for same customer
        brDateTime: [new Date(), Validators.required], // Default System Date
        pickupDate: [new Date(), Validators.required], // Default System Date
        customerCode: ['', Validators.required], // Customer Code/Name
        customerName: ['', Validators.required], // Customer Code/Name
        transportServiceTypeId: ['', Validators.required], // Transportation Service Type
        transportSubServiceId: ['', Validators.required], // Transportation Sub Service Type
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
    this.loadMaterialMasterOptions();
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

  // Common array management functions - These are now replaced by generic versions above
  // Keeping removeArrayItem as it's still used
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

  // Charge management - Refactored to use common functions
  addCharge(): void {
    const defaultValues = {
      chargeTypeId: '', chargeRate: 0, chargeable: 0, uom: '',
      chargeValue: 0, taxRate: 0, taxValue: 0, totalAmount: 0
    };
    this.addArrayItemGeneric(this.tempChargeForm, this.editingChargeIndex, defaultValues, 'Charge');
    this.editingChargeIndex = -1;
    this.addChargeCalculationListeners();
  }

  editCharge(index: number): void {
    this.editArrayItemGeneric(this.ChargeArray, this.tempChargeForm, index, 'Charge');
    this.editingChargeIndex = index;
    this.addChargeCalculationListeners();
  }

  saveCharge(): void {
    const validators = {
      chargeTypeId: [Validators.required], chargeRate: [Validators.required, Validators.min(0)],
      chargeable: [Validators.required, Validators.min(0)], uom: [Validators.required],
      chargeValue: [Validators.required, Validators.min(0)], taxRate: [Validators.required, Validators.min(0)],
      taxValue: [Validators.required, Validators.min(0)], totalAmount: [Validators.required, Validators.min(0)]
    };
    this.saveArrayItemGeneric(this.ChargeArray, this.tempChargeForm, this.editingChargeIndex, validators, 'Charge', 'editingChargeIndex');
  }

  cancelChargeEdit(): void {
    this.cancelArrayEditGeneric(this.tempChargeForm, 'editingChargeIndex', 'Charge');
  }

  removeCharge(index: number): void {
    this.removeArrayItem(this.ChargeArray, index, 1);
  }

  // Instruction management - Refactored to use common functions
  addInstruction(): void {
    const defaultValues = { instructionTypeId: '', name: '', description: '', isAutoPopulated: false };
    this.addArrayItemGeneric(this.tempInstructionForm, this.editingInstructionIndex, defaultValues, 'Instruction');
    this.editingInstructionIndex = -1;
  }

  editInstruction(index: number): void {
    // Check if this is an auto-populated instruction
    const instruction = this.instructionsArray.at(index);
    if (instruction.get('isAutoPopulated')?.value === true) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Cannot Edit',
        detail: 'Auto-populated instructions cannot be edited. You can add additional manual instructions.'
      });
      return;
    }
    
    this.editArrayItemGeneric(this.instructionsArray, this.tempInstructionForm, index, 'Instruction');
    this.editingInstructionIndex = index;
  }

  saveInstruction(): void {
    const validators = {
      instructionTypeId: [Validators.required], name: [Validators.required], description: [Validators.required],
      isAutoPopulated: [] // No validation needed for this flag
    };
    this.saveArrayItemGeneric(this.instructionsArray, this.tempInstructionForm, this.editingInstructionIndex, validators, 'Instruction', 'editingInstructionIndex');
  }

  cancelInstructionEdit(): void {
    this.cancelArrayEditGeneric(this.tempInstructionForm, 'editingInstructionIndex', 'Instruction');
  }

  removeInstruction(index: number): void {
    // Check if this is an auto-populated instruction
    const instruction = this.instructionsArray.at(index);
    if (instruction.get('isAutoPopulated')?.value === true) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Cannot Delete',
        detail: 'Auto-populated instructions cannot be deleted. They will be removed when you change the material selection.'
      });
      return;
    }
    
    this.removeArrayItem(this.instructionsArray, index, 1);
  }

  // Helper method to safely get form controls from shipment array
  getShipmentControl(shipment: any, controlName: string): FormControl {
    return shipment.get(controlName) as FormControl;
  }

  // Shipment detail management - Refactored to use common functions
  addShipmentDetail(): void {
    const defaultValues = {
      ghu: '',  ghuDescription: '', quantity: 0, weight: 0,
      dimensions: '', volume: 0, ghuSerialNo: '', contains: '', goodsValue: 0,
      hsnCode: '', isHazardous: ''
    };
    this.addArrayItemGeneric(this.tempShipmentForm, this.editingShipmentIndex, defaultValues, 'Shipment');
    this.editingShipmentIndex = -1;
  }

  editShipmentDetail(index: number): void {
    this.editArrayItemGeneric(this.shipmentDetailsArray, this.tempShipmentForm, index, 'Shipment');
    this.editingShipmentIndex = index;
    
    // Parse dimensions string and populate individual dimension fields
    const dimensionsString = this.tempShipmentForm.get('dimensions')?.value;
    if (dimensionsString) {
      this.parseDimensionsString(dimensionsString);
    }
  }

  saveShipmentDetail(): void {
    const validators = {
      ghu: [Validators.required], ghuDescription: [], quantity: [Validators.min(1)],
      weight: [Validators.min(0)], dimensions: [], volume: [Validators.min(0)],
      ghuSerialNo: [], contains: [], goodsValue: [Validators.min(0)], hsnCode: [], isHazardous: []
    };
    this.saveArrayItemGeneric(this.shipmentDetailsArray, this.tempShipmentForm, this.editingShipmentIndex, validators, 'Shipment', 'editingShipmentIndex');
  }

  cancelShipmentEdit(): void {
    this.cancelArrayEditGeneric(this.tempShipmentForm, 'editingShipmentIndex', 'Shipment');
  }

  removeShipmentDetail(index: number): void {
    this.removeArrayItem(this.shipmentDetailsArray, index, 1);
  }

  // Invoice management - Refactored to use common functions
  addInvoice(): void {
    const defaultValues = { invoiceNumber: '', invoiceDate: null, value: null, eWaybill: null, expiryDate: null };
    this.addArrayItemGeneric(this.tempInvoiceForm, this.editingInvoiceIndex, defaultValues, 'Invoice');
    this.editingInvoiceIndex = -1;
  }

  editInvoice(index: number): void {
    this.editArrayItemGeneric(this.invoiceArray, this.tempInvoiceForm, index, 'Invoice');
    this.editingInvoiceIndex = index;
  }

  saveInvoice(): void {
    const validators = {
      invoiceNumber: [Validators.required], invoiceDate: [Validators.required],
      value: [Validators.required, Validators.min(0)], eWaybill: [Validators.required], expiryDate: []
    };
    this.saveArrayItemGeneric(this.invoiceArray, this.tempInvoiceForm, this.editingInvoiceIndex, validators, 'Invoice', 'editingInvoiceIndex');
  }

  cancelInvoiceEdit(): void {
    this.cancelArrayEditGeneric(this.tempInvoiceForm, 'editingInvoiceIndex', 'Invoice');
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

  // Helper methods for displaying labels - Refactored to use common function
  getArticleLabel(value: string): string {
    return this.getLabelFromOptions(value, this.articleOptions);
  }

  getMaterialMasterLabel(value: string): string {
    return this.getLabelFromOptions(value, this.materialMasterOptions);
  }


  getContainsLabel(value: string): string {
    const articleOption = this.articleOptions.find(opt => opt.value === value);
    if (articleOption) return articleOption.label;
    
    const materialOption = this.materialMasterOptions.find(opt => opt.value === value);
    if (materialOption) return materialOption.label;
    
    return value;
  }

  getGHULabel(value: string): string {
    return this.getLabelFromOptions(value, this.ghuOptions);
  }

  getPackingTypeLabel(value: string): string {
    return this.getLabelFromOptions(value, this.packingTypeOptions);
  }

  getUOMLabel(value: string): string {
    return this.getLabelFromOptions(value, this.uomOptions);
  }

  getHazardousLabel(value: string): string {
    return this.getLabelFromOptions(value, this.hazardousOptions);
  }

  getInstructionTypeLabel(value: string): string {
    return this.getLabelFromOptions(value, this.instructionOptions);
  }

  getTransportServiceTypeLabel(value: string): string {
    return this.getLabelFromOptions(value, this.transportServiceTypeOptions);
  }

  getChargeTypeLabel(chargeTypeId: string): string {
    return this.getLabelFromOptions(chargeTypeId, this.chargeTypeOptions);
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
           1: ['brNumber', 'customerPRRef', 'brDateTime', 'customerName', 'customerCode', 'transportServiceTypeId', 'transportSubServiceId', 'additionalServices', 'consignorId', 'consignorName', 'consignorAddress', 'consigneeId', 'consigneeName', 'consigneeAddress', 'customerContractId', 'edd', 'rdd', 'riskCoverId', 'brStatus', 'pickupDate', 'isHazardous', 'isContracted', 'isWalkinCustomer', 'riskCoverAmount', 'serviceNetworkId', 'servingBranchId', 'deliveryBranchId', 'bookingBranchId'],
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

  // Helper method to check if a field is required - Refactored to use common function
  isFieldRequired(fieldName: string): boolean {
    return this.isFieldRequiredGeneric(this.bookingForm, fieldName);
  }

  // Helper method to check if a temp form field is required - Refactored to use common function
  isTempFieldRequired(formGroup: FormGroup, fieldName: string): boolean {
    return this.isFieldRequiredGeneric(formGroup, fieldName);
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
      "include": { "country": true },
      "select": { "id": true, "name": true, "code": true }
    };
    
    this.partyService.getCustomer(payload).subscribe({
      next: (response: any) => {
        this.customerOptions = response?.data?.data?.map((item: any) => ({
          label: `${item.code || ''} - ${item.name || ''}`,
          value: item.id,
          data: item
        })) || [];
      },
      error: (error: any) => {
        console.error('Error loading customers:', error);
        this.customerOptions = [];
      }
    });
  }

  // Load consignor and consignee options from API
  private loadConsignorConsigneeOptions(): void {
    
    // Load consignors - using original structure
    const consignorPayload = { filters: { type: "CONSIGNOR" } };
    this.configService.getConsignorConsignee(consignorPayload).subscribe({
      next: (response: any) => {
        this.consignorOptions = response?.data?.data?.map((item: any) => ({
          label: item.contactPerson || item.name || 'Unknown',
          value: item.id,
          data: item
        })) || [];
      },
      error: (error: any) => {
        console.error('Error loading consignors:', error);
        this.consignorOptions = [];
      }
    });

    // Load consignees - using original structure
    const consigneePayload = { filters: { type: "CONSIGNEE" } };
    this.configService.getConsignorConsignee(consigneePayload).subscribe({
      next: (response: any) => {
        this.consigneeOptions = response?.data?.data?.map((item: any) => ({
          label: item.contactPerson || item.name || 'Unknown',
          value: item.id,
          data: item
        })) || [];
      },
      error: (error: any) => {
        console.error('Error loading consignees:', error);
        this.consigneeOptions = [];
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
      
      // Reload delivery branch options when consignor changes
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
    const payload = { "page": 1, "limit": 100 };
    this.loadPaginatedOptions(
      () => this.masterDataService.getArticle(payload),
      this.articleOptions,
      ['articleName', 'articleCode'], // Using articleName and articleCode fields
      'id',
      'Error loading articles'
    );
  }

  loadMaterialMasterOptions(): void {
  const  payload ={
      "page": 1,
      "limit": 50,
      "select": {
        "materialCode": true,
        "materialName": true,
        "hsnCode": true,
        "remarks": true,
        "Instruction": {
          "select": {
            "instruction": {
              "select": {
                "name": true,
                "code": true,
                "description": true,
                "instructionType": {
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
    
    
    console.log('Loading material master options with payload:', payload);
    
    this.loadPaginatedOptions(
      () => this.configService.getMaterials(payload),
      this.materialMasterOptions,
      ['materialName', 'hsnCode'], // Using materialName and hsnCode fields
      'id',
      'Error loading materials'
    );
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
    const selectedConsigneeId = this.bookingForm.get('consigneeId')?.value;
    
    const selectedConsignee = this.consigneeOptions.find(option => option.value === selectedConsigneeId);
    
    const postalCodeId = selectedConsignee?.data?.postalCodeId || null;
    
    this.loadBranchOptions(
      postalCodeId,
      this.servingBranchOptions,
      'Select Consignee First',
      () => {
        // Always prefill the first value if available
        if (this.servingBranchOptions.length > 0 && !this.servingBranchOptions[0].disabled) {
          this.bookingForm.patchValue({ servingBranchId: this.servingBranchOptions[0].value });
        }
      }
    );
  }

  loadDeliveryBranchOptions(): void {
    const selectedConsignorId = this.bookingForm.get('consignorId')?.value;
    
    const selectedConsignor = this.consignorOptions.find(option => option.value === selectedConsignorId);
    
    const postalCodeId = selectedConsignor?.data?.postalCodeId || null;
    
    this.loadBranchOptions(
      postalCodeId,
      this.deliveryBranchOptions,
      'Select Consignor First',
      () => {
        // Always prefill the first value if available
        if (this.deliveryBranchOptions.length > 0 && !this.deliveryBranchOptions[0].disabled) {
          this.bookingForm.patchValue({ deliveryBranchId: this.deliveryBranchOptions[0].value });
        }
      }
    );
  }

  loadGHUOptions(): void {
    const payload = { "page": 1, "limit": 100 };
    this.loadPaginatedOptions(
      () => this.masterDataService.getGHUs(payload),
      this.ghuOptions,
      ['name', 'code'], // Using name and code fields
      'id',
      'Error loading GHUs'
    );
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
      
      // Map for additional services dropdown - using the correct field structure
      this.additionalServicesOptions = response?.data?.data?.map((item: any) => ({
        label: `${this.getFieldValue(item, 'serviceName.codeValue')} - ${this.getFieldValue(item, 'serviceCode')}`,
        value: this.getFieldValue(item, 'id'),
        data: item // Store full item data
      }));
    });
  }

  onGHUChange(event: any): void {
    const selectedOption = this.ghuOptions.find(opt => opt.value === event.value);
    if (selectedOption && selectedOption?.label) {
      this.tempShipmentForm.patchValue({
        ghuDescription: selectedOption?.label
      });
    }
  }

  // Handle contains selection and auto-populate instructions
  onContainsChange(event: any): void {
    console.log('onContainsChange called with:', event);
    console.log('containsOptions length:', this.containsOptions.length);
    console.log('containsOptions:', this.containsOptions);
    
    // Check if containsOptions is loaded
    if (!this.containsOptions || this.containsOptions.length === 0) {
      console.log('containsOptions not loaded yet, skipping...');
      return;
    }
    
    const selectedOption = this.containsOptions.find(opt => opt.value === event.value);
    console.log('selectedOption:', selectedOption);
    
    if (selectedOption && selectedOption.data) {
      console.log('selectedOption.data:', selectedOption.data);
      
      // Clear existing auto-populated instructions first
      this.clearAutoPopulatedInstructions();
      
      if (selectedOption.data.Instruction && selectedOption.data.Instruction.length > 0) {
        console.log('Found instructions:', selectedOption.data.Instruction);
        
        // Add instructions from the selected material
        selectedOption.data.Instruction.forEach((instructionData: any) => {
          console.log('Processing instruction:', instructionData);
          
          if (instructionData.instruction) {
            const instructionGroup = this.fb.group({
              instructionTypeId: [instructionData.instruction.instructionTypeId || ''],
              name: [instructionData.instruction.name || ''],
              description: [instructionData.instruction.description || ''],
              isAutoPopulated: [true] // Mark as auto-populated
            });
            
            console.log('Adding instruction group:', instructionGroup.value);
            this.instructionsArray.push(instructionGroup);
          }
        });
        
        // Update display array
        this.updateInstructionsDisplayArray();
        console.log('Final instructions array:', this.instructionsArray.value);
      } else {
        console.log('No instructions found for this material');
        // Update display array even if no instructions
        this.updateInstructionsDisplayArray();
      }
    } else {
      console.log('No valid option found or no data');
    }
  }

  // Clear auto-populated instructions
  private clearAutoPopulatedInstructions(): void {
    const instructionsToRemove: number[] = [];
    
    this.instructionsArray.controls.forEach((control, index) => {
      if (control.get('isAutoPopulated')?.value === true) {
        instructionsToRemove.push(index);
      }
    });
    
    // Remove in reverse order to maintain correct indices
    instructionsToRemove.reverse().forEach(index => {
      this.instructionsArray.removeAt(index);
    });
  }

  // Update instructions display array
  private updateInstructionsDisplayArray(): void {
    this.displayInstructionsArray = [];
    this.instructionsArray.controls.forEach((control: any) => {
      this.displayInstructionsArray.push({ ...control.value });
    });
  }


 

  onCustomerChange(event: any): void {
    const selectedOption = this.customerOptions.find(opt => opt.value === event.value);
    if (selectedOption && selectedOption.data) {
      // Update customerCode with the selected customer ID
      this.bookingForm.patchValue({
        customerCode: selectedOption.value
      });
      this.bookingForm.patchValue({
        customerName: selectedOption.label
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
      "filters": { "customerId": customerId }
    };
    
    this.loadDropdownOptions(
      () => this.masterDataService.getContract(payload),
      (response) => {
        const options = response?.data?.data?.map((item: any) => ({
          label: `${this.getFieldValue(item, 'contractName')} - ${this.getFieldValue(item, 'contractCode')}`,
          value: this.getFieldValue(item, 'id'),
          data: item
        })) || [];
        
        // Always prefill the first value if available
        if (options.length > 0) {
          this.bookingForm.patchValue({ customerContractId: options[0].value });
        }
        
        return options;
      },
      this.customerContractId,
      'Error loading contracts'
    );
  }
  loadTransportServiceTypeOptions(): void {
    
    // Load TransportServiceType
    const transportPayload = { filters: { codeType: 'TransportServiceType' } };
    this.masterDataService.getQuickCode(transportPayload).subscribe({
      next: (response: any) => {
        this.transportServiceTypeOptions = response?.data?.data?.map((item: any) => ({
          label: item.codeValue || item.name || 'Unknown',
          value: item.id
        })) || [];
      },
      error: (error: any) => {
        this.transportServiceTypeOptions = [];
      }
    });

    // Load transportSubServiceId
    const subServicePayload = { filters: { codeType: 'transportSubServiceId' } };
    this.masterDataService.getQuickCode(subServicePayload).subscribe({
      next: (response: any) => {
        this.transportSubServiceIdOptions = response?.data?.data?.map((item: any) => ({
          label: item.codeValue || item.name || 'Unknown',
          value: item.id
        })) || [];
      },
      error: (error: any) => {
        this.transportSubServiceIdOptions = [];
      }
    });

    // Load UOM
    const uomPayload = { filters: { codeType: 'UOM' } };
    this.masterDataService.getQuickCode(uomPayload).subscribe({
      next: (response: any) => {
        this.uomOptions = response?.data?.data?.map((item: any) => ({
          label: item.codeValue || item.name || 'Unknown',
          value: item.id
        })) || [];
      },
      error: (error: any) => {
        console.error('Error loading UOM:', error);
        this.uomOptions = [];
      }
    });

    // Load ChargeType
    const chargeTypePayload = { filters: { codeType: 'ChargeType' } };
    this.masterDataService.getQuickCode(chargeTypePayload).subscribe({
      next: (response: any) => {
        this.chargeTypeOptions = response?.data?.data?.map((item: any) => ({
          label: item.codeValue || item.name || 'Unknown',
          value: item.id
        })) || [];
      },
      error: (error: any) => {
        console.error('Error loading ChargeType:', error);
        this.chargeTypeOptions = [];
      }
    });

    // Load TaxRate
    const taxRatePayload = { filters: { codeType: 'TaxRate' } };
    this.masterDataService.getQuickCode(taxRatePayload).subscribe({
      next: (response: any) => {
        this.taxRateOptions = response?.data?.data?.map((item: any) => ({
          label: `${item.codeValue  || 'Unknown'}%`,
          value: parseFloat(item.codeValue || '0')
        })) || [];
      },
      error: (error: any) => {
        this.taxRateOptions = [];
      }
    });
  }

    // Charge calculation methods
    private addChargeCalculationListeners(): void {
      
      // Clear existing charge calculation subscriptions first to avoid duplicates
      this.chargeCalculationDestroy$.next();
      this.chargeCalculationDestroy$.complete();
      this.chargeCalculationDestroy$ = new Subject<void>();
      
      // Add new listeners
      this.tempChargeForm.get('chargeable')?.valueChanges.pipe(takeUntil(this.chargeCalculationDestroy$)).subscribe(value => {
        this.calculateChargeValue();
      });

      this.tempChargeForm.get('chargeRate')?.valueChanges.pipe(takeUntil(this.chargeCalculationDestroy$)).subscribe(value => {
        this.calculateChargeValue();
      });

      this.tempChargeForm.get('chargeValue')?.valueChanges.pipe(takeUntil(this.chargeCalculationDestroy$)).subscribe(value => {
        this.calculateTaxValue();
      });

      this.tempChargeForm.get('taxRate')?.valueChanges.pipe(takeUntil(this.chargeCalculationDestroy$)).subscribe(value => {
        this.calculateTaxValue();
      });

      this.tempChargeForm.get('taxValue')?.valueChanges.pipe(takeUntil(this.chargeCalculationDestroy$)).subscribe(value => {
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

  // ==================== COMMON API LOADING FUNCTIONS ====================
  
  /**
   * Generic function to load dropdown options from API
   * @param apiCall - The API call function
   * @param mappingFunction - Function to map response data to dropdown format
   * @param targetArray - The array to store the options
   * @param errorMessage - Error message for console logging
   */
  private loadDropdownOptions(
    apiCall: () => any,
    mappingFunction: (data: any) => any[],
    targetArray: any[],
    errorMessage: string
  ): void {
    apiCall().subscribe({
      next: (response: any) => {
        targetArray.length = 0; // Clear existing options
        const mappedOptions = mappingFunction(response);
        targetArray.push(...mappedOptions);
        
        // Update contains options if this is for article or material master
        if (targetArray === this.articleOptions || targetArray === this.materialMasterOptions) {
          this.containsOptions = [...targetArray];
          console.log('Updated containsOptions:', this.containsOptions);
        }
      },
      error: (error:any) => {
        console.error(errorMessage, error);
        targetArray.length = 0; // Clear on error
      }
    });
  }

  /**
   * Load quick code options (TransportServiceType, transportSubServiceId, etc.)
   * @param codeType - The code type to load
   * @param targetArray - The array to store the options
   * @param labelFormat - Format for the label (default: 'codeValue')
   * @param valueFormat - Format for the value (default: 'id')
   */
  private loadQuickCodeOptions(
    codeType: string, 
    targetArray: any[], 
    labelFormat: string = 'codeValue',
    valueFormat: string = 'id',
    labelSuffix: string = ''
  ): void {
    const payload = { filters: { codeType } };
    
    this.loadDropdownOptions(
      () => this.masterDataService.getQuickCode(payload),
      (response) => response.data.data?.map((item: any) => ({
        label: `${this.getFieldValue(item, labelFormat)}${labelSuffix}`,
        value: this.getFieldValue(item, valueFormat)
      })) || [],
      targetArray,
      `Error loading ${codeType} options`
    );
  }

  /**
   * Load paginated options (Article, Material Master, GHU, etc.)
   * @param apiCall - The API call function
   * @param targetArray - The array to store the options
   * @param labelFields - Array of fields to use for label
   * @param valueField - Field to use for value
   * @param errorMessage - Error message for console logging
   */
  private loadPaginatedOptions(
    apiCall: () => any,
    targetArray: any[],
    labelFields: string[],
    valueField: string = 'id',
    errorMessage: string
  ): void {
    this.loadDropdownOptions(
      apiCall,
      (response) => {
        const mappedOptions = response.data.data?.map((item: any) => ({
          label: labelFields.map(field => this.getFieldValue(item, field)).join(' - '),
          value: this.getFieldValue(item, valueField),
          data: item // Store full data for later use
        })) || [];
        return mappedOptions;
      },
      targetArray,
      errorMessage
    );
  }

  /**
   * Helper function to safely get field values from API responses
   * Handles nested objects and different field name patterns
   * @param item - The API response item
   * @param fieldPath - The field path (e.g., 'name', 'serviceName.codeValue', 'data.value')
   * @returns The field value or empty string if not found
   */
  private getFieldValue(item: any, fieldPath: string): string {
    if (!item || !fieldPath) return '';
    
    // Handle nested field paths (e.g., 'serviceName.codeValue')
    const fields = fieldPath.split('.');
    let value = item;
    
    for (const field of fields) {
      if (value && typeof value === 'object' && field in value) {
        value = value[field];
      } else {
        return '';
      }
    }
    
    return value ? String(value) : '';
  }

  /**
   * Load branch options based on postal code
   * @param postalCodeId - The postal code ID
   * @param targetArray - The array to store the options
   * @param placeholderMessage - Message to show when no postal code selected
   * @param autoSelectCallback - Callback function to auto-select the first value
   */
  private loadBranchOptions(
    postalCodeId: string | null,
    targetArray: any[],
    placeholderMessage: string,
    autoSelectCallback?: () => void
  ): void {
    
    if (!postalCodeId) {
      targetArray.length = 0;
      targetArray.push({ label: placeholderMessage, value: '', disabled: true });
      return;
    }

    const payload = { filters: { postalCodeId } };
    
    // Make the API call directly to handle the callback properly
    this.masterDataService.getLocationBranch(payload).subscribe({
      next: (response: any) => {
        const options = response.data?.data?.map((item: any) => ({
          label: `${this.getFieldValue(item, 'branchName')} - ${this.getFieldValue(item, 'branchCode')}`,
          value: this.getFieldValue(item, 'id')
        })) || [];
        
        // Clear and update the target array
        targetArray.length = 0;
        targetArray.push(...options);
        
        // Call callback after options are loaded
        if (options.length > 0 && autoSelectCallback) {
          autoSelectCallback();
        }
      },
      error: (error: any) => {
        console.error('Error loading branch options:', error);
        targetArray.length = 0;
      }
    });
  }

  // ==================== COMMON FORM ARRAY MANAGEMENT ====================
  
  /**
   * Generic method to add items to form arrays
   * @param formGroup - The temporary form group
   * @param editingIndex - Current editing index
   * @param defaultValues - Default values for the form
   * @param itemName - Name of the item for logging
   */
  private addArrayItemGeneric(
    formGroup: FormGroup,
    editingIndex: number | null,
    defaultValues: any,
    itemName: string
  ): void {
    editingIndex = -1; // -1 indicates adding new
    formGroup.patchValue(defaultValues);
  }

  /**
   * Generic method to edit items in form arrays
   * @param array - The form array
   * @param formGroup - The temporary form group
   * @param editingIndex - Index of item being edited
   * @param itemName - Name of the item for logging
   */
  private editArrayItemGeneric(
    array: FormArray,
    formGroup: FormGroup,
    editingIndex: number,
    itemName: string
  ): void {
    const control = array.at(editingIndex);
    const currentValues = this.getFormGroupValues(control);
    
    // Create a deep copy of the values to avoid direct binding
    const copiedValues = JSON.parse(JSON.stringify(currentValues));
    
    formGroup.patchValue(copiedValues);
  }

  /**
   * Update display array when form array changes
   */
  private updateDisplayArray(array: FormArray, index: number, values: any): void {
    if (array === this.shipmentDetailsArray) {
      if (index < this.displayShipmentDetailsArray.length) {
        this.displayShipmentDetailsArray[index] = { ...values };
      } else {
        this.displayShipmentDetailsArray.push({ ...values });
      }
    } else if (array === this.ChargeArray) {
      if (index < this.displayChargeArray.length) {
        this.displayChargeArray[index] = { ...values };
      } else {
        this.displayChargeArray.push({ ...values });
      }
    } else if (array === this.instructionsArray) {
      if (index < this.displayInstructionsArray.length) {
        this.displayInstructionsArray[index] = { ...values };
      } else {
        this.displayInstructionsArray.push({ ...values });
      }
    } else if (array === this.invoiceArray) {
      if (index < this.displayInvoiceArray.length) {
        this.displayInvoiceArray[index] = { ...values };
      } else {
        this.displayInvoiceArray.push({ ...values });
      }
    }
  }

  /**
   * Generic method to save items to form arrays
   * @param array - The form array
   * @param formGroup - The temporary form group
   * @param editingIndex - Current editing index
   * @param validators - Validators for the form group
   * @param itemName - Name of the item for logging
   * @param editingIndexProperty - Property name to reset editing index
   */
  private saveArrayItemGeneric(
    array: FormArray,
    formGroup: FormGroup,
    editingIndex: number | null,
    validators: { [key: string]: any[] },
    itemName: string,
    editingIndexProperty: string
  ): void {
    if (formGroup.valid) {
      if (editingIndex !== null && editingIndex >= 0) {
        // Update existing item
        const control = array.at(editingIndex);
        control.patchValue(formGroup.value);
        
        // Update display array
        this.updateDisplayArray(array, editingIndex, formGroup.value);
      } else {
        // Add new item
        const newGroup = this.createFormGroup(formGroup.value, validators);
        array.push(newGroup);
        
        // Update display array
        this.updateDisplayArray(array, array.length - 1, formGroup.value);
        
        // Update instructions display array if this is an instruction
        if (array === this.instructionsArray) {
          this.updateInstructionsDisplayArray();
        }
      }
      
      // Reset the form
      formGroup.reset();
      
      // Reset the appropriate editing index
      (this as any)[editingIndexProperty] = null;
      
      this.showSuccessMessage(`${itemName} saved successfully!`);
    } else {
      this.showErrorMessage('Please fill all required fields');
    }
  }

  /**
   * Generic method to cancel editing
   * @param formGroup - The temporary form group
   * @param editingIndexProperty - Property name to reset editing index
   * @param itemName - Name of the item for logging
   */
  private cancelArrayEditGeneric(
    formGroup: FormGroup,
    editingIndexProperty: string,
    itemName: string
  ): void {
    formGroup.reset();
    (this as any)[editingIndexProperty] = null;
  }

  // ==================== COMMON VALIDATION FUNCTIONS ====================
  
  /**
   * Generic method to check if a field is required
   * @param formGroup - The form group to check
   * @param fieldName - The field name to check
   * @returns boolean indicating if field is required
   */
  private isFieldRequiredGeneric(formGroup: FormGroup, fieldName: string): boolean {
    const control = formGroup.get(fieldName);
    if (!control) return false;
    
    const validators = control.validator;
    if (validators) {
      return control.hasValidator(Validators.required);
    }
    
    return false;
  }

  /**
   * Generic method to get label from options array
   * @param value - The value to find
   * @param optionsArray - The options array to search
   * @param labelField - The field to use for label (default: 'label')
   * @returns The label or the original value if not found
   */
  private getLabelFromOptions(value: string, optionsArray: any[], labelField: string = 'label'): string {
    const option = optionsArray.find(opt => opt.value === value);
    return option ? option[labelField] : value;
  }

  parseDimensionsString(dimensionsString: string): void {
    // Parse dimensions string like "10 × 20 × 30" into individual values
    if (dimensionsString && dimensionsString.includes('×')) {
      const parts = dimensionsString.split('×').map(part => part.trim());
      if (parts.length === 3) {
        this.dimensions.length = parseFloat(parts[0]) || 0;
        this.dimensions.width = parseFloat(parts[1]) || 0;
        this.dimensions.height = parseFloat(parts[2]) || 0;
      }
    }
  }

  // Dimension calculation methods
  onDimensionChange(dimension: 'length' | 'width' | 'height', event: any, lengthInput: HTMLInputElement, widthInput: HTMLInputElement, heightInput: HTMLInputElement): void {
    const value = parseFloat(event.target.value) || 0;
    this.dimensions[dimension] = value;
    
    // Calculate volume
    const volume = this.getCalculatedVolume();
    const dimensionsString = this.getDimensionsString();
    
    // Update the temp form controls
    this.tempShipmentForm.patchValue({
      dimensions: dimensionsString,
      volume: volume
    });
    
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
          volume: volume > 0 ? volume : 0
        });
      }
    }
  }
}


