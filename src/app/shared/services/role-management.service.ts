import { Injectable, effect, inject, signal, computed } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from 'src/environment/environment';
import { TranslationService } from '@/core/i18n/translation.service';
import { DEFAULT_LANGUAGE_CODE } from '@/core/i18n/default-language';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';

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
  private readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private readonly indexedDbStoreService = inject(IndexedDbStoreService);
  private userRolesSubject = new BehaviorSubject<{ roleId: string; roleName: string }[]>([]);
  private accessControlSubject = new BehaviorSubject<AccessControl[]>([]);
  private currentRoleSubject = new BehaviorSubject<string>('');
  private currentRoleObject: any = null; // stores the current defaultRole object
  private lastMenuSyncKey = '';
  private readonly permissionAppliedVersionSignal = signal(0);
  readonly permissionAppliedVersion = computed(() => this.permissionAppliedVersionSignal());
  private readonly permissionContextMetaKey = 'permissionContext';
  private isHydratingPermissionContext = false;

  public userRoles$ = this.userRolesSubject.asObservable();
  public accessControl$ = this.accessControlSubject.asObservable();
  public currentRole$ = this.currentRoleSubject.asObservable();

  constructor() {
    this.hydrateFromStoredSession();
    void this.hydrateFromIndexedDb();

    effect(() => {
      const languageCode = this.translationService.languageCode();
      const appliedVersion = this.translationService.languageAppliedVersion();

      const activeRoleId =
        this.currentRoleObject?.roleId ||
        this.parseSelectedRole()?.roleId ||
        '';

      const syncLanguageCode = (languageCode || DEFAULT_LANGUAGE_CODE).trim().toLowerCase();
      const syncKey = `${syncLanguageCode}::${activeRoleId}::${appliedVersion}`;

      if (!activeRoleId || this.lastMenuSyncKey === syncKey) {
        return;
      }

      this.lastMenuSyncKey = syncKey;
      void this.syncRoleComponentFromMenuCache(syncLanguageCode, activeRoleId);
    });
  }

  private async hydrateFromIndexedDb(): Promise<void> {
    if (this.isHydratingPermissionContext) {
      return;
    }

    this.isHydratingPermissionContext = true;
    try {
      const serialized = await this.indexedDbStoreService.getMeta(this.permissionContextMetaKey);
      if (!serialized) {
        return;
      }

      const parsed = JSON.parse(serialized);
      const userRoles = Array.isArray(parsed?.userRoles) ? parsed.userRoles : [];
      const accessControl = Array.isArray(parsed?.accessControl) ? parsed.accessControl : [];
      const currentRole = typeof parsed?.currentRole === 'string' ? parsed.currentRole : '';
      const currentRoleObject = parsed?.currentRoleObject && typeof parsed.currentRoleObject === 'object'
        ? parsed.currentRoleObject
        : null;

      if (userRoles.length > 0) {
        this.userRolesSubject.next(userRoles);
      }
      if (currentRole) {
        this.currentRoleSubject.next(currentRole);
      }
      if (currentRoleObject) {
        this.currentRoleObject = currentRoleObject;
      }
      if (accessControl.length > 0) {
        this.accessControlSubject.next(accessControl);
      }

      if (userRoles.length > 0 || accessControl.length > 0 || currentRoleObject) {
        this.permissionAppliedVersionSignal.update((version) => version + 1);
      }
    } catch (error) {
      console.warn('Failed to hydrate permission context from IndexedDB:', error);
    } finally {
      this.isHydratingPermissionContext = false;
    }
  }

  private persistPermissionContext(): void {
    const payload = {
      userRoles: this.userRolesSubject.value || [],
      accessControl: this.accessControlSubject.value || [],
      currentRole: this.currentRoleSubject.value || '',
      currentRoleObject: this.currentRoleObject || null,
      updatedAt: Date.now()
    };

    void this.indexedDbStoreService
      .setMeta(this.permissionContextMetaKey, JSON.stringify(payload))
      .catch((error) => {
        console.warn('Failed to persist permission context to IndexedDB:', error);
      });
  }

  private notifyPermissionApplied(): void {
    this.permissionAppliedVersionSignal.update((version) => version + 1);
  }

  private hydrateFromStoredSession(): void {
    const loginInfo = this.readLoginInfo();
    if (!loginInfo?.userData) {
      return;
    }

    const userRoles = this.extractUserRoles(loginInfo);
    if (userRoles.length > 0) {
      this.userRolesSubject.next(userRoles);
    }

    const selectedRole = this.parseSelectedRole();
    const fallbackRole = loginInfo.userData.defaultRole;

    const roleId = selectedRole?.roleId || fallbackRole?.roleId || '';
    const roleName = selectedRole?.role || loginInfo.userData.defaultRoleName || '';

    const resolvedRoleObject = this.resolveRoleObjectById(loginInfo, roleId) || fallbackRole || null;
    if (!resolvedRoleObject) {
      return;
    }

    this.currentRoleObject = resolvedRoleObject;
    this.currentRoleSubject.next(roleName || resolvedRoleObject.roleName || '');
    this.accessControlSubject.next(this.buildAccessControlMatrix(resolvedRoleObject.roleComponent || []));
    this.persistPermissionContext();
    this.notifyPermissionApplied();
  }

  private async syncRoleComponentFromMenuCache(languageCode: string, roleId: string): Promise<void> {
    try {
      const cachedMenu = await this.translationService.getLanguageMenu(languageCode, roleId);
      if (!Array.isArray(cachedMenu) || cachedMenu.length === 0) {
        return;
      }

      const loginInfo = this.readLoginInfo();
      const storedRoleObject = this.resolveRoleObjectById(loginInfo, roleId);
      const permissionSource =
        (Array.isArray(this.currentRoleObject?.roleComponent) && this.currentRoleObject.roleComponent.length > 0
          ? this.currentRoleObject.roleComponent
          : null) ||
        (Array.isArray(storedRoleObject?.roleComponent) ? storedRoleObject.roleComponent : []);

      const mergedRoleComponent = this.mergeTranslatedMenuWithPermissions(
        cachedMenu as Component[],
        permissionSource as Component[]
      );

      if (!this.currentRoleObject) {
        this.currentRoleObject = { roleId, roleComponent: mergedRoleComponent };
      } else {
        this.currentRoleObject = {
          ...this.currentRoleObject,
          roleId: this.currentRoleObject.roleId || roleId,
          roleComponent: mergedRoleComponent
        };
      }

      this.accessControlSubject.next(this.buildAccessControlMatrix(mergedRoleComponent));
      this.persistPermissionContext();
      this.notifyPermissionApplied();
    } catch (err) {
      console.warn('Failed to sync role permissions from cached menu:', err);
    }
  }

  private readLoginInfo(): any {
    try {
      return JSON.parse(localStorage.getItem('loginInfo') || '{}');
    } catch {
      return null;
    }
  }

  private parseSelectedRole(): { roleId?: string; role?: string } | null {
    try {
      const parsed = JSON.parse(localStorage.getItem('selectedRole') || '{}');
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  private extractUserRoles(loginInfo: any): { roleId: string; roleName: string }[] {
    const fromUserRole = Array.isArray(loginInfo?.userData?.userRole)
      ? loginInfo.userData.userRole
      : [];

    return fromUserRole
      .map((ur: any) => ({
        roleId: ur?.roleId || ur?.role?.roleId || '',
        roleName: ur?.roleName || ur?.role?.roleName || ''
      }))
      .filter((r: any) => r.roleId && r.roleName);
  }

  private resolveRoleObjectById(loginInfo: any, roleId: string): any | null {
    const userRoles = Array.isArray(loginInfo?.userData?.userRole) ? loginInfo.userData.userRole : [];
    const match = userRoles.find((ur: any) => {
      const candidateRoleId = ur?.roleId || ur?.role?.roleId;
      return candidateRoleId && candidateRoleId === roleId;
    });

    if (match?.role && Array.isArray(match.role.roleComponent)) {
      return {
        roleId: roleId || match.role.roleId,
        roleName: match.role.roleName,
        roleComponent: match.role.roleComponent
      };
    }

    return null;
  }

  private mergeTranslatedMenuWithPermissions(
    translatedComponents: Component[],
    permissionSourceComponents: Component[]
  ): Component[] {
    if (!Array.isArray(translatedComponents) || translatedComponents.length === 0) {
      return [];
    }

    const permissionByKey = new Map<string, Component>();
    const sourceStack: Component[] = Array.isArray(permissionSourceComponents) ? [...permissionSourceComponents] : [];

    while (sourceStack.length > 0) {
      const source = sourceStack.pop();
      if (!source) {
        continue;
      }

      const key = this.componentIdentityKey(source);
      if (key) {
        permissionByKey.set(key, source);
      }

      if (Array.isArray(source.children) && source.children.length > 0) {
        sourceStack.push(...source.children);
      }
    }

    const mergeNode = (node: Component): Component => {
      const key = this.componentIdentityKey(node);
      const source = key ? permissionByKey.get(key) : undefined;
      const children = Array.isArray(node.children)
        ? node.children.map((child) => mergeNode(child as Component))
        : node.children;

      return {
        ...node,
        permission: (Array.isArray(node.permission) && node.permission.length > 0)
          ? node.permission
          : source?.permission,
        hasAccess: node.hasAccess ?? source?.hasAccess,
        children: children as Component[] | undefined
      };
    };

    return translatedComponents.map((component) => mergeNode(component));
  }

  private componentIdentityKey(component: Component | null | undefined): string {
    if (!component) {
      return '';
    }

    const moduleName = (component.moduleName || '').trim().toLowerCase();
    const componentName = (component.componentName || '').trim().toLowerCase();
    const componentType = (component.componentType || '').toString().trim().toLowerCase();

    if (!moduleName || !componentName) {
      return '';
    }

    return `${moduleName}::${componentName}::${componentType}`;
  }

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
    this.persistPermissionContext();
    this.notifyPermissionApplied();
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
    let newRoleObj: any = this.currentRoleObject;

    if (roleObject) {
      const loginInfo = this.readLoginInfo();
      const fallbackRoleObject = this.resolveRoleObjectById(loginInfo, roleObject.roleId || '');
      const fallbackRoleComponent =
        (Array.isArray(this.currentRoleObject?.roleComponent) && this.currentRoleObject.roleComponent.length > 0
          ? this.currentRoleObject.roleComponent
          : null) ||
        (Array.isArray(fallbackRoleObject?.roleComponent) ? fallbackRoleObject.roleComponent : []);

      const mergedRoleComponent = this.mergeTranslatedMenuWithPermissions(
        Array.isArray(roleObject.roleComponent) ? roleObject.roleComponent : [],
        fallbackRoleComponent as Component[]
      );

      newRoleObj = {
        ...roleObject,
        roleComponent: mergedRoleComponent
      };
      accessControl = this.buildAccessControlMatrix(mergedRoleComponent);

      localStorage.setItem('selectedRole', JSON.stringify({
        role: roleName,
        roleId: roleObject.roleId
      }));
    } else {
      const loginInfo = this.readLoginInfo();
      const fromStored = this.resolveRoleObjectByName(loginInfo, roleName);

      if (fromStored) {
        newRoleObj = fromStored;
        accessControl = this.buildAccessControlMatrix(fromStored.roleComponent || []);
        localStorage.setItem('selectedRole', JSON.stringify({
          role: roleName,
          roleId: fromStored.roleId || ''
        }));
      } else if (newRoleObj?.roleName === roleName && Array.isArray(newRoleObj?.roleComponent)) {
        accessControl = this.buildAccessControlMatrix(newRoleObj.roleComponent);
      } else {
        const selectedRole = this.parseSelectedRole();
        const fromSelectedId = this.resolveRoleObjectById(loginInfo, selectedRole?.roleId || '');
        if (fromSelectedId) {
          newRoleObj = fromSelectedId;
          accessControl = this.buildAccessControlMatrix(fromSelectedId.roleComponent || []);
        }
      }
    }

    // Emit once per subject
    this.currentRoleSubject.next(roleName);
    this.currentRoleObject = newRoleObj;
    this.accessControlSubject.next(accessControl.length ? accessControl : this.accessControlSubject.value);
    this.persistPermissionContext();
    this.notifyPermissionApplied();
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

  return accessControl;
}


  /** Access checks */
  hasModuleAccess(moduleName: string): boolean {
    if (!moduleName) return false;

    const ac = this.accessControlSubject.value;
    const hasAccess = ac?.some(x => x?.moduleName?.toLowerCase() === moduleName.toLowerCase()) || false;

    return hasAccess;
  }

  hasComponentAccess(moduleName: string, componentName: string): boolean {
    if (!moduleName || !componentName) return false;

    const ac = this.accessControlSubject.value;
    const found = ac?.some(x =>
      x?.moduleName?.toLowerCase() === moduleName.toLowerCase() &&
      x?.componentName?.toLowerCase() === componentName.toLowerCase()
    );

    if (found) return true;

    const roleComponent = this.currentRoleObject?.roleComponent;
    return this.findComponentAccessInHierarchy(roleComponent, moduleName, componentName);
  }

  hasPermission(moduleName: string, componentName: string, permission: string): boolean {
    if (!moduleName || !componentName || !permission) {
      return false;
    }

    const permissions = this.getPermissionsForComponent(moduleName, componentName);
    if (!Array.isArray(permissions) || permissions.length === 0) {
      return false;
    }

    const requiredPermission = permission.trim().toLowerCase();
    return permissions.some((p) => (p || '').trim().toLowerCase() === requiredPermission);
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
    this.persistPermissionContext();
    this.notifyPermissionApplied();
  }

  getPermissionsForComponent(moduleName: string, componentName: string): string[] {
    const hasRoleComponent = Array.isArray(this.currentRoleObject?.roleComponent) && this.currentRoleObject.roleComponent.length > 0;
    const hasAccessControl = Array.isArray(this.accessControlSubject.value) && this.accessControlSubject.value.length > 0;

    if (!hasRoleComponent) {
      this.hydrateFromStoredSession();

      if (!hasAccessControl) {
        void this.hydrateFromIndexedDb();
      }
    }

    let resolvedModuleName = (moduleName || '').trim();
    let resolvedComponentName = (componentName || '').trim();

    if (!resolvedModuleName || !resolvedComponentName) {
      resolvedModuleName = sessionStorage.getItem('currentModule') || resolvedModuleName;
      resolvedComponentName = sessionStorage.getItem('currentComponent') || resolvedComponentName;
    }

    if (!resolvedModuleName || !resolvedComponentName) {
      return [];
    }

    const roleComponent = this.currentRoleObject?.roleComponent;
    if (Array.isArray(roleComponent) && roleComponent.length > 0) {
      const fromRoleComponent = this.findComponentPermissionsInHierarchy(
        roleComponent,
        resolvedModuleName,
        resolvedComponentName
      );

      if (fromRoleComponent.length > 0) {
        return fromRoleComponent;
      }
    }

    const fromAccessControl = this.getPermissionsFromAccessControl(resolvedModuleName, resolvedComponentName);
    if (fromAccessControl.length > 0) {
      return fromAccessControl;
    }

    const loginInfo = this.readLoginInfo();
    const selectedRole = this.parseSelectedRole();
    const fallbackRoleObject =
      this.resolveRoleObjectById(loginInfo, selectedRole?.roleId || this.currentRoleObject?.roleId || '') ||
      this.resolveRoleObjectByName(loginInfo, this.currentRoleSubject.value || '');

    if (fallbackRoleObject?.roleComponent && Array.isArray(fallbackRoleObject.roleComponent)) {
      this.currentRoleObject = fallbackRoleObject;
      const rebuiltAccessControl = this.buildAccessControlMatrix(fallbackRoleObject.roleComponent);
      this.accessControlSubject.next(rebuiltAccessControl);
      this.persistPermissionContext();
      this.notifyPermissionApplied();

      return this.findComponentPermissionsInHierarchy(
        fallbackRoleObject.roleComponent,
        resolvedModuleName,
        resolvedComponentName
      );
    }

    return [];
  }

  private getPermissionsFromAccessControl(moduleName: string, componentName: string): string[] {
    const accessControl = this.accessControlSubject.value;
    if (!Array.isArray(accessControl) || accessControl.length === 0) {
      return [];
    }

    const moduleKey = moduleName.trim().toLowerCase();
    const componentKey = componentName.trim().toLowerCase();
    if (!moduleKey || !componentKey) {
      return [];
    }

    const match = accessControl.find((entry) =>
      (entry?.moduleName || '').trim().toLowerCase() === moduleKey &&
      (entry?.componentName || '').trim().toLowerCase() === componentKey
    );

    return Array.isArray(match?.permission) ? match.permission : [];
  }

  private resolveRoleObjectByName(loginInfo: any, roleName: string): any | null {
    const userRoles = Array.isArray(loginInfo?.userData?.userRole) ? loginInfo.userData.userRole : [];
    const normalizedRoleName = (roleName || '').trim().toLowerCase();
    if (!normalizedRoleName) {
      return null;
    }

    const match = userRoles.find((ur: any) => {
      const candidateName = (ur?.roleName || ur?.role?.roleName || '').trim().toLowerCase();
      return candidateName && candidateName === normalizedRoleName;
    });

    if (match?.role && Array.isArray(match.role.roleComponent)) {
      return {
        roleId: match.roleId || match.role.roleId || '',
        roleName: match.role.roleName || roleName,
        roleComponent: match.role.roleComponent
      };
    }

    return null;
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
