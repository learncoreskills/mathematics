/**
 * English ordinal word for a positive integer, e.g. ordinalWord(1) === "1st",
 * ordinalWord(11) === "11th", ordinalWord(22) === "22nd".
 *
 * Rule: if n mod 100 is 11, 12, or 13, always use "th" (the "teens" exception). Otherwise look
 * at n mod 10: 1 -> "st", 2 -> "nd", 3 -> "rd", anything else -> "th".
 */
export function ordinalWord(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${n}th`;
  }

  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}
