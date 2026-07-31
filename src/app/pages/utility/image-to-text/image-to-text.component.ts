import { Component } from '@angular/core';
import { primeNgModules } from '@/importPrimeNg';
import { HttpClient } from '@angular/common/http';
import { UtilityService } from '@/layout/service/utility.service';
import { UTILITIES_ENDPOINTS } from '@/apiEndPoint';
import { environment } from '../../../../environment/environment';
import { CommonModule } from '@angular/common';

const AI_FOLDER_NAMES = Object.freeze({
  SAATHI_APP: 'SaathiApp',
  CHALLAN_GENERATION: 'ChallanGeneration',
  CHALLAN_OWNER_BROKER_DOC: 'ChallanOwnerBrokerDoc',
  CONVEYANCE_EXPENSE: 'ConveyanceExpense',
  FM_DOCUMENTS: 'FMDocuments',
  FOB_DOCUMENTS: 'FOBDocuments',
  VENDOR_MASTER: 'VendorMaster',
  HUB_APP: 'HUBApp',
  FOD_DOCUMENTS: 'FODDocuments',
});

@Component({
  selector: 'app-image-to-text',
  imports: [primeNgModules, CommonModule],
  templateUrl: './image-to-text.component.html',
  styleUrl: './image-to-text.component.scss'
})
export class ImageToTextComponent {

  selectedFile: File | null = null;
  imagePreview: string | null = null;
  isLoading: boolean = false;
  ocrResponse: any = null;
  isPdfFile: boolean = false;
  extractTyreNumberUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.EXTRACT_TYRE_NUMBER;
  extractContainerNumberUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.EXTRACT_CONTAINER_NUMBER;
  detectPersonWithLogoUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.DETECT_PERSON_WITH_LOGO;
  classifyDocumentUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.CLASSIFY_DOCUMENT;
  recognizeLicensePlateUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.RECOGNIZE_LICENSE_PLATE;
  validateNumberPlateWithHumanDetectUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.VALIDATE_NUMBER_PLATE_WITH_HUMAN_DETECT;
  checkDuplicateImageUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.CHECK_DUPLICATE_IMAGE;
  extractGcDetailsUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.EXTRACT_GC_DETAILS;
  extractContractClausesUrl: string = environment.baseUrls.api + UTILITIES_ENDPOINTS.EXTRACT_CONTRACT_CLAUSES;

  docTypeOptions: { label: string, value: string }[] = [
    { label: 'Tyre Number', value: 'Tyre' },
    { label: 'Container Number', value: 'Container' },
    { label: 'Person with Logo', value: 'PersonWithLogo' },
    { label: 'Classify Document', value: 'ClassifyDocument' },
    { label: 'Recognize License Plate', value: 'RecognizeLicensePlate' },
    { label: 'Validate Number Plate with Human Detect', value: 'ValidateNumberPlateWithHumanDetect' },
    { label: 'Check Duplicate Image', value: 'CheckDuplicateImage' },
    { label: 'Extract CN Details', value: 'ExtractGcDetails' },
    { label: 'Extract Contract Clauses', value: 'ExtractContractClauses' }
  ];
  selectedDocType: string = '';
  selectedDuplicateFolder: string = '';
  showImageDialog: boolean = false;
  isDragging: boolean = false;
  duplicateFolderOptions: { label: string; value: string }[] = Object.values(AI_FOLDER_NAMES).map((folderName) => ({
    label: folderName,
    value: folderName
  }));

  classifyCategoryOptions: { label: string; value: string }[] = [
    { label: 'KYC', value: 'KYC' },
    { label: 'Commercial Article', value: 'Commercial_Article' },
    { label: 'Household Article', value: 'Household_Article' }
  ];

  classifySubTypeMap: { [key: string]: { label: string; value: string }[] } = {
    KYC: [
      { label: 'Aadhar', value: 'Aadhar' },
      { label: 'Driving Licence', value: 'Driving_licence' },
      { label: 'PAN Card', value: 'PAN_CARD' },
      { label: 'Passport', value: 'Passport' },
      { label: 'Voter ID', value: 'Voter_ID' }
    ],
    Commercial_Article: [
      { label: 'Car', value: 'Car' },
      { label: 'Two Wheeler', value: 'Two_Wheeler' }
    ],
    Household_Article: [
      { label: 'LED TV', value: 'LED TV' },
      { label: 'MONITOR/CPU', value: 'MONITOR/CPU' },
      { label: 'ALMIRAH', value: 'ALMIRAH' },
      { label: 'BED BOX/DIWAN', value: 'BED BOX/DIWAN' },
      { label: 'SOFA', value: 'SOFA' },
      { label: 'FRIDGE', value: 'FRIDGE' },
      { label: 'CENTRE TABLE', value: 'CENTRE TABLE' },
      { label: 'DINING TABLE/CHAIRS', value: 'DINING TABLE/CHAIRS' },
      { label: 'STUDY TABLE', value: 'STUDY TABLE' },
      { label: 'COOLER', value: 'COOLER' },
      { label: 'WASHING MACHINE', value: 'WASHING MACHINE' },
      { label: 'A.C.', value: 'A.C.' },
      { label: 'SHOE RACK', value: 'SHOE RACK' }
    ]
  };

  classifySubTypeOptions: { label: string; value: string }[] = [];
  selectedClassifyCategory: string = '';
  selectedClassifySubType: string = '';

  get isClassifyDocumentCheck(): boolean {
    return this.selectedDocType === 'ClassifyDocument';
  }

  onClassifyCategoryChange(): void {
    this.selectedClassifySubType = '';
    this.classifySubTypeOptions = this.selectedClassifyCategory
      ? (this.classifySubTypeMap[this.selectedClassifyCategory] || [])
      : [];
  }

