import { Component } from '@angular/core';
import { primeNgModules } from '@/importPrimeNg';
import { HttpClient } from '@angular/common/http';
import { UtilityService } from '@/layout/service/utility.service';
import { UTILITIES_ENDPOINTS } from '@/apiEndPoint';
import { environment } from '../../../../environment/environment';

@Component({
  selector: 'app-image-to-text',
  imports: [primeNgModules],
  templateUrl: './image-to-text.component.html',
  styleUrl: './image-to-text.component.scss'
})
export class ImageToTextComponent {

  selectedFile: File | null = null;
  imagePreview: string | null = null;
  isLoading: boolean = false;
  ocrResponse: any = null;
  imageToBankDetailsUrl: string = environment.baseUrls.ai + UTILITIES_ENDPOINTS.IMAGE_TO_BANKDETAILS;
  imageToVehicleLicenseUrl: string = environment.baseUrls.ai + UTILITIES_ENDPOINTS.IMAGE_TO_LICENSE_PLATE;
  docTypeOptions: { label: string, value: string }[] = [
    { label: 'Bank Details', value: 'Bank' },
    { label: 'Vehicle License', value: 'Vehicle' }
  ];
  selectedDocType: string = '';
  showImageDialog: boolean = false;
  isDragging: boolean = false;

  constructor(
    private http: HttpClient,
    private utilityService: UtilityService
  ) {}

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
  }

  isProcessButtonEnabled(): boolean {
    return !!(this.selectedFile && this.selectedDocType && !this.isLoading);
  }

  processImage(): void {
    if (!this.selectedFile) {
      this.utilityService.openSnackBar('Please select an image first');
      return;
    }

    if (!this.selectedDocType) {
      this.utilityService.openSnackBar('Please select document type');
      return;
    }

    this.isLoading = true;
    this.ocrResponse = null;

    const formData = new FormData();
    let url = '';
    
    if (this.selectedDocType === 'Vehicle') {
      url = this.imageToVehicleLicenseUrl;
      formData.append('image', this.selectedFile);
    } else if (this.selectedDocType === 'Bank') {
      url = this.imageToBankDetailsUrl;
      formData.append('file', this.selectedFile);
    } else {
      this.isLoading = false;
      return this.utilityService.openSnackBar('Invalid processing type selected');
    }

    this.http.post(url, formData).subscribe({
      next: (response: any) => {
        this.ocrResponse = response;
        this.isLoading = false;
        this.utilityService.openSnackBar('Image processed successfully');
      },
      error: (error: any) => {
        this.isLoading = false;
        this.utilityService.openSnackBar('Failed to process image: ' + (error.error?.message || error.message));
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
      this.utilityService.openSnackBar('JSON response copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy: ', err);
      this.utilityService.openSnackBar('Failed to copy JSON response to clipboard');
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
      this.utilityService.openSnackBar('Please select document type first');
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
    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.utilityService.openSnackBar('Please select an image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      this.utilityService.openSnackBar('Image size should not exceed 10MB.');
      return;
    }

    this.selectedFile = file;
    this.ocrResponse = null; // Clear previous response

    // Create image preview
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.imagePreview = e.target.result;
    };
    reader.readAsDataURL(file);

    this.utilityService.openSnackBar(`${file.name} selected successfully`);
  }
}