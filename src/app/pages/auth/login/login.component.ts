import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { LOGIN_ENDPOINTS } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NgClass, NgIf } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterModule, ReactiveFormsModule, NgIf, NgClass],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class Login implements OnInit {
  authService = inject(AuthService);
  router = inject(Router);
  commonService = inject(CommonFunctionService);
  fb = inject(FormBuilder);
  constructor(private http: HttpClient) {
    this.initializeLoginForm();

    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      this.loginForm.patchValue({
        emailId: rememberedEmail,
        rememberMe: true
      });
    }
  }
  ngOnInit(): void {
    const loginInfo = JSON.parse(localStorage.getItem('loginInfo') || '{}');
    const isExpired = loginInfo.expiresAt && Date.now() > loginInfo.expiresAt;

    if (loginInfo.token && !isExpired) {
      // Token exists and is valid — redirect away from login page
      this.router.navigate(['/dashboards']);
    } else if (isExpired) {
      // Token expired — clean it up
      localStorage.removeItem('loginInfo');
    }
  }


  loginForm!: FormGroup;
  show = false;
  submitted = false;

  initializeLoginForm() {
    this.loginForm = this.fb.group({
      emailId: ['', [Validators.required, Validators.pattern(this.commonService?.regexForEmail)]],
      password: ['', Validators.required],
      rememberMe: [false]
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
      console.log(this.loginForm, this.submitted)
      return
    }
    // Encryption logic
    const random = Math.random();
    const password = this.loginForm.value.password;
    const ciphertext = this.commonService.getSecretKey(environment?.secretKey, password);


    const loginData = {
      userId: this.loginForm.value.emailId,
      password: ciphertext.password,
      iv: ciphertext.ivBase64
    };

    this.http.post<{ status: string; data: any; message: String }>(`${environment.baseUrl}${LOGIN_ENDPOINTS.LOGIN}`, loginData).subscribe({
      next: (res) => {
        console.log('Response', res);
        if (res.status === "error") {
          this.authService.removeToken();
          console.log('Error', res.message);
        } else {
          this.authService.saveLoginInfo(res?.data);
          // Store session token only if "Remember Me" is checked
          const rememberMe = this.loginForm.value.rememberMe;
          const token = res?.data?.token;

          if (token) {
            if (rememberMe) {
              // ✅ Add expiry timestamp (e.g., 7 days from now)
              const expiresAt = Date.now() + 1 * 24 * 60 * 60 * 1000; // 7 days
              const loginDataWithExpiry = {
                ...res.data,
                expiresAt
              };
              localStorage.setItem('loginInfo', JSON.stringify(loginDataWithExpiry));
            } else {
              localStorage.removeItem('loginInfo'); // make sure session-only
            }
          }



          this.router.navigate(['/dashboards']);
        }
      },
      error: (err) => {
        console.error('HTTP Error', err);
      }
    });
  }
} 