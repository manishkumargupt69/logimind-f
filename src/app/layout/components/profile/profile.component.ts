import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '@/pages/auth/auth.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { extensionObj } from '@/shared/constant-data';
import { CardModule } from 'primeng/card';
import { UtilityService } from '@/layout/service/utility.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    CardModule,
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  readonly defaultProfileImage = '/images/default-image.png';
  profileForm: FormGroup;
  imagePreview: string | ArrayBuffer | null = null;
  selectedImage: File | null = null;
  loading = false;
  error: string = '';
  loginInfo :any;
  private hasTriedProfileImageRefresh = false;
  constructor(private fb: FormBuilder, private utilityService :UtilityService ,private authService: AuthService,private commonService:CommonFunctionService,private router: Router,) {
    this.profileForm = this.fb.group({
      name: ['', Validators.required],
      mobile: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      email: ['', [Validators.required, Validators.email]],
      userId: ['', Validators.required],
      lastLogin: [''],
      profilePic: [null]
    });
  }

  ngOnInit() {
    this.loginInfo  =  this.authService.getLoginInfo();
    this.profileDetail();
   
  }

  profileDetail(){
    this.loading = true;
    this.authService.getUserDetail(this.loginInfo?.userData?.id).subscribe({
      next: (response:any) => {
         let user = response?.data?.data;
        this.profileForm.patchValue({
          name: user?.name,
          mobile: user?.mobile,
          email: user?.email,
          userId: user?.userId,
          lastLogin: user?.lastLogin
        });
        this.imagePreview =  localStorage?.getItem('ProfileImage');
        this.hasTriedProfileImageRefresh = false;
        this.loading = false;
      },
      error: (err:any) => {
        this.error = 'Failed to load user details.';
        this.loading = false;
      }
    });
  }
  imageInputClickHandler(event:any) {
    document.getElementById('profile-upload')?.click();
  }
  onProfileImageError() {
    if (this.hasTriedProfileImageRefresh) {
      this.imagePreview = this.defaultProfileImage;
      return;
    }

    this.hasTriedProfileImageRefresh = true;
    this.authService.refreshProfileImageSignedUrl().subscribe((signedUrl) => {
      this.imagePreview = signedUrl || this.defaultProfileImage;
    });
  }
 async docsInputChangeHandler(event:any) {
    let validation = await this.commonService.checkValidFile(event);
    if(!extensionObj.imgExtensions.includes(validation)){
    //   this.toastService.showNotification('error','Incorrect File Format. Please try again.')
      event.target.value = '';
      return;
    }
    if(validation.includes('Unknown')){
    //   this.toastService.showNotification('error','Incorrect File Format. Please try again.')
      event.target.value = '';
      return;
    }
    this.setDocuments(event.target?.files[0]);

}
 async setDocuments(imgObject: File) {
    const formData = new FormData();
    formData.append('file', imgObject);
    this.commonService.uploadToCloud(formData, this.loginInfo?.userData?.id).subscribe((res: any) => {
      if (res['status']) {
        this.commonService.updateProfileImage(res?.data?.signedUrl);
        this.imagePreview = res?.data?.signedUrl
        this.profileDetail();
      }
    },(error) => {
       
  });
}
  onSubmit() {
    if (this.profileForm.invalid) return;
    const payload: any = {};
    Object.entries(this.profileForm.value).forEach(([key, value]) => {
      if (key !== 'profilePic') {
        payload[key] = value;
      }
    });
    this.loading = true;
    this.authService.updateUserProfile(payload, this.loginInfo?.userData?.id).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.profileDetail();
        this.commonService.updateProfileUserData(res?.data)
        this.utilityService.showSuccess(res?.message);
        // --- Update localStorage with new profile info ---
        const loginData = localStorage.getItem('loginDataInfo');
        if (loginData) {
          try {
            const parsed = JSON.parse(loginData);
            parsed.userData.name = this.profileForm.value.name;
            parsed.userData.email = this.profileForm.value.email;
            parsed.userData.mobile = this.profileForm.value.mobile;
            localStorage.setItem('loginDataInfo', JSON.stringify(parsed));

          } catch (e) {}
        }
        this.router.navigate(['/dashboards'])
      },
      error: () => {
        this.error = 'Failed to update profile.';
        this.loading = false;
      }
    });
  }
} 