  constructor(
    private http: HttpClient,
    private utilityService: UtilityService
  ) { }

  onFileSelect(event: any): void {
    const file = event.files[0];
    if (file) {
      this.handleFileUpload(file);
    }
  }

  onUploadClear(): void {
    this.selectedFile = null;
    this.imagePreview = null;
    this.ocrResponse = null;
    this.isPdfFile = false;
  }

  get isDuplicateImageCheck(): boolean {
    return this.selectedDocType === 'CheckDuplicateImage';
  }

  isProcessButtonEnabled(): boolean {
    return !!(
      this.selectedFile &&
      this.selectedDocType &&
      (!this.isDuplicateImageCheck || this.selectedDuplicateFolder) &&
      (!this.isClassifyDocumentCheck || (this.selectedClassifyCategory && this.selectedClassifySubType)) &&
      !this.isLoading
    );
  }

  onDocTypeChange(): void {
    if (!this.isDuplicateImageCheck) {
      this.selectedDuplicateFolder = '';
    }
    if (!this.isClassifyDocumentCheck) {
      this.selectedClassifyCategory = '';
      this.selectedClassifySubType = '';
      this.classifySubTypeOptions = [];
    }
  }

  processImage(): void {
    if (!this.selectedFile) {
      this.utilityService.showWarn('Please select an image first');
      return;
    }

    if (!this.selectedDocType) {
      this.utilityService.showWarn('Please select document type');
      return;
    }

    if (this.isDuplicateImageCheck && !this.selectedDuplicateFolder) {
      this.utilityService.showWarn('Please select folder name');
      return;
    }

    if (this.isClassifyDocumentCheck && (!this.selectedClassifyCategory || !this.selectedClassifySubType)) {
      this.utilityService.showWarn('Please select category and sub type');
      return;
    }

    this.isLoading = true;
    this.ocrResponse = null;

    const formData = new FormData();
    let url = '';
    if (this.selectedDocType === 'Tyre') {
      url = this.extractTyreNumberUrl;
      formData.append('image', this.selectedFile);
    } else if (this.selectedDocType === 'Container') {
      url = this.extractContainerNumberUrl;
      formData.append('image', this.selectedFile);
    } else if (this.selectedDocType === 'PersonWithLogo') {
      url = this.detectPersonWithLogoUrl;
      formData.append('file', this.selectedFile);
    } else if (this.selectedDocType === 'ClassifyDocument') {
      url = this.classifyDocumentUrl;
      formData.append('file', this.selectedFile);
      formData.append('document_type', this.selectedClassifyCategory);
      formData.append('document_sub_type', this.selectedClassifySubType);
    } else if (this.selectedDocType === 'RecognizeLicensePlate') {
      url = this.recognizeLicensePlateUrl;
      formData.append('image', this.selectedFile);
    } else if (this.selectedDocType === 'ValidateNumberPlateWithHumanDetect') {
      url = this.validateNumberPlateWithHumanDetectUrl;
      formData.append('image', this.selectedFile);
    } else if (this.selectedDocType === 'CheckDuplicateImage') {
      url = this.checkDuplicateImageUrl;
      formData.append('image', this.selectedFile);
      formData.append('folderName', this.selectedDuplicateFolder);
      formData.append('bucketName', 'backup_ap');
    } else if (this.selectedDocType === 'ExtractGcDetails') {
      url = this.extractGcDetailsUrl;
      formData.append('file', this.selectedFile);
    } else if (this.selectedDocType === 'ExtractContractClauses') {
      url = this.extractContractClausesUrl;
      formData.append('file', this.selectedFile);
    } else {
      this.isLoading = false;
      return this.utilityService.showWarn('Invalid processing type selected');
    }

    this.http.post(url, formData).subscribe({
      next: (response: any) => {
        this.ocrResponse = response;
        this.isLoading = false;
        this.utilityService.showSuccess('Image processed successfully');
      },
      error: (error: any) => {
        this.isLoading = false;
        this.utilityService.showError('Failed to process image: ' + (error.error?.message || error.message));
        console.error('Error processing image:', error);
      }
    });
  }

  getFormattedJson(obj: any): string {
    return JSON.stringify(obj, null, 2);
  }

  clearAll(): void {
    this.selectedFile = null;
    this.imagePreview = null;
    this.ocrResponse = null;
    this.selectedDocType = '';
    this.selectedDuplicateFolder = '';
    this.selectedClassifyCategory = '';
    this.selectedClassifySubType = '';
    this.classifySubTypeOptions = [];
    this.isPdfFile = false;
  }

  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  formatValue(value: any): string {
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  }

  copyToClipboard(): void {
    const text = this.getFormattedJson(this.ocrResponse);
    navigator.clipboard.writeText(text).then(() => {
      this.utilityService.showSuccess('JSON response copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy: ', err);
      this.utilityService.showError('Failed to copy JSON response to clipboard');
    });
  }

  openImageDialog(): void {
    this.showImageDialog = true;
  }

  closeImageDialog(): void {
    this.showImageDialog = false;
  }

  onDragOver(event: DragEvent): void {
    if (!this.selectedDocType) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    if (!this.selectedDocType) {
      this.utilityService.showWarn('Please select document type first');
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      this.handleFileUpload(file);
    }
  }

  private handleFileUpload(file: File): void {
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';

    if (!isImage && !isPdf) {
      this.utilityService.showWarn('Please select an image or PDF file');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.utilityService.showWarn('File size should not exceed 10MB.');
      return;
    }
    this.selectedFile = file;
    this.ocrResponse = null;
    this.isPdfFile = isPdf;
    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      this.imagePreview = null;
    }

    this.utilityService.showSuccess(`${file.name} selected successfully`);
  }
}
