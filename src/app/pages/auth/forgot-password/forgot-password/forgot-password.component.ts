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

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, NgIf, ButtonModule, RippleModule, RouterModule,InputNumber, InputGroup, InputGroupAddon],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent implements OnInit{
  forgotForm: FormGroup;
  submitted = false;

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthService) {
    this.forgotForm = this.fb.group({
      countryCode: ['91', Validators.required],
      mobileNumber: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]]
    });
  }

  ngOnInit(): void {
    const nav = history.state;
    //need to handle further for forget mpin pending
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
        this.router.navigate(['/auth/verification']);
      },
      error: (err) => {
        alert('Failed to send OTP: ' + (err?.error?.message || err.message));
      }
    });
  }
}
