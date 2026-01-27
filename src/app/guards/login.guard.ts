import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class LoginGuard implements CanActivate {
  constructor(private router: Router) {}
  
  isLoggedIn(): boolean {
    try {
      const loginInfo = localStorage.getItem('loginInfo');
      if (!loginInfo) return false;
      
      const parsedInfo = JSON.parse(loginInfo);
      return !!parsedInfo?.token;
    } catch (error) {
      console.error('Error parsing login info:', error);
      return false;
    }
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (this.isLoggedIn()) {
      // User is already logged in, redirect to dashboard
      this.router.navigate(['/dashboards']);
      return false;
    }
    // User is not logged in, allow access to login page
    return true;
  }
}