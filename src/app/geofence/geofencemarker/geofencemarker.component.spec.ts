import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { GeofencemarkerComponent } from './geofencemarker.component';

describe('GeofencemarkerComponent', () => {
  let component: GeofencemarkerComponent;
  let fixture: ComponentFixture<GeofencemarkerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ GeofencemarkerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GeofencemarkerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
