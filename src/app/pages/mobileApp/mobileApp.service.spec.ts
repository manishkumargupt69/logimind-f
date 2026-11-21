import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { MobileAppService } from './mobileApp.service';
import { ApiClientService } from '@/core/api/api-client.service';
import { of } from 'rxjs';

describe('MobileAppService', () => {
    let service: MobileAppService;
    let apiClientSpy: jasmine.SpyObj<ApiClientService>;

    beforeEach(() => {
        const spy = jasmine.createSpyObj('ApiClientService', ['get']);

        TestBed.configureTestingModule({
            providers: [MobileAppService, provideHttpClient(), { provide: ApiClientService, useValue: spy }]
        });

        service = TestBed.inject(MobileAppService);
        apiClientSpy = TestBed.inject(ApiClientService) as jasmine.SpyObj<ApiClientService>;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should call getApkSignedUrl with path and expiryMinutes', (done) => {
        const mockResponse = { data: { signedUrl: 'https://storage.googleapis.com/test.apk' } };
        apiClientSpy.get.and.returnValue(of(mockResponse));

        service.getApkSignedUrl('APK/Jivonex.Apk', 120).subscribe((res) => {
            expect(res).toEqual(mockResponse);
            expect(apiClientSpy.get).toHaveBeenCalled();
            done();
        });
    });

    it('should extract signedUrl correctly from nested data', () => {
        const backendResponse = {
            status: 'success',
            message: 'APK signed URL generated successfully.',
            data: {
                filePath: 'APK/Jivonex.Apk',
                expiresInMinutes: 120,
                signedUrl: 'https://storage.googleapis.com/stage-innolabs/APK/Jivonex.Apk?sig=123'
            }
        };
        expect(service.extractSignedUrl(backendResponse)).toBe('https://storage.googleapis.com/stage-innolabs/APK/Jivonex.Apk?sig=123');
        expect(service.extractSignedUrl({ data: { signedUrl: 'https://example.com/1.apk' } })).toBe('https://example.com/1.apk');
        expect(service.extractSignedUrl({ signedUrl: 'https://example.com/2.apk' })).toBe('https://example.com/2.apk');
        expect(service.extractSignedUrl({ data: { url: 'https://example.com/3.apk' } })).toBe('https://example.com/3.apk');
        expect(service.extractSignedUrl({ data: 'https://example.com/4.apk' })).toBe('https://example.com/4.apk');
        expect(service.extractSignedUrl('https://example.com/5.apk')).toBe('https://example.com/5.apk');
    });

    it('should extract filename from path', () => {
        expect(service.getFilenameFromPath('APK/Jivonex.Apk')).toBe('Jivonex.Apk');
        expect(service.getFilenameFromPath('folder/sub/app.apk')).toBe('app.apk');
    });
});
