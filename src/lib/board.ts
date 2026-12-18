export type Dish = {
  name: string;
  price_toman: number;
  description: string;
  source?: string;
  image: string;
};
export type Board = { title: string; theme: number; items: Dish[] };
export const themes = ["مرجانی", "شب کافه", "باغ زیتون"];
export const library: Record<string, string> = {
  "قهوه|لاته|کاپوچینو|اسپرسو": "coffee",
  پیتزا: "pizza",
  برگر: "burger",
  کیک: "cake",
  شیرینی: "pastry",
  سالاد: "salad",
  کباب: "grill",
  نان: "bread",
  بستنی: "icecream",
  شیر: "retail-milk",
  ماست: "retail-yogurt",
  "آب معدنی": "retail-water",
  برنج: "retail-rice",
  روغن: "retail-oil",
  چای: "tea",
  "تخم مرغ": "retail-eggs",
  سوپ: "soup",
  مرغ: "chicken",
  سیب: "retail-apples",
  بیسکویت: "retail-biscuit",
  ماکارونی: "retail-pasta",
  آبمیوه: "juice",
};
export function suggest(name: string) {
  const found = Object.entries(library).find(([r]) => new RegExp(r).test(name));
  return found ? `/media/${found[1]}.webp` : "";
}
