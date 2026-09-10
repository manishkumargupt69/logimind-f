import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';

@Component({
  selector: 'app-ext-js-step1-basic-info',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent],
  templateUrl: './ext-js-step1-basic-info.component.html',
})
export class ExtJsStep1BasicInfoComponent {
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input({ required: true }) formGroup!: FormGroup;
  @Input() vehicleInfo: any = null;
  @Input() driverInfo: any = null;
  @Input() isReadOnly = false;

  @Input() selectedTypeOption: any = null;
  @Input() selectedVehicleOption: any = null;
  @Input() selectedWorkshopOption: any = null;

  @Output() vehicleSelect = new EventEmitter<any>();
  @Output() typeSelect = new EventEmitter<any>();
  @Output() workshopSelect = new EventEmitter<any>();

  // ── Endpoints ─────────────────────────────────────────────────────────────
  jobSheetTypeEndpoint = 'quick/search-generalCode';
  vehicleEndpoint      = 'vehicle/search-vehicle';
  workshopEndpoint     = 'vendor/search-vendor';

  // ── Payloads ──────────────────────────────────────────────────────────────
  jobSheetTypePayload = {
    sortBy: 'codeValue', sortOrder: 'asc',
    select: { id: true, codeValue: true },
    filters: { codeType: 'JobSheetType' }
  };

  vehiclePayload = {
    page: 1, limit: 100,
    select: {
      id: true, vehicleNumber: true, totalTyres: true, ownershipType: true,
      vehicleStatus: { select: { codeValue: true } },
      vehicleType: { select: { vehicleType: true } },
      make: { select: { nameCode: true } },
      model: { select: { modelName: true } }
    },
    filters: { ownershipType: 'Own' }
  };

  workshopPayload = {
    page: 1, limit: 25,
    select: { id: true, nameCode: true }
  };

  // ── Response Transforms ───────────────────────────────────────────────────
  jobSheetTypeResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({ label: item.codeValue, value: item.id }));

  vehicleResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({
      ...item, label: item.vehicleNumber || 'Unknown Vehicle', value: item.id, vehicle: item
    }));

  workshopResponseTransform = (res: any) =>
    (res?.data?.data || []).map((item: any) => ({ label: item.nameCode || 'Unknown', value: item.id }));
}
