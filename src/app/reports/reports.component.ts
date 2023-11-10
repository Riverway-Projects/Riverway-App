import { Component, OnInit, ViewChild } from '@angular/core';
import { ContextService } from '../service/context.service';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';



@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss'],
})
export class ReportsComponent implements OnInit {
ridersList = ['Samee Shaik', 'Venugopal', 'Manoj'];
filterDuration = ['Month', 'Week', 'Day', 'Custom'];
allSelected=false;
SearchModal: any = "";
itemVal = 5;
reportFilterForm: FormGroup;
range = new FormGroup({
  start: new FormControl(null),
  end: new FormControl(null),
});
rating = 3;

serirs = [
  {
    data:[
      {
      series:[{
              name: '',
              data: [
                {
                  color: 'red',
                  radius: '112%',
                  innerRadius: '88%',
                  y: 100,
                },
              ],
              type: undefined,
            }],
            text:'Total-Orders'
          }
    ]
},
{
  data:[
    {
    series:[{
            name: '',
            data: [
              {
                color: 'blue',
                radius: '112%',
                innerRadius: '88%',
                y: 10,
              },
            ],
            type: undefined,
          }],
          text:'Orders-Accepted'
        }
  ]
},
{
  data:[
    {
    series:[{
            name: '',
            data: [
              {
                color: 'green',
                radius: '112%',
                innerRadius: '88%',
                y: 10,
              },
            ],
            type: undefined,
          }],
          text:'Orders-Rejected'
        }
  ]
},
{
  data:[
    {
    series:[{
            name: '',
            data: [
              {
                color: 'orange',
                radius: '112%',
                innerRadius: '88%',
                y: 80,
              },
            ],
            type: undefined,
          }],
          text:'Orders-Delivered'
        }
  ]
}
]
//report riders details table start
riderDetailsHeader = [
  { id: 1, isFilter: false, hideFilter: false, name: "riderName", title: "Rider Name", order: 1, isHide: false },
  { id: 2, isFilter: false, hideFilter: false, name: "numOfOrders", title: "Number of Orders", order: 2, isHide: false },
  { id: 3, isFilter: false, hideFilter: false, name: "numOfAccepted", title: "Number of Accepted", order: 3, isHide: false },
  { id: 4, isFilter: false, hideFilter: false, name: "numOfRejected", title: "Number of Rejected", order: 4, isHide: true },
  { id: 5, isFilter: false, hideFilter: false, name: "numOfDelivered", title: "Number of Delivered", order: 5, isHide: false },
  { id: 6, isFilter: false, hideFilter: false, name: "ratings", title: "Ratings", order: 6, isHide: false },
  { id: 7, isFilter: false, hideFilter: false, name: "feedback", title: "Feedback", order: 7, isHide: false },
]
riderDetailsData = [
  {
    riderName: "Samee Shaik",
    numOfOrders: "10",
    numOfAccepted: "7",
    numOfRejected: "3",
    numOfDelivered: "7",
    ratings:"5",
    feedback: "Testing"
  },
  {
    riderName: "Venugopal",
    numOfOrders: "20",
    numOfAccepted: "7",
    numOfRejected: "13",
    numOfDelivered: "7",
    ratings:"1",
    feedback: "Testing"
  },
  {
    riderName: "Manoj",
    numOfOrders: "25",
    numOfAccepted: "20",
    numOfRejected: "5",
    numOfDelivered: "20",
    ratings:"3",
    feedback: "Testing"
  },
  {
    riderName: "Shibin",
    numOfOrders: "30",
    numOfAccepted: "20",
    numOfRejected: "10",
    numOfDelivered: "20",
    ratings:"3",
    feedback: "Testing"
  },
  {
    riderName: "Sayan",
    numOfOrders: "10",
    numOfAccepted: "5",
    numOfRejected: "5",
    numOfDelivered: "5",
    ratings:"3",
    feedback: "Testing"
  },
  {
    riderName: "Sowmya",
    numOfOrders: "12",
    numOfAccepted: "10",
    numOfRejected: "2",
    numOfDelivered: "10",
    ratings:"4",
    feedback: "Testing"
  },
  {
    riderName: "Naveen",
    numOfOrders: "5",
    numOfAccepted: "5",
    numOfRejected: "0",
    numOfDelivered: "5",
    ratings:"5",
    feedback: "Testing"
  },
  {
    riderName: "Maya",
    numOfOrders: "15",
    numOfAccepted: "11",
    numOfRejected: "4",
    numOfDelivered: "11",
    ratings:"4",
    feedback: "Testing"
  },
  {
    riderName: "Rajesh",
    numOfOrders: "8",
    numOfAccepted: "4",
    numOfRejected: "4",
    numOfDelivered: "4",
    ratings:"3",
    feedback: "Testing"
  },
  {
    riderName: "Christy",
    numOfOrders: "10",
    numOfAccepted: "5",
    numOfRejected: "5",
    numOfDelivered: "5",
    ratings:"3",
    feedback: "Testing"
  }
]
feedbackSlidesData = [
  {
    id:1,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Samee Shaik",
    duraction: "2 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "5"
  },
  {
    id:2,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Venugopal",
    duraction: "10 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "1"
  },
  {
    id:3,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Shibin",
    duraction: "1 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "5"
  },
  {
    id:4,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Manoj",
    duraction: "13 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "4"
  },
  {
    id:5,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Sowmya",
    duraction: "25 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "3"
  },
  {
    id:6,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Nagraj",
    duraction: "25 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "3"
  },
  {
    id:7,
    imagepath: "../../assets/img/user_img2.png",
    custName: "Naveen",
    duraction: "25 days ago",
    feedbackContent: "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever..",
    ratings: "3"
  }
]
globalOrderDetails = [
  {
    id:1,
    orderIcon: "../../assets/img/report-dashboard/SVG Icons/a-icon.svg",
    orderValue: 75,
    orderTitle: "Total Orders",
    arrowIcon: "../../assets/img/report-dashboard/SVG Icons/e-icon.svg",
    duraction: "81% (30 days)"
  },
  {
    id:2,
    orderIcon: "../../assets/img/report-dashboard/SVG Icons/b-icon.svg",
    orderValue: 62,
    orderTitle: "Orders Accepted",
    arrowIcon: "../../assets/img/report-dashboard/SVG Icons/e-icon.svg",
    duraction: "70% (30 days)"
  },
  {
    id:3,
    orderIcon: "../../assets/img/report-dashboard/SVG Icons/c-icon.svg",
    orderValue: 13,
    orderTitle: "Orders Rejected",
    arrowIcon: "../../assets/img/report-dashboard/SVG Icons/f-icon.svg",
    duraction: "10% (30 days)"
  },
  {
    id:4,
    orderIcon: "../../assets/img/report-dashboard/SVG Icons/d-icon.svg",
    orderValue: 22,
    orderTitle: "Orders Delivered",
    arrowIcon: "../../assets/img/report-dashboard/SVG Icons/f-icon.svg",
    duraction: "12% (30 days)"
  }
];

feedbackPagePersize = 4;
config: any;
paginationShow = false;
start = 0;
end = this.feedbackPagePersize;
//report rider details table end
@ViewChild('select') select: MatSelect;
  constructor(public _appContext?: ContextService,  private formBuilder?: FormBuilder) { }

  ngOnInit() {
    // this.feedbackSlidesData = this.feedbackSlidesDataMain;
    // console.log(this._appContext,"_appContext",)
    this.reportFilterFormVal();
    this.getPaginationConfig();
  }
  async getPaginationConfig(){
    this.paginationShow = true;
    this.config ={
      id: "alaramCustom",
      itemsPerPage: 5,
      currentPage: 1,
      totalItems: this.riderDetailsData?.length
    };
    this.config.itemsPerPage = this.itemVal ;
    
  }

  pageChanged(event){
    this.config.currentPage = event;
  }


  itemsperpage(value) {
    this.config.currentPage = 1;
    console.log(value,"value checking");
    this.config.itemsPerPage = value;
  } 
  reportFilterFormVal(){
    this.reportFilterForm = this.formBuilder.group({
      'selectRider': [null ],
      'filterDuration': [null]
   });
  }
  toggleAllSelection() {
    let arr = [];
    if (this.allSelected) {
      this.select.options.forEach((item: MatOption) => {
        item.select();
        // let uuid = item?.value?.userUUID.split(':')[1];
        // arr.push(uuid);
      });
      // this.userFilter.taskerId = { $or: arr };
    } else {
      this.select.options.forEach((item: MatOption) => {
        item.deselect();
        arr = [];
        // this.userFilter.taskerId = '';
      }
      );
    }
  }
   optionClick() {
    let newStatus = true;
    let arr =[]
    this.select.options.forEach((item: MatOption) => {
      console.log(item,"item")
      if (!item.selected) {
        newStatus = false;
      }else{
        // let uuid = item?.value?.userUUID.split(':')[1];
      //  arr.push(uuid);
      }
    });
    this.allSelected = newStatus;
    console.log(arr,"arra");
    if(arr?.length > 0){
      // this.userFilter.taskerId = { $or: arr };
    }else{
      // this.userFilter.taskerId = '';
    }
  }
  prev(){
   
    if(this.start > 0){
    this.end = this.start;
    this.start = this.start - this.feedbackPagePersize;
    }
    
  }
next(){
  console.log(this.feedbackSlidesData?.length,"feedbackSlidesData");
  let len = Math.ceil(this.feedbackSlidesData?.length / this.feedbackPagePersize);

  if(this.end < this.feedbackSlidesData?.length){
  this.start = this.end;
  this.end = this.end + this.feedbackPagePersize;
  }
}


}

