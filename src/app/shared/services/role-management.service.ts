import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from 'src/environment/environment';

export interface Component {
  id: string;
  componentName: string;
  moduleName: string;
  componentType: 'Module' | 'Sub-Module' | 'Component' | 'Sub-Component'; // Updated to match backend values
  description: string;
  routeLink?: string | null;
  icon?: string | null;
  children?: Component[];
  permission?: string[]; // ['read', 'write', 'delete', 'create']
  hasAccess?: boolean; // Added for backward compatibility
}

export interface Role {
  roleId: string;
  roleName: string;
  roleComponent: Component[];
}

export interface UserRole {
  roleId: string;
  role: Role;
}

export interface AccessControl {
  moduleName: string;
  componentName: string;
  componentType: string;
  permission: string[];
}

@Injectable({
  providedIn: 'root'
})
export class RoleManagementService {
  private userRolesSubject = new BehaviorSubject<{ roleId: string; roleName: string }[]>([]);
  private accessControlSubject = new BehaviorSubject<AccessControl[]>([]);
  private currentRoleSubject = new BehaviorSubject<string>('');
  private currentRoleObject: any = null; // stores the current defaultRole object

  public userRoles$ = this.userRolesSubject.asObservable();
  public accessControl$ = this.accessControlSubject.asObservable();
  public currentRole$ = this.currentRoleSubject.asObservable();

  constructor() {}

  /**
   * Set user roles after login
   * @param userRoles array of {roleId, roleName}
   * @param defaultRoleName string
   * @param defaultRole object with roleId, roleComponent
   */
  setUserRoles(userRoles: { roleId: string; roleName: string }[], defaultRoleName: string, defaultRole: any): void {
    if (!Array.isArray(userRoles)) {
      this.userRolesSubject.next([]);
      return;
    }

    let accessControl: AccessControl[] = [];
    let selectedRoleName = '';
    let selectedRoleObj: any = null;

    if (defaultRoleName && defaultRole) {
      selectedRoleName = defaultRoleName;
      selectedRoleObj = defaultRole;
      accessControl = this.buildAccessControlMatrix(defaultRole.roleComponent);

      localStorage.setItem('selectedRole', JSON.stringify({
        role: defaultRoleName,
        roleId: defaultRole.roleId
      }));
    } else if (userRoles.length > 0) {
      const firstRole = userRoles[0];
      selectedRoleName = firstRole.roleName;
      accessControl = [];
      localStorage.setItem('selectedRole', JSON.stringify({
        role: firstRole.roleName,
        roleId: firstRole.roleId
      }));
    }

    // Emit once per subject
    this.userRolesSubject.next(userRoles);
    this.currentRoleSubject.next(selectedRoleName);
    this.currentRoleObject = selectedRoleObj;
    this.accessControlSubject.next(accessControl);
  }

  /**
   * Switch to a specific role
   * @param roleName string
   * @param roleObject optional, if provided, will be used as the new currentRoleObject
   */
  switchRole(roleName: string, roleObject?: any): void {
    if (!roleName) {
      return;
    }
    const userRoles = this.userRolesSubject.value;
    if (!Array.isArray(userRoles)) return;

    let accessControl: AccessControl[] = [];
    let newRoleObj: any = null;

    if (roleObject) {
      newRoleObj = roleObject;
      accessControl = this.buildAccessControlMatrix(roleObject.roleComponent);

      localStorage.setItem('selectedRole', JSON.stringify({
        role: roleName,
        roleId: roleObject.roleId
      }));
    }

    // Emit once per subject
    this.currentRoleSubject.next(roleName);
    this.currentRoleObject = newRoleObj;
    this.accessControlSubject.next(accessControl);
  }

  /**
   * Get current active role name
   */
  getCurrentRole(): string {
    return this.currentRoleSubject.value || '';
  }

  /**
   * Get all available roles for the user
   */
  getAvailableRoles(): string[] {
    return this.userRolesSubject.value?.map(ur => ur.roleName) || [];
  }

  /**
   * Get current user roles (array of {roleId, roleName})
   */
  getUserRoles(): { roleId: string; roleName: string }[] {
    return this.userRolesSubject.value || [];
  }

  /**
   * Get current role object (defaultRole)
   */
  getCurrentRoleObject(): any {
    return this.currentRoleObject;
  }

  /** Recursively extract all components */
/** Recursively extract all components */
private extractAllComponents(components: Component[]): Component[] {
  if (!Array.isArray(components)) return [];

  const allComponent: Component[] = [];
  for (const component of components) {
    if (component && typeof component === 'object') {
      allComponent.push(component);
      if (Array.isArray(component.children) && component.children.length > 0) {
        allComponent.push(...this.extractAllComponents(component.children));
      }
    }
  }
  return allComponent;
}


  /** Build access control matrix (pure function) */
/** Build access control matrix (pure function) */
private buildAccessControlMatrix(roleComponent: Component[]): AccessControl[] {
  if (!Array.isArray(roleComponent)) return [];

  const allComponent = this.extractAllComponents(roleComponent);
  const accessControl: AccessControl[] = [];

  for (const component of allComponent) {
    if (!component?.moduleName || !component?.componentName) continue;

    const existing = accessControl.find(
      ac => ac.moduleName.toLowerCase() === component.moduleName.toLowerCase() &&
            ac.componentName.toLowerCase() === component.componentName.toLowerCase()
    );

    if (existing) {
      existing.permission = [
        ...new Set([...(existing.permission || []), ...(component.permission || ['read'])])
      ];
    } else {
      accessControl.push({
        moduleName: component.moduleName,
        componentName: component.componentName,
        componentType: component.componentType || 'COMPONENT',
        permission: component.permission || ['read']
      });
    }
  }

  if (!environment.production) {
    console.log('Final access control matrix:', accessControl);
  }

  return accessControl;
}


  /** Access checks */
  hasModuleAccess(moduleName: string): boolean {
    if (!moduleName) return false;

    const ac = this.accessControlSubject.value;
    const hasAccess = ac?.some(x => x?.moduleName?.toLowerCase() === moduleName.toLowerCase()) || false;

    if (!environment.production) {
      console.log(`Module access check for ${moduleName}:`, hasAccess);
    }
    return hasAccess;
  }

  hasComponentAccess(moduleName: string, componentName: string): boolean {
    if (!moduleName || !componentName) return false;

    if (!environment.production) {
      console.log(`=== Access Check Request === ${moduleName}/${componentName}`);
    }

    const ac = this.accessControlSubject.value;
    const found = ac?.some(x =>
      x?.moduleName?.toLowerCase() === moduleName.toLowerCase() &&
      x?.componentName?.toLowerCase() === componentName.toLowerCase()
    );

    if (found) return true;

    const roleComponent = this.currentRoleObject?.roleComponent;
    return this.findComponentAccessInHierarchy(roleComponent, moduleName, componentName);
  }

  private findComponentAccessInHierarchy(components: Component[], mod: string, comp: string): boolean {
    if (!Array.isArray(components)) return false;

    for (const c of components) {
      if (!c) continue;

      if (c.moduleName?.toLowerCase() === mod.toLowerCase() &&
          c.componentName?.toLowerCase() === comp.toLowerCase()) {
        return c.hasAccess === true || (Array.isArray(c.permission) && c.permission.length > 0);
      }

      if (Array.isArray(c.children) && this.findComponentAccessInHierarchy(c.children, mod, comp)) {
        return true;
      }
    }
    return false;
  }

  /** ... rest of your existing methods remain unchanged (hasAnyChildComponentAccess, hasAnySubComponentAccess, etc.) ... */

  clearUserRoles(): void {
    this.userRolesSubject.next([]);
    this.accessControlSubject.next([]);
    this.currentRoleSubject.next('');
    this.currentRoleObject = null;
  }

  getPermissionsForComponent(moduleName: string, componentName: string): string[] {
    const roleComponent = this.currentRoleObject?.roleComponent;
    if (!Array.isArray(roleComponent)) return [];
    return this.findComponentPermissionsInHierarchy(roleComponent, moduleName, componentName);
  }

  private findComponentPermissionsInHierarchy(components: Component[], mod: string, comp: string): string[] {
    if (!Array.isArray(components)) return [];

    for (const c of components) {
      if (c?.moduleName?.toLowerCase() === mod.toLowerCase() &&
          c?.componentName?.toLowerCase() === comp.toLowerCase()) {
        return c.permission || [];
      }
      if (Array.isArray(c.children)) {
        const found = this.findComponentPermissionsInHierarchy(c.children, mod, comp);
        if (found.length > 0) return found;
      }
    }
    return [];
  }
}
