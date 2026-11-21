import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { ApkComponent } from './apk.component';
import { MobileAppService } from '@/pages/mobileApp/mobileApp.service';

describe('ApkComponent', () => {
    let component: ApkComponent;
    let fixture: ComponentFixture<ApkComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ApkComponent],
            providers: [provideHttpClient(), MessageService, MobileAppService]
        }).compileComponents();

        fixture = TestBed.createComponent(ApkComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
