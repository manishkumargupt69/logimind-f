import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { StationaryUnusedComponent } from './stationary-unused.component';

describe('StationaryUnusedComponent', () => {
  let component: StationaryUnusedComponent;
  let fixture: ComponentFixture<StationaryUnusedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StationaryUnusedComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({})
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StationaryUnusedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
