import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';

@Component({
  selector: 'app-step3-orm',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, primeNgModules],
  templateUrl: './step3-orm.component.html'
})
export class Step3OrmComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() ormList: any[] = [];
  @Input() ormLoading = false;
  @Input() ormVerifyingIds = new Set<string>();
  @Input() isReadOnly = false;

  @Output() verifyOrm = new EventEmitter<any>();
}
