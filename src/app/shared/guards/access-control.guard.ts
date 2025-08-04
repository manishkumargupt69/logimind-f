import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { RoleManagementService } from '../services/role-management.service';

@Injectable({
  providedIn: 'root'
})
export class AccessControlGuard implements CanActivate {
  constructor(
    private roleManagementService: RoleManagementService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const moduleName = route.data['moduleName'];
    const componentName = route.data['componentName'];
    const requiredPermission = route.data['permission'];

    if (!moduleName) {
      console.warn('AccessControlGuard: No moduleName specified in route data');
      return true; // Allow if no module specified
    }

    if (componentName && requiredPermission) {
      // Check specific component permission
      const hasAccess = this.roleManagementService.hasPermission(
        moduleName,
        componentName,
        requiredPermission
      );

      if (!hasAccess) {
        console.warn(`Access denied: ${moduleName}/${componentName} - ${requiredPermission}`);
        this.router.navigate(['/dashboards']);
        return false;
      }
    } else if (componentName) {
      // Check component access
      const hasAccess = this.roleManagementService.hasComponentAccess(
        moduleName,
        componentName
      );

      if (!hasAccess) {
        console.warn(`Access denied: ${moduleName}/${componentName}`);
        this.router.navigate(['/dashboards']);
        return false;
      }
    } else {
      // Check module access
      const hasAccess = this.roleManagementService.hasModuleAccess(moduleName);

      if (!hasAccess) {
        console.warn(`Access denied: ${moduleName}`);
        this.router.navigate(['/dashboards']);
        return false;
      }
    }

    return true;
  }
} 