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

    const queryString = state?.url?.split("?")[1];
    const params = Object.fromEntries(
      new URLSearchParams(queryString)
    );
    const moduleName = route?.data?.['moduleName']|| params?.['moduleName'];
    const componentName = route?.data?.['componentName']|| params?.['componentName'];
    const requiredPermission = route?.data?.['permission']|| params?.['permission'];

    if (!moduleName) {
      this.router.navigate(['/no-access']);
      return false; // Deny if no module specified
    }

    if (componentName && requiredPermission) {
      // Check specific component permission
      const hasAccess = this.roleManagementService.hasPermission(
        moduleName,
        componentName,
        requiredPermission
      );

      if (!hasAccess) {
        this.router.navigate(['/no-access']);
        return false;
      }
    } else if (componentName) {
      // Check component access
      const hasAccess = this.roleManagementService.hasComponentAccess(
        moduleName,
        componentName
      );

      if (!hasAccess) {
        this.router.navigate(['/no-access']);
        return false;
      }
    } else {
      // Check module access
      const hasAccess = this.roleManagementService.hasModuleAccess(moduleName);

      if (!hasAccess) {
        this.router.navigate(['/no-access']);
        return false;
      }
    }

    return true;
  }
} 