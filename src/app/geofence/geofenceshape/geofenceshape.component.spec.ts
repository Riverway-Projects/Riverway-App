import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { GeofenceshapeComponent } from './geofenceshape.component';

describe('GeofenceshapeComponent', () => {
  let component: GeofenceshapeComponent;
  let fixture: ComponentFixture<GeofenceshapeComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ GeofenceshapeComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GeofenceshapeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
