import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { AuthService } from '@/pages/auth/auth.service';
import { LoaderService } from './app/shared/loader/loader.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private utilityService: UtilityService, private auth: AuthService, private loader: LoaderService) { }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const loginInfo = JSON.parse(localStorage?.getItem('loginInfo')!!);
    const token = loginInfo?.token;
    const company = localStorage?.getItem('selectCompanyId') || '';
    const year = localStorage?.getItem('selectedYear') || '';
    const language = localStorage?.getItem('selectedLanguage') || '';
    const branch = localStorage?.getItem('selectBranchId') || '';
    const role = JSON.parse(localStorage?.getItem('selectedRole')!!);
    const roleId = role?.roleId;
    let headers: { [key: string]: string } = {};

    if (token) {
      headers['Authorization'] = `${token}`;
    }
    if (company) {
      headers['Company'] = company;
    }
    if (year) {
      headers['Year'] = year;
    }
    if (language) {
      headers['Language'] = language;
    }
    if (branch) {
      headers['Branch'] = branch;
    }
    if (roleId) {
      headers['Role'] = roleId;
    }
    const clonedRequest = req.clone({
      setHeaders: headers
    });
    this.loader?.show();
    return next.handle(clonedRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        const message = error?.error?.message || error?.message || 'An error occurred';
        if (error.status === 500) {
          this.utilityService.openSnackBar(message);
        } else if (error.status === 404) {
          this.utilityService.openSnackBar(message);
        } else if (error.status === 401) {
          this.utilityService.openSnackBar(message);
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
