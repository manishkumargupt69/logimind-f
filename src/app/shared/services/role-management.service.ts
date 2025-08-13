import { Injectable , inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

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
  
    // Safe check for userRoles
    if (!userRoles || !Array.isArray(userRoles)) {
      this.userRolesSubject.next([]);
      return;
    }
    this.userRolesSubject.next(userRoles);
    if (defaultRoleName && defaultRole) {
      this.currentRoleSubject.next(defaultRoleName);
      this.currentRoleObject = defaultRole;
      this.buildAccessControlFromRoleComponent(defaultRole.roleComponent);
      localStorage.setItem('selectedRole', JSON.stringify({
        role: defaultRoleName,
        roleId: defaultRole.roleId
      }));
    } else if (userRoles.length > 0) {
      const firstRole = userRoles[0];
      this.currentRoleSubject.next(firstRole.roleName);
      this.currentRoleObject = null;
      this.accessControlSubject.next([]);
      localStorage.setItem('selectedRole', JSON.stringify({
        role: firstRole.roleName,
        roleId: firstRole.roleId
      }));
    }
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
    if (!userRoles || !Array.isArray(userRoles)) {
      return;
    }
    this.currentRoleSubject.next(roleName);
    if (roleObject) {
      this.currentRoleObject = roleObject;
      this.buildAccessControlFromRoleComponent(roleObject.roleComponent);
      localStorage.setItem('selectedRole', JSON.stringify({
        role: roleName,
        roleId: roleObject.roleId
      }));
    } else {
      // If no roleObject provided, clear access control
      this.currentRoleObject = null;
      this.accessControlSubject.next([]);
    }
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
    const userRoles = this.userRolesSubject.value;
    if (!userRoles || !Array.isArray(userRoles)) {
      return [];
    }
    return userRoles.map(ur => ur.roleName);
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
   * Build access control matrix from roleComponent
   */
  private buildAccessControlFromRoleComponent(roleComponent: Component[]): void {
    if (!roleComponent || !Array.isArray(roleComponent)) {
      this.accessControlSubject.next([]);
      return;
    }
    
    const allComponents = this.extractAllComponents(roleComponent);
    
    const accessControl: AccessControl[] = [];
    allComponents.forEach(component => {
      if (!component?.moduleName || !component?.componentName) {
        return;
      }
      
      const existingAccess = accessControl.find(
        ac => ac.moduleName.toLowerCase() === component.moduleName.toLowerCase() &&
              ac.componentName.toLowerCase() === component.componentName.toLowerCase()
      );
      
      if (existingAccess) {
        const mergedPermissions = [...new Set([
          ...(existingAccess.permission || []),
          ...(component.permission || ['read'])
        ])];
        existingAccess.permission = mergedPermissions;
      } else {
        accessControl.push({
          moduleName: component.moduleName,
          componentName: component.componentName,
          componentType: component.componentType || 'COMPONENT',
          permission: component.permission || ['read']
        });
      }
    });
    
    console.log('Final access control matrix:', accessControl);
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
      console.log(`Module access check failed - no access control for: ${moduleName}`);
      return false;
    }
    
    const hasAccess = accessControl.some(ac => 
      ac?.moduleName && ac.moduleName.toLowerCase() === moduleName.toLowerCase()
    );
    
    console.log(`Module access check for ${moduleName}:`, hasAccess);
    return hasAccess;
  }

  /**
   * Check if user has access to a component by traversing the hierarchy
   */
  hasComponentAccess(moduleName: string, componentName: string): boolean {
    if (!moduleName || !componentName) {
      return false;
    }
    
    console.log(`=== Access Check Request ===`);
    console.log(`Requesting access for: ${moduleName}/${componentName}`);
    
    // First check the flat access control list
    const accessControl = this.accessControlSubject.value;
    if (accessControl && Array.isArray(accessControl)) {
      const hasAccess = accessControl.some(ac => 
        ac?.moduleName && ac?.componentName &&
        ac.moduleName.toLowerCase() === moduleName.toLowerCase() && 
        ac.componentName.toLowerCase() === componentName.toLowerCase()
      );
      
      if (hasAccess) {
        console.log(`Component Access Check - ${moduleName}/${componentName}:`, hasAccess, 'Found in flat list');
        return hasAccess;
      }
    }
    
    // If not found in flat list, traverse the hierarchy
    const roleComponent = this.currentRoleObject?.roleComponent;
    if (!roleComponent || !Array.isArray(roleComponent)) {
      console.log(`Component Access Check - ${moduleName}/${componentName}: false (No role component)`);
      return false;
    }
    
    console.log(`Role component structure:`, roleComponent.map(m => ({
      moduleName: m.moduleName,
      componentName: m.componentName,
      type: m.componentType,
      children: m.children?.length || 0
    })));
    
    // Recursively search through the hierarchy
    const hasAccess = this.findComponentAccessInHierarchy(roleComponent, moduleName, componentName);
    console.log(`Component Access Check - ${moduleName}/${componentName}:`, hasAccess, 'Found in hierarchy');
    return hasAccess;
  }

  /**
   * Recursively search for component access in the hierarchy
   */
  private findComponentAccessInHierarchy(components: Component[], targetModuleName: string, targetComponentName: string): boolean {
    if (!components || !Array.isArray(components)) {
      return false;
    }
    
    console.log(`Searching for ${targetModuleName}/${targetComponentName} in hierarchy with ${components.length} components`);
    
    for (const component of components) {
      if (!component) continue;
      
      console.log(`Checking component: ${component.componentName} (module: ${component.moduleName}, type: ${component.componentType})`);
      
      // Check if this component matches our target
      if (component.moduleName && component.componentName &&
          component.moduleName.toLowerCase() === targetModuleName.toLowerCase() &&
          component.componentName.toLowerCase() === targetComponentName.toLowerCase()) {
        
        console.log(`Found matching component: ${component.componentName} with permissions:`, component.permission, 'hasAccess:', component.hasAccess);
        
        // Check if user has permission for this component
        // First check hasAccess if it exists, then fall back to permissions
        if (component.hasAccess !== undefined) {
          const hasAccess = component.hasAccess === true;
          console.log(`Access granted for ${component.componentName} (from hasAccess):`, hasAccess);
          return hasAccess;
        } else {
          // Fallback to permission check for backward compatibility
          const hasAccess = !!(component.permission && 
                 Array.isArray(component.permission) && 
                 component.permission.length > 0);
          console.log(`Access granted for ${component.componentName} (from permissions):`, hasAccess);
          return hasAccess;
        }
      }
      
      // Recursively check children
      if (component.children && Array.isArray(component.children)) {
        console.log(`Checking children of ${component.componentName} (${component.children.length} children)`);
        const foundInChildren = this.findComponentAccessInHierarchy(component.children, targetModuleName, targetComponentName);
        if (foundInChildren) {
          return true;
        }
      }
    }
    
    console.log(`Component ${targetModuleName}/${targetComponentName} not found in hierarchy`);
    return false;
  }

  /**
   * Check if user has access to any child components of a parent section
   */
  hasAnyChildComponentAccess(moduleName: string, parentSection: string): boolean {
    if (!moduleName || !parentSection) {
      return false;
    }
    
    // Use currentRoleObject for hierarchy
    const roleComponent = this.currentRoleObject?.roleComponent;
    if (!roleComponent || !Array.isArray(roleComponent)) {
      console.log(`Child component access check failed - no role component for: ${moduleName}/${parentSection}`);
      return false;
    }
    
    // Find the parent component in the hierarchy
    const parentComponent = this.findComponentByName(roleComponent, parentSection);
    if (parentComponent?.children && Array.isArray(parentComponent.children) && parentComponent.children.length > 0) {
      // Check if user has access to any child component
      const hasAccess = parentComponent.children.some(childComponent =>
        childComponent?.componentName &&
        this.hasComponentAccess(moduleName, childComponent.componentName)
      );
      console.log(`Child component access check for ${moduleName}/${parentSection}:`, hasAccess);
      return hasAccess;
    }
    console.log(`Child component access check failed - no children for: ${moduleName}/${parentSection}`);
    return false;
  }

  /**
   * Check if user has access to any sub-components of a component
   */
  hasAnySubComponentAccess(moduleName: string, componentName: string): boolean {
    if (!moduleName || !componentName) {
      return false;
    }
    
    // Use currentRoleObject for hierarchy
    const roleComponent = this.currentRoleObject?.roleComponent;
    if (!roleComponent || !Array.isArray(roleComponent)) {
      return false;
    }
    
    // Find the component in the hierarchy
    const component = this.findComponentByName(roleComponent, componentName);
    if (component?.children && Array.isArray(component.children) && component.children.length > 0) {
      // Check if user has access to any sub-component
      const hasAccess = component.children.some(subComponent =>
        subComponent?.componentName &&
        this.hasComponentAccess(moduleName, subComponent.componentName)
      );
      return hasAccess;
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
    return userRoles.map(ur => ur.roleName);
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
    this.currentRoleObject = null;
  }

  /**
   * Get permissions for a specific module/component by recursively traversing the hierarchy
   */
  getPermissionsForComponent(moduleName: string, componentName: string): string[] {
    console.log(`Getting permissions for: ${moduleName}/${componentName}`);
    
    const roleComponent = this.currentRoleObject?.roleComponent;
    if (!roleComponent || !Array.isArray(roleComponent)) {
      console.log('No role component found');
      return [];
    }
    
    // Recursively search through the hierarchy
    const permissions = this.findComponentPermissionsInHierarchy(roleComponent, moduleName, componentName);
    console.log(`Found permissions for ${moduleName}/${componentName}:`, permissions);
    return permissions;
  }

  /**
   * Recursively search for component permissions in the hierarchy
   */
  private findComponentPermissionsInHierarchy(components: Component[], targetModuleName: string, targetComponentName: string): string[] {
    if (!components || !Array.isArray(components)) {
      return [];
    }
    
    for (const component of components) {
      if (!component) continue;
      
      // Check if this component matches our target
      if (component.moduleName && component.componentName &&
          component.moduleName.toLowerCase() === targetModuleName.toLowerCase() &&
          component.componentName.toLowerCase() === targetComponentName.toLowerCase()) {
        
        console.log(`Found matching component: ${component.componentName} with permissions:`, component.permission);
        return component?.permission || [];
      }
      
      // Recursively check children
      if (component.children && Array.isArray(component.children)) {
        const foundInChildren = this.findComponentPermissionsInHierarchy(component.children, targetModuleName, targetComponentName);
        if (foundInChildren && foundInChildren.length > 0) {
          return foundInChildren;
        }
      }
    }
    
    return [];
  }
} 