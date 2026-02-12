import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';
import { CheckboxModule } from 'primeng/checkbox';
import { FileUploadComponent, FileUploadConfig } from '@/shared/components/file-upload';
import { DatePickerModule } from 'primeng/datepicker';
import { PartyService } from '../party.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { OrgService } from '@/pages/master/org/org.service';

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
    DatePickerModule
  ],
  templateUrl: './vendor-team.component.html',
  styleUrl: './vendor-team.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class VendorTeamComponent implements OnInit {
  private utilityService = new UtilityService();
  editForm!: FormGroup;

  genderOptions: any[] = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHERS' }
  ];

  roleOptions: any[] = [];
  addEditType: 'Save' = 'Save'
  isReadOnly = false;
  vendorId: string | null = null;
  isEditMode = false;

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
    private partyService: PartyService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.initForm();
    this.loadRoleOptions();

    const state = window.history.state;
    if (state && state.row) {
      this.vendorId = state.row.id;

      if (state.row.vendorTeams && state.row.vendorTeams.length > 0) {
        this.autofillTeamMembers(state.row.vendorTeams);
      } else {
        this.addTeamMember();
      }
    } else {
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

  createTeamMemberForm(data?: any): FormGroup {
    return this.fb.group({
      id: [data?.id || null],
      teamMember: [data?.teamMember || ''],
      firstName: [data?.firstName || '', Validators.required],
      lastName: [data?.lastName || '', Validators.required],
      dob: [data?.dob ? new Date(data.dob) : null, Validators.required],
      fatherName: [data?.fatherName || '', Validators.required],
      gender: [data?.gender || '', Validators.required],
      roleId: [data?.roleId || '', Validators.required],
      aadharNo: [data?.aadharNo || '', [Validators.required, Validators.pattern(/^\d{12}$/)]],
      panNo: [data?.panNo || '', Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)],
      mobile: [data?.mobile || '', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      doj: [data?.doj ? new Date(data.doj) : null],
      lastWorkingDate: [data?.lastWorkingDate ? new Date(data.lastWorkingDate) : null],
      email: [data?.email || '', Validators.email],
      displayDocumentArray: [data?.attachments || []],
      uploadedFiles: [[]]
    });
  }

  addTeamMember(): void {
    this.teamMembers.push(this.createTeamMemberForm());
  }


  autofillTeamMembers(vendorTeams: any[]): void {
    this.teamMembers.clear();

    vendorTeams.forEach(member => {
      const teamMemberForm = this.createTeamMemberForm({
        id: member.id,
        teamMember: member.teamMember,
        firstName: member.firstName,
        lastName: member.lastName,
        dob: member.dob,
        fatherName: member.fatherName,
        gender: member.gender,
        roleId: member.roleId,
        aadharNo: member.aadharNo,
        panNo: member.panNo,
        mobile: member.mobile,
        doj: member.doj,
        lastWorkingDate: member.lastWorkingDate,
        email: member.email,
        attachments: member.attachments || []
      });

      this.teamMembers.push(teamMemberForm);
    });
  }

  removeTeamMember(index: number): void {
    const memberForm = this.teamMembers.at(index);
    const memberId = memberForm?.get('id')?.value;

    if (memberId) {
      this.partyService.deleteVendorTeam(memberId).subscribe({
        next: (response: any) => {
          this.utilityService.openSnackBar(response?.message);
          this.teamMembers.removeAt(index);

          if (this.teamMembers.length === 0) {
            this.addTeamMember();
          }
        },
        error: (err: any) => {
          const errorMessage = err?.error?.message;
          this.utilityService.openSnackBar(errorMessage);
        }
      });
    } else {
      if (this.teamMembers.length > 1) {
        this.teamMembers.removeAt(index);
      } else {
        this.utilityService.openSnackBar('At least one team member is required');
      }
    }
  }

  loadVendorTeamMembers(vendorId: string): void {
    this.addTeamMember();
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

    if (!this.vendorId) {
      this.utilityService.openSnackBar('Vendor ID is missing');
      return;
    }

    const formValue = this.editForm.value;
    const teamMembersArray = formValue.teamMembers || [];

    // Prepare FormData
    const formData = new FormData();

    // Prepare team members payload
    const teamMembersPayload = teamMembersArray.map((member: any) => {
      const cleanedMember = this.cleanPayload({
        // id: member.id || undefined,
        vendorId: this.vendorId,
        teamMember: member.teamMember,
        firstName: member.firstName,
        lastName: member.lastName,
        dob: member.dob,
        fatherName: member.fatherName,
        gender: member.gender,
        roleId: member.roleId,
        aadharNo: member.aadharNo,
        panNo: member.panNo,
        mobile: member.mobile,
        doj: member.doj,
        lastWorkingDate: member.lastWorkingDate,
        email: member.email
      });

      // Include existing attachments if in edit mode
      if (member.displayDocumentArray && member.displayDocumentArray.length > 0) {
        cleanedMember.attachments = member.displayDocumentArray.map((doc: any) => doc.id || doc);
      }

      return cleanedMember;
    });
    formData.append('data', JSON.stringify(teamMembersPayload));
    // Append files for each team member
    teamMembersArray.forEach((member: any, memberIndex: number) => {
      const uploadedFiles = member.uploadedFiles || [];
      if (uploadedFiles.length) {
        uploadedFiles.forEach((item: any) => {
          const uniqueId = item.id;
          const meta = { ...item, uniqueId };
          const fileName = item.originalFile instanceof File ? item.originalFile.name : 'unnamed_blob';
          formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
          formData.append(`filesMeta`, JSON.stringify(meta));
        });
      }
    });

    // Submit using PartyService upsertVendorTeam
    this.partyService.upsertVendorTeam(formData).subscribe({
      next: (response: any) => {
        this.utilityService.openSnackBar(response?.message);
        this.router.navigate(['/master/party/vendor']);
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message;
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

  getTeamMemberDisplayDocuments(index: number): any[] {
    const member = this.teamMembers.at(index);
    return member?.get('displayDocumentArray')?.value || [];
  }

  getTeamMemberUploadedFiles(index: number): any[] {
    const member = this.teamMembers.at(index);
    return member?.get('uploadedFiles')?.value || [];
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
}