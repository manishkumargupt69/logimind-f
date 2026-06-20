import {
  Component, Input, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-step8-review',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, primeNgModules],
  templateUrl: './step8-review.component.html'
})
export class Step8ReviewComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() formGroup: FormGroup | null = null;
  @Input() isReadOnly = false;
  @Input() ormList: any[] = [];
  @Input() vehicleInfo: any = null;
  @Input() driverInfo: any = null;
}
