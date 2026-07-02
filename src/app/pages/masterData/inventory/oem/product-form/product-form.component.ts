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
import { OemService } from '../oem.service';
import { OEM_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-product-form',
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
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ProductFormComponent implements OnInit {
  @ViewChild('dataTable') dataTable!: Table;

  private oemService = inject(OemService);
  private utilityService = inject(UtilityService);
  private router = inject(Router);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  model: any = { oemId: null };
  selectedOemProducts: any[] = [];
  selectedOemOption: any = null;

  isEditMode = false;
  showDeleteDialog = false;
  deleteTarget: any = null;
  editingProduct: any = null;

  oemEndpoint = environment.baseUrls.api + OEM_ENDPOINTS.GET_ALL;
  productEndpoint = environment.baseUrls.api + QUICK_CODE_ENDPOINTS.GET_ALL;

  get oemPayload(): any {
    return {
      sortBy: 'name',
      sortOrder: 'asc',
      select: {
        id: true,
        name: true
      }
    };
  }

  get productPayload(): any {
    return {
      filters: { codeType: 'OEMProduct' },
      sortBy: 'codeValue',
      sortOrder: 'asc'
    };
  }

  ngOnInit(): void {
    const nav = window.history.state;
    if (nav?.row) {
      const row = nav.row;
      this.model.oemId = row.oemId || row.id;
      this.isEditMode = true;
      this.selectedOemOption = {
        id: this.model.oemId,
        name: row.oem?.name || row.name || ''
      };
      this.loadProducts();
    }
  }

  onOemValueChange(oemId: any): void {
    this.model.oemId = oemId;
    this.selectedOemProducts = [];
    this.loadProducts();
  }

  onOemSelect(option: any): void {
    this.selectedOemOption = option;
  }

  loadProducts(): void {
    if (!this.model.oemId) {
      return;
    }
    const payload = {
      filters: { oemId: this.model.oemId },
      sortBy: 'createdAt',
      sortOrder: 'asc',
      include: { product: { select: { codeValue: true, id: true } } }
    };
    this.oemService.getOemProduct(payload).subscribe((response: any) => {
      const products = response?.data?.data || [];
      this.selectedOemProducts = products.map((p: any) => ({
        id: p.id,
        productId: p.productId || null,
        productName: p.product?.codeValue || '',
        selectedProductOption: p.product ? { ...p.product, id: p.productId } : null,
        description: p.description || '',
        editing: false
      }));
    });
  }

  addNewProductRow(): void {
    if (this.selectedOemProducts.length > 0) {
      const last = this.selectedOemProducts[this.selectedOemProducts.length - 1];
      if (!last.productId) {
        this.utilityService.showWarn(
          this.t('errorMessages.productAddValidation', 'Please fill all fields in the current row before adding a new one.')
        );
        return;
      }
    }
    const newRow = {
      productId: null,
      productName: '',
      selectedProductOption: null,
      description: '',
      editing: true
    };
    this.selectedOemProducts = [...this.selectedOemProducts, newRow];
    this.editingProduct = newRow;
    if (this.dataTable) {
      setTimeout(() => {
        const totalRecords = this.selectedOemProducts.length;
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

  editProductRow(prod: any): void {
    if (!prod.id) {
      prod.editing = true;
      this.editingProduct = prod;
      return;
    }
    const payload = {
      include: {
        product: { select: { id: true, codeValue: true } }
      }
    };

    this.oemService.detailOemProduct(prod.id, payload).subscribe((res: any) => {
      const data = res?.data?.data || {};
      prod.productId = data?.productId || null;
      prod.productName = data?.product?.codeValue || '';
      prod.selectedProductOption = data?.product
        ? { ...data.product, id: data.productId }
        : null;
      prod.description = data?.description || '';

      prod.editing = true;
      this.editingProduct = prod;
    });
  }

  saveProductEdit(prod: any): void {
    if (!prod.productId) {
      this.utilityService.showWarn(
        this.t('errorMessages.productRequired', 'Please select a product.')
      );
      return;
    }
    const isDuplicate = this.selectedOemProducts.some(
      (p: any) => p !== prod && p.productId === prod.productId
    );
    if (isDuplicate) {
      this.utilityService.showWarn(
        this.t('errorMessages.productDuplicate', 'Duplicate product is not allowed.')
      );
      return;
    }
    const payload = {
      oemId: this.model.oemId,
      productId: prod.productId,
      description: prod.description || ''
    };
    if (!prod.id) {
      this.oemService.addOemProduct(payload).subscribe((response: any) => {
        if (response?.data?.id) {
          prod.id = response.data.id;
        }
        prod.editing = false;
        this.editingProduct = null;
        this.loadProducts();
      });
    } else {
      this.oemService.updateOemProduct(prod.id, payload).subscribe((response: any) => {
        prod.editing = false;
        this.editingProduct = null;
        this.loadProducts();
      });
    }
  }

  cancelProductEdit(prod: any): void {
    if (!prod.id) {
      this.selectedOemProducts = this.selectedOemProducts.filter(p => p !== prod);
    } else {
      prod.editing = false;
    }
    this.editingProduct = null;
  }

  confirmDeleteProductRow(prod: any): void {
    this.deleteTarget = prod;
    this.showDeleteDialog = true;
  }

  handleDeleteConfirmed(): void {
    if (this.deleteTarget) {
      this.deleteProductRow(this.deleteTarget);
      this.showDeleteDialog = false;
      this.deleteTarget = null;
    }
  }

  handleDeleteCancelled(): void {
    this.showDeleteDialog = false;
    this.deleteTarget = null;
  }

  deleteProductRow(prod: any): void {
    if (prod.id) {
      this.oemService.deleteOemProduct([prod.id]).subscribe(() => {
        this.selectedOemProducts = this.selectedOemProducts.filter(p => p !== prod);
      });
    } else {
      this.selectedOemProducts = this.selectedOemProducts.filter(p => p !== prod);
    }
  }

  onProductValueChange(prod: any, productId: any): void {
    prod.productId = productId;
  }

  onProductSelect(prod: any, option: any): void {
    prod.selectedProductOption = option;
    prod.productName = option?.codeValue || '';
  }
}
