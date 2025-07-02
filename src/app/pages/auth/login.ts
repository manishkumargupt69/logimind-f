import { Component, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule  } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
    selector: 'app-login',
    imports: [ FormsModule, RouterModule, ReactiveFormsModule ],
    templateUrl: './login.html',
    styleUrl : './login.scss',
})
export class Login {
  authService = inject(AuthService);
  router = inject(Router);
  constructor(private http: HttpClient ) { }

  loginForm = {
    userId: '',
    password: ''
  };

  onLogin() {
    this.http.post<{ status: string; data: any; message: String }>(`http://34.100.253.156:5012/auth/login`, this.loginForm).subscribe({
      next: (res) => {
        console.log('Response', res);
        if (res.status === "error") {
          this.authService.removeToken();
          console.log('Error', res.message);
          alert(res.message);
        } else {
            this.authService.saveToken(res?.data?.token);
            console.log('Success', res?.data?.token);
            this.router.navigate(['/dashboards']);
        }
      },
      error: (err) => {
        console.error('HTTP Error', err);
        alert(err.message);
      }
    });
    // console.log("Retrieved Token:", localStorage.getItem("authToken"));
  }
}
