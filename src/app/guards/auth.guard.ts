import { Injectable } from '@angular/core';
import { CanActivate, CanLoad, Router, Route, UrlSegment, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { SessionFacade } from '@/core/session/session.facade';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanLoad {
  constructor(
    private router: Router,
    private sessionFacade: SessionFacade
  ) {}
  
  isLoggedIn(): boolean {
    return this.sessionFacade.isAuthenticated();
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
