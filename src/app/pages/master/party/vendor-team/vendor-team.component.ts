 import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ConfigService } from '@/pages/master/config/config.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { OrgService } from '@/pages/master/org/org.service';
import { ProcessService } from '../../process/process.service';
import { FileUploadComponent, FileUploadConfig } from '@/shared/components/file-upload';
import { CalendarModule } from 'primeng/calendar';
import { DatePickerModule } from 'primeng/datepicker';

@Component({
  selector: 'app-vendor-team',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FileUploadComponent,
    InputTextModule,
    ButtonModule,
    DropdownModule,
    CheckboxModule,
    CalendarModule,
    DatePickerModule
  ],
  templateUrl: './vendor-team.component.html',
  styleUrl: './vendor-team.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VendorTeamComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  roleOptions: any[] = [];
  genderOptions: any[] = [
    { label: 'Male', value: 'Male' },
    { label: 'Female', value: 'Female' },
    { label: 'Other', value: 'Other' }
  ];
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;
  isEditMode = false;
  ticketId: string | null = null;

  endpoints = {
    role: 'role/search-role',
  };

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.xlsx', '.xls', '.pdf', '.jpg', '.jpeg', '.png'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };

  documentTypeOptionsConfig: any = {
    apiUrl: environment.baseUrl + 'quick/search-generalCode',
    payload: {
      filters: { codeType: 'Status' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    },
    labelField: 'codeValue',
    valueField: 'id'
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private processService: ProcessService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadRoleOptions();
    const state = window.history.state;
    if (state && state.row && state.row.id) {
      this.isEditMode = true;
      this.ticketId = state.row.id;
      this.addEditType = 'Update';
      this.getSupportTicketDetails(state.row.id);
    } else {
      this.addEditType = 'Save';
      // Add one initial team member form
      this.addTeamMember();
    }

    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  initForm(): void {
    this.editForm = this.fb.group({
      teamMembers: this.fb.array([])
    });
  }

  get teamMembers(): FormArray {
    return this.editForm.get('teamMembers') as FormArray;
  }

  createTeamMemberForm(): FormGroup {
    return this.fb.group({
      teamMember: [''],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      dob: [null, Validators.required],
      fatherName: ['', Validators.required],
      gender: ['', Validators.required],
      roleId: ['', Validators.required],
      faceRegistered: [false],
      aadharNo: ['', [Validators.required, Validators.pattern(/^\d{12}$/)]],
      panNo: ['', Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)],
      mobile: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      isActive: [true],
      dateOfJoining: [null],
      lastWorkingDate: [null],
      email: ['', Validators.email],
      displayDocumentArray: [[]],
      uploadedFiles: [[]]
    });
  }

  addTeamMember(): void {
    this.teamMembers.push(this.createTeamMemberForm());
  }

  removeTeamMember(index: number): void {
    if (this.teamMembers.length > 1) {
      this.teamMembers.removeAt(index);
    } else {
      this.utilityService.openSnackBar('At least one team member is required');
    }
  }

  getSupportTicketDetails(id: string): void {
    if (!id) return;

    const apiPayload = {
      page: 1,
      limit: 10,
      include: {
        attachments: true,
        severity: { select: { codeValue: true } }
      }
    };

    this.processService.detailSupportTicket(id, apiPayload).subscribe((res: any) => {
      const ticketData = res?.data?.data || null;
      this.patchFormWithInitialValue(ticketData);
    });
  }

  patchFormWithInitialValue(initialValue: any): void {
    if (!initialValue) return;

    // Clear existing form array
    this.teamMembers.clear();

    // If it's an array of team members
    if (Array.isArray(initialValue)) {
      initialValue.forEach(member => {
        const memberForm = this.createTeamMemberForm();
        memberForm.patchValue({
          teamMember: member.teamMember || '',
          firstName: member.firstName || '',
          lastName: member.lastName || '',
          dob: member.dob ? new Date(member.dob) : null,
          fatherName: member.fatherName || '',
          gender: member.gender || '',
          roleId: member.roleId || '',
          faceRegistered: member.faceRegistered || false,
          aadharNo: member.aadharNo || '',
          panNo: member.panNo || '',
          mobile: member.mobile || '',
          isActive: member.isActive !== undefined ? member.isActive : true,
          dateOfJoining: member.dateOfJoining ? new Date(member.dateOfJoining) : null,
          lastWorkingDate: member.lastWorkingDate ? new Date(member.lastWorkingDate) : null,
          email: member.email || '',
          displayDocumentArray: member.attachments || [],
          uploadedFiles: []
        });
        this.teamMembers.push(memberForm);
      });
    } else {
      // Single member object
      const memberForm = this.createTeamMemberForm();
      memberForm.patchValue({
        teamMember: initialValue.teamMember || '',
        firstName: initialValue.firstName || '',
        lastName: initialValue.lastName || '',
        dob: initialValue.dob ? new Date(initialValue.dob) : null,
        fatherName: initialValue.fatherName || '',
        gender: initialValue.gender || '',
        roleId: initialValue.roleId || '',
        faceRegistered: initialValue.faceRegistered || false,
        aadharNo: initialValue.aadharNo || '',
        panNo: initialValue.panNo || '',
        mobile: initialValue.mobile || '',
        isActive: initialValue.isActive !== undefined ? initialValue.isActive : true,
        dateOfJoining: initialValue.dateOfJoining ? new Date(initialValue.dateOfJoining) : null,
        lastWorkingDate: initialValue.lastWorkingDate ? new Date(initialValue.lastWorkingDate) : null,
        email: initialValue.email || '',
        displayDocumentArray: initialValue.attachments || [],
        uploadedFiles: []
      });
      this.teamMembers.push(memberForm);
    }

    this.editForm.updateValueAndValidity();
  }

  onFilesChange(files: any[], memberIndex: number): void {
    const newFiles = files.filter(f => f && f.originalFile);
    const memberForm = this.teamMembers.at(memberIndex);
    if (memberForm) {
      memberForm.patchValue({ uploadedFiles: newFiles });
    }
  }

  onFilePreview(file: any): void {
    // Implement preview logic if needed
  }

  onFileDownload(file: any): void {
    // Implement download logic if needed
  }

  onFileDelete(fileId: string): void {
    // File deletion is handled in the file-upload component
  }

  cleanPayload(payload: any): any {
    return Object.fromEntries(
      Object.entries(payload).filter(([key, value]) =>
        value !== null && value !== '' && value !== undefined
      )
    );
  }

  onSubmit(): void {
    if (!this.editForm.valid) {
      this.utilityService.openSnackBar('Please fill all required fields');
      return;
    }

    const formValue = this.editForm.value;
    const teamMembersArray = formValue.teamMembers || [];

    // Prepare FormData
    const formData = new FormData();
    
    // Prepare team members payload
    const teamMembersPayload = teamMembersArray.map((member: any) => {
      const cleanedMember = this.cleanPayload({
        teamMember: member.teamMember,
        firstName: member.firstName,
        lastName: member.lastName,
        dob: member.dob,
        fatherName: member.fatherName,
        gender: member.gender,
        roleId: member.roleId,
        faceRegistered: member.faceRegistered,
        aadharNo: member.aadharNo,
        panNo: member.panNo,
        mobile: member.mobile,
        isActive: member.isActive,
        dateOfJoining: member.dateOfJoining,
        lastWorkingDate: member.lastWorkingDate,
        email: member.email
      });

      // Include existing attachments if in edit mode
      if (this.isEditMode && member.displayDocumentArray && member.displayDocumentArray.length > 0) {
        cleanedMember.attachments = member.displayDocumentArray.map((doc: any) => doc.id || doc);
      }

      return cleanedMember;
    });

    formData.append('data', JSON.stringify({ teamMembers: teamMembersPayload }));

    // Append files for each team member
    teamMembersArray.forEach((member: any, memberIndex: number) => {
      const uploadedFiles = member.uploadedFiles || [];
      if (uploadedFiles.length) {
        uploadedFiles.forEach((item: any) => {
          const uniqueId = item.id;
          const meta = { ...item, uniqueId, memberIndex };
          const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
          formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
          formData.append(`filesMeta`, JSON.stringify(meta));
        });
      }
    });

    // Submit
    const request$ = this.isEditMode && this.ticketId
      ? this.processService.updateSupportTicket(this.ticketId, formData)
      : this.processService.uploadExcel(formData);

    request$.subscribe({
      next: () => {
        this.utilityService.openSnackBar(
          this.isEditMode ? 'Vendor team members updated successfully' : 'Vendor team members added successfully'
        );
        this.router.navigate(['/master/party/vendor']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message ||
          `Failed to ${this.isEditMode ? 'update' : 'add'} vendor team members.`;
        this.utilityService.openSnackBar(errorMessage);
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/party/vendor']);
  }

  onReset(): void {
    this.teamMembers.clear();
    this.addTeamMember();
  }

  loadRoleOptions(): void {
    this.orgService.getRole({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.roleOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  onRoleDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.role}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.roleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  getTeamMemberDisplayDocuments(index: number): any[] {
    const member = this.teamMembers.at(index);
    return member?.get('displayDocumentArray')?.value || [];
  }

  getTeamMemberUploadedFiles(index: number): any[] {
    const member = this.teamMembers.at(index);
    return member?.get('uploadedFiles')?.value || [];
  }
}