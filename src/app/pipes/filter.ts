import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'myfilter',
  pure: false
})
export class MyFilterPipe implements PipeTransform {
  transform(all: any[], cards: any): any {
    if (!cards || !all) {
      return cards;
    }

    return all.filter(ao => ao.userUUID !== Object.keys(cards).filter(bo => bo === ao.userUUID)[0])
  }
}