import { Pipe, PipeTransform } from '@angular/core';
@Pipe({
  name: 'filter1'
})
export class FilterPipe implements PipeTransform {
  transform(items: any[], searchText: string, flag: string): any[] {
    if (!items) return [];
    if (!searchText) return items;
    searchText = searchText.toLowerCase();
    if(flag=='1')
    {
      return items.filter(item => item.value.eventName.toLowerCase().indexOf(searchText.toLowerCase()) !== -1);
    }
    else if(flag=='2') {
      return items.filter(item =>
        {
          // item.value.fenceDetails.fenceName.toLowerCase().indexOf(searchText.toLowerCase()) !== -1
          if(item.value.fenceDetails.fenceName) {
            if(item.value.fenceDetails.fenceName.toLowerCase().indexOf(searchText.toLowerCase()) !== -1){
              return true;
            }
            else{
              return false;
            }
          }
          else{
            if(item.value.fenceObj.fenceId.toLowerCase().indexOf(searchText.toLowerCase()) !== -1) {
              return true;
            }
            else {
              return false;
            }
          }
        });
      }
      else{
        return items.filter(item => item.value.userName.toLowerCase().indexOf(searchText.toLowerCase()) !== -1);
      }
    }
  }
