import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'uiLabel'
})
export class UiLabelPipe implements PipeTransform {

   transform(key: string): string {
    try {
      const loginInfo = localStorage.getItem('loginInfo');
      if (!loginInfo) return key;

      const parsed = JSON.parse(loginInfo);
      const uiLabels = parsed?.uiLabels;
      if (!uiLabels) return key;

      const keys = key.split('.');
      let result = uiLabels;
      
      for (const k of keys) {
        result = result?.[k];
      }
      
      return result || key;
    } catch (e) {
      return key;
    }
  }

}
