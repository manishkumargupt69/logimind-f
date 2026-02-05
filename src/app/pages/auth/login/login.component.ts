import { Component, inject, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { LOGIN_ENDPOINTS } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NgClass, NgIf } from '@angular/common';
import { ConfirmationService, MessageService } from 'primeng/api';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterModule, ReactiveFormsModule, NgIf, NgClass],
  providers: [ConfirmationService, MessageService],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class Login implements OnDestroy {
  authService = inject(AuthService);
  router = inject(Router);
  commonService = inject(CommonFunctionService);
  fb = inject(FormBuilder);

  constructor(private http: HttpClient,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {
    this.initializeForms();
  }

  // Forms
  loginForm!: FormGroup;
  otpForm!: FormGroup;
  mpinForm!: FormGroup;

  // UI States
  loginMethod: 'password' | 'otp' | 'mpin' = 'password';
  show = false;
  showMpin = false;
  submitted = false;
  otpSubmitted = false;
  mpinSubmitted = false;
  isLoading = false;
  year=new Date().getFullYear();

  // OTP specific
  otpSent = false;
  otpTimer = 0;
  private otpTimerInterval: any;

  initializeForms() {
    // Password login form
    this.loginForm = this.fb.group({
      emailId: ['', [Validators.required]],
      password: ['', Validators.required]
    });

    // OTP login form
    this.otpForm = this.fb.group({
      mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      otp: ['']
    });

    // MPIN login form
    this.mpinForm = this.fb.group({
      userId: ['', [Validators.required]],
      mpin: ['', [Validators.required, Validators.pattern(/^\d{4,6}$/)]]
    });
  }

  get loginFormControl() {
    return this.loginForm.controls;
  }

  get otpFormControl() {
    return this.otpForm.controls;
  }

  get mpinFormControl() {
    return this.mpinForm.controls;
  }

  switchLoginMethod(method: 'password' | 'otp' | 'mpin') {
    this.loginMethod = method;
    this.resetForms();
  }

  resetForms() {
    this.submitted = false;
    this.otpSubmitted = false;
    this.mpinSubmitted = false;
    this.isLoading = false;
    this.otpSent = false;
    this.otpTimer = 0;
    this.loginForm.reset();
    this.otpForm.reset();
    this.mpinForm.reset();
    this.clearOtpTimer();
  }

  onFocusEvent(inputFieldId: string) {
    this.commonService.onFocusEvent(inputFieldId);
  }

  showPassword() {
    this.show = !this.show;
  }

  toggleMpin() {
    this.showMpin = !this.showMpin;
  }

  // Password Login
  onLogin() {
    this.submitted = true;
    
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading = true;

    // Encryption logic
    const password = this.loginForm.value.password;
    const ciphertext = this.commonService.getSecretKey(environment?.secretKey, password);

    const loginData = {
      userId: this.loginForm.value.emailId,
      password: ciphertext.password,
      iv: ciphertext.ivBase64
    };

    this.http.post<{ status: string; data: any; message: string }>(
      `${environment.baseUrl}${LOGIN_ENDPOINTS.LOGIN}`, 
      loginData
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.status === "error") {
          this.authService.removeToken();
        } else {
          if (res?.data) {
            sessionStorage.setItem('userData', JSON.stringify(res.data));
          }
          this.authService.saveLoginInfo(res?.data);
          this.router.navigate(['/dashboards']);
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('HTTP Error', err);
      }
    });
  }

  // OTP Login - Send OTP
  onOtpLogin() {
    if (!this.otpSent) {
      // Send OTP
      this.otpSubmitted = true;
      
      if (this.otpFormControl['mobile'].invalid) {
        return;
      }

      this.isLoading = true;

      const otpData = {
        mobile: this.otpFormControl['mobile'].value+""
      };

      // Replace with your actual OTP send endpoint
      this.http.post<{ status: string; data: any; message: string }>(
        `${environment.baseUrl}${LOGIN_ENDPOINTS.OTP_LOGIN_GENERATE_OTP}`, 
        otpData
      ).subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.status === "success") {
            this.otpSent = true;
            this.otpFormControl['otp'].setValidators([Validators.required, Validators.pattern(/^\d{6}$/)]);
            this.otpFormControl['otp'].updateValueAndValidity();
            this.startOtpTimer();
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.messageService.add({
            severity: 'warn',
            summary: 'Failed to login',
            detail: err?.error?.message,
            life: 3000,
          });
        }
      });
    } else {
      // Verify OTP
      this.otpSubmitted = true;
      
      if (this.otpForm.invalid) {
        return;
      }

      this.isLoading = true;

      const verifyData = {
        userId: this.otpFormControl['mobile'].value+"",
        loginOtp: this.otpFormControl['otp'].value
      };

      // Replace with your actual OTP verify endpoint
      this.http.post<{ status: string; data: any; message: string }>(
        `${environment.baseUrl}${LOGIN_ENDPOINTS.LOGIN}`, 
        verifyData
      ).subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.status === "success") {
            if (res?.data) {
              sessionStorage.setItem('userData', JSON.stringify(res.data));
            }
            this.authService.saveLoginInfo(res?.data);
            this.router.navigate(['/dashboards']);
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.messageService.add({
            severity: 'warn',
            summary: 'Failed',
            detail: err?.error?.message,
            life: 3000,
          });
          console.error('OTP Verify Error', err);
        }
      });
    }
  }

  // MPIN Login
  onMpinLogin() {
    this.mpinSubmitted = true;
    
    if (this.mpinForm.invalid) {
      return;
    }

    this.isLoading = true;

    const mpinData = {
      userId: this.mpinFormControl['userId'].value,
      mpin: this.mpinFormControl['mpin'].value
    };

    // Replace with your actual MPIN login endpoint
    this.http.post<{ status: string; data: any; message: string }>(
      `${environment.baseUrl}${LOGIN_ENDPOINTS.LOGIN}`, 
      mpinData
    ).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.status === "error") {
          this.authService.removeToken();
        } else {
          if (res?.data) {
            sessionStorage.setItem('userData', JSON.stringify(res.data));
          }
          this.authService.saveLoginInfo(res?.data);
          this.router.navigate(['/dashboards']);
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.messageService.add({
            severity: 'warn',
            summary: 'Failed',
            detail: err?.error?.message,
            life: 3000,
          });
        console.error('MPIN Login Error', err);
      }
    });
  }

  startOtpTimer() {
    this.otpTimer = 60; // 60 seconds timer
    this.clearOtpTimer();
    
    this.otpTimerInterval = setInterval(() => {
      this.otpTimer--;
      if (this.otpTimer <= 0) {
        this.clearOtpTimer();
      }
    }, 1000);
  }

  clearOtpTimer() {
    if (this.otpTimerInterval) {
      clearInterval(this.otpTimerInterval);
      this.otpTimerInterval = null;
    }
  }

  resendOtp() {
    this.otpFormControl['otp'].reset();
    this.otpSubmitted = false;
    this.otpSent = false;
    this.onOtpLogin();
  }

  ngOnDestroy() {
    this.clearOtpTimer();
  }
}