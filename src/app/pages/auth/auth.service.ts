import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private tokenKey = 'authToken';

  saveToken(token: string) {
    if (!token) {
      console.error('Attempted to save an empty token');
      return;
    }
    localStorage.setItem(this.tokenKey, token);
  }

  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  removeToken() {
    console.log('Removing token from localStorage');
     localStorage.removeItem(this.tokenKey);
    sessionStorage.clear();
  }

  constructor() {}
}


