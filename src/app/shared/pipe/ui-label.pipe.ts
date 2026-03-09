import { Injectable, Pipe, PipeTransform } from '@angular/core';

@Injectable({
  providedIn: 'root'
})

@Pipe({
  name: 'uiLabel',
  standalone: true,
  pure: false
})
export class UiLabelPipe implements PipeTransform {
  transform(key: string, defaultLabel?: string): string {
    try {
      // First check currentUiLabels (language-specific)
      const currentLabels = localStorage.getItem('currentUiLabels');
      
      if (currentLabels) {
        const uiLabels = JSON.parse(currentLabels);
        const keys = key.split('.');
        let result = uiLabels;
        
        for (const k of keys) {
          result = result?.[k];
        }
        
        if (result) return result;
      }

      // Fallback to loginInfo uiLabels
      const loginInfo = localStorage.getItem('loginInfo');
      if (loginInfo) {
        const parsed = JSON.parse(loginInfo);
        const uiLabels = parsed?.uiLabels;
        
        if (uiLabels) {
          const keys = key.split('.');
          let result = uiLabels;
          
          for (const k of keys) {
            result = result?.[k];
          }
          
          if (result) return result;
        }
      }

      // ✅ Use provided defaultLabel if given, otherwise auto-format the key
      if (defaultLabel) return defaultLabel;

      const fallback = key.split('.').pop()!;
      return fallback.charAt(0).toUpperCase() + fallback.slice(1);
      
    } catch (e) {
      console.error('UI Label pipe error:', e);
      return defaultLabel ?? key;
    }
  }
}