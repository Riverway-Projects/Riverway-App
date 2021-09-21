import { async, ComponentFixture, TestBed,tick,fakeAsync } from '@angular/core/testing';
import { Component, OnInit } from '@angular/core';
import { AppcontextService } from '../service/appcontext.service';
import { EventService } from '../service/event.service';
import { ApiService } from '../service/api.service';
import { NgForm } from '@angular/forms';
import { LoggerService } from '../service/logger/logger.service';
import * as $ from 'jquery';
import { DomSanitizer } from '@angular/platform-browser';
import { NavbarComponent } from './navbar.component';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { FilterPipe} from '../filter.pipe';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import {HttpClientModule} from '@angular/common/http';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { defer } from 'rxjs';
import { BehaviorSubject } from 'rxjs';
import {By} from "@angular/platform-browser";
import { Observable } from 'rxjs/Observable';


export function asyncData<T>(data: T) {
  return defer(() => Promise.resolve(data));
}

class MockApiService  extends ApiService {

  check(otu?: string) {
    const fetchdata = {
      "status":200,
      "data":{
        "eventData":{"eventCreatedTS": "1554188109691","eventName": "84wtd","eventUUID": "Event:_AuJWb_3Fy"},
        "userData":{"lastLoc": {"lat":12.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "nj9ok","userUUID": "User:Labj7NUDF","userimg":""},
        "token": "token"
      }};



      console.log("Mocking Api Service" + fetchdata);
      return asyncData(fetchdata);
    }

    getAllUsers() {
      let user = {"userUUID":"User:getall","userName":"ABkwyf","userCreatedTS":"1554706736020","lastLoc":{"lat":12.99528,"lng":77.6844862}};
      let userobj = {"usersData":user};
      console.log('getAllUsers');
      console.log(userobj);

      return asyncData(userobj);
    }

    removeUser() {
      console.log("called removeUSer Mock");
      let user = {"userUUID":"User:getall","userName":"ABkwyf","userCreatedTS":"1554706736020","lastLoc":{"lat":12.99528,"lng":77.6844862}};
      let userobj = {"userObject":user};
      return asyncData(userobj);
    }
  }
  export class MockAppcontextService extends AppcontextService {
    hmark = {};
    eventObj: any;
    userObj: any;
    appName: any;
    joinEventTrigger = new BehaviorSubject<string>("");
    userLocationUpdatedObservers={};
    socketToken;
    eventName = new BehaviorSubject<string>("EVENT NAME");
    userListUpdated = new BehaviorSubject("");
    exitevent = new BehaviorSubject<string>("");
    eventList = new BehaviorSubject<string>("");

    panAllUsers = new BehaviorSubject<string>("");

    public event = {"eventCreatedTS": "1554188109691","eventName": "84wtd","eventUUID": "Event:_AuJWb_3Fy"};
    public user = {"lastLoc": {"lat":12.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "nj9ok","userUUID": "User:Labj7NUDF","userimg":""};

    constructor() {
      super();
      this.userObj = this.user;
      this.eventObj = this.event;
    }
  }
  export class MockEventService  {
    public event = {"eventCreatedTS": "1554188109691","eventName": "84wtd","eventUUID": "Event:_AuJWb_3Fy"};
    public user = {"lastLoc": {"lat":12.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "rkwyf","userUUID": "User:Babj7NUDF","userimg":""};
    //  public obs: Observable;
    public observer;  //for adduser
    public deleteuserobs;
    constructor() {
      console.log('mock event constructor');
      //this.obs = Observable.create((observer) => { console.log('setting observer');console.log(observer);}) ;
    }
    public setuser(user) {
      this.user = user;
    }
    public getuser() {
      return this.user;
    }
    mapSubscribe(data) {
      console.log('MockEventService Map Subscribe');
    }

    updateLocation(location) {
      // console.log("update location");
      console.log('MockEventService Update Location');

    }


    userAdded = () => {

      //  let user2 = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "myname","userUUID": "User:somejunk","userimg":""};
      //  let user = {"userUUID":"User:mvfTEAK8m","userName":"rkwyf","userCreatedTS":"1554706736020","lastLoc":{"lat":12.99528,"lng":77.6844862}};
      let userobj = {"userObject":this.user};
      console.log('User Added:');
      console.log(userobj);
      //    return asyncData(userobj);
      return Observable.create((observer) => {
        this.observer = observer;
        console.log(observer);
        observer.next(userobj);

      });



    }

    userLocationUpdated = (userId) => {
      console.log('UserLocationUpdated');
      //    return asyncData(this.user);
    }

    userLocationUpdatedForPan = () => {
      // To Observe Location change and pan all users to bounds
      console.log('UserLocationUpdatedForPan');
      //  return asyncData(this.user);
    }

    userDetailUpdatedFor = (userId) => {
      console.log('UserDetailUpdatedFor');
      //  return asyncData(this.user);
    }

    userDetailUpdatedForCM = (userId) => {
      console.log('UserDetailUpdatedForCM');
      //    return asyncData(this.user);
    }

    userRemovedFor = (userId) => {
      console.log('UserREmoved');
      //  return asyncData(this.user);
    }

    userDetailUpdated = () => {
      console.log('UserDetailUpdated');
      return asyncData(this.user);
    }

    userRemoved = () => {
      console.log('UserRemoved');
      let user = {"userUUID":"User:unknown","userName":"abc","userCreatedTS":"1554706736020","lastLoc":{"lat":12.99528,"lng":77.6844862}};
      let userobj = {"userObject":user};

      return Observable.create((observer) => {
        this.deleteuserobs = observer;

        this.deleteuserobs.next(userobj);

      });



      //return null;
    }

    eventUpdated = () => {
      console.log('Event Updaed');
      console.log(this.event);
      return asyncData(this.event);
    }
  }

