import {Component} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {RouterModule, Router, ActivatedRoute} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {InputTextModule} from 'primeng/inputtext';
import {InputGroup} from 'primeng/inputgroup';
import {InputGroupAddon} from 'primeng/inputgroupaddon';
import {Ripple} from 'primeng/ripple';
import { AuthService } from '../auth.service';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { NgIf } from '@angular/common';

@Component({
    selector: 'app-new-password',
    standalone: true,
    imports: [InputTextModule, ButtonModule, RouterModule, FormsModule, InputGroup, InputGroupAddon, Ripple,NgIf],
    templateUrl: './newpassword.component.html',
    styleUrls: ['./newpassword.component.scss'],
})
export class NewPassword {
    password1: string = '';
    password2: string = '';
    show1: boolean = false;
    show2: boolean = false;
    public backLink: string = '';
    public backText: string = '';
    get passwordMismatch(): boolean {
        return !!this.password1 && !!this.password2 && this.password1 !== this.password2;
    }
    constructor(private authService: AuthService, public router: Router, private commonService: CommonFunctionService) {
        const currentRoute = this.router.url.split('?')[0].split('#')[0];
        if (currentRoute === '/auth/newpassword') {
            this.backLink = '/auth/login';
            this.backText = 'Back to Login';
        } else if (currentRoute === '/auth/reset-password') {
            this.backLink = '/dashboards';
            this.backText = 'Back to Dashboard';
        } else {
            this.backLink = '/';
            this.backText = 'Back';
        }
    }

    ngOnInit() {
    }

    onSubmit() {
        if (!this.password1 || !this.password2 || this.password1 !== this.password2) {
            return;
        }
        // Try to get mobile from AuthService (forgot password flow)
        let mobile = this.authService.getMobileNumber();
        // If not found, get from loginInfo in localStorage (reset password after login)
        if (!mobile) {
            const loginData :any = JSON.parse(localStorage.getItem('loginInfo')!);
            if (loginData) {
                console.log(mobile,'mobile',loginData)
                try {
                   mobile = loginData?.userData?.mobile;
                    // adjust key as per your structure
                } catch (e) {
                    // handle parse error if needed
                }
            }
        }
        if (!mobile) {
            // Optionally show an error or redirect
            return;
        }
        const ciphertext = this.commonService.getSecretKey(environment?.secretKey, this.password1);
        const payload = {
            mobile,
            password: ciphertext?.password,
            iv: ciphertext.ivBase64
        };
        this.authService.resetPassword(payload).subscribe({
            next: () => {
                this.authService.removeToken();
                this.router.navigate(['auth/login']);
            },
            error: (err) => {
                // Optionally show a different error here
            }
        });
    }
} 