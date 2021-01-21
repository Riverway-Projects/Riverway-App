import { TestBed,getTestBed } from '@angular/core/testing';
//import {HttpClientTestingModule,HttpTestingController } from '@angular/common/http/testing';
import { HttpClientModule } from "@angular/common/http";
import { Backendpeer } from './backendpeer';
import { HttpClient } from "@angular/common/http";
import {ApiService} from '../service/api.service';
import {RtcService} from '../service/rtc.service';
import {ContextService} from '../service/context.service';
import {EventService} from '../service/event.service';

describe('BackendpeerService', async () => {
  let injector: TestBed;
  let service: Backendpeer;
  //  let httpMock: HttpClientTestingModule;
  let httpClient: HttpClient;
  beforeEach(async() => TestBed.configureTestingModule({
    imports: [HttpClientModule],
    providers: [Backendpeer,ApiService,EventService,ContextService],

  }));
  // TestBed.configureTestingModule({
  //       imports: [HttpClientTestingModule],
  //       providers: [BackendpeerService],
  //     }).compileComponents();

  //  this.videos = document.createElement('div');
  // this.videos.className = 'grid';
  // document.body.appendChild(this.videos);
  // assign(peerConnection) {
  //   var receivers = peerConnection.getReceivers().map(receiver => receiver.track);
  //   console.log("Before Answer PeerConnection Receivers",peerConnection.getReceivers());
  //
  //   receivers.forEach((receiver) => {
  //   if(receiver.kind !="audio") {
  //
  //   let newarray = [receiver];
  //   let remoteVideo = document.createElement('video');
  //     document.body.appendChild(remoteVideo);
  //   remoteVideo.autoplay = true;
  //
  //   const remoteStream = new MediaStream(newarray);
  //   console.log("remoteStream ==",remoteStream);
  //   remoteVideo.srcObject = remoteStream;
  //   }else {console.log('Skipping audio streams');}
  //   });
  // }

  it('should be created', async (done) => {
    //  const service: BackendpeerService = TestBed.get(BackendpeerService);
    injector = getTestBed();
    let audio_constraint = {
      sampleRate: 48000,
      channelCount: 2,
      volume: 1.0,
      echoCancellation: true,
      autoGainControl: true,
    };

    let constraints: any = {
      audio: audio_constraint,
      video: { width: 640, height: 480 }
    };
    httpClient = TestBed.get(HttpClient);

     httpClient.post('http://localhost:3000/api/tracker/createeum',{userName: "myname",eventName: "myevent"},{withCredentials: true})
     .subscribe(data =>
       expect(data).toBeTruthy()
     );
    console.log("getting media device ...");
    await navigator.mediaDevices
    .getUserMedia(constraints)
    .then(async(stream) => {
      let service = new Backendpeer(injector);
      let api = TestBed.get(ApiService);
      api.check().subscribe((data) => {
        console.log(data);
      })
      //  let logger = injector.get(LoggerService);
      console.log("connecting ...");
      await service.connect("User:123","Meeting:123",stream);

      setTimeout(async () => {
        console.log("Inside Function......")
        let service2 = new Backendpeer(injector);
        service2.addUser("User:123");
        service2.trackObservables["User:123"].subscribe((data) => {
          console.log("Received event at backend peer TESTCASE.. ");
        });
        await service2.connect("User:124","Meeting:123",stream);

      //  expect(service).toBeTruthy();
      //  done();
      }, 10000);

      // setTimeout(async () => {
      //   console.log("Inside Function...... third user")
      //   let service3 = new Backendpeer(injector);
      //   await service3.connect("User:125","Meeting:123",stream);
      //   service3.trackObservables["User:125"].subscribe((data) => {
      //     console.log("Received event at backend peer TESTCASE.. ");
      //   });
      //   expect(service).toBeTruthy();
      //   done();
      // }, 20000);

    });
  });
});
