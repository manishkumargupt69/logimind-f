import {
  Component, Input, ChangeDetectionStrategy, ChangeDetectorRef,
  OnInit, OnChanges, SimpleChanges, signal, TemplateRef, ViewChild, AfterViewInit, DestroyRef, inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-ext-js-step3-work-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, primeNgModules,
    LazyDropdownComponent, SortableFilterTableComponent
  ],
  templateUrl: './ext-js-step3-work-list.component.html',
})
export class ExtJsStep3WorkListComponent implements OnInit, OnChanges, AfterViewInit {
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private cdr = inject(ChangeDetectorRef);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  private knownWorkItemLabels = new Map<string, string>();

  @Input({ required: true }) formArray!: FormArray;
  @Input() isReadOnly = false;

  readonly tableData = signal<any[]>([]);
  readonly editingRowKeys = signal<Set<string>>(new Set());

  @ViewChild('lineNoCol',     { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('workGroupCol',  { static: false }) workGroupCol!: TemplateRef<any>;
  @ViewChild('workItemCol',   { static: false }) workItemCol!: TemplateRef<any>;
  @ViewChild('remarksCol',    { static: false }) remarksCol!: TemplateRef<any>;

  cellTemplates: Record<string, TemplateRef<any>> = {};

  workGroupEndpoint = 'itemWorkSubGroup/search-itemWorkSubGroup';
  workItemEndpoint  = 'item/search-item';

  workGroupPayload = {
    page: 1, limit: 25,
    select: {
      id: true, itemWorkGroupMasterId: true,
      itemWorkSubGroup: { select: { id: true, codeType: true, codeValue: true } }
    },
    filters: { itemWorkGroupMaster: { itemWorkGroup: { codeValue: 'Fleet Maintenance' } } }
  };

  readonly columns: SortableFilterColumn[] = [
    { key: 'lineNo',       header: '#',                                             sortable: false, filterable: false, minWidth: '3rem', align: 'center' },
    { key: 'workGroupName',header: this.t('label.workGroup', 'Work Group'),         minWidth: '14rem' },
    { key: 'workItemName', header: this.t('label.workItem', 'Work Item') + ' *',   minWidth: '14rem' },
    { key: 'remarks',      header: this.t('label.remarks', 'Remarks'),              minWidth: '14rem' },
  ];

  workGroupResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({
      label: item.itemWorkSubGroup?.codeValue || 'Unknown Group', value: item.id
    }));

  workItemResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => {
      const label = item.nameCode || item.itemName || 'Unknown Item';
      if (item.id && label) this.knownWorkItemLabels.set(String(item.id), label);
      return { label, value: item.id };
    });

  getRowWorkItemPayload(workGroupId: string | null): any {
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemName: true, itemCode: true },
      filters: {
        ...(workGroupId ? { workSubGroupId: { equals: workGroupId } } : {}),
        goodsService: { codeValue: 'Services' }
      }
    };
  }

  isRowEditing(idx: number, _row: FormGroup): boolean {
    return this.editingRowKeys().has(String(idx));
  }

  onRowWorkGroupChange(event: any, row: FormGroup): void {
    const label = event?.label || '';
    row.get('workGroupName')?.setValue(label, { emitEvent: false });
    row.get('workItemId')?.setValue(null, { emitEvent: false });
    row.get('workItemName')?.setValue('', { emitEvent: false });
    this.cdr.markForCheck();
  }

  onRowWorkItemChange(event: any, row: FormGroup): void {
    const label = event?.label || '';
    if (event?.value && label) this.knownWorkItemLabels.set(String(event.value), label);
    row.get('workItemName')?.setValue(label, { emitEvent: false });
    this.cdr.markForCheck();
  }

  startEditRow(idx: number): void {
    const keys = new Set(this.editingRowKeys());
    keys.add(String(idx));
    this.editingRowKeys.set(keys);
    this.cdr.markForCheck();
  }

  saveRow(idx: number): void {
    const ctrl = this.formArray.at(idx) as FormGroup;
    ctrl.markAllAsTouched();
    if (ctrl.invalid) return;
    const keys = new Set(this.editingRowKeys());
    keys.delete(String(idx));
    this.editingRowKeys.set(keys);
    this.cdr.markForCheck();
  }

  deleteRow(idx: number): void {
    this.formArray.removeAt(idx);
    this._refreshTableData();
  }

  addWorkItem(): void {
    const row = this.fb.group({
      workGroupId:   [null],
      workGroupName: [''],
      workItemId:    [null, Validators.required],
      workItemName:  [''],
      remarks:       [''],
    });
    this.formArray.push(row);
    const newIdx = this.formArray.length - 1;
    this._refreshTableData();
    this.startEditRow(newIdx);
    this.cdr.markForCheck();
  }

  ngOnInit(): void {
    this._refreshTableData();
    this.formArray.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this._refreshTableData();
        this.cdr.markForCheck();
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formArray'] && !changes['formArray'].firstChange) {
      this._refreshTableData();
    }
  }

  ngAfterViewInit(): void {
    this.cellTemplates = {
      lineNo:        this.lineNoCol,
      workGroupName: this.workGroupCol,
      workItemName:  this.workItemCol,
      remarks:       this.remarksCol,
    };
    this.cdr.markForCheck();
  }

  private _refreshTableData(): void {
    this.tableData.set([...this.formArray.controls]);
  }

  getWorkGroupName(id: string, fallback: string): string {
    return fallback || id || '—';
  }

  getWorkItemName(id: string, fallback: string): string {
    if (fallback) return fallback;
    return this.knownWorkItemLabels.get(String(id)) || id || '—';
  }
}