  fdescribe('NavbarComponent', () => {
    let component: NavbarComponent;
    let fixture: ComponentFixture<NavbarComponent>;
    let aservice: MockApiService;
    let eservice: MockEventService;
    beforeEach(async(() => {
      TestBed.configureTestingModule({
        imports:
        [
          BrowserModule,
          FormsModule,
          HttpClientTestingModule,
          HttpClientModule
        ],
        declarations: [ NavbarComponent,
          FilterPipe ],
          providers: [HttpClient,
            {provide: ApiService, useClass: MockApiService},
            {provide: EventService, useClass: MockEventService},
            {provide: AppcontextService, useClass: MockAppcontextService}
          ]
        })
        .compileComponents();
      }));

      beforeEach(() => {
        fixture = TestBed.createComponent(NavbarComponent);
        //    let aservice = TestBed.get(ApiService);
        let eservice = TestBed.get(EventService);
        fixture.autoDetectChanges(true);
        component = fixture.componentInstance;
        fixture.detectChanges();
      });




      it('should create Navbar Component', () => {
        expect(component).toBeTruthy();
      });

      it('should have #display_members #group_rtc #share_modal_id #memCount count(.location_pin)=1', () => {
        const nativeElement: HTMLElement = fixture.nativeElement;
        let atags = nativeElement.querySelector('#display_members');
        console.log(atags);
        expect(atags).toBeTruthy();
        atags = nativeElement.querySelector('#group_rtc');
        console.log(atags);
        expect(atags).toBeTruthy();
        atags = nativeElement.querySelector('#share_modal_id');
        console.log(atags);
        expect(atags).toBeTruthy();
        atags = nativeElement.querySelector('#memCount');
        console.log(atags);
        expect(atags).toBeTruthy();
        let atagpin = nativeElement.querySelectorAll('.location_pin');
        console.log(atagpin.length);
        expect(atagpin.length).toBe(1);
      });

      it('On Click GroupRTC, show menu for RTC. make #group_rtc class active,  and display dropdown with class open', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let delem  = fixture.debugElement.query(By.css('#group_rtc'));

        let atag = nativeElement.querySelector('#group_rtc');
        let dropdown = nativeElement.querySelector('.dropdown_content');
        fixture.detectChanges();
        fixture.whenStable().then(() => {
          console.log('stable, triggering click');
          //    atag.click();
          fixture.detectChanges();
          $("#group_rtc").trigger( "click" );
          console.log("class names after click: " +atag.getAttribute("class"));
          //   expect(false).toBeTruthy();
          expect(atag.getAttribute("class")).toContain('active'); // this should be true
          expect(dropdown.getAttribute("class")).toContain('open');
          fixture.detectChanges();

          fixture.whenStable().then(() => {
            fixture.detectChanges();
            console.log($(".dropdown_content").css("display"));
            expect($(".dropdown_content").css("display")).toContain('block');
            //  expect(false).toBeTruthy();

          });

        });

      }));

      it('On click down arrow at user exit should display. on click member_tx #leave should display inline-block ', async(() => {


        fixture.whenStable().then(() => {
          fixture.detectChanges();
          $(".member_tx").trigger( "click" );

          fixture.detectChanges();

          fixture.whenStable().then(() => {
            fixture.detectChanges();
            console.log($("#leave").css("display"));
            expect($("#leave").css("display")).toContain('block');
            //  expect(false).toBeTruthy();

          });

        });

      }));

      it('On click cancel button at Event Members. .team_search should close. ', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;

        let atag = nativeElement.querySelector('#group_rtc');
        fixture.detectChanges();
        fixture.whenStable().then(() => {
          $("#display_members").trigger( "click" );
          fixture.detectChanges();
          fixture.whenStable().then(() => {
            fixture.detectChanges();
            $("#cancelBtn").trigger( "click" );

            fixture.detectChanges();

            fixture.whenStable().then(() => {
              fixture.detectChanges();
              console.log($(".team_search").css("display"));
              console.log(fixture.isStable());
              expect($(".team_search").css("display")).not.toContain('block');
              //  expect(false).toBeTruthy();

            });

          });
        });
      }));

