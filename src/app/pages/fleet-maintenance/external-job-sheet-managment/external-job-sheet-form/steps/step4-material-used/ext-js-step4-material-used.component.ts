import {
  Component, Input, ChangeDetectionStrategy, ChangeDetectorRef,
  OnInit, OnChanges, SimpleChanges, signal, TemplateRef, ViewChild, AfterViewInit, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { ITEM_SUB_GROUP_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-ext-js-step4-material-used',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, primeNgModules,
    LazyDropdownComponent, SortableFilterTableComponent
  ],
  templateUrl: './ext-js-step4-material-used.component.html',
})
export class ExtJsStep4MaterialUsedComponent implements OnInit, OnChanges, AfterViewInit {
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private cdr = inject(ChangeDetectorRef);
  private fb = inject(FormBuilder);

  @Input({ required: true }) formArray!: FormArray;
  @Input() isReadOnly = false;

  readonly tableData = signal<any[]>([]);

  // Add/Edit form panel
  showFormPanel = false;
  editingIndex: number | null = null;
  materialForm!: FormGroup;
  selectedItemSubGroupData: any = null;
  selectedItemData: any = null;

  @ViewChild('lineNoCol',        { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('itemSubGroupCol',  { static: false }) itemSubGroupCol!: TemplateRef<any>;
  @ViewChild('itemCol',          { static: false }) itemCol!: TemplateRef<any>;
  @ViewChild('uomCol',           { static: false }) uomCol!: TemplateRef<any>;
  @ViewChild('usedQtyCol',       { static: false }) usedQtyCol!: TemplateRef<any>;
  @ViewChild('amountCol',        { static: false }) amountCol!: TemplateRef<any>;

  cellTemplates: Record<string, TemplateRef<any>> = {};

  itemSubGroupEndpoint = ITEM_SUB_GROUP_ENDPOINTS.GET_ALL;
  itemEndpoint         = 'item/search-item';

  get itemSubGroupPayload(): any {
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemSubGroupName: true },
    };
  }

  get itemPayload(): any {
    const isgId = this.materialForm?.get('itemSubGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemName: true, itemCode: true, uom: true },
      filters: isgId ? { itemSubGroupId: { equals: isgId } } : {}
    };
  }

  itemSubGroupResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({
      label: item.nameCode || item.codeValue || 'Unknown Sub Group', value: item.id
    }));

  itemResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({
      label: item.nameCode || item.itemName || item.itemCode || 'Unknown Item',
      value: item.id, fullData: item
    }));

  readonly columns: SortableFilterColumn[] = [
    { key: 'lineNo',          header: '#',                                                      sortable: false, filterable: false, minWidth: '3rem', align: 'center' },
    { key: 'itemSubGroupName',header: this.t('label.itemSubGroup', 'Item Sub Group'),           minWidth: '14rem' },
    { key: 'itemName',        header: this.t('label.item', 'Item'),                             minWidth: '14rem' },
    { key: 'uom',             header: this.t('label.uom', 'UOM'),                               minWidth: '6rem',  align: 'center', sortable: false, filterable: false },
    { key: 'usedQty',         header: this.t('label.usedQty', 'Used Qty'),                      minWidth: '8rem',  align: 'center' },
    { key: 'amount',          header: this.t('label.amount', 'Amount'),                         minWidth: '8rem',  align: 'right' },
  ];

  onItemSubGroupChange(event: any): void {
    const label = event?.label || '';
    this.materialForm.get('itemSubGroupName')?.setValue(label, { emitEvent: false });
    this.materialForm.get('itemId')?.setValue(null);
    this.materialForm.get('itemName')?.setValue('');
    this.materialForm.get('uom')?.setValue('');
    this.selectedItemData = null;
  }

  onItemChange(event: any): void {
    const label = event?.label || '';
    const uom = event?.fullData?.uom || '';
    this.materialForm.get('itemName')?.setValue(label, { emitEvent: false });
    this.materialForm.get('uom')?.setValue(uom, { emitEvent: false });
  }

  openAddPanel(): void {
    this.editingIndex = null;
    this.materialForm = this._buildMaterialForm();
    this.selectedItemSubGroupData = null;
    this.selectedItemData = null;
    this.showFormPanel = true;
    this.cdr.markForCheck();
  }

  openEditPanel(idx: number): void {
    const ctrl = this.formArray.at(idx) as FormGroup;
    const val = ctrl.getRawValue();
    this.editingIndex = idx;
    this.materialForm = this._buildMaterialForm(val);
    this.selectedItemSubGroupData = val.itemSubGroupId ? { value: val.itemSubGroupId, label: val.itemSubGroupName } : null;
    this.selectedItemData = val.itemId ? { value: val.itemId, label: val.itemName } : null;
    this.showFormPanel = true;
    this.cdr.markForCheck();
  }

  cancelPanel(): void {
    this.showFormPanel = false;
    this.editingIndex = null;
    this.cdr.markForCheck();
  }

  savePanel(): void {
    this.materialForm.markAllAsTouched();
    if (this.materialForm.invalid) return;
    const val = this.materialForm.getRawValue();
    if (this.editingIndex !== null) {
      const ctrl = this.formArray.at(this.editingIndex) as FormGroup;
      ctrl.patchValue(val);
    } else {
      this.formArray.push(this._buildMaterialForm(val));
    }
    this._refreshTableData();
    this.showFormPanel = false;
    this.editingIndex = null;
    this.cdr.markForCheck();
  }

  deleteRow(idx: number): void {
    this.formArray.removeAt(idx);
    this._refreshTableData();
  }

  private _buildMaterialForm(val?: any): FormGroup {
    return this.fb.group({
      itemSubGroupId:   [val?.itemSubGroupId   ?? null, Validators.required],
      itemSubGroupName: [val?.itemSubGroupName  ?? ''],
      itemId:           [val?.itemId            ?? null, Validators.required],
      itemName:         [val?.itemName          ?? ''],
      uom:              [val?.uom               ?? ''],
      usedQty:          [val?.usedQty           ?? null, [Validators.required, Validators.min(0.01)]],
      amount:           [val?.amount            ?? null],
    });
  }

  ngOnInit(): void { this._refreshTableData(); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formArray'] && !changes['formArray'].firstChange) this._refreshTableData();
  }

  ngAfterViewInit(): void {
    this.cellTemplates = {
      lineNo:          this.lineNoCol,
      itemSubGroupName:this.itemSubGroupCol,
      itemName:        this.itemCol,
      uom:             this.uomCol,
      usedQty:         this.usedQtyCol,
      amount:          this.amountCol,
    };
    this.cdr.markForCheck();
  }

  private _refreshTableData(): void {
    this.tableData.set([...this.formArray.controls]);
  }
}
