import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Component {
  id: string;
  componentName: string;
  moduleName: string;
  componentType: 'MODULE' | 'SUB_MODULE' | 'COMPONENT';
  description: string;
  children?: Component[];
  permissions?: string[]; // ['read', 'write', 'delete', 'create']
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
   * Recursively extract all components from the hierarchical structure
   */
  private extractAllComponents(components: Component[]): Component[] {
    const allComponents: Component[] = [];
    
    components.forEach(component => {
      // Add the current component
      allComponents.push(component);
      
      // Recursively add children components
      if (component.children && component.children.length > 0) {
        allComponents.push(...this.extractAllComponents(component.children));
      }
    });
    
    return allComponents;
  }

  /**
   * Build access control matrix from user roles
   */
  private buildAccessControl(userRoles: UserRole[]): void {
    const accessControl: AccessControl[] = [];
 
    userRoles.forEach(userRole => {
      // Extract all components from the hierarchical structure
      const allComponents = this.extractAllComponents(userRole?.role?.roleComponent || []);
      
      allComponents.forEach(component => {
        const existingAccess = accessControl.find(
          ac => ac.moduleName.toLowerCase() === component.moduleName.toLowerCase() && 
                ac.componentName.toLowerCase() === component.componentName.toLowerCase()
        );

        if (existingAccess) {
          // Merge permissions if component already exists
          const mergedPermissions = [...new Set([
            ...existingAccess.permissions,
            ...(component.permissions || ['read'])
          ])];
          existingAccess.permissions = mergedPermissions;
        } else {
          // Add new access control entry
          accessControl.push({
            moduleName: component.moduleName,
            componentName: component.componentName,
            componentType: component.componentType,
            permissions: component.permissions || ['read']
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
    
    // Get the current user roles to access the hierarchical structure
    const userRoles = this.userRolesSubject.value;
    
    // Find the parent component in the hierarchy
    for (const userRole of userRoles) {
      const parentComponent = this.findComponentByName(userRole.role.roleComponent, parentSection);
      
      if (parentComponent && parentComponent.children && parentComponent.children.length > 0) {
        // Check if user has access to any child component
        const hasAccess = parentComponent.children.some(childComponent => 
          accessControl.some(ac => 
            ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
            ac.componentName.toLowerCase() === childComponent.componentName.toLowerCase()
          )
        );
        
        console.log(`Child Component Access Check - ${moduleName}/${parentSection}:`, hasAccess, 'Child components:', parentComponent.children.map(c => c.componentName), 'Available components:', accessControl.filter(ac => ac.moduleName.toLowerCase() === moduleName.toLowerCase()).map(ac => ac.componentName));
        return hasAccess;
      }
    }
    
    return false;
  }

  /**
   * Recursively find a component by name in the hierarchy
   */
  private findComponentByName(components: Component[], componentName: string): Component | null {
    for (const component of components) {
      if (component.componentName.toLowerCase() === componentName.toLowerCase()) {
        return component;
      }
      
      if (component.children && component.children.length > 0) {
        const found = this.findComponentByName(component.children, componentName);
        if (found) {
          return found;
        }
      }
    }
    
    return null;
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