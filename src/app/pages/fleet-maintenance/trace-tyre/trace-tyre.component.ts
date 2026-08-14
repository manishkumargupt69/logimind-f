import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { TYRE_MASTER_ENDPOINTS } from '@/apiEndPoint';
import { FleetMaintenanceService } from '../fleet-maintenance.service';

@Component({
  selector: 'app-trace-tyre',
  standalone: true,
  imports: [CommonModule, FormsModule, LazyDropdownComponent],
  templateUrl: './trace-tyre.component.html',
  styleUrl: './trace-tyre.component.scss'
})
export class TraceTyreComponent {
  private readonly fleetService = inject(FleetMaintenanceService);
  private readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly tyreEndpoint = TYRE_MASTER_ENDPOINTS.GET_ALL;
  readonly tyrePayload = {
    sortBy: 'tyreNumber',
    sortOrder: 'asc',
    select: { id: true, tyreNumber: true }
  };

  selectedTyreId: string | null = null;
  selectedTyreDetail: any = null;
  isLoading = false;

  onTyreSelect(tyreId: string | null): void {
    this.selectedTyreId = tyreId;
    this.selectedTyreDetail = null;

    if (!tyreId) {
      return;
    }

    this.loadTyreDetail(tyreId);
  }

  private loadTyreDetail(tyreId: string): void {
    this.isLoading = true;

    const refInclude = {
      location: { select: { nameCode: true } },
      store: { select: { storeName: true } },
      vendor: { select: { nameCode: true } }
    };

    const payload = {
      include: {
        tyreType: { select: { codeValue: true } },
        stockStatus: { select: { nameCode: true } },
        inventoryStatus: { select: { nameCode: true } },
        vendor: { select: { nameCode: true } },
        currentLocation: { select: { nameCode: true } },
        currentStore: { select: { storeName: true } },
        wheelPosition: { select: { codeValue: true } },
        scrap: { include: refInclude },
        remoulds: { include: refInclude },
        claims: { include: refInclude },
        stockTransfers: {
          include: {
            fromLocation: { select: { nameCode: true } },
            toLocation: { select: { nameCode: true } },
            fromStore: { select: { storeName: true } },
            toStore: { select: { storeName: true } }
          }
        },
        histories: {
          include: {
            movementType: { select: { codeValue: true } },
            vehicle: { select: { vehicleNumber: true } },
            issueLocation: { select: { nameCode: true } },
            receiptLocation: { select: { nameCode: true } },
            tyrePosition: { select: { codeValue: true } },
            stockStatus: { select: { nameCode: true } },
            inventoryStatus: { select: { nameCode: true } }
          }
        }
      }
    };

    this.fleetService.detailTyre(tyreId, payload).subscribe({
      next: (response: any) => {
        let tyre = response?.data?.data || response?.data || response;
        if (Array.isArray(tyre)) tyre = tyre[0] || null;
        this.selectedTyreDetail = tyre;
        this.isLoading = false;
      },
      error: () => {
        this.selectedTyreDetail = null;
        this.isLoading = false;
      }
    });
  }

  formatBool(value: boolean | null | undefined): string {
    return value ? this.t('common.yes', 'Yes') : this.t('common.no', 'No');
  }

  formatDate(value: string | null | undefined): string {
    if (!value) {
      return this.t('common.na', 'N/A');
    }

    const normalized = value.includes(' ') ? value.replace(' ', 'T') : value;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatValue(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return this.t('common.na', 'N/A');
    }
    return String(value);
  }

  formatReference(value: any): string {
    if (!value) {
      return this.t('common.na', 'N/A');
    }

    return String(
      value.nameCode ??
      value.codeValue ??
      value.vehicleNumber ??
      value.vendorName ??
      value.name ??
      value.storeName ??
      value.id ??
      this.t('common.na', 'N/A')
    );
  }
}