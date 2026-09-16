import {
  Component, Input, Output, EventEmitter,
  ChangeDetectionStrategy, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';

export interface VehicleTool {
  id: string;
  toolName?: string;
  toolCode?: string;
  toolNumber?: string;
  serialNumber?: string;
  toolType?: string;
  toolCategory?: string;
  issuedQty?: number;
  issuedDate?: string;
  status?: string;
  remarks?: string;
  issuedBy?: string;
  vehicleId?: string;
  [key: string]: any;
}

@Component({
  selector: 'app-step6-tools-verification',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, primeNgModules],
  templateUrl: './step6-tools-verification.component.html'
})
export class Step6ToolsVerificationComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() toolsList: VehicleTool[] = [];
  @Input() toolsLoading = false;
  @Input() isReadOnly = false;

  @Output() resyncTools = new EventEmitter<void>();

  getStatusSeverity(status: string | undefined): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    const s = (status || '').toLowerCase();
    if (s === 'active' || s === 'issued') return 'success';
    if (s === 'returned') return 'info';
    if (s === 'lost' || s === 'damaged') return 'danger';
    return 'secondary';
  }
}