      it('On click exit, function ApiService.removeUser() should be called. ', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let atag: HTMLElement = nativeElement.querySelector('#leave');
        const apiservice = jasmine.createSpyObj('MockApiService', ['removeUser']);
        let rspy = apiservice.removeUser.and.returnValue( asyncData({"status":200}) );
        fixture.whenStable().then(() => {
          fixture.detectChanges();

          //$(".myclass").trigger( "click" );
          atag.click();
          fixture.detectChanges();
          fixture.whenStable().then(() => {
            fixture.detectChanges();
            expect(apiservice.removeUser).toHaveBeenCalled();

          });

        });

      }));

      it('On click Users Icon, .team_search should be shown. #display_members should be active.', async(() => {


        let nativeElement: HTMLElement = fixture.nativeElement;
        let atag = nativeElement.querySelector('#display_members');
        let teamlistmodal = nativeElement.querySelector('.team_search');
        fixture.whenStable().then(() => {
          fixture.detectChanges();
          $("#display_members").trigger( "click" );
          fixture.whenStable().then(() => {
            fixture.detectChanges();
            console.log(atag.getAttribute("class"));
            console.log($(".team_search").css("display"));
            expect(atag.getAttribute("class")).toContain('active'); // this should be true
            expect($(".team_search").css("display")).toContain('block');
            $("#display_members").trigger( "click" );
          });

        });

      }));

      it(' No of users in team_search should be 1.', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let eeservice = TestBed.get(EventService);
        fixture.whenStable().then(() => {
          fixture.detectChanges();
          let teamlist = nativeElement.querySelectorAll('#team_find_list .list_row');

          expect(teamlist.length).toBe(1);
          console.log(teamlist);

        });
      }));

      it('Add an user through UserAdded Event. No of users in team_search should be 2.', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let eeservice = TestBed.get(EventService);
        let useradd = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser1","userUUID": "User:addanuser1","userimg":""};
        let userobj = {"userObject":useradd};

        eeservice.observer.next(userobj);

        fixture.whenStable().then(() => {
          fixture.detectChanges();
          let teamlist = nativeElement.querySelectorAll('#team_find_list .list_row');
          console.log(teamlist.length);
          expect(teamlist.length).toBe(2);


        });
      }));

      it('Add an user and delete the same user . No of users in team_search should be 1.', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let eeservice = TestBed.get(EventService);
        let useradd = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser1","userUUID": "User:addanuser1","userimg":""};
        let userobj = {"userObject":useradd};

        eeservice.observer.next(userobj);
        eeservice.deleteuserobs.next(userobj);
        fixture.whenStable().then(() => {
          fixture.detectChanges();
          let teamlist = nativeElement.querySelectorAll('#team_find_list .list_row');
          console.log(teamlist.length);
          expect(teamlist.length).toBe(1);


        });
      }));

      it('Add two users and delete one . No of users in team_search should be 2.', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let eeservice = TestBed.get(EventService);
        let useradd = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser1","userUUID": "User:addanuser1","userimg":""};
        let userobj = {"userObject":useradd};
        let useradd2 = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser2","userUUID": "User:addanuser2","userimg":""};
        let userobj2 = {"userObject":useradd2};

        eeservice.observer.next(userobj);
        eeservice.observer.next(userobj2);
        eeservice.deleteuserobs.next(userobj);
        fixture.whenStable().then(() => {
          fixture.detectChanges();
          let teamlist = nativeElement.querySelectorAll('#team_find_list .list_row');
          console.log(teamlist.length);
          expect(teamlist.length).toBe(2);

        });
      }));

      it('Add Two  Users by Triggering UserAdded Event. No of users in team_search should be 3.', async(() => {
        let nativeElement: HTMLElement = fixture.nativeElement;
        let eeservice = TestBed.get(EventService);
        let useradd3 = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser3","userUUID": "User:addanuser3","userimg":""};
        let userobj3 = {"userObject":useradd3};

        eeservice.observer.next(userobj3);
        let useradd2 = {"lastLoc": {"lat":13.9952433,"lng":77.6845237},"userCreatedTS": "1554188109682","userName": "addanuser2","userUUID": "User:addanuser2","userimg":""};
        let userobj2 = {"userObject":useradd2};
        eeservice.observer.next(userobj2);
        fixture.whenStable().then(() => {
          fixture.detectChanges();
          let teamlist = nativeElement.querySelectorAll('#team_find_list .list_row');
          console.log(teamlist.length);
          expect(teamlist.length).toBe(3);


        });
      }));




    });
