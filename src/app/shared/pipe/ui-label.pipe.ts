import { Injectable, Pipe, PipeTransform } from '@angular/core';
import { UiLabelStoreService } from '../services/ui-label-store.service';

@Injectable({
  providedIn: 'root'
})
@Pipe({
  name: 'uiLabel',
  standalone: true,
  pure: false
})
export class UiLabelPipe implements PipeTransform {
  constructor(private readonly uiLabelStore: UiLabelStoreService) {}

  transform(key: string, defaultLabel?: string): string {
    try {
      return this.uiLabelStore.translate(key, defaultLabel);
    } catch (e) {
      console.error('UI Label pipe error:', e);
      return defaultLabel ?? key;
    }
  }
}
