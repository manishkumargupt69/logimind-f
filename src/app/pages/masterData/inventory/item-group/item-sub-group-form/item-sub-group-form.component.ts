import { Component, inject, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Table, TableModule, TablePageEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { environment } from 'src/environment/environment';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { InventoryService } from '../../inventory.service';
import { ItemGroupService } from '../itemGroup.service';
import { ACCOUNT_MASTER_ENDPOINTS, ITEM_GROUP_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-item-sub-group-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    TooltipModule,
    LazyDropdownComponent
  ],
  templateUrl: './item-sub-group-form.component.html',
  styleUrl: './item-sub-group-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ItemSubGroupFormComponent implements OnInit {
  @ViewChild('dataTable') dataTable!: Table;

  private inventoryService = inject(InventoryService);
  private itemGroupService = inject(ItemGroupService);
  private utilityService = inject(UtilityService);
  private router = inject(Router);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  model: any = { itemGroupId: null };
  selectedItemGroupSubGroups: any[] = [];
  itemGroupDepartment: string = '';
  itemGroupDesc: string = '';
  selectedItemGroupOption: any = null;

  isEditMode = false;
  showDeleteDialog = false;
  deleteTarget: any = null;
  editingSubGroup: any = null;

  itemGroupEndpoint = environment.baseUrls.api + ITEM_GROUP_ENDPOINTS.GET_ALL;
  ledgerEndpoint = environment.baseUrls.api + ACCOUNT_MASTER_ENDPOINTS.GET_ALL;

  get itemGroupPayload(): any {
    return {
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: {
        id: true,
        nameCode: true,
        description: true,
        department: { select: { nameCode: true } }
      }
    };
  }

  get ledgerPayload(): any {
    return {
      sortBy: 'accountLedgerName',
      sortOrder: 'asc',
      select: {
        id: true,
        accountLedgerName: true
      }
    };
  }

  ngOnInit(): void {
    const nav = window.history.state;
    if (nav?.row) {
      const row = nav.row;
      // Supports navigation from both item-group list (row = item group) and item-sub-group list (row = sub group)
      this.model.itemGroupId = row.itemGroupId || row.id;
      this.isEditMode = true;
      this.itemGroupDepartment =
        row.itemGroup?.department?.nameCode || row.department?.nameCode || '';
      this.itemGroupDesc = row.itemGroup?.description || row.description || '';
      this.selectedItemGroupOption = {
        id: this.model.itemGroupId,
        nameCode: row.itemGroup?.nameCode || row.nameCode || '',
        description: this.itemGroupDesc,
        department: { nameCode: this.itemGroupDepartment }
      };
      this.loadSubGroups();
    }
  }

  onItemGroupValueChange(itemGroupId: any): void {
    this.model.itemGroupId = itemGroupId;
    this.selectedItemGroupSubGroups = [];
    this.loadSubGroups();
  }

  onItemGroupSelect(option: any): void {
    this.selectedItemGroupOption = option;
    this.itemGroupDepartment = option?.department?.nameCode || '';
    this.itemGroupDesc = option?.description || '';
  }

  loadSubGroups(): void {
    if (!this.model.itemGroupId) {
      return;
    }
    const payload = {
      filters: { itemGroupId: this.model.itemGroupId },
      sortBy: 'createdAt',
      sortOrder: 'asc',
      include: { ledger: { select: { accountLedgerName: true, id: true } } }
    };
    this.inventoryService.getItemSubGroup(payload).subscribe((response: any) => {
      const subGroups = response?.data?.data || [];
      this.selectedItemGroupSubGroups = subGroups.map((s: any) => ({
        id: s.id,
        itemSubGroupName: s.itemSubGroupName || s.name || '',
        ledgerId: s.ledgerId || null,
        ledgerName: s.ledger?.accountLedgerName || '',
        selectedLedgerOption: s.ledger ? { ...s.ledger, id: s.ledgerId } : null,
        editing: false
      }));
    });
  }

  addNewSubGroupRow(): void {
    if (this.selectedItemGroupSubGroups.length > 0) {
      const last = this.selectedItemGroupSubGroups[this.selectedItemGroupSubGroups.length - 1];
      if (!last.itemSubGroupName || !last.ledgerId) {
        this.utilityService.showWarn(
          this.t('errorMessages.subGroupAddValidation', 'Please fill all fields in the current row before adding a new one.')
        );
        return;
      }
    }
    const newRow = {
      itemSubGroupName: '',
      ledgerId: null,
      ledgerName: '',
      selectedLedgerOption: null,
      editing: true
    };
    this.selectedItemGroupSubGroups = [...this.selectedItemGroupSubGroups, newRow];
    this.editingSubGroup = newRow;
    if (this.dataTable) {
      setTimeout(() => {
        const totalRecords = this.selectedItemGroupSubGroups.length;
        const rows = this.dataTable.rows || 10;
        const lastPage = Math.max(Math.ceil(totalRecords / rows) - 1, 0);
        const event: TablePageEvent = { first: lastPage * rows, rows };
        this.dataTable.reset();
        setTimeout(() => {
          this.dataTable.onPageChange(event);
        }, 50);
      }, 100);
    }
  }

  editSubGroupRow(sub: any): void {
    if (!sub.id) {
      sub.editing = true;
      this.editingSubGroup = sub;
      return;
    }
    const payload = {
      include: {
        ledger: { select: { id: true, accountLedgerName: true } }
      }
    };

    this.itemGroupService.detailItemSubGroup(sub.id, payload).subscribe((res: any) => {
      const data = res?.data?.data || {};
      sub.itemSubGroupName = data?.itemSubGroupName;
      sub.ledgerId = data?.ledgerId || null;
      sub.ledgerName = data?.ledger?.accountLedgerName || '';
      sub.selectedLedgerOption = data?.ledger
        ? { ...data.ledger, id: data.ledgerId }
        : null;

      sub.editing = true;
      this.editingSubGroup = sub;
    });
  }

  saveSubGroupEdit(sub: any): void {
    if (!sub.itemSubGroupName || sub.itemSubGroupName.trim() === '') {
      this.utilityService.showWarn(
        this.t('errorMessages.subGroupNameRequired', 'Please enter a name for the item sub group.')
      );
      return;
    }
    if (!sub.ledgerId) {
      this.utilityService.showWarn(
        this.t('errorMessages.subGroupLedgerRequired', 'Please select a ledger account.')
      );
      return;
    }
    const nameToCheck = sub.itemSubGroupName.trim().toLowerCase();
    const isDuplicate = this.selectedItemGroupSubGroups.some(
      (s: any) => s !== sub && s.itemSubGroupName && s.itemSubGroupName.trim().toLowerCase() === nameToCheck
    );
    if (isDuplicate) {
      this.utilityService.showWarn(
        this.t('errorMessages.subGroupDuplicate', 'Duplicate sub group name is not allowed.')
      );
      return;
    }
    const payload = {
      itemSubGroupName: sub.itemSubGroupName,
      itemGroupId: this.model.itemGroupId,
      itemGroupDepartment: this.itemGroupDepartment,
      itemGroupDesc: this.itemGroupDesc,
      ledgerId: sub.ledgerId
    };
    if (!sub.id) {
      this.itemGroupService.addItemSubGroup(payload).subscribe((response: any) => {
        if (response?.data?.id) {
          sub.id = response.data.id;
        }
        sub.editing = false;
        this.editingSubGroup = null;
      });
    } else {
      this.itemGroupService.updateItemSubGroup(sub.id, payload).subscribe((response: any) => {
        sub.editing = false;
        this.editingSubGroup = null;
      });
    }
  }

  cancelSubGroupEdit(sub: any): void {
    if (!sub.id) {
      this.selectedItemGroupSubGroups = this.selectedItemGroupSubGroups.filter(s => s !== sub);
    } else {
      sub.editing = false;
    }
    this.editingSubGroup = null;
  }

  confirmDeleteSubGroupRow(sub: any): void {
    this.deleteTarget = sub;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteSubGroupRow(this.deleteTarget);
      this.showDeleteDialog = false;
      this.deleteTarget = null;
    }
  }

  handleDeleteCancelled(): void {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
  }

  deleteSubGroupRow(sub: any): void {
    if (sub.id) {
      this.itemGroupService.deleteItemSubGroup([sub.id]).subscribe(() => {
        this.selectedItemGroupSubGroups = this.selectedItemGroupSubGroups.filter(s => s !== sub);
        this.utilityService.showSuccess(
          this.t('successMessages.subGroupDeleted', 'Item sub group deleted successfully')
        );
      });
    } else {
      this.selectedItemGroupSubGroups = this.selectedItemGroupSubGroups.filter(s => s !== sub);
    }
  }

  onLedgerValueChange(sub: any, ledgerId: any): void {
    sub.ledgerId = ledgerId;
  }

  onLedgerSelect(sub: any, option: any): void {
    sub.selectedLedgerOption = option;
    sub.ledgerName = option?.accountLedgerName || '';
  }
}
