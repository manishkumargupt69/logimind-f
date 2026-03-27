import { LOGIN_ENDPOINTS, LOGOUT_ENDPOINTS, VENDOR_DASHBOARD_ENDPOINTS } from '@/apiEndPoint';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from 'src/environment/environment';
import { RoleManagementService, UserRole } from '@/shared/services/role-management.service';
import { BehaviorSubject } from 'rxjs';
import { ProjectNameService } from '@/shared/services/project-name.service';
import { LayoutService } from '@/layout/service/layout.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private tokenKey = 'loginInfo';
  private selectedRole = 'selectedRole';
  private mobileNumber: string | null = null;
  private otpExpiry: number | null = null;
  private layoutService = inject(LayoutService);

  constructor(
    private http: HttpClient,
    private router: Router,
    private roleManagementService: RoleManagementService,
    private projectNameService: ProjectNameService
  ) { }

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

  verifyOtp(data: any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['OTP_VERIFY']}`, data);
  }

  sendOtp(data: any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['GENERATE_OTP']}`, data);
  }

  private getUpdatedThemeConfig(config: any, user: any) {
    return {
      ...config,
      primary: user?.primary || config.primary,
      surface: user?.surface || config.surface,
      menuTheme: user?.menuTheme || config.menuTheme,
      topbarTheme: user?.topbarTheme || config.topbarTheme,
      fontFamily: user?.fontFamily || config.fontFamily,
      darkTheme: user?.darkTheme !== undefined ? user.darkTheme : config.darkTheme,
      menuMode: user?.menuMode || config.menuMode,
      menuProfilePosition: user?.menuProfilePosition || config.menuProfilePosition,
    };
  }

  async saveLoginInfo(loginInfo: any) {
    if (!loginInfo?.token) {
      console.error('Attempted to save an empty token');
      return;
    }
    localStorage?.setItem(this.tokenKey, JSON.stringify(loginInfo));
    sessionStorage.setItem('userData', JSON.stringify(loginInfo.userData));
    localStorage.setItem('userData', JSON.stringify(loginInfo.userData));
    await this.projectNameService.loadProjectName();
    const userData = loginInfo?.userData;
    console.log('userData:', userData);
    setTimeout(() => {
      this.layoutService.layoutConfig.update((config) =>
        this.getUpdatedThemeConfig(config, userData)
      );
      if (userData?.fontFamily) {
        this.applyFontFamily(userData.fontFamily);
      }
    }, 1);
    // Set user roles for access control with new format
    if (loginInfo?.userData?.userRole && loginInfo?.userData?.defaultRoleName && loginInfo?.userData?.defaultRole) {
      this.roleManagementService.setUserRoles(
        loginInfo.userData.userRole, // array of {roleId, roleName}
        loginInfo.userData.defaultRoleName, // string
        loginInfo.userData.defaultRole // object with roleId, roleComponent
      );
    }
    this.setProfilePic(loginInfo?.userData?.profilePic).subscribe({
      next: (res: any) => {
        localStorage.setItem('ProfileImage', res?.signedUrl);
      },
      error: (err) => {
        console.error('HTTP Error', err);
      }
    });
  }

  private applyFontFamily(fontFamily: string) {
    document.documentElement.style.setProperty('--primary-font', fontFamily);
  }

  setProfilePic(picPath: string) {
    return this.http.get(`${environment.baseUrl}${LOGIN_ENDPOINTS['PROFILE_PIC_GET']}${picPath}`);
  }

  getLoginInfo() {
    const loginInfo = JSON.parse(localStorage.getItem(this.tokenKey) || '{}');
    return loginInfo
  }

  selectedRole$ = new BehaviorSubject<any>(null);

  getSelectedRole(selectedRole: any) {
    this.selectedRole$.next(selectedRole);
  }

  removeToken() {
    localStorage.clear();
    sessionStorage.clear();
    // Clear user roles on logout
    this.roleManagementService.clearUserRoles();
  }

  logoutFunction() {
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

  resetMpin(data: any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['NEW_MPIN']}`, data);
  }

  setOtpExpiry(expiry: number) {
    this.otpExpiry = expiry;
  }

  getOtpExpiry(): number | null {
    return this.otpExpiry;
  }

  updateUserProfile(data: any, id: string) {
    return this.http.put(`${environment.baseUrl}${LOGIN_ENDPOINTS['UPDATE_USER_PROFILE']}/${id}`, data);
  }

  getUserDetail(id: string) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['GET_USER_PROFILE_DETAILS']}/${id}`, {});
  }

  changeLanguage(language: any) {
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['CHANGE_LANGUAGE']}`, language);
  }

  /**
   * Switch user role by calling the API
   * @param roleId The roleId to switch to
   * @returns Observable with the new role data
   */
  switchRole(roleId: string) {
    const loginInfo = this.getLoginInfo();
    return this.http.post(`${environment.baseUrl}${LOGIN_ENDPOINTS['SWITCH_ROLE']}`, { roleId },
    );
  }

  /**
   * Update the default role for the user
   * @param userId The user's ID
   * @param defaultRoleId The roleId to set as default
   * @param defaultRoleName The roleName to set as default
   */
  updateDefaultRole(userId: string, defaultRoleId: string, defaultRoleName: string) {
    const payload = {
      defaultRoleId,
      defaultRoleName
    };
    const loginInfo = this.getLoginInfo();
    return this.http.put(`${environment.baseUrl}${LOGIN_ENDPOINTS['UPDATE_USER_PROFILE']}/${userId}`, payload,);
  }

  /**
   * Get vendor bid status summary
   * @param vendorId The vendor's ID
   * @returns Observable with bid status data
   */
  // getVendorBidStatus(vendorId: string) {
  //   return this.http.get(`${environment.baseUrl}/bid/status-count?vendorId=${vendorId}`);
  // }

    getVendorBidStatus(data: any) {
    return this.http.post(`${environment.baseUrl}${VENDOR_DASHBOARD_ENDPOINTS['GET_DASHBOARD_DATA']}`, data);
  }

  isVendor(): boolean {
    const loginInfo = this.getLoginInfo();
    const userData = loginInfo?.userData || JSON.parse(sessionStorage.getItem('userData') || '{}');
    return userData?.vendorId ? true : false;
  }

  getVendorId(): string | null {
    const loginInfo = this.getLoginInfo();
    const userData = loginInfo?.userData || JSON.parse(sessionStorage.getItem('userData') || '{}');
    return userData?.vendorId || null;
  }

  getUserData(): any {
    const loginInfo = this.getLoginInfo();
    return loginInfo?.userData || JSON.parse(sessionStorage.getItem('userData') || '{}');
  }
}