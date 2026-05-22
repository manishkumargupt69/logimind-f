import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { AuthService } from '@/pages/auth/auth.service';
import { LoaderService } from './app/shared/loader/loader.service';

const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
  TOO_MANY_REQUESTS: 429
});

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private utilityService: UtilityService, private auth: AuthService, private loader: LoaderService) { }

  private getSystemTimeZone(): string {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }

  private handleSuccessResponse(req: HttpRequest<any>, event: HttpResponse<any>): void {
    const skipMethods = ['GET','POST'];
    if (skipMethods.includes(req.method)) return;

    const body = event.body;
    if (body && body.status === 'success' && body.message) {
      this.utilityService.showSuccess(body.message);
    }
  }

  private handleHttpStatusMessage(status: number, message: string): void {
    switch (status) {
      case HTTP_STATUS.OK:
      case HTTP_STATUS.CREATED:
        this.utilityService.showSuccess(message);
        break;
      case HTTP_STATUS.BAD_REQUEST:
      case HTTP_STATUS.UNPROCESSABLE_ENTITY:
        this.utilityService.showWarn(message);
        break;
      case HTTP_STATUS.NOT_FOUND:
        this.utilityService.showInfo(message);
        break;
      case HTTP_STATUS.UNAUTHORIZED:
      case HTTP_STATUS.FORBIDDEN:
      case HTTP_STATUS.INTERNAL_SERVER_ERROR:
      case HTTP_STATUS.SERVICE_UNAVAILABLE:
      case HTTP_STATUS.GATEWAY_TIMEOUT:
      case HTTP_STATUS.TOO_MANY_REQUESTS:
        this.utilityService.showError(message);
        break;
      default:
        this.utilityService.showError(message);
        break;
    }
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const loginInfo = JSON.parse(localStorage?.getItem('loginInfo')!!);
    const token = loginInfo?.token;
    const company = localStorage?.getItem('selectCompanyId') || '';
    const year = localStorage?.getItem('selectedYear') || '';
    const language = localStorage?.getItem('selectedLanguageCode') || '';
    const branch = localStorage?.getItem('selectBranchId') || '';
    const role = JSON.parse(localStorage?.getItem('selectedRole')!!);
    const roleId = role?.roleId || loginInfo?.userData?.defaultRoleId || '';
    const timezone = this.getSystemTimeZone();

    const incomingHeaders: any = {};
    req.headers.keys().forEach(key => {
      const value = req.headers.get(key);
      if (value !== null) {
        incomingHeaders[key] = value;
      }
    });

    const headers = {
      ...(token && { 'Authorization': token }),
      ...(company && { 'Company': company }),
      ...(year && { 'Year': year }),
      ...(language && { 'Language': language }),
      ...(branch && { 'Branch': branch }),
      ...(roleId && { 'Role': roleId }),
      ...(timezone && { 'Timezone': timezone }),
      ...incomingHeaders,
    };

    const clonedRequest = req.clone({
      setHeaders: headers
    });

    this.loader?.show();
    return next.handle(clonedRequest).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) {
          this.handleSuccessResponse(req, event);
        }
      }),
      catchError((error: HttpErrorResponse) => {
        const message = error?.error?.message || error?.message || 'An error occurred';
        this.handleHttpStatusMessage(error.status, message);

        if (error.status === HTTP_STATUS.UNAUTHORIZED && this.auth.isLoggedIn()) {
          this.auth.logoutFunction();
        }

        return throwError(() => error);
      }),
      finalize(() => {
        this.loader?.hide();
      })
    );
  }
}