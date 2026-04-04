import { NgIf } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputNumber } from 'primeng/inputnumber';
import { AppConfigurator } from '@/layout/components/app.configurator';
import { ButtonModule } from 'primeng/button';
import { InputGroup } from 'primeng/inputgroup';
import { InputGroupAddon } from 'primeng/inputgroupaddon';
import { RippleModule } from 'primeng/ripple';
import { AuthService } from '@/pages/auth/auth.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, NgIf, ButtonModule, RippleModule, RouterModule, InputNumber, InputGroup, InputGroupAddon, UiLabelPipe],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent implements OnInit {
  forgotForm: FormGroup;
  submitted = false;
  forgotType: 'password' | 'mpin' = 'password';
  forgotLabel: string = 'Forgot Password';
  private uiLabel = new UiLabelPipe();

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthService) {
    this.forgotForm = this.fb.group({
      countryCode: ['91', Validators.required],
      mobileNumber: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]]
    });
  }

  ngOnInit(): void {
    const nav = history.state;
    if (nav && nav.source === 'mpin') {
      this.forgotType = 'mpin';
      this.forgotLabel = this.uiLabel.transform('forgotPassword.forgotMpinTitle', 'Forgot MPIN');
    } else {
      this.forgotType = 'password';
      this.forgotLabel = this.uiLabel.transform('forgotPassword.title', 'Forgot Password');
    }
  }

  get f() { return this.forgotForm.controls; }

  onSubmit() {
    this.submitted = true;
    if (this.forgotForm.invalid) return;
    const countryCode = this.forgotForm.value.countryCode;
    const mobile = this.forgotForm.value.mobileNumber.toString();
    const payload = { countryCode, mobile: mobile };

    this.authService.setMobileNumber(mobile); // Only store the number, not the code
    this.authService.sendOtp(payload).subscribe({
      next: (res: any) => {
        const expiryTimestamp = res?.otpExpiry ? new Date(res.otpExpiry).getTime() : 0;
        this.authService.setOtpExpiry(expiryTimestamp);
        this.router.navigate(['/auth/verification'], {
          state: { source: this.forgotType === 'mpin' ? 'mpin' : 'password' }
        });
      },
      error: (err) => {
        alert(this.uiLabel.transform('errorMessages.failedToSendOtp', 'Failed to send OTP') + ': ' + (err?.error?.message || err.message));
      }
    });
  }
}
