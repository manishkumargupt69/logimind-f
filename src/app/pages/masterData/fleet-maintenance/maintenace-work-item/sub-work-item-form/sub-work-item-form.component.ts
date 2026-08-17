import { TranslationService } from '@/core/i18n/translation.service';
import { Component, inject, OnInit, AfterViewInit, ViewChild, TemplateRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TooltipModule } from 'primeng/tooltip';
import { UtilityService } from '@/layout/service/utility.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { WorkItemSkillMappingService } from '../work-item-skill-mapping-form/work-item-skill-mapping.service';
import { ApiClientService } from '@/core/api/api-client.service';
import { NavigationDataService } from '@/shared/services/navigation-data.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-sub-work-item-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DialogModule,
    ButtonModule,
    InputTextModule,
    MultiSelectModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent
  ],
  templateUrl: './sub-work-item-form.component.html'
})
export class SubWorkItemFormComponent implements OnInit, AfterViewInit {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private mappingService = inject(WorkItemSkillMappingService);
  private apiClient = inject(ApiClientService);
  private navigationDataService = inject(NavigationDataService);
  private cdr = inject(ChangeDetectorRef);

  /** The parent work-item-skill-mapping record passed from the list */
  parentRow: any = null;

  /** Display label for the read-only work group */
  workGroupLabel = '';

  /** All maintenance work items for this parent */
  workItems: any[] = [];

  /** Currently editing row reference */
  editingRow: any = null;

  viewOnly = false;
  showDeleteDialog = false;
  deleteTarget: any = null;

  @ViewChild('lineNoCol', { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('workSubGroupCol', { static: false }) workSubGroupCol!: TemplateRef<any>;
  @ViewChild('workItemCol', { static: false }) workItemCol!: TemplateRef<any>;
  @ViewChild('workItemDescriptionCol', { static: false }) workItemDescriptionCol!: TemplateRef<any>;
  @ViewChild('skillsCol', { static: false }) skillsCol!: TemplateRef<any>;
  @ViewChild('actionCol', { static: false }) actionCol!: TemplateRef<any>;

  cellTemplatesMap: { [key: string]: TemplateRef<any> } = {};

  tableColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3.5rem', align: 'center' },
    {
      key: 'workSubGroupId',
      header: this.t('label.workSubGroup', 'Work Sub Group'),
      minWidth: '15rem',
      getValue: (row: any) => row._workSubGroupLabel || row._selectedWorkSubGroupOption?.codeValue || ''
    },
    {
      key: 'workItemId',
      header: this.t('label.workItem', 'Work Item'),
      minWidth: '15rem',
      getValue: (row: any) => row._workItemLabel || row._selectedWorkItemOption?.nameCode || ''
    },
    {
      key: 'workItemDescription',
      header: this.t('label.workItemDescription', 'Description'),
      minWidth: '15rem',
      getValue: (row: any) => row.workItemDescription || ''
    },
    {
      key: 'skills',
      header: this.t('label.skills', 'Skills'),
      minWidth: '15rem',
      getValue: (row: any) => this.getSkillsLabel(row)
    }
  ];

  workSubGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      codeValue: item.itemWorkSubGroup?.codeValue || ''
    }));
  };

  workItemTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({ ...item }));
  };

  workGroupTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    return data.map((item: any) => ({
      ...item,
      displayLabel: item.itemWorkGroup?.codeValue || item.description || ''
    }));
  };

  ngOnInit(): void {
    const nav = window.history.state;
    if (nav?.viewOnly) {
      this.viewOnly = true;
    }

    const row = this.navigationDataService.getData() || nav?.row || null;
    if (row) {
      this.parentRow = row;
      this.workGroupLabel = row.workGroup?.itemWorkGroup?.codeValue
        || row.workGroup?.description
        || '';
      this.loadWorkItems();
    }
  }

  ngAfterViewInit(): void {
    this.cellTemplatesMap = {
      lineNo: this.lineNoCol,
      workSubGroupId: this.workSubGroupCol,
      workItemId: this.workItemCol,
      workItemDescription: this.workItemDescriptionCol,
      skills: this.skillsCol
    };
    this.cdr.markForCheck();
  }

  loadWorkItems() {
    if (!this.parentRow?.id) return;

    this.mappingService.getDetails(this.parentRow.id).subscribe((res: any) => {
      const data = res?.data?.data || res?.data || res;
      if (!data) return;

      // Ensure workGroupId is present for sub-group filtering
      if (data.workGroup?.id) {
        this.parentRow.workGroupId = data.workGroup.id;
      }

      this.workGroupLabel = data.workGroup?.itemWorkGroup?.codeValue
        || data.workGroup?.description
        || this.workGroupLabel;

      this.workItems = (data.maintenanceWorkItems || []).map((item: any) => ({
        id: item.id,
        workSubGroupId: item.workSubGroup?.id || item.workSubGroupId,
        workItemId: item.workItem?.id || item.workItemId,
        workItemDescription: item.workItemDescription || '',
        skills: (item.skills || []).map((s: any) => s.skill?.id || s.skillId || s.id).filter(Boolean),
        editing: false,
        // Display labels
        _workSubGroupLabel: item.workSubGroup?.itemWorkSubGroup?.codeValue || '',
        _workItemLabel: item.workItem?.nameCode || item.workItem?.itemName || '',
        _skillsOptions: (item.skills || []).map((s: any) => ({
          id: s.skill?.id || s.skillId || s.id,
          codeValue: s.skill?.codeValue || s.codeValue || ''
        })).filter((x: any) => x.id),
        _selectedWorkSubGroupOption: item.workSubGroup
          ? { id: item.workSubGroup.id, codeValue: item.workSubGroup.itemWorkSubGroup?.codeValue || '' }
          : null,
        _selectedWorkItemOption: item.workItem
          ? { id: item.workItem.id, nameCode: item.workItem.nameCode || item.workItem.itemName || '' }
          : null,
        _workItemPayload: this.buildWorkItemPayload(item.workSubGroup?.id || null)
      }));
      this.cdr.markForCheck();
    });
  }

  buildWorkSubGroupPayload() {
    return {
      sortOrder: 'asc',
      sortBy: 'itemWorkSubGroup.codeValue',
      page: 0,
      limit: 100,
      select: { id: true, itemWorkSubGroup: { select: { id: true, codeValue: true } } },
      filters: this.parentRow?.workGroupId ? { itemWorkGroupMasterId: this.parentRow.workGroupId } : {}
    };
  }

  buildWorkItemPayload(workSubGroupId: string | null) {
    return {
      page: 0, limit: 25, sortBy: 'createdAt', sortOrder: 'desc',
      select: { id: true, nameCode: true, itemId: true, workSubGroupId: true },
      filters: workSubGroupId ? { workSubGroupId } : {}
    };
  }

  addNewRow() {
    if (this.workItems.some(w => w.editing)) {
      this.utilityService.showWarn(
        this.t('errorMessages.fillCurrentRow', 'Please fill the current row before adding a new one.')
      );
      return;
    }

    const newRow: any = {
      id: null,
      workSubGroupId: null,
      workItemId: null,
      workItemDescription: '',
      skills: [],
      editing: true,
      _workSubGroupLabel: '',
      _workItemLabel: '',
      _skillsOptions: [],
      _selectedWorkSubGroupOption: null,
      _selectedWorkItemOption: null,
      _workItemPayload: this.buildWorkItemPayload(null)
    };

    this.workItems = [...this.workItems, newRow];
    this.editingRow = newRow;
    this.cdr.markForCheck();
  }

  editRow(row: any) {
    row.editing = true;
    this.editingRow = row;
    // Ensure payload is available and fetch skills options for multi-select
    if (row.workSubGroupId) {
      if (!row._workItemPayload || !row._workItemPayload.filters?.workSubGroupId) {
        row._workItemPayload = this.buildWorkItemPayload(row.workSubGroupId);
      }
      this.fetchSkillsForSubGroup(row.workSubGroupId, row);
    }
    this.workItems = [...this.workItems];
    this.cdr.markForCheck();
  }

  onWorkSubGroupSelect(row: any, option: any) {
    row._selectedWorkSubGroupOption = option;
    row._workSubGroupLabel = option?.codeValue || '';
    // Reset work item when sub group changes
    row.workItemId = null;
    row._selectedWorkItemOption = null;
    row._workItemLabel = '';
    row.skills = [];
    row._skillsOptions = [];
    row._workItemPayload = this.buildWorkItemPayload(option?.id || null);

    if (option?.id) {
      this.fetchSkillsForSubGroup(option.id, row);
    }
  }

  onWorkItemSelect(row: any, option: any) {
    row._selectedWorkItemOption = option;
    row._workItemLabel = option?.nameCode || '';
  }

  fetchSkillsForSubGroup(workSubGroupId: string, row: any) {
    const payload = {
      page: 0, limit: 25, sortBy: 'createdAt', sortOrder: 'desc',
      select: {
        id: true,
        details: {
          select: {
            id: true,
            skillSets: {
              select: {
                skillSet: { select: { id: true, codeType: true, codeValue: true } }
              }
            }
          }
        }
      },
      filters: { details: { some: { workSubGroup: { id: workSubGroupId } } } }
    };

    this.apiClient.post<any>('skillMaster/search-skillMaster', payload).subscribe((res: any) => {
      const data = res?.data?.data || res?.data || res || [];
      const allSkillSets: any[] = [];
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          if (Array.isArray(item.details)) {
            item.details.forEach((d: any) => {
              if (Array.isArray(d.skillSets)) {
                d.skillSets.forEach((s: any) => {
                  if (s.skillSet?.id) allSkillSets.push(s.skillSet);
                });
              }
            });
          }
        });
      }
      row._skillsOptions = Array.from(new Map(allSkillSets.map(x => [x.id, x])).values());
      this.cdr.markForCheck();
    });
  }

  /** Validates and saves the row via API (add or update) */
  saveRow(row: any) {
    if (!row.workSubGroupId) {
      this.utilityService.showWarn(this.t('errorMessages.workSubGroupRequired', 'Please select a Work Sub Group.'));
      return;
    }
    if (!row.workItemId) {
      this.utilityService.showWarn(this.t('errorMessages.workItemRequired', 'Please select a Work Item.'));
      return;
    }
    if (!row.workItemDescription || !row.workItemDescription.trim()) {
      this.utilityService.showWarn(this.t('errorMessages.workItemDescriptionRequired', 'Please enter Work Item Description.'));
      return;
    }

    const payload = {
      maintenanceWorkGroupId: this.parentRow.id,
      workSubGroupId: row.workSubGroupId,
      workItemId: row.workItemId,
      workItemDescription: row.workItemDescription.trim(),
      skills: (row.skills || []).map((skillId: string) => ({ skillId }))
    };

    if (row.id) {
      this.mappingService.updateWorkItem(row.id, payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res?.message || this.t('successMessages.updated', 'Work item updated successfully'));
          row.editing = false;
          this.editingRow = null;
          this.loadWorkItems();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.updateFailed', 'Failed to update work item.'));
        }
      });
    } else {
      this.mappingService.addWorkItem(payload).subscribe({
        next: (res: any) => {
          this.utilityService.showSuccess(res?.message || this.t('successMessages.created', 'Work item added successfully'));
          row.editing = false;
          this.editingRow = null;
          this.loadWorkItems();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.saveFailed', 'Failed to add work item.'));
        }
      });
    }
  }

  cancelRow(row: any) {
    if (!row.id) {
      // New unsaved row — discard it
      this.workItems = this.workItems.filter(w => w !== row);
    } else {
      row.editing = false;
      this.loadWorkItems();
    }
    this.editingRow = null;
    this.cdr.markForCheck();
  }

  cancel() {
    this.router.navigate(['/masterData/fleet-maintenance/work-item-skill-mapping']);
  }

  confirmDeleteRow(row: any) {
    this.deleteTarget = row;
    this.showDeleteDialog = true;
    this.cdr.markForCheck();
  }

  handleDeleteConfirmed() {
    if (this.deleteTarget) {
      const row = this.deleteTarget;
      if (row.id) {
        this.mappingService.deleteWorkItem(row.id).subscribe({
          next: (res: any) => {
            this.utilityService.showSuccess(res?.message || this.t('successMessages.deleted', 'Work item deleted successfully'));
            this.showDeleteDialog = false;
            this.deleteTarget = null;
            this.loadWorkItems();
          },
          error: (err: any) => {
            this.utilityService.showError(err?.error?.message || this.t('errorMessages.deleteFailed', 'Failed to delete work item.'));
            this.showDeleteDialog = false;
            this.deleteTarget = null;
            this.cdr.markForCheck();
          }
        });
      } else {
        this.workItems = this.workItems.filter(w => w !== row);
        this.showDeleteDialog = false;
        this.deleteTarget = null;
        this.cdr.markForCheck();
      }
    }
  }

  handleDeleteCancelled() {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
    this.cdr.markForCheck();
  }

  /** Helper to display skills as comma-separated labels — avoids arrow functions in templates */
  getSkillsLabel(row: any): string {
    const options: any[] = row._skillsOptions || [];
    const selected: any[] = row.skills || [];
    return options
      .filter((s: any) => selected.includes(s.id))
      .map((s: any) => s.codeValue)
      .join(', ');
  }
}
