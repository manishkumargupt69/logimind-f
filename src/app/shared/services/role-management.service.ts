import { Injectable , inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Component {
  id: string;
  componentName: string;
  moduleName: string;
  componentType: 'MODULE' | 'SUB_MODULE' | 'COMPONENT';
  description: string;
  routeLink?: string | null;
  icon?: string | null;
  children?: Component[];
  permission?: string[]; // ['read', 'write', 'delete', 'create']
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
    
    // Safe check for userRoles
    if (!userRoles || !Array.isArray(userRoles)) {
      this.userRolesSubject.next([]);
      return;
    }
    
    this.userRolesSubject.next(userRoles);
    
    if (defaultRole) {
      // Find the matching role object from userRoles
      const matchedRole = userRoles?.find(r => r.role?.roleName == defaultRole);
     console.log(matchedRole,'matchedRole')
      if (matchedRole) {
        this.switchRole(defaultRole);
        localStorage.setItem('selectedRole', JSON.stringify({
          role: defaultRole,
          roleId: matchedRole?.roleId
        }));
      }
    } else if (userRoles?.length > 0 && userRoles[0]?.role?.roleName) {
      const role = userRoles[0]?.role?.roleName;
      const roleId = userRoles[0]?.role?.roleId;
    
      this.switchRole(role);
      localStorage.setItem('selectedRole', JSON.stringify({
        role,
        roleId
      }));
    }
    
  }

  /**
   * Switch to a specific role
   */
  switchRole(roleName: string): void {
    if (!roleName) {
      return;
    }
    
    const userRoles = this.userRolesSubject?.value;
    if (!userRoles || !Array.isArray(userRoles)) {
      return;
    }
    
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
    return this.currentRoleSubject?.value || '';
  }

  /**
   * Get all available roles for the user
   */
  getAvailableRoles(): string[] {
    const userRoles = this.userRolesSubject?.value;
    if (!userRoles || !Array.isArray(userRoles)) {
      return [];
    }
    return userRoles
      .filter(ur => ur?.role?.roleName)
      .map(ur => ur.role.roleName);
  }

  /**
   * Get current user roles
   */
  getUserRoles(): UserRole[] {
    return this.userRolesSubject?.value || [];
  }

  /**
   * Recursively extract all components from the hierarchical structure
   */
  private extractAllComponents(components: Component[]): Component[] {
    if (!components || !Array.isArray(components)) {
      return [];
    }
    
    const allComponents: Component[] = [];
    
    components.forEach(component => {
      if (component && typeof component === 'object') {
        // Add the current component
        allComponents.push(component);
        
        // Recursively add children components
        if (component.children && Array.isArray(component.children) && component.children.length > 0) {
          allComponents.push(...this.extractAllComponents(component.children));
        }
      }
    });
    
    return allComponents;
  }

  /**
   * Build access control matrix from user roles
   */
  private buildAccessControl(userRoles: UserRole[]): void {
    if (!userRoles || !Array.isArray(userRoles)) {
      this.accessControlSubject.next([]);
      return;
    }
    
    const accessControl: AccessControl[] = [];
 
    userRoles.forEach(userRole => {
      if (!userRole?.role?.roleComponent) {
        return;
      }
      
      // Extract all components from the hierarchical structure
      const allComponents = this.extractAllComponents(userRole.role.roleComponent);
      
      allComponents.forEach(component => {
        if (!component?.moduleName || !component?.componentName) {
          return;
        }
        
        const existingAccess = accessControl.find(
          ac => ac.moduleName.toLowerCase() === component.moduleName.toLowerCase() && 
                ac.componentName.toLowerCase() === component.componentName.toLowerCase()
        );

        if (existingAccess) {
          // Merge permissions if component already exists
          const mergedPermissions = [...new Set([
            ...(existingAccess.permission || []),
            ...(component.permission || ['read'])
          ])];
          existingAccess.permission = mergedPermissions;
        } else {
          // Add new access control entry
          accessControl.push({
            moduleName: component.moduleName,
            componentName: component.componentName,
            componentType: component.componentType || 'COMPONENT',
            permission: component.permission || ['read']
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
    if (!moduleName) {
      return false;
    }
    
    const accessControl = this.accessControlSubject?.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return false;
    }
    
    const hasAccess = accessControl.some(ac => 
      ac?.moduleName && ac.moduleName.toLowerCase() === moduleName.toLowerCase()
    );
    return hasAccess;
  }

  /**
   * Check if user has access to a component
   */
  hasComponentAccess(moduleName: string, componentName: string): boolean {
    if (!moduleName || !componentName) {
      return false;
    }
    
    const accessControl = this.accessControlSubject.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return false;
    }

    const hasAccess = accessControl.some(ac => 
      ac?.moduleName && ac?.componentName &&
      ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
      ac.componentName.toLowerCase() === componentName.toLowerCase()
    );
    
    console.log(`Component Access Check - ${moduleName}/${componentName}:`, hasAccess, 'Available components:', accessControl.filter(ac => ac?.moduleName && ac.moduleName.toLowerCase() === moduleName.toLowerCase()).map(ac => ac.componentName));
    return hasAccess;
  }

  /**
   * Check if user has access to any child components of a parent section
   */
  hasAnyChildComponentAccess(moduleName: string, parentSection: string): boolean {
    if (!moduleName || !parentSection) {
      return false;
    }
    
    const accessControl = this.accessControlSubject.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return false;
    }
    
    // Get the current user roles to access the hierarchical structure
    const userRoles = this.userRolesSubject.value;
    if (!userRoles || !Array.isArray(userRoles)) {
      return false;
    }
    
    // Find the parent component in the hierarchy
    for (const userRole of userRoles) {
      if (!userRole?.role?.roleComponent) {
        continue;
      }
      
      const parentComponent = this.findComponentByName(userRole.role.roleComponent, parentSection);
      
      if (parentComponent?.children && Array.isArray(parentComponent.children) && parentComponent.children.length > 0) {
        // Check if user has access to any child component
        const hasAccess = parentComponent.children.some(childComponent => 
          childComponent?.componentName &&
          accessControl.some(ac => 
            ac?.moduleName && ac?.componentName &&
            ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
            ac.componentName.toLowerCase() === childComponent.componentName.toLowerCase()
          )
        );
        
        console.log(`Child Component Access Check - ${moduleName}/${parentSection}:`, hasAccess, 'Child components:', parentComponent.children.map(c => c?.componentName).filter(Boolean), 'Available components:', accessControl.filter(ac => ac?.moduleName && ac.moduleName.toLowerCase() === moduleName.toLowerCase()).map(ac => ac.componentName));
        return hasAccess;
      }
    }
    
    return false;
  }

  /**
   * Recursively find a component by name in the hierarchy
   */
  private findComponentByName(components: Component[], componentName: string): Component | null {
    if (!components || !Array.isArray(components) || !componentName) {
      return null;
    }
    
    for (const component of components) {
      if (component?.componentName && component.componentName.toLowerCase() === componentName.toLowerCase()) {
        return component;
      }
      
      if (component?.children && Array.isArray(component.children) && component.children.length > 0) {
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
    if (!moduleName || !componentName || !permission) {
      return false;
    }
    
    const accessControl = this.accessControlSubject.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return false;
    }
    
    const componentAccess = accessControl.find(ac => 
      ac?.moduleName && ac?.componentName &&
      ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
      ac.componentName.toLowerCase() === componentName.toLowerCase()
    );
    
    return componentAccess?.permission?.includes(permission) || false;
  }

  /**
   * Check if user has any of the specified permissions
   */
  hasAnyPermission(moduleName: string, componentName: string, permissions: string[]): boolean {
    if (!moduleName || !componentName || !permissions || !Array.isArray(permissions)) {
      return false;
    }
    
    return permissions.some(permission => 
      this.hasPermission(moduleName, componentName, permission)
    );
  }

  /**
   * Check if user has all of the specified permissions
   */
  hasAllPermissions(moduleName: string, componentName: string, permissions: string[]): boolean {
    if (!moduleName || !componentName || !permissions || !Array.isArray(permissions)) {
      return false;
    }
    
    return permissions.every(permission => 
      this.hasPermission(moduleName, componentName, permission)
    );
  }

  /**
   * Get all accessible modules for current user
   */
  getAccessibleModules(): string[] {
    const accessControl = this.accessControlSubject.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return [];
    }
    
    return [...new Set(accessControl
      .filter(ac => ac?.moduleName)
      .map(ac => ac.moduleName)
    )];
  }

  /**
   * Get all accessible components for a module
   */
  getAccessibleComponents(moduleName: string): string[] {
    if (!moduleName) {
      return [];
    }
    
    const accessControl = this.accessControlSubject.value;
    if (!accessControl || !Array.isArray(accessControl)) {
      return [];
    }
    
    return accessControl
      .filter(ac => ac?.moduleName && ac?.componentName && ac.moduleName.toLowerCase() === moduleName.toLowerCase())
      .map(ac => ac.componentName);
  }

  /**
   * Get user's role names
   */
  getUserRoleNames(): string[] {
    const userRoles = this.userRolesSubject.value;
    if (!userRoles || !Array.isArray(userRoles)) {
      return [];
    }
    
    return userRoles
      .filter(ur => ur?.role?.roleName)
      .map(ur => ur.role.roleName);
  }

  /**
   * Check if user has a specific role
   */
  hasRole(roleName: string): boolean {
    if (!roleName) {
      return false;
    }
    
    return this.getUserRoleNames().includes(roleName);
  }

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole(roleNames: string[]): boolean {
    if (!roleNames || !Array.isArray(roleNames)) {
      return false;
    }
    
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

  /**
   * Get permissions for a specific module/component
   */
  getPermissionsForComponent(moduleName: string, componentName: string): string[] {
    const userRoles = this.userRolesSubject.value;
    for (const userRole of userRoles) {
      const roleComponent = userRole?.role?.roleComponent || [];
      for (const module of roleComponent) {
        if (module?.moduleName === moduleName && module?.children && Array.isArray(module.children)) {
          for (const subModule of module?.children) {
            if (subModule?.children && Array.isArray(subModule?.children)) {
              for (const component of subModule?.children) {
                if (component?.componentName === componentName) {
                  return component?.permission || [];
                }
              }
            }
          }
        }
      }
    }
    return [];
  }
} 