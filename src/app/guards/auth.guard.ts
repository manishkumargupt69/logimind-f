import { Injectable } from '@angular/core';
import { CanActivate, CanLoad, Router, Route, UrlSegment, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanLoad {
  constructor(private router: Router) {}
  
  isLoggedIn(): boolean {
    // Replace with your real authentication check
    console.log('Checking if user is logged in...', localStorage?.getItem('authToken'));
    return !!localStorage.getItem('authToken');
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