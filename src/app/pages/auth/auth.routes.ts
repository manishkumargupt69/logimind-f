import { Routes } from '@angular/router';
import { OtpFlowGuard } from '../../guards/otp-flow.guard';
import { AuthGuard } from '../../guards/auth.guard';
import { LoginGuard } from '../../guards/login.guard';

export default [
    { 
        path: '', 
        redirectTo: 'login', 
        pathMatch: 'full' 
    }, 
    { 
        path: 'login', 
        loadComponent: () => import('./login/login.component').then((c) => c.Login),
        canActivate: [LoginGuard]
    },
    { 
        path: 'register', 
        loadComponent: () => import('./register').then((c) => c.Register),
        canActivate: [LoginGuard]
    },
    { 
        path: 'forgotpassword', 
        loadComponent: () => import('./forgot-password/forgot-password/forgot-password.component').then((c) => c.ForgotPasswordComponent),
        canActivate: [LoginGuard]
    },
    { 
        path: 'error', 
        loadComponent: () => import('./error').then((c) => c.Error) 
    },
    { 
        path: 'error2', 
        loadComponent: () => import('./error2').then((c) => c.Error2) 
    },
    { 
        path: 'access', 
        loadComponent: () => import('./accessdenied').then((c) => c.AccessDenied) 
    },
    { 
        path: 'access2', 
        loadComponent: () => import('./accessdenied2').then((c) => c.AccessDenied2) 
    },
    { 
        path: 'newpassword', 
        loadComponent: () => import('./newpassword/newpassword.component').then((c) => c.NewPassword), 
        canActivate: [OtpFlowGuard] 
    },
    { 
        path: 'reset-password', 
        loadComponent: () => import('./newpassword/newpassword.component').then((c) => c.NewPassword), 
        canActivate: [AuthGuard] 
    },
    { 
        path: 'verification', 
        loadComponent: () => import('./verification/verification.component').then((c) => c.Verification), 
        canActivate: [OtpFlowGuard] 
    },
    { 
        path: 'lockscreen', 
        loadComponent: () => import('./lockscreen').then((c) => c.LockScreen) 
    },
    { 
        path: '**', 
        redirectTo: '/notfound' 
    }
] as Routes;