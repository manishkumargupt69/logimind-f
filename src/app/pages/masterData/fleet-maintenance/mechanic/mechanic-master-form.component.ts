import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { UtilityService } from '@/layout/service/utility.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { PROCESS_LEVEL_ENDPOINTS, MASTER_MECHANIC, ITEM_GROUP_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS } from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-mechanic-master-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LazyDropdownComponent,
    ButtonModule,
    InputTextModule,
    TableModule,
    CalendarModule,
    TooltipModule,
    CardModule
  ],
  templateUrl: './mechanic-master-form.component.html'
})
export class MechanicMasterFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  private fleetMaintenanceService = inject(FleetMaintenanceService);
  private navigationDataService = inject(NavigationDataService);
  private cdr = inject(ChangeDetectorRef);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  mechanicForm!: FormGroup;
  isEditMode = false;
  viewOnly = false;
  mechanicId: string | null = null;
  returnUrl = '/masterData/fleet-maintenance/mechanic';

  employeeRoleName = '';
  mechanicTypeCode: string = '';

  // Selected Options to minimize API calls
  selectedMechanicTypeOption: any;
  selectedEmployeeOption: any;
  selectedVendorOption: any;
  selectedVendorTeamOption: any;
  selectedItemGroupOption: any;
  selectedWorkGroupOption: any;

  // Endpoints
  itemGroupEndpoint = ITEM_GROUP_ENDPOINTS.GET_ALL;
  itemSubGroupEndpoint = ITEM_SUB_GROUP_ENDPOINTS.GET_ALL;
  workGroupEndpoint = this.itemGroupEndpoint;
  workSubGroupEndpoint = this.itemSubGroupEndpoint;

  // Payloads
  mechanicTypePayload = { filters: { codeType: 'MechanicType' }, sortBy: 'codeValue', sortOrder: 'asc', select: { codeValue: true, id: true } };
  itemGroupPayload = {
    page: 1,
    limit: 25,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    select: {
      id: true,
      itemGroupName: true,
      nameCode: true
    }
  };
  workGroupPayload = this.itemGroupPayload;
  skillLevelPayload = { filters: { codeType: 'SkillLevel' }, sortBy: 'codeValue', sortOrder: 'asc', select: { codeValue: true, id: true } };

  constructor() {
    const nav = this.router.getCurrentNavigation();
    const info = nav?.extras?.info || window.history.state?.info;
    if (info?.viewOnly) {
      this.viewOnly = true;
    }
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    const initialValue = info?.initialValue || null;
    if (initialValue && initialValue.id) {
      this.isEditMode = true;
      this.mechanicId = initialValue.id;
    }

    this.initForm();
  }

  ngOnInit() {
    this.fetchEmployeeRoleName();

    if (this.isEditMode && this.mechanicId) {
      this.loadMechanicDetails(this.mechanicId);
    }
  }

  initForm() {
    this.mechanicForm = this.fb.group({
      mechanicTypeId: [null, Validators.required],
      employeeId: [null],
      vendorId: [null],
      vendorTeamId: [null],
      name: [{ value: '', disabled: true }, Validators.required],
      email: [{ value: '', disabled: true }, Validators.email],
      phone: [{ value: '', disabled: true }, Validators.required],
      itemGroupId: [null, Validators.required],
      workGroupId: [null],
      skillMatrix: this.fb.array([])
    });

    if (this.viewOnly) {
      this.mechanicForm.disable();
    }
  }

  get skillMatrix() {
    return this.mechanicForm.get('skillMatrix') as FormArray;
  }

  addSkillMatrixRow(skill: any = null) {
    const subGroupId = skill?.itemSubGroupId || skill?.workSubGroupId || skill?.itemSubGroup?.id || skill?.workSubGroup?.id || null;
    const subGroupName = skill?.workSubGroup?.nameCode || skill?.itemSubGroup?.nameCode || skill?.itemSubGroupName || skill?.itemSubGroup?.itemSubGroupName || skill?.workSubGroup?.itemWorkSubGroup?.codeValue || '';

    const selectedSubGroupOption = subGroupId ? {
      id: subGroupId,
      nameCode: subGroupName,
      itemSubGroupName: subGroupName,
      codeValue: subGroupName
    } : null;

    const selectedSkillLevelOption = (skill?.skillLevel?.id || skill?.skillLevelId) ? {
      id: skill.skillLevel?.id || skill.skillLevelId,
      codeValue: skill.skillLevel?.codeValue || ''
    } : null;

    const row = this.fb.group({
      itemSubGroupId: [subGroupId, Validators.required],
      workSubGroupId: [subGroupId, Validators.required],
      skillLevelId: [skill?.skillLevelId || skill?.skillLevel?.id || null, Validators.required],
      fromDate: [skill?.fromDate ? new Date(skill.fromDate) : null, Validators.required],
      toDate: [skill?.toDate ? new Date(skill.toDate) : null],
      _selectedItemSubGroupOption: [selectedSubGroupOption],
      _selectedWorkSubGroupOption: [selectedSubGroupOption],
      _selectedSkillLevelOption: [selectedSkillLevelOption]
    });
    if (this.viewOnly) row.disable();
    this.skillMatrix.push(row);
  }

  removeSkillMatrixRow(index: number) {
    this.skillMatrix.removeAt(index);
  }

  fetchEmployeeRoleName() {
    this.apiClient.post<any>(PROCESS_LEVEL_ENDPOINTS.GET_ALL, {
      page: 1, limit: 1, sortBy: "createdAt", sortOrder: "desc",
      filters: { parameterName: "Mechanic-Role" }
    }).subscribe(res => {
      const data = res?.data?.data || res?.data || res || [];
      this.employeeRoleName = data[0]?.parameterValue || '';
    });
  }

  loadMechanicDetails(id: string) {
    const payload = {
      include: {
        mechanicType: true,
        vendor: {
          select: {
            id: true,
            nameCode: true
          }
        },
        vendorTeam: {
          select: {
            id: true,
            nameCode: true,
            teamMember: true,
            email: true,
            mobile: true
          }
        },
        workGroup: {
          select: {
            id: true,
            nameCode: true
          }
        },
        skillMatrix: {
          select: {
            id: true,
            skillLevel: {
              select: {
                id: true,
                codeValue: true
              }
            },
            workSubGroup: {
              select: {
                id: true,
                nameCode: true
              }
            },
            fromDate: true,
            toDate: true
          }
        },
        employee: {
          select: {
            id: true,
            nameCode: true
          }
        }
      }
    };
    this.apiClient.post<any>(`${MASTER_MECHANIC.GET_DETAIL}/${id}`, payload)
      .pipe(takeUntil(this.destroy$)).subscribe({
        next: (res) => {
          const data = res?.data?.data || res?.data || res;
          if (data) {
            this.patchFormValues(data);
          }
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.errorLoadingDetails', 'Error loading details'));
        }
      });
  }

  patchFormValues(data: any) {
    if (data.mechanicType) {
      this.selectedMechanicTypeOption = { id: data.mechanicTypeId, codeValue: data.mechanicType.codeValue };
      this.mechanicTypeCode = data.mechanicType.codeValue?.toLowerCase() || '';
      this.updateValidators();
    }
    if (data.employee) {
      this.selectedEmployeeOption = { id: data.employee.id, nameCode: data.employee.nameCode || data.employee.fullName, email: data.employee.email, phoneNumber: data.employee.phoneNumber };
    }
    if (data.vendor) {
      this.selectedVendorOption = { id: data.vendor.id, nameCode: data.vendor.nameCode };
    }
    if (data.vendorTeam) {
      this.selectedVendorTeamOption = {
        id: data.vendorTeam.id,
        fullName: data.vendorTeam.nameCode || data.vendorTeam.teamMember,
        email: data.vendorTeam.email,
        mobile: data.vendorTeam.mobile
      };
    }
    if (data.itemGroup || data.workGroup) {
      const ig = data.itemGroup || data.workGroup;
      const label = ig.nameCode || ig.itemGroupName || ig.itemWorkGroup?.codeValue || ig.description || '';
      const id = ig.id || data.itemGroupId || data.workGroupId;
      this.selectedItemGroupOption = {
        id,
        nameCode: label,
        itemGroupName: label,
        displayLabel: label
      };
      this.selectedWorkGroupOption = this.selectedItemGroupOption;
    }

    const groupId = data.itemGroup?.id || data.itemGroupId || data.workGroup?.id || data.workGroupId;
    this.mechanicForm.patchValue({
      mechanicTypeId: data.mechanicTypeId,
      employeeId: data.employeeId,
      vendorId: data.vendorId,
      vendorTeamId: data.vendorTeamId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      itemGroupId: groupId,
      workGroupId: groupId
    });

    if (data.skillMatrix && Array.isArray(data.skillMatrix)) {
      data.skillMatrix.forEach((skill: any) => {
        this.addSkillMatrixRow(skill);
      });
    }
  }

  // Response Transforms for Lazy Dropdowns
  itemGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      nameCode: item.nameCode || item.itemGroupName || '',
      displayLabel: item.nameCode || item.itemGroupName || item.itemWorkGroup?.codeValue || item.description || ''
    }));
  };

  workGroupTransform = this.itemGroupTransform;

  vendorTeamTransform = (res: any) => {
    const data = Array.isArray(res) ? res : (res?.data?.data || res?.data || []);
    return data.map((item: any) => ({
      ...item,
      fullName: item.nameCode || item.teamMember,
      phoneNumber: item.mobile
    }));
  };

  itemSubGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      nameCode: item.nameCode || item.itemSubGroupName || '',
      codeValue: item.nameCode || item.itemSubGroupName || item.itemWorkSubGroup?.codeValue || ''
    }));
  };

  workSubGroupTransform = this.itemSubGroupTransform;

  // Dependent Payloads
  get employeePayload() {
    return {
      sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, fullName: true, nameCode: true, email: true, phoneNumber: true },
      filters: {
        user: { some: { userCompany: { some: { userRole: { some: { role: { roleName: this.employeeRoleName } } } } } } }
      }
    };
  }

  get vendorTeamPayload() {
    return {
      sortBy: 'nameCode', sortOrder: 'asc',
      select: { nameCode: true, id: true, email: true, mobile: true },
      filters: {
        vendorId: this.mechanicForm.get('vendorId')?.value,
        user: { some: { userCompany: { some: { userRole: { some: { role: { roleName: this.employeeRoleName } } } } } } }
      }
    };
  }

  getItemSubGroupPayload() {
    const itemGroupId = this.mechanicForm?.get('itemGroupId')?.value ||
      this.mechanicForm?.get('workGroupId')?.value ||
      this.selectedItemGroupOption?.id ||
      this.selectedWorkGroupOption?.id;
    return {
      page: 1,
      limit: 100,
      sortOrder: 'asc',
      sortBy: 'nameCode',
      select: {
        id: true,
        nameCode: true,
        itemSubGroupName: true,
        itemGroup: {
          select: {
            id: true,
            itemGroupName: true
          }
        }
      },
      filters: itemGroupId ? { itemGroupId } : {}
    };
  }

  getWorkSubGroupPayload() {
    return this.getItemSubGroupPayload();
  }

  // Event Handlers
  onMechanicTypeChange(option: any) {
    this.mechanicTypeCode = option?.codeValue?.toLowerCase() || '';
    this.mechanicForm.patchValue({
      employeeId: null, vendorId: null, vendorTeamId: null,
      name: '', email: '', phone: ''
    });
    this.updateValidators();
  }

  updateValidators() {
    const isOwn = ['own'].includes(this.mechanicTypeCode);
    const isMarket = ['market'].includes(this.mechanicTypeCode);

    const employeeCtrl = this.mechanicForm.get('employeeId');
    const vendorCtrl = this.mechanicForm.get('vendorId');
    const vendorTeamCtrl = this.mechanicForm.get('vendorTeamId');

    if (isOwn) {
      employeeCtrl?.setValidators([Validators.required]);
      vendorCtrl?.clearValidators();
      vendorTeamCtrl?.clearValidators();
    } else if (isMarket) {
      employeeCtrl?.clearValidators();
      vendorCtrl?.setValidators([Validators.required]);
      vendorTeamCtrl?.setValidators([Validators.required]);
    } else {
      employeeCtrl?.clearValidators();
      vendorCtrl?.clearValidators();
      vendorTeamCtrl?.clearValidators();
    }

    employeeCtrl?.updateValueAndValidity();
    vendorCtrl?.updateValueAndValidity();
    vendorTeamCtrl?.updateValueAndValidity();
  }

  onEmployeeSelect(option: any) {
    if (option) {
      this.mechanicForm.patchValue({
        name: option.fullName || option.nameCode,
        email: option.email,
        phone: option.phoneNumber
      });
    }
  }

  onVendorChange() {
    this.mechanicForm.patchValue({ vendorTeamId: null, name: '', email: '', phone: '' });
  }

  onVendorTeamSelect(option: any) {
    if (option) {
      this.mechanicForm.patchValue({
        name: option.fullName || option.nameCode || option.teamMember,
        email: option.email,
        phone: option.phoneNumber || option.mobile
      });
    }
  }

  onItemGroupSelect(option: any) {
    this.selectedItemGroupOption = option;
    this.selectedWorkGroupOption = option;
    const id = option ? option.id : null;
    this.mechanicForm.patchValue({
      itemGroupId: id,
      workGroupId: id
    });
    this.skillMatrix.clear();
    this.cdr.markForCheck();
  }

  onWorkGroupSelect(option: any) {
    this.onItemGroupSelect(option);
  }

  onRowItemSubGroupSelect(option: any, row: FormGroup) {
    const id = option ? option.id : null;
    const nameCode = option?.nameCode || option?.itemSubGroupName || option?.codeValue || '';
    const selectedOpt = option ? { id, nameCode, itemSubGroupName: nameCode, codeValue: nameCode } : null;
    row.patchValue({
      itemSubGroupId: id,
      workSubGroupId: id,
      _selectedItemSubGroupOption: selectedOpt,
      _selectedWorkSubGroupOption: selectedOpt
    });
    this.cdr.markForCheck();
  }

  onRowWorkSubGroupSelect(option: any, row: FormGroup) {
    this.onRowItemSubGroupSelect(option, row);
  }

  save() {
    if (this.mechanicForm.invalid) {
      this.mechanicForm.markAllAsTouched();
      this.utilityService.showError(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
      return;
    }

    const formValue = this.mechanicForm.getRawValue();

    const { itemGroupId, ...restFormValue } = formValue;

    const payload: any = {
      ...restFormValue,
      workGroupId: formValue.workGroupId || formValue.itemGroupId,
      skillMatrix: formValue.skillMatrix.map((skill: any) => ({
        itemSubGroupId: skill.itemSubGroupId || skill.workSubGroupId,
        workSubGroupId: skill.itemSubGroupId || skill.workSubGroupId,
        skillLevelId: skill.skillLevelId,
        fromDate: skill.fromDate,
        toDate: skill.toDate
      }))
    };

    delete payload.itemGroupId;

    if (this.mechanicTypeCode === 'market') {
      delete payload.employeeId;
    } else if (this.mechanicTypeCode === 'own') {
      delete payload.vendorId;
      delete payload.vendorTeamId;
    }

    if (this.isEditMode && this.mechanicId) {
      this.fleetMaintenanceService.updateMechanic(this.mechanicId, payload).subscribe({
        next: (res) => {
          this.utilityService.showSuccess(res?.message || this.t('dialogs.mechanicUpdatedSuccess', 'Mechanic updated successfully'));
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.errorUpdatingMechanic', 'Error updating mechanic'));
        }
      });
    } else {
      this.fleetMaintenanceService.addMechanic(payload).subscribe({
        next: (res) => {
          this.utilityService.showSuccess(res?.message || this.t('dialogs.mechanicAddedSuccess', 'Mechanic added successfully'));
          this.cancel();
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.errorAddingMechanic', 'Error adding mechanic'));
        }
      });
    }
  }

  cancel() {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
