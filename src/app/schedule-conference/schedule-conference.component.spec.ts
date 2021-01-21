import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ScheduleConferenceComponent } from './schedule-conference.component';

describe('ScheduleConferenceComponent', () => {
  let component: ScheduleConferenceComponent;
  let fixture: ComponentFixture<ScheduleConferenceComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ScheduleConferenceComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ScheduleConferenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
