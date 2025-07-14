import {Component} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {RouterModule, Router} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {InputTextModule} from 'primeng/inputtext';
import {InputGroup} from 'primeng/inputgroup';
import {InputGroupAddon} from 'primeng/inputgroupaddon';
import {Ripple} from 'primeng/ripple';
import { AuthService } from '../auth.service';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/common-function.service';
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
    get passwordMismatch(): boolean {
        return !!this.password1 && !!this.password2 && this.password1 !== this.password2;
    }
    constructor(private authService: AuthService, public router: Router, private commonService: CommonFunctionService) {}

    onSubmit() {
        if (!this.password1 || !this.password2 || this.password1 !== this.password2) {
            return;
        }
        const mobile = this.authService.getMobileNumber();
        const ciphertext = this.commonService.getSecretKey(environment?.secretKey, this.password1);
        const payload = {
            mobile,
            password: ciphertext.password,
            iv: ciphertext.ivBase64
        };
        this.authService.resetPassword(payload).subscribe({
            next: () => {
                this.router.navigate(['/auth/login']);
            },
            error: (err) => {
                // Optionally show a different error here
            }
        });
    }
} 