import { Injectable } from '@angular/core';
import { CanActivate, CanLoad, Router, Route, UrlSegment, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanLoad {
  constructor(private router: Router) {}
  
  isLoggedIn(): boolean {
    try {
      const loginInfo = localStorage.getItem('loginInfo');
      if (!loginInfo) return false;
      
      const parsedInfo = JSON.parse(loginInfo);
      return !!parsedInfo?.token; // Better null check
    } catch (error) {
      console.error('Error parsing login info:', error);
      return false;
    }
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (this.isLoggedIn()) return true;
    this.router.navigate(['/auth/login']);
    return false;
  }

  canLoad(route: Route, segments: UrlSegment[]): boolean {
    if (this.isLoggedIn()) return true;
    this.router.navigate(['/auth/login']);
    return false;
  }
}