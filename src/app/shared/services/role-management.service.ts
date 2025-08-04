import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Component {
  componentId: string;
  moduleName: string;
  componentType: 'Screen' | 'Button' | 'Action' | 'Field' | 'Module';
  componentName: string;
  description: string;
  permissions?: string[]; // ['read', 'write', 'delete', 'create']
}

export interface Role {
  roleId: string;
  roleName: string;
  roleComponent: {
    componentId: string;
    component: Component;
  }[];
}

export interface UserRole {
  roleId: string;
  role: Role;
}

export interface AccessControl {
  moduleName: string;
  componentName: string;
  componentType: string;
  permissions: string[];
}

@Injectable({
  providedIn: 'root'
})
export class RoleManagementService {
  private userRolesSubject = new BehaviorSubject<UserRole[]>([]);
  private accessControlSubject = new BehaviorSubject<AccessControl[]>([]);
  private currentRoleSubject = new BehaviorSubject<string>('');

  public userRoles$ = this.userRolesSubject.asObservable();
  public accessControl$ = this.accessControlSubject.asObservable();
  public currentRole$ = this.currentRoleSubject.asObservable();

  constructor() {}

  /**
   * Set user roles after login
   */
  setUserRoles(userRoles: UserRole[], defaultRole?: string): void {
    console.log('userRoles', userRoles);
    this.userRolesSubject.next(userRoles);
    
    // Set default role or first role if no default specified
    if (defaultRole) {
      this.switchRole(defaultRole);
    } else if (userRoles?.length > 0) {
      this.switchRole(userRoles[0]?.role?.roleName);
    }
  }

  /**
   * Switch to a specific role
   */
  switchRole(roleName: string): void {
    const userRoles = this.userRolesSubject?.value;
    const selectedRole = userRoles?.find(ur => ur?.role?.roleName === roleName);
    
    if (selectedRole) {
      this.currentRoleSubject.next(roleName);
      this.buildAccessControl([selectedRole]); // Only use the selected role
    }
  }

  /**
   * Get current active role
   */
  getCurrentRole(): string {
    return this.currentRoleSubject.value;
  }

  /**
   * Get all available roles for the user
   */
  getAvailableRoles(): string[] {
    return this.userRolesSubject?.value?.map(ur => ur.role?.roleName);
  }

  /**
   * Get current user roles
   */
  getUserRoles(): UserRole[] {
    return this.userRolesSubject.value;
  }

  /**
   * Build access control matrix from user roles
   */
  private buildAccessControl(userRoles: UserRole[]): void {
    const accessControl: AccessControl[] = [];
 
    userRoles.forEach(userRole => {
      userRole?.role?.roleComponent?.forEach(roleComp => {
        const existingAccess = accessControl.find(
          ac => ac.moduleName.toLowerCase() === roleComp.component.moduleName.toLowerCase() && 
                ac.componentName.toLowerCase() === roleComp.component.componentName.toLowerCase()
        );

        if (existingAccess) {
          // Merge permissions if component already exists
          const mergedPermissions = [...new Set([
            ...existingAccess.permissions,
            ...(roleComp.component.permissions || ['read'])
          ])];
          existingAccess.permissions = mergedPermissions;
        } else {
          // Add new access control entry
          accessControl.push({
            moduleName: roleComp.component.moduleName,
            componentName: roleComp.component.componentName,
            componentType: roleComp.component.componentType,
            permissions: roleComp.component.permissions || ['read']
          });
        }
      });
    });

    this.accessControlSubject.next(accessControl);
  }

  /**
   * Check if user has access to a module
   */
  hasModuleAccess(moduleName: string): boolean {
    const accessControl = this.accessControlSubject?.value;
    const hasAccess = accessControl.some(ac => ac.moduleName.toLowerCase() === moduleName.toLowerCase());
    return hasAccess;
  }

