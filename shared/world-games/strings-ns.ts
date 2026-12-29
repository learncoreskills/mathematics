// F-2026-12-18-0204: the hint ladder and the wrong-answer reason of Numeria's counting games (count on, count back,
// skip count). Not in the world strings: only the activities that opt in (through `numeriaCountFeedback`) carry them.
// English and French together; each rung is short, gentle (no timers, nothing lost) and never names the answer.

// F-2026-12-18-0205: the reasons for the digit-swap decoy (number names) and the reversed row (ordering). Same cue in both
// languages, no blame: each says what to look at again, never the answer.
export const EN_NS_NAME: Record<string, string> = {
  "reason.digits-swapped": "Check the order of the digits. Which one comes first?",
  // F-2026-12-18-0502: the expanded-form questions point to the place, "which one comes first" is ambiguous there.
  "reason.place-swapped": "Look at the tens place. Which digit belongs there?",
  // F-2026-12-18-0605: number dictation, a dropped placeholder zero (305 typed as 35).
  "reason.zero-missing": "Check each place. An empty place still needs a digit.",
};
export const FR_NS_NAME: Record<string, string> = {
  "reason.digits-swapped": "Vérifie l'ordre des chiffres. Lequel vient en premier ?",
  "reason.place-swapped": "Regarde la place des dizaines. Quel chiffre va là ?",
  "reason.zero-missing": "Vérifie chaque place. Une place vide a besoin d'un chiffre.",
};
// F-2026-12-18-0605: the number-line games: the tick next to the right one (one step off) is a miscount of the ticks.
export const EN_NS_LINE: Record<string, string> = {
  "reason.tick-neighbour": "Count the ticks from a number you can see.",
};
export const FR_NS_LINE: Record<string, string> = {
  "reason.tick-neighbour": "Compte les traits à partir d'un nombre visible.",
};
// F-2026-12-18-0701: the Roman numeral games: two reasons (a small letter before a big one added instead of taken away; the
// letters read in the wrong order) and a three-rung hint ladder. None names the answer.
export const EN_NS_ROMAN: Record<string, string> = {
  "reason.added-not-subtracted": "A small letter before a big one is taken away.",
  "reason.digits-reversed": "Check the letter order. Which letter should come first?",
  "hint.roman.1": "Look at each letter. What is each one worth?",
  // F-2026-12-18-9302: a full sentence and a worked pair (IV takes the small letter away, VI adds it); no value is named.
  "hint.roman.2": "IV takes the small letter away. VI adds it.",
  "hint.roman.3": "Go left to right. Add or take away each one.",
};
export const FR_NS_ROMAN: Record<string, string> = {
  "reason.added-not-subtracted": "Une petite lettre avant une grande se retire.",
  "reason.digits-reversed": "Vérifie l'ordre des lettres. Laquelle doit venir en premier ?",
  "hint.roman.1": "Regarde chaque lettre. Que vaut-elle ?",
  "hint.roman.2": "IV retire la petite lettre. VI l'ajoute.",
  "hint.roman.3": "Va de gauche à droite. Ajoute ou retire chaque lettre.",
};
// F-2026-12-18-9402: on the clock face IIII is how real clocks write 4, so the clock game gives IIII its own reason line.
export const EN_NS_ROMAN_CLOCK: Record<string, string> = {
  "reason.clock-iiii": "Some clocks show IIII. Here, small before big: take away.",
};
export const FR_NS_ROMAN_CLOCK: Record<string, string> = {
  "reason.clock-iiii": "Certaines horloges montrent IIII. Ici, petit avant grand : on retire.",
};
// F-2026-12-18-0802: the odd / even sorting games: three reasons (a ten called odd; a number judged by its first digit;
// a three-digit number judged by its middle digit) and a three-rung hint ladder (counters in pairs, two columns of dots,
// the last digit decides). "Pair up" is "forme des paires"; even is "pair" and odd "impair" (the bin labels). No rung names an answer.
export const EN_NS_ODDEVEN: Record<string, string> = {
  "reason.ten-ending-odd": "A number ending in 0 pairs up with none left over.",
  "reason.first-digit-judged": "Look at the end of the number. The last digit decides.",
  "reason.middle-digit-judged": "The middle digit doesn't matter here. Look at the last digit.",
  // The first rung pictures the counters, so it works for a number too big to lay out; the third bridges pairs -> last digit.
  "hint.oddEven.1": "Picture that many counters in pairs. Is one left over?",
  "hint.oddEven.2": "Draw the dots in two columns. Do both columns match?",
  "hint.oddEven.3": "Tens pair up. The last digit decides: 0, 2, 4, 6 or 8 means even.",
};
export const FR_NS_ODDEVEN: Record<string, string> = {
  "reason.ten-ending-odd": "Un nombre qui finit par 0 forme des paires sans reste.",
  "reason.first-digit-judged": "Regarde la fin du nombre. Le dernier chiffre décide.",
  "reason.middle-digit-judged": "Le chiffre du milieu ne compte pas ici. Regarde le dernier chiffre.",
  "hint.oddEven.1": "Imagine ce nombre de jetons en paires. Est-ce qu'il en reste un ?",
  "hint.oddEven.2": "Dessine les points en deux colonnes. Les colonnes sont pareilles ?",
  "hint.oddEven.3": "Les dizaines font des paires. Le dernier chiffre décide : pair si 0, 2, 4, 6 ou 8.",
};
// F-2026-12-18-0502: one reason for each direction, each naming which end goes first.
export const EN_NS_ORDER: Record<string, string> = {
  "reason.order-reversed-asc": "Start with the smallest. Which one is it?",
  "reason.order-reversed-desc": "Start with the biggest. Which one is it?",
};
export const FR_NS_ORDER: Record<string, string> = {
  "reason.order-reversed-asc": "Commence par le plus petit. Où est-il ?",
  "reason.order-reversed-desc": "Commence par le plus grand. Où est-il ?",
};

export const EN_NS_COUNT: Record<string, string> = {
  "reason.counted-by-ones": "Nice counting! Now hop the whole step in one go.",
  // F-2026-12-18-0502: at a step of one hundred the realistic slip is a hop of ten.
  "reason.counted-by-tens": "You counted by tens. Hop the whole hundred instead.",
  // F-2026-12-18-1106: the rollover slips of counting on past a nine and back past a ten.
  "reason.rollover-tens-kept": "Ones back to zero? Tens go up one.",
  "reason.rollover-ones-kept": "When tens go up, ones start again at zero.",
  "reason.rollover-by-ten": "That is ten less. Which number is just one less?",
  "hint.nextSkip.1": "Look at two neighbours. How far apart are they?",
  "hint.nextSkip.2": "Every hop is the same size. Use that hop again.",
  "hint.nextSkip.3": "Start at the number before the blank. Make one hop.",
};

export const FR_NS_COUNT: Record<string, string> = {
  "reason.counted-by-ones": "Bien compté ! Fais maintenant un grand saut d'un coup.",
  "reason.counted-by-tens": "Tu as compté par 10. Saute de 100 d'un coup.",
  "reason.rollover-tens-kept": "Unités à zéro ? Les dizaines montent.",
  "reason.rollover-ones-kept": "Si les dizaines montent, les unités repartent à zéro.",
  "reason.rollover-by-ten": "C'est dix de moins. Quel nombre est juste un de moins ?",
  "hint.nextSkip.1": "Regarde deux voisins. Chaque fois, ça change de combien ?",
  "hint.nextSkip.2": "Chaque saut a la même taille. Reprends-le.",
  "hint.nextSkip.3": "Pars du nombre avant le vide. Fais un seul saut.",
};
