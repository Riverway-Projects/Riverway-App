import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  name: "otuTransform",
})
export class OtuTransformPipe implements PipeTransform {
  transform(value: unknown, ...args: unknown[]): any {
    var result = this.addDelimiter(value, "-", 3);
    return result;
  }

  addDelimiter(number, delimiter, digits) {
    number = number?.toString() || "";

    var result = "";
    var count = 0;

    for (var i = 0; i < number.length; i++) {
      result += number.charAt(i);

      count++;

      if (count === digits) {
        if (i !== number.length - 1) {
          result += delimiter;
        }
        count = 0;
      }
    }

    return result;
  }
}
