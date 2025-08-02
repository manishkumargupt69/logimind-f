import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class FormAccessGuard implements CanActivate {
  
  constructor(private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    // Check if navigation has extras info (coming from list component)
    const navigation = this.router.getCurrentNavigation();
    
    if (navigation?.extras?.info) {
      // Navigation came from list component with proper data
      return true;
    }
    
    // Direct access detected - redirect to dashboard
    this.router.navigate(['/dashboards']);
    return false;
  }
} 