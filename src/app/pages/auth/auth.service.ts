import { LOGIN_ENDPOINTS, LOGOUT_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from 'src/environment/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private tokenKey = 'loginInfo';
  private mobileNumber: string | null = null;

  setMobileNumber(mobile: string) {
    this.mobileNumber = mobile;
    sessionStorage.setItem('otpMobile', mobile);
  }

  getMobileNumber(): string | null {
    return this.mobileNumber || sessionStorage.getItem('otpMobile');
  }

  removeMobileNumber() {
    this.mobileNumber = null;
    sessionStorage.removeItem('otpMobile');
  }

  verifyOtp(data:any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['OTP_VERIFY']}`, data);
  }

  sendOtp(mobile: string) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['GENERATE_OTP']}`, { mobile });
  }

  saveLoginInfo(loginInfo: any) {
    if (!loginInfo?.token) {
      console.error('Attempted to save an empty token');
      return;
    }
    localStorage.setItem(this.tokenKey, JSON.stringify(loginInfo));
  }

  getLoginInfo() {
    const loginInfo = JSON.parse(localStorage.getItem(this.tokenKey) || '{}');
    return loginInfo
  }
 

  removeToken() {
     localStorage.removeItem(this.tokenKey);
     sessionStorage.clear();
  }
  logoutFunction(){
    const loginInfo = this.getLoginInfo();
        this.http.post(`${environment.baseUrl}${LOGOUT_ENDPOINTS.LOGOUT}`, {}, {
            headers: { Authorization: `Bearer ${loginInfo?.token}` }
        }).subscribe({
            next: () => {
                this.removeToken();
                this.router.navigate(['auth/login']);
            },
            error: (err) => {
                console.error('Logout failed:', err);
                this.removeToken(); // Even if API fails, still remove token
                this.router.navigate(['auth/login']);
            }
        });
  }

  resetPassword(data: any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['NEW_PASSWORD']}`, data);
  }

  constructor(private http: HttpClient,private router: Router,) {}
}


