import { Component, inject, OnDestroy, ViewChildren, QueryList, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { LOGIN_ENDPOINTS } from '@/apiEndPoint';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NgClass, NgIf, NgFor } from '@angular/common';
import { ConfirmationService, MessageService } from 'primeng/api';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterModule, ReactiveFormsModule, NgIf, NgClass, NgFor],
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
  year = new Date().getFullYear();

  // OTP specific
  otpSent = false;
  otpTimer = 0;
  private otpTimerInterval: any;

  // OTP Boxes (6 digits)
  otpBoxes = Array(6).fill('');
  otpValue: string[] = ['', '', '', '', '', ''];
  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

  // MPIN Boxes (4 digits)
  mpinBoxes = Array(4).fill('');
  mpinValue: string[] = ['', '', '', ''];
  @ViewChildren('mpinInput') mpinInputs!: QueryList<ElementRef>;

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
      mpin: ['']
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
    this.resetOtpBoxes();
    this.resetMpinBoxes();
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

  // ============= OTP BOX METHODS =============
  onOtpInput(event: any, index: number) {
    const input = event.target;
    const value = input.value;

    // Allow only numbers
    if (!/^\d*$/.test(value)) {
      this.otpValue[index] = '';
      input.value = '';
      return;
    }

    // Move to next input if value is entered
    if (value && index < 5) {
      const nextInput = this.otpInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }

    // Update form control with complete OTP
    this.updateOtpFormControl();
  }

  onOtpKeydown(event: KeyboardEvent, index: number) {
    const input = event.target as HTMLInputElement;

    // Handle backspace
    if (event.key === 'Backspace') {
      if (!input.value && index > 0) {
        const prevInput = this.otpInputs.toArray()[index - 1];
        if (prevInput) {
          prevInput.nativeElement.focus();
        }
      }
    }

    // Handle arrow keys
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      const prevInput = this.otpInputs.toArray()[index - 1];
      if (prevInput) {
        prevInput.nativeElement.focus();
      }
    }

    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      const nextInput = this.otpInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }
  }

  onOtpPaste(event: ClipboardEvent) {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    const digits = pastedData.replace(/\D/g, '').slice(0, 6);

    for (let i = 0; i < digits.length; i++) {
      this.otpValue[i] = digits[i];
    }

    const nextEmptyIndex = digits.length < 6 ? digits.length : 5;
    const nextInput = this.otpInputs.toArray()[nextEmptyIndex];
    if (nextInput) {
      nextInput.nativeElement.focus();
    }

    this.updateOtpFormControl();
  }

  updateOtpFormControl() {
    const completeOtp = this.otpValue.join('');
    this.otpForm.patchValue({ otp: completeOtp });
  }

  isOtpComplete(): boolean {
    return this.otpValue.every(digit => digit !== '');
  }

  getOtpValue(): string {
    return this.otpValue.join('');
  }

  resetOtpBoxes() {
    this.otpValue = ['', '', '', '', '', ''];
    setTimeout(() => {
      const firstInput = this.otpInputs?.toArray()[0];
      if (firstInput) {
        firstInput.nativeElement.focus();
      }
    }, 100);
  }

  // ============= MPIN BOX METHODS =============
  onMpinInput(event: any, index: number) {
    const input = event.target;
    const value = input.value;

    // Allow only numbers
    if (!/^\d*$/.test(value)) {
      this.mpinValue[index] = '';
      input.value = '';
      return;
    }

    // Move to next input if value is entered
    if (value && index < 3) {
      const nextInput = this.mpinInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }

    // Update form control with complete MPIN
    this.updateMpinFormControl();
  }

  onMpinKeydown(event: KeyboardEvent, index: number) {
    const input = event.target as HTMLInputElement;

    // Handle backspace
    if (event.key === 'Backspace') {
      if (!input.value && index > 0) {
        const prevInput = this.mpinInputs.toArray()[index - 1];
        if (prevInput) {
          prevInput.nativeElement.focus();
        }
      }
    }

    // Handle arrow keys
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      const prevInput = this.mpinInputs.toArray()[index - 1];
      if (prevInput) {
        prevInput.nativeElement.focus();
      }
    }

    if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault();
      const nextInput = this.mpinInputs.toArray()[index + 1];
      if (nextInput) {
        nextInput.nativeElement.focus();
      }
    }
  }

  onMpinPaste(event: ClipboardEvent) {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    const digits = pastedData.replace(/\D/g, '').slice(0, 4);

    for (let i = 0; i < digits.length; i++) {
      this.mpinValue[i] = digits[i];
    }

    const nextEmptyIndex = digits.length < 4 ? digits.length : 3;
    const nextInput = this.mpinInputs.toArray()[nextEmptyIndex];
    if (nextInput) {
      nextInput.nativeElement.focus();
    }

    this.updateMpinFormControl();
  }

  updateMpinFormControl() {
    const completeMpin = this.mpinValue.join('');
    this.mpinForm.patchValue({ mpin: completeMpin });
  }

  isMpinComplete(): boolean {
    return this.mpinValue.every(digit => digit !== '');
  }

  getMpinValue(): string {
    return this.mpinValue.join('');
  }

  resetMpinBoxes() {
    this.mpinValue = ['', '', '', ''];
    setTimeout(() => {
      const firstInput = this.mpinInputs?.toArray()[0];
      if (firstInput) {
        firstInput.nativeElement.focus();
      }
    }, 100);
  }


  // Password Login
  onLogin() {
    this.submitted = true;

    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading = true;

    const password = this.loginForm.value.password;
    const ciphertext = this.commonService.getSecretKey(environment?.secretKey, password);

    const loginData = {
      userId: this.loginForm.value.emailId,
      password: ciphertext.password,
      iv: ciphertext.ivBase64,
      detail:true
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
        mobile: this.otpFormControl['mobile'].value + ""
      };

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
            // Focus first OTP box
            setTimeout(() => {
              const firstInput = this.otpInputs?.toArray()[0];
              if (firstInput) {
                firstInput.nativeElement.focus();
              }
            }, 100);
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

      if (this.otpForm.invalid || !this.isOtpComplete()) {
        return;
      }

      this.isLoading = true;

      const verifyData = {
        userId: this.otpFormControl['mobile'].value + "",
        loginOtp: this.getOtpValue()
      };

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

    if (this.mpinForm.invalid || !this.isMpinComplete()) {
      return;
    }

    this.isLoading = true;

    const mpinData = {
      userId: this.mpinFormControl['userId'].value,
      mpin: this.getMpinValue()
    };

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
    this.otpTimer = 60;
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
    this.resetOtpBoxes();
    this.otpFormControl['otp'].reset();
    this.otpSubmitted = false;
    this.otpSent = false;
    this.onOtpLogin();
  }

  ngOnDestroy() {
    this.clearOtpTimer();
  }
}