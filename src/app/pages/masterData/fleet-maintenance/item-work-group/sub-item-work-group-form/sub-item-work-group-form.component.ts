import { TranslationService } from '@/core/i18n/translation.service';
import { Component, inject, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { Table, TableModule, TablePageEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { FleetMaintenanceService } from '../../fleet-maintenance.service';
import { QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { DropdownModule } from 'primeng/dropdown';

@Component({
  selector: 'app-sub-item-work-group-form',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    TableModule,
    ButtonModule,
    DropdownModule,
    InputTextModule,
    FormsModule,
    ConfirmDialogModule,
    LazyDropdownComponent
  ],
  templateUrl: './sub-item-work-group-form.component.html',
  styleUrl: './sub-item-work-group-form.component.scss'
})
export class SubItemWorkGroupFormComponent implements OnInit {
  @ViewChild('dataTable') dataTable!: Table;

  public isEditMode = false;
  viewOnly = false;

  private commonFunctionService = inject(CommonFunctionService);
  private fleetMaintenanceService = inject(FleetMaintenanceService);
  private router = inject(Router);
  private navigationDataService = inject(NavigationDataService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  isMobile = false;
  showDeleteDialog: boolean = false;
  deleteTarget: any = null;

  mainFormErrorMessage: string = '';
  errorMessage: string = '';

  selectedSubItemGroups: any[] = [];
  editingRow: any = null;

  optionsMap: { [key: string]: any[] } = {
    itemWorkGroupMasterId: []
  };

  model: any = { itemWorkGroupMasterId: '' };
  loading = true;

  subGroupEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;

  get subGroupPayload(): any {
    return {
      filters: { codeType: 'itemWorkSubGroup' },
      sortBy: 'codeValue',
      sortOrder: 'asc',
      select: {
        id: true,
        codeValue: true,
        codeType: true
      }
    };
  }

  ngOnInit(): void {
    const nav = window.history.state;
    if (nav && nav.viewOnly) {
      this.viewOnly = true;
    }

    const formData = this.navigationDataService.getData() || nav?.row || null;
    if (formData) {
      this.model = { ...this.model, ...formData };
      if (formData.id) {
        this.model.itemWorkGroupMasterId = formData.id;
        this.isEditMode = true;
      }
    }

    this.checkMobile();
    window.addEventListener('resize', this.checkMobile.bind(this));

    if (this.model.itemWorkGroupMasterId) {
      this.onItemWorkGroupChange();
    } else {
      this.loading = false;
    }
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 768;
  }

  onItemWorkGroupChange() {
    if (!this.model.itemWorkGroupMasterId) {
      this.selectedSubItemGroups = [];
      this.editingRow = null;
      return;
    }
    const payload = {
      include: { itemWorkSubGroup: true }
    };
    this.fleetMaintenanceService.getItemWorkGroupDetails(this.model.itemWorkGroupMasterId, payload).subscribe((response: any) => {
      const p = response?.data?.data;
      if (p) {
        const displayName = p.itemWorkGroup?.codeValue || p.itemWorkGroup?.description || p.description || p.name || 'Unknown';
        this.optionsMap['itemWorkGroupMasterId'] = [{ id: p.id, name: displayName }];
      }

      const subPayload = {
        select: {
          id: true,
          itemWorkGroupMasterId: true,
          itemWorkSubGroupId: true,
          itemWorkSubGroupName: true,
          description: true,
          itemWorkSubGroup: {
            select: {
              id: true,
              codeValue: true
            }
          }
        }, filters: { itemWorkGroupMasterId: this.model.itemWorkGroupMasterId }
      };
      this.fleetMaintenanceService.getAllItemWorkSubGroup(subPayload).subscribe((subResponse: any) => {
        const rawList = subResponse?.data?.data || subResponse?.data || [];
        const subGroups = Array.isArray(rawList) ? rawList : [];
        this.selectedSubItemGroups = subGroups.map((sub: any) => {
          const subGroupName = sub.itemWorkSubGroup?.codeValue || sub.itemWorkSubGroupName || '';
          const subGroupId = sub.itemWorkSubGroupId || sub.itemWorkSubGroup?.id || null;
          return {
            id: sub.id,
            itemWorkGroupMasterId: sub.itemWorkGroupMasterId,
            itemWorkSubGroupId: subGroupId,
            itemWorkSubGroupName: subGroupName,
            itemWorkSubGroup: sub.itemWorkSubGroup || (subGroupId ? { id: subGroupId, codeValue: subGroupName } : null),
            description: sub.description,
            selectedSubGroupOption: subGroupId
              ? { id: subGroupId, codeValue: subGroupName }
              : null,
            editing: false
          };
        });
        this.loading = false;
        this.editingRow = null;
      });
    });
  }

  addNewSubItemRow() {
    if (this.selectedSubItemGroups.length > 0) {
      const last = this.selectedSubItemGroups[this.selectedSubItemGroups.length - 1];
      if (!last.itemWorkSubGroupId) {
        this.utilityService.showWarn(
          this.t('errorMessages.subItemAddValidation', 'Please fill all required fields in the current row before adding a new one.')
        );
        return;
      }
    }
    const newSubItem = {
      id: null,
      itemWorkSubGroupId: null,
      itemWorkSubGroupName: '',
      itemWorkSubGroup: null,
      description: '',
      selectedSubGroupOption: null,
      editing: true
    };
    this.selectedSubItemGroups = [...this.selectedSubItemGroups, newSubItem];
    this.editingRow = newSubItem;
    if (this.dataTable && this.selectedSubItemGroups) {
      setTimeout(() => {
        const totalRecords = this.selectedSubItemGroups.length;
        const rows = this.dataTable.rows || 10;
        const lastPage = Math.max(Math.ceil(totalRecords / rows) - 1, 0);
        const event: TablePageEvent = { first: lastPage * rows, rows };
        this.dataTable.reset();
        setTimeout(() => { this.dataTable.onPageChange(event); }, 50);
      }, 100);
    }
  }

  editSubItemRow(sub: any) {
    const codeValue = sub.itemWorkSubGroup?.codeValue || sub.itemWorkSubGroupName || sub.selectedSubGroupOption?.codeValue || '';
    if (sub.itemWorkSubGroupId && (!sub.selectedSubGroupOption || !sub.selectedSubGroupOption.codeValue)) {
      sub.selectedSubGroupOption = {
        id: sub.itemWorkSubGroupId,
        codeValue: codeValue
      };
    }
    if (!sub.itemWorkSubGroupName && codeValue) {
      sub.itemWorkSubGroupName = codeValue;
    }
    sub._original = {
      itemWorkSubGroupId: sub.itemWorkSubGroupId,
      itemWorkSubGroupName: sub.itemWorkSubGroupName,
      itemWorkSubGroup: sub.itemWorkSubGroup,
      description: sub.description,
      selectedSubGroupOption: sub.selectedSubGroupOption ? { ...sub.selectedSubGroupOption } : null
    };
    sub.editing = true;
    this.editingRow = sub;
  }

  onSubGroupValueChange(sub: any, subGroupId: any): void {
    sub.itemWorkSubGroupId = subGroupId;
    if (!subGroupId) {
      sub.selectedSubGroupOption = null;
      sub.itemWorkSubGroupName = '';
      sub.itemWorkSubGroup = null;
    }
  }

  onSubGroupSelect(sub: any, option: any): void {
    sub.selectedSubGroupOption = option;
    sub.itemWorkSubGroupName = option?.codeValue || '';
    sub.itemWorkSubGroup = option ? { id: option.id, codeValue: option.codeValue } : null;
  }

  saveSubItemEdit(sub: any) {
    if (!sub.itemWorkSubGroupId) {
      this.utilityService.showWarn(
        this.t('errorMessages.subItemRequired', 'Please select an Item Work Sub Group.')
      );
      return;
    }

    // Check for duplicate quick code selected
    const isDuplicate = this.selectedSubItemGroups.some((s: any) => s !== sub && s.itemWorkSubGroupId === sub.itemWorkSubGroupId);
    if (isDuplicate) {
      this.utilityService.showWarn(
        this.t('errorMessages.subItemDuplicate', 'Duplicate sub group selection is not allowed.')
      );
      return;
    }

    const payload = {
      itemWorkSubGroupId: sub.itemWorkSubGroupId,
      itemWorkSubGroupName: sub.itemWorkSubGroupName || sub.itemWorkSubGroup?.codeValue || '',
      description: sub.description,
      itemWorkGroupMasterId: this.model.itemWorkGroupMasterId
    };

    if (!sub.id) {
      this.fleetMaintenanceService.addItemWorkSubGroup(payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        delete sub._original;
        sub.editing = false;
        this.editingRow = null;
        this.utilityService.showSuccess(response?.message || 'Added successfully');
      });
    } else {
      this.fleetMaintenanceService.updateItemWorkSubGroup(sub.id, payload).subscribe((response: any) => {
        delete sub._original;
        sub.editing = false;
        this.editingRow = null;
        this.utilityService.showSuccess(response?.message || 'Updated successfully');
      });
    }
  }

  cancelSubItemEdit(sub: any) {
    if (!sub.id) {
      this.selectedSubItemGroups = this.selectedSubItemGroups.filter(s => s !== sub);
    } else {
      if (sub._original) {
        sub.itemWorkSubGroupId = sub._original.itemWorkSubGroupId;
        sub.itemWorkSubGroupName = sub._original.itemWorkSubGroupName;
        sub.itemWorkSubGroup = sub._original.itemWorkSubGroup;
        sub.description = sub._original.description;
        sub.selectedSubGroupOption = sub._original.selectedSubGroupOption;
        delete sub._original;
      }
      sub.editing = false;
    }
    this.editingRow = null;
  }

  confirmDeleteSubItemRow(sub: any): void {
    this.deleteTarget = sub;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteSubItemRow(this.deleteTarget);
      this.showDeleteDialog = false;
      this.deleteTarget = null;
    }
  }

  handleDeleteCancelled(): void {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
  }

  deleteSubItemRow(sub: any) {
    if (sub.id) {
      this.fleetMaintenanceService.deleteItemWorkSubGroup(sub.id).subscribe(() => {
        this.selectedSubItemGroups = this.selectedSubItemGroups.filter(s => s !== sub);
        this.utilityService.showSuccess(
          this.t('successMessages.subItemDeleted', 'Sub group deleted successfully')
        );
      });
    } else {
      this.selectedSubItemGroups = this.selectedSubItemGroups.filter(s => s !== sub);
      this.utilityService.showSuccess(
        this.t('successMessages.subItemDeleted', 'Sub group deleted successfully')
      );
    }
  }

  getQuickCodeName(sub: any): string {
    return sub?.selectedSubGroupOption?.codeValue
      || sub?.itemWorkSubGroup?.codeValue
      || sub?.itemWorkSubGroupName
      || '';
  }
}