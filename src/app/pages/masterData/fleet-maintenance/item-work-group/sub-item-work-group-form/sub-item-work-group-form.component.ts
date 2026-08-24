import { TranslationService } from '@/core/i18n/translation.service';
import { Component, inject, ViewChild, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { Table, TableModule, TablePageEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { Router } from '@angular/router';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { FleetMaintenanceService } from '../../fleet-maintenance.service';

@Component({
  selector: 'app-sub-item-work-group-form',
  standalone: true,
  imports: [CommonModule, DialogModule, DropdownModule, TableModule, ButtonModule, InputTextModule, FormsModule, ConfirmDialogModule],
  templateUrl: './sub-item-work-group-form.component.html',
  styleUrl: './sub-item-work-group-form.component.scss'
})
export class SubItemWorkGroupFormComponent implements OnInit {
  @ViewChild('dataTable') dataTable!: Table;

  public isEditMode = false;
  viewOnly = false;

  private commonFunctionService = inject(CommonFunctionService);
  private fleetMaintenanceService = inject(FleetMaintenanceService);
  private http = inject(HttpClient);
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
    itemWorkGroupMasterId: [],
    itemWorkSubGroupId: []
  };

  model: any = { itemWorkGroupMasterId: '' };
  loading = true;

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

    this.loadQuickCodeOptions();

    if (this.model.itemWorkGroupMasterId) {
      this.onItemWorkGroupChange();
    } else {
      this.loading = false;
    }
  }

  checkMobile() {
    this.isMobile = window.innerWidth <= 768;
  }


  loadQuickCodeOptions() {
    this.http.post<any>(
      environment.baseUrls.api + 'quick/search-generalCode',
      {
        filters: { codeType: 'itemWorkSubGroup' },
        sortBy: 'codeValue',
        sortOrder: 'asc',
        select: {
          id: true,
          codeValue: true,
          codeType: true
        }
      }
    ).subscribe((res: any) => {
      this.optionsMap['itemWorkSubGroupId'] = (res?.data?.data || []).map((item: any) => ({
        id: item.id,
        name: item.codeValue,
        codeValue: item.codeValue
      }));
    });
  }

  onItemWorkGroupChange() {
    if (!this.model.itemWorkGroupMasterId) {
      this.selectedSubItemGroups = [];
      this.editingRow = null;
      return;
    }
    const payload = {
      include: { itemWorkSubGroup: true },
      id: this.model.itemWorkGroupMasterId
    };
    this.fleetMaintenanceService.getItemWorkGroupDetails(this.model.itemWorkGroupMasterId).subscribe((response: any) => {
      const p = response?.data?.data;
      if (p) {
        const displayName = p.itemWorkGroup?.codeValue || p.itemWorkGroup?.description || p.description || p.name || 'Unknown';
        this.optionsMap['itemWorkGroupMasterId'] = [{ id: p.id, name: displayName }];
      }

      const subPayload = { filters: { itemWorkGroupMasterId: this.model.itemWorkGroupMasterId } };
      this.fleetMaintenanceService.getAllItemWorkSubGroup(subPayload).subscribe((subResponse: any) => {
        const subGroups = subResponse?.data?.data || [];
        this.selectedSubItemGroups = subGroups.map((sub: any) => ({
          id: sub.id,
          itemWorkSubGroupId: sub.itemWorkSubGroupId,
          itemWorkSubGroupName: sub.itemWorkSubGroupName,
          description: sub.description,
          editing: false
        }));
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
    const newSubItem = { itemWorkSubGroupId: null, itemWorkSubGroupName: '', description: '', editing: true };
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
    sub.editing = true;
    this.editingRow = sub;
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

    const selectedOpt = this.optionsMap['itemWorkSubGroupId']?.find(x => x.id === sub.itemWorkSubGroupId);
    const itemWorkSubGroupName = selectedOpt ? (selectedOpt.codeValue) : (sub.itemWorkSubGroupName || '');
    sub.itemWorkSubGroupName = itemWorkSubGroupName;

    const payload = {
      itemWorkSubGroupId: sub.itemWorkSubGroupId,
      itemWorkSubGroupName: itemWorkSubGroupName,
      description: sub.description,
      itemWorkGroupMasterId: this.model.itemWorkGroupMasterId
    };

    if (!sub.id) {
      this.fleetMaintenanceService.addItemWorkSubGroup(payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        sub.editing = false;
        this.editingRow = null;
        this.utilityService.showSuccess(response?.message || 'Added successfully');
      });
    } else {
      this.fleetMaintenanceService.updateItemWorkSubGroup(sub.id, payload).subscribe((response: any) => {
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

  getQuickCodeName(id: string): string {
    const item = this.optionsMap['itemWorkSubGroupId']?.find(x => x.id === id);
    return item ? item.name : id;
  }
}




