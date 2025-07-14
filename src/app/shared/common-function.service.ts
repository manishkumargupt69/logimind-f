import { Injectable } from '@angular/core';
import CryptoJS from 'crypto-js';

@Injectable({
  providedIn: 'root'
})
export class CommonFunctionService {
  constructor() { }
  regexForEmail:string='[A-Za-z0-9._-]{1,}@[A-Za-z0-9.-]{2,}([.]{1}[A-Za-z0-9.-]{2,}|[.]{1}[A-Za-z0-9.-]{2,}[.]{1}[A-Za-z0-9.-]{2,})'

  onFocusEvent(inputFieldId: string) {
    let focusElement: HTMLElement | null = document.getElementById(inputFieldId);
    if (focusElement) {
      const randomString = Math.random().toString(36).slice(-6);
      if (focusElement.getAttribute('type') !== 'password') {
        focusElement.setAttribute('name', randomString);
        focusElement.setAttribute('autocomplete', randomString);
      }
    }
  }
  getSecretKey(key1:string , value: string): any {
    const key = CryptoJS.enc.Utf8.parse(key1.padEnd(32, '0'));
    const iv = CryptoJS.lib.WordArray.random(16);
    const encrypted = CryptoJS.AES.encrypt(value, key, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    const password = CryptoJS.enc.Base64.stringify(encrypted.ciphertext);
    const ivBase64 = CryptoJS.enc.Base64.stringify(iv);
    return {password ,ivBase64}
  }
}
