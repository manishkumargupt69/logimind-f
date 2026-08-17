import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  inject,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { TranslationService } from '@/core/i18n/translation.service';
import { TripService } from '../trip.service';
import { UtilityService } from '../../../../../layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { VENDOR_PORTAL_ENDPOINTS } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-trip-view-dialog',
  standalone: true,
  imports: [CommonModule, DialogModule, ButtonModule, TabsModule, TableModule],
  templateUrl: './trip-view-dialog.component.html',
  styleUrl: './trip-view-dialog.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class TripViewDialogComponent implements OnChanges {
  @Input() tripId = '';
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  private tripService = inject(TripService);
  private utilityService = inject(UtilityService);
  private commonFunctionService = inject(CommonFunctionService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  tripData: any = null;
  loading = false;

  bidData: any = null;
  bidLoading = false;
  bidError: string | null = null;

  // ─── Unit Conversion Helpers ───────────────────────────────────────────────
  convertWeightToTon(val: any, uom?: string): string {
    if (val === null || val === undefined || val === '') return '0 Ton';
    const num = Number(val);
    if (isNaN(num)) return '0 Ton';

    const normalizedUom = String(uom || 'KG').trim().toUpperCase();
    let tonVal = num;

    if (normalizedUom === 'KG' || normalizedUom === 'KGS') {
      tonVal = num / 1000;
    } else if (normalizedUom === 'G' || normalizedUom === 'GRAM' || normalizedUom === 'GRAMS') {
      tonVal = num / 1000000;
    } else if (normalizedUom === 'LBS' || normalizedUom === 'LB') {
      tonVal = num * 0.000453592;
    } else if (normalizedUom === 'TON' || normalizedUom === 'TONS' || normalizedUom === 'MT') {
      tonVal = num;
    } else {
      tonVal = num / 1000;
    }

    const formatted = parseFloat(tonVal.toFixed(3));
    return `${formatted} Ton`;
  }

  convertVolumeToCft(val: any, uom?: string): string {
    if (val === null || val === undefined || val === '') return '0 CFT';
    const num = Number(val);
    if (isNaN(num)) return '0 CFT';

    const normalizedUom = String(uom || 'CM3').trim().toUpperCase();
    let cftVal = num;

    if (normalizedUom === 'CM3' || normalizedUom === 'CC' || normalizedUom === 'CM^3') {
      cftVal = num / 28316.846592;
    } else if (normalizedUom === 'CBM' || normalizedUom === 'M3' || normalizedUom === 'M^3') {
      cftVal = num * 35.3147;
    } else if (normalizedUom === 'IN3' || normalizedUom === 'IN^3') {
      cftVal = num / 1728;
    } else if (normalizedUom === 'CFT' || normalizedUom === 'CUFT' || normalizedUom === 'FT3') {
      cftVal = num;
    } else {
      cftVal = num / 28316.846592;
    }

    const formatted = parseFloat(cftVal.toFixed(3));
    return `${formatted} CFT`;
  }

  convertDistanceToKm(val: any, uom?: string): string {
    if (val === null || val === undefined || val === '') return '0 Km';
    const num = Number(val);
    if (isNaN(num)) return '0 Km';

    const normalizedUom = String(uom || 'KM').trim().toUpperCase();
    let kmVal = num;

    if (normalizedUom === 'M' || normalizedUom === 'METER' || normalizedUom === 'METERS') {
      kmVal = num / 1000;
    } else if (normalizedUom === 'MILE' || normalizedUom === 'MILES') {
      kmVal = num * 1.60934;
    } else if (normalizedUom === 'KM' || normalizedUom === 'KMS') {
      kmVal = num;
    } else {
      kmVal = num;
    }

    const formatted = parseFloat(kmVal.toFixed(2));
    return `${formatted} Km`;
  }

  // Info detail popup
  showInfoDetailPopup = false;
  infoDetailType: 'handler' | 'equipment' = 'handler';
  infoDetailItems: any[] = [];
  infoDetailVendorName = '';

  private static readonly DETAIL_PAYLOAD = {
    include: {
      ownershipType: { select: { id: true, codeValue: true } },
      vehicleType: { select: { id: true, vehicleType: true } },
      vehicle: { select: { id: true, vehicleNumber: true } },
      driver: { select: { id: true, nameCode: true } },
      bookingJobs: true,
      routeSegment: true,
    },
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue === true && this.tripId) {
      this.loadTripDetails();
    }
    if (changes['visible']?.currentValue === false) {
      this.resetState();
    }
  }

  private resetState(): void {
    this.tripData = null;
    this.loading = false;
    this.bidData = null;
    this.bidLoading = false;
    this.bidError = null;
    this.showInfoDetailPopup = false;
    this.infoDetailItems = [];
  }

  private loadTripDetails(): void {
    this.loading = true;
    this.tripData = null;
    this.bidData = null;
    this.bidError = null;
    this.tripService
      .detailTrip(this.tripId, TripViewDialogComponent.DETAIL_PAYLOAD)
      .subscribe({
        next: (res: any) => {
          this.loading = false;
          this.tripData = res?.data?.data || res?.data || null;
          if (this.tripData) {
            this.loadBidSummary(this.tripId);
          }
        },
        error: () => {
          this.loading = false;
          this.utilityService.showError(
            this.t('errorMessages.loadTripDetailsFailed', 'Failed to load trip details.')
          );
        },
      });
  }

  private loadBidSummary(tripId: string): void {
    if (!tripId) return;
    this.bidLoading = true;
    this.bidError = null;
    const endpoint = `${environment.baseUrls.api}${VENDOR_PORTAL_ENDPOINTS.GET_BID_SUMMARY}/${tripId}`;
    this.commonFunctionService.putApi(endpoint, {}).subscribe({
      next: (res: any) => {
        this.bidLoading = false;
        this.bidData = res?.data || null;
      },
      error: () => {
        // Silently fall through to fallback — don't block view
        this.bidLoading = false;
        this.bidData = null;
      },
    });
  }

  get defaultBidTab(): string {
    if (!this.bidData) return '0';
    if (this.bidData.vehicle) return '0';
    if (this.bidData.handler) return '1';
    if (this.bidData.equipment) return '2';
    return '0';
  }

  get bookingJobs(): any[] {
    return this.tripData?.bookingJobs || [];
  }

  get routeSegments(): any[] {
    const segments = this.tripData?.routeSegment || [];
    return [...segments].sort(
      (a: any, b: any) => (a.sequence ?? 0) - (b.sequence ?? 0)
    );
  }

  formatCns(cns: any): string {
    if (!cns) return '—';
    if (Array.isArray(cns)) return cns.join(', ') || '—';
    return String(cns);
  }

  // ── Bid helpers ─────────────────────────────────────────────────────────────

  getViewRespondedCount(vendors: any[]): number {
    return (vendors || []).filter(
      (v) => v.interested === true && v.response !== null
    ).length;
  }

  getViewDeclinedCount(vendors: any[]): number {
    return (vendors || []).filter(
      (v) => !v.interested || v.response === null
    ).length;
  }

  getViewRespondingVendors(details: any[]): any[] {
    const vendorMap = new Map<string, any>();
    (details || []).forEach((detail) => {
      (detail.suppliers || []).forEach((v: any) => {
        if (v.interested === true && v.response !== null && !vendorMap.has(v.vendorId)) {
          vendorMap.set(v.vendorId, v);
        }
      });
    });
    return Array.from(vendorMap.values());
  }

  getViewVendorForDetail(detail: any, vendorId: string): any {
    return (detail.suppliers || []).find((v: any) => v.vendorId === vendorId) || null;
  }

  getRankClass(ranking: string): string {
    if (!ranking) return '';
    if (ranking === 'L1') return 'brd-rank--gold';
    if (ranking === 'L2') return 'brd-rank--silver';
    return 'brd-rank--bronze';
  }

  // ── Info detail popup ───────────────────────────────────────────────────────

  openInfoDetail(type: 'handler' | 'equipment', items: any[], vendorName: string): void {
    this.infoDetailType = type;
    this.infoDetailItems = items || [];
    this.infoDetailVendorName = vendorName;
    this.showInfoDetailPopup = true;
  }

  closeInfoDetail(): void {
    this.showInfoDetailPopup = false;
    this.infoDetailItems = [];
    this.infoDetailVendorName = '';
  }

  close(): void {
    this.visibleChange.emit(false);
    this.closed.emit();
    this.resetState();
  }
}

