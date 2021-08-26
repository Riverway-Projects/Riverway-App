import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MarkeriwComponent } from './markeriw.component';

describe('MarkeriwComponent', () => {
  let component: MarkeriwComponent;
  let fixture: ComponentFixture<MarkeriwComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MarkeriwComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MarkeriwComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
