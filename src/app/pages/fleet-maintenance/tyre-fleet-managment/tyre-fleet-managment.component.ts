import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TranslationService } from '@/core/i18n/translation.service';

@Component({
  selector: 'app-tyre-fleet-managment',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './tyre-fleet-managment.component.html',
  styleUrl: './tyre-fleet-managment.component.scss',
})
export class TyreFleetManagmentComponent {
  private router = inject(Router);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  navigateToAddOrderBill(): void {
    this.router.navigate(['/fleet-maintenance/tyre-fleet-managment/order-bill-form'], {
      info: {
        initialValue: {},
        returnUrl: this.router.url,
      },
    } as any);
  }
}
