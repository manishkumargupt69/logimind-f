import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { LOGIN_ENDPOINTS } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/common-function.service';
import { NgClass, NgIf } from '@angular/common';

@Component({
    selector: 'app-login',
    imports: [ FormsModule, RouterModule, ReactiveFormsModule ,NgIf,NgClass],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
})
export class Login {
  authService = inject(AuthService);
  router = inject(Router);
  commonService = inject(CommonFunctionService);
  fb = inject(FormBuilder);
  constructor(private http: HttpClient ) { 
    this.initializeLoginForm();
  }

  loginForm!: FormGroup;
  show = false;
  submitted = false;

  initializeLoginForm() {
    this.loginForm = this.fb.group({
      emailId: ['', [Validators.required, Validators.pattern(this.commonService?.regexForEmail)]],
      password: ['', Validators.required]
    });
  }

  get loginFormControl() {
    return this.loginForm.controls;
  }

  onFocusEvent(inputFieldId: string) {
    this.commonService.onFocusEvent(inputFieldId);
  }

  showPassword() {
    this.show = !this.show;
  }

  onLogin() {
    if (this.loginForm.invalid) {
      this.submitted = true;
      console.log(this.loginForm , this.submitted)
      return
    }
    // Encryption logic
    const random = Math.random();
    const password = this.loginForm.value.password;
    const ciphertext = this.commonService.getSecretKey(environment?.secretKey, password);
    

    const loginData = {
      userId: this.loginForm.value.emailId,
      password: ciphertext.password,
      iv : ciphertext.ivBase64
    };
  
    this.http.post<{ status: string; data: any; message: String }>(`${environment.baseUrl}${LOGIN_ENDPOINTS.LOGIN}`, loginData).subscribe({
      next: (res) => {
        console.log('Response', res);
        if (res.status === "error") {
          this.authService.removeToken();
          console.log('Error', res.message);
          alert(res.message);
        } else {
            this.authService.saveLoginInfo(res?.data);
            this.router.navigate(['/dashboards']);
        }
      },
      error: (err) => {
        console.error('HTTP Error', err);
        alert(err.message);
      }
    });
  }
} 