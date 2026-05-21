import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { OrgService } from '@/pages/master/org/org.service';
import { ProcessService } from '@/pages/master/process/process.service';
import { UtilityService } from '@/layout/service/utility.service';
import { environment } from 'src/environment/environment';
import { FileUploadConfig, SimpleDocumentUploadComponent, UploadedFile } from '@/shared/components/simple-document-upload/simple-document-upload.component';
import { Router } from '@angular/router';
@Component({
  selector: 'app-bulk-file-upload',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, ButtonModule, SimpleDocumentUploadComponent],
  templateUrl: './bulk-file-upload.component.html',
  styleUrl: './bulk-file-upload.component.scss'
})
export class BulkFileUploadComponent implements OnInit {

  moduleOptions: any[] = [];
  subModuleOptions: any[] = [];
  componentOptions: any[] = [];
  subComponentOptions: any[] = [];
  selectedModuleId: string = '';
  selectedSubModuleId: string = '';
  selectedComponentId: string = '';
  selectedSubComponentId: string = '';
  selectedFile: File | null = null;
  uploadedFiles: UploadedFile[] = [];
  isUploading: boolean = false;
  isDownloading: boolean = false;

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.xlsx', '.xls', '.csv'],
    multipleFiles: false,
    showPreview: false,
    showDownload: false,
    showDelete: true,
    viewMode: 'list',
    groupByDocumentType: false
  };

  constructor(
    private orgService: OrgService,
    private processService: ProcessService,
    private utilityService: UtilityService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadModules();
  }

  loadModules(): void {
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Module' },
        parentId: null
      },
      sortBy: 'moduleName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.moduleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.moduleName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading modules')
    });
  }

  onModuleChange(): void {
    this.selectedSubModuleId = '';
    this.selectedComponentId = '';
    this.selectedSubComponentId = '';
    this.subModuleOptions = [];
    this.componentOptions = [];
    this.subComponentOptions = [];

    if (!this.selectedModuleId) return;
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Sub-Module' },
        parentId: { equals: this.selectedModuleId }
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.subModuleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading sub-modules')
    });
  }

  onSubModuleChange(): void {
    this.selectedComponentId = '';
    this.selectedSubComponentId = '';
    this.componentOptions = [];
    this.subComponentOptions = [];

    if (!this.selectedSubModuleId) return;

    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Component' },
        parentId: { equals: this.selectedSubModuleId }
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.componentOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading components')
    });
  }

  onComponentChange(): void {
    this.selectedSubComponentId = '';
    this.subComponentOptions = [];

    if (!this.selectedComponentId) return;

    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Sub-Component' },
        parentId: { equals: this.selectedComponentId }
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.subComponentOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading sub-components')
    });
  }

  buildPayload(): any {
    const payload: any = {
      moduleId: this.selectedModuleId,
      subModuleId: this.selectedSubModuleId,
    };
    if (this.selectedComponentId) {
      payload.componentId = this.selectedComponentId;
    }
    if (this.selectedSubComponentId) {
      payload.subComponentId = this.selectedSubComponentId;
    }
    return payload;
  }

  isMandatorySelected(): boolean {
    return !!(this.selectedModuleId && this.selectedSubModuleId);
  }

  onSampleDownload(): void {
    if (!this.isMandatorySelected()) {
      this.utilityService.showWarn('Please select Module and Sub-Module first');
      return;
    }
    this.isDownloading = true;
    const payload = this.buildPayload();

    this.processService.sampleDownload(payload).subscribe({
      next: (res: any) => {
        const responseUrl = res?.data?.fileUrl;

        if (responseUrl) {
          const baseUrl = environment.baseUrls.api.replace(/\/$/, '');
          const fileUrl = baseUrl +
            (responseUrl.startsWith('/')
              ? responseUrl
              : '/' + responseUrl);
          const link = document.createElement('a');
          link.href = fileUrl;
          link.download = '';
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          this.utilityService.showSuccess('Sample file downloaded successfully');
        } else {
          this.utilityService.showError('Download failed: No file URL received');
        }
        this.isDownloading = false;
      },
    });
  }

  onFilesChange(files: UploadedFile[]): void {
    this.uploadedFiles = files
      .filter(file => file?.originalFile)
      .map(file => ({
        ...file,
        documentType: 'BULK_UPLOAD',
        documentNumber: file.id,
        description: 'Bulk upload Excel file'
      }));
    this.selectedFile = this.uploadedFiles[0]?.originalFile || null;
  }

  onFilePreview(file: UploadedFile): void {
  }

  onFileDownload(file: UploadedFile): void {
  }

  onFileDelete(fileId: string): void {
  }

  private createFileMeta(file: UploadedFile, uniqueId: string): Record<string, unknown> {
    return {
      id: uniqueId,
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      originalFile: {},
      documentType: 'BULK_UPLOAD',
      documentNumber: uniqueId,
      description: 'Bulk upload Excel file',
      uniqueId
    };
  }

  onUploadExcel(): void {
    if (!this.isMandatorySelected()) {
      this.utilityService.showWarn('Please select Module and Sub-Module first');
      return;
    }

    if (!this.selectedFile) {
      this.utilityService.showWarn('Please select an Excel file to upload');
      return;
    }

    this.isUploading = true;
    const payload = this.buildPayload();
    const uploadedFile = this.uploadedFiles[0];
    const originalFile = uploadedFile?.originalFile || this.selectedFile;
    const formData = new FormData();
    const uniqueId = uploadedFile?.id || `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const fileName = `${uniqueId}_${originalFile.name}`;
    const fileMeta = this.createFileMeta(uploadedFile || {
      id: uniqueId,
      name: originalFile.name,
      size: originalFile.size,
      type: originalFile.type,
      lastModified: originalFile.lastModified,
      objectURL: '',
      originalFile
    }, uniqueId);

    formData.append('data', JSON.stringify(payload));
    formData.append('files', originalFile, fileName);
    formData.append('filesMeta', JSON.stringify(fileMeta));

    this.processService.bulkExcelUpload(formData).subscribe({
      next: (res: any) => {
        this.isUploading = false;
        this.utilityService.showSuccess(res?.message || 'File uploaded successfully');
        this.selectedFile = null;
        this.uploadedFiles = [];
        const tempId = res?.data?.tempId;
        if (tempId) {
          this.processService.downloadTempFile(tempId).subscribe({
            next: (batchRes: any) => {
              const rawData = batchRes?.data?.rawData || [];
              this.router.navigate(['/master/process/bulk-file-upload/excel-data'], {
                state: { rawData , tempId }
              });
            },
            error: (batchErr: any) => {
              this.utilityService.showError(batchErr?.error?.message || 'Batch processing failed');
            }
          });
        }
      },
      error: (err: any) => {
        this.isUploading = false;
        this.utilityService.showError(err?.error?.message || 'File upload failed');
      }
    });
  }

  // Typeahead handlers
  onModuleTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Module' },
        parentId: null,
        ...(searchTerm ? { moduleName: { contains: searchTerm } } : {})
      },
      sortBy: 'moduleName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.moduleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.moduleName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading modules')
    });
  }

  onSubModuleTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    if (!this.selectedModuleId) return;
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Sub-Module' },
        parentId: { equals: this.selectedModuleId },
        ...(searchTerm ? { componentName: { contains: searchTerm } } : {})
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.subModuleOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading sub-modules')
    });
  }

  onComponentTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    if (!this.selectedSubModuleId) return;
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Component' },
        parentId: { equals: this.selectedSubModuleId },
        ...(searchTerm ? { componentName: { contains: searchTerm } } : {})
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.componentOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading components')
    });
  }

  onSubComponentTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    if (!this.selectedComponentId) return;
    this.orgService.getComponent({
      filters: {
        componentType: { equals: 'Sub-Component' },
        parentId: { equals: this.selectedComponentId },
        ...(searchTerm ? { componentName: { contains: searchTerm } } : {})
      },
      sortBy: 'componentName',
      sortOrder: 'asc'
    }).subscribe({
      next: (res: any) => {
        this.subComponentOptions = (res?.data?.data || []).map((item: any) => ({
          label: item.componentName,
          value: item.id
        }));
      },
      error: () => this.utilityService.showError('Error loading sub-components')
    });
  }
}
