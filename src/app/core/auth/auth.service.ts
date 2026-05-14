import { Injectable, computed, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TokenService } from './token.service';
import { LoginInfo } from './auth.models';
import { SessionFacade } from '@/core/session/session.facade';
import { UiLabelStoreService } from '@/shared/services/ui-label-store.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Injectable({ providedIn: 'root' })
export class CoreAuthService {
  private readonly tokenService = inject(TokenService);
  private readonly sessionFacade = inject(SessionFacade);
  private readonly uiLabelStore = inject(UiLabelStoreService);
  private readonly roleManagementService = inject(RoleManagementService);

  readonly loginInfo = this.tokenService.loginInfo;
  readonly isAuthenticated = this.tokenService.isAuthenticated;
  readonly accessToken = this.tokenService.accessToken;

  readonly isAuthenticated$ = toObservable(this.isAuthenticated);
  readonly loginInfo$ = toObservable(this.loginInfo);

  readonly userData = computed(() => this.loginInfo()?.userData ?? null);

  hydrateFromStorage(): void {
    this.tokenService.hydrateFromStorage();
  }

  applyLoginInfo(loginInfo: LoginInfo): void {
    this.tokenService.setLoginInfo(loginInfo);
  }

  clearSession(): void {
    this.tokenService.clear();
    this.sessionFacade.clear();
    this.uiLabelStore.clear();
    this.roleManagementService.clearUserRoles();
  }
}