  /**
   * Check if user has access to a component
   */
  hasComponentAccess(moduleName: string, componentName: string): boolean {
    const accessControl = this.accessControlSubject.value;

    const hasAccess = accessControl.some(ac => 
      ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
      ac.componentName.toLowerCase() === componentName.toLowerCase()
    );
    console.log(`Component Access Check - ${moduleName}/${componentName}:`, hasAccess, 'Available components:', accessControl.filter(ac => ac.moduleName.toLowerCase() === moduleName.toLowerCase()).map(ac => ac.componentName));
    return hasAccess;
  }

  /**
   * Check if user has access to any child components of a parent section
   */
  hasAnyChildComponentAccess(moduleName: string, parentSection: string): boolean {
    const accessControl = this.accessControlSubject.value;
    
    // Define child components for each parent section
    const childComponentsMap: { [key: string]: string[] } = {
      'Config': ['Language', 'Financial Year', 'System Level', 'Process Level', 'Access Management', 'Access Management Table', 'Job', 'Audit Change Log', 'Notification','Stationary'],
      'Org': ['User', 'Company', 'Role', 'User Role', 'Role Component', 'Component'],
      'Geo': ['Region', 'Country', 'State', 'District', 'City', 'Zone', 'Sub Zone', 'Suburb', 'Postal Code'],
      'Quick Code': ['Quick Code'],
      'Party': ['Customer', 'Vendor'],
      'Item': ['Article', 'Item', 'Packing Material', 'Oem', 'Equipment'],
      'Network': ['Transport Route', 'Service Network', 'Location', 'Ship Point'],
      'GHU': ['GHU', 'Cus Ghu Map'],
      'Client': ['Client']
    };

    const childComponents = childComponentsMap[parentSection] || [];
    const hasAccess = childComponents.some(childComponent => 
      accessControl.some(ac => 
        ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
        ac.componentName.toLowerCase() === childComponent.toLowerCase()
      )
    );
    
    console.log(`Child Component Access Check - ${moduleName}/${parentSection}:`, hasAccess, 'Child components:', childComponents, 'Available components:', accessControl.filter(ac => ac.moduleName.toLowerCase() === moduleName.toLowerCase()).map(ac => ac.componentName));
    return hasAccess;
  }

  /**
   * Check if user has specific permission on a component
   */
  hasPermission(moduleName: string, componentName: string, permission: string): boolean {
    const accessControl = this.accessControlSubject.value;
    const componentAccess = accessControl.find(ac => 
      ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
      ac.componentName.toLowerCase() === componentName.toLowerCase()
    );
    return componentAccess?.permissions.includes(permission) || false;
  }

  /**
   * Check if user has any of the specified permissions
   */
  hasAnyPermission(moduleName: string, componentName: string, permissions: string[]): boolean {
    return permissions.some(permission => 
      this.hasPermission(moduleName, componentName, permission)
    );
  }

  /**
   * Check if user has all of the specified permissions
   */
  hasAllPermissions(moduleName: string, componentName: string, permissions: string[]): boolean {
    return permissions.every(permission => 
      this.hasPermission(moduleName, componentName, permission)
    );
  }

  /**
   * Get all accessible modules for current user
   */
  getAccessibleModules(): string[] {
    const accessControl = this.accessControlSubject.value;
    return [...new Set(accessControl.map(ac => ac.moduleName))];
  }

  /**
   * Get all accessible components for a module
   */
  getAccessibleComponents(moduleName: string): string[] {
    const accessControl = this.accessControlSubject.value;
    return accessControl
      .filter(ac => ac.moduleName.toLowerCase() === moduleName.toLowerCase())
      .map(ac => ac.componentName);
  }

  /**
   * Get user's role names
   */
  getUserRoleNames(): string[] {
    return this.userRolesSubject.value.map(ur => ur.role.roleName);
  }

  /**
   * Check if user has a specific role
   */
  hasRole(roleName: string): boolean {
    return this.getUserRoleNames().includes(roleName);
  }

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole(roleNames: string[]): boolean {
    const userRoles = this.getUserRoleNames();
    return roleNames.some(roleName => userRoles.includes(roleName));
  }

  /**
   * Clear user roles (for logout)
   */
  clearUserRoles(): void {
    this.userRolesSubject.next([]);
    this.accessControlSubject.next([]);
    this.currentRoleSubject.next('');
  }
} 