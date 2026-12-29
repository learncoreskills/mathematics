import { EN_RP, FR_RP } from "./strings-rp.js";
import { EN_PB, FR_PB } from "./strings-pb.js";
import { EN_FL, FR_FL } from "./strings-fl.js";
import { EN_AL, FR_AL } from "./strings-al.js";
import { EN_ME, FR_ME } from "./strings-me.js";
import { EN_GE, FR_GE } from "./strings-ge.js";
import { EN_WF, FR_WF } from "./strings-wf.js";
import { EN_DT, FR_DT } from "./strings-dt.js";
import { EN_PS, FR_PS } from "./strings-ps.js";
import { EN_NT, FR_NT } from "./strings-nt.js";
import { EN_OP, FR_OP } from "./strings-op.js";
import { EN_PV, FR_PV } from "./strings-pv.js";

// Words every world mini-game needs: places, game chrome, option labels, word banks and prompt templates.
// Merged into each activity's own strings (which keep only their `label`). English and French must carry the same keys.

const EN_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const FR_DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FR_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const EN_ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];
const FR_ORD = ["1er", "2e", "3e", "4e", "5e", "6e", "7e", "8e", "9e", "10e"];

const lists = (prefix: string, items: string[], from = 0): Record<string, string> => Object.fromEntries(items.map((v, i) => [`${prefix}.${i + from}`, v]));

const EN_EVENTS: Record<string, string> = {
  "ev.wake": "🌅 Wake up", "ev.breakfast": "🥣 Breakfast", "ev.sunrise": "🌄 Sunrise", "ev.assembly": "🏫 School starts",
  "ev.lunch": "🥪 Lunch", "ev.recess": "⚽ Recess", "ev.playground": "🛝 Playground", "ev.snack": "🍎 Snack time",
  "ev.dinner": "🍝 Dinner", "ev.bath": "🛁 Bath time", "ev.sunset": "🌇 Sunset", "ev.story": "📖 Bedtime story",
  "ev.sleep": "😴 Sleeping", "ev.stars": "✨ Stars shine", "ev.moon": "🌙 Moon is out", "ev.dream": "💭 Dreaming",
};
const FR_EVENTS: Record<string, string> = {
  "ev.wake": "🌅 Réveil", "ev.breakfast": "🥣 Déjeuner", "ev.sunrise": "🌄 Lever du soleil", "ev.assembly": "🏫 Début de l'école",
  "ev.lunch": "🥪 Dîner", "ev.recess": "⚽ Récréation", "ev.playground": "🛝 Parc de jeux", "ev.snack": "🍎 Collation",
  "ev.dinner": "🍝 Souper", "ev.bath": "🛁 Bain", "ev.sunset": "🌇 Coucher du soleil", "ev.story": "📖 Histoire du soir",
  "ev.sleep": "😴 Dodo", "ev.stars": "✨ Les étoiles brillent", "ev.moon": "🌙 La lune est là", "ev.dream": "💭 Rêves",
};
const EN_DUR: Record<string, string> = {
  "du.blink": "👁️ Blink", "du.clap": "👏 Clap", "du.jump": "🦘 One jump", "du.washHands": "🧼 Wash hands", "du.tieShoes": "👟 Tie shoes",
  "du.brushTeeth": "🪥 Brush teeth", "du.sing": "🎵 Sing a song", "du.walkSchool": "🚶 Walk to school", "du.bakeCookies": "🍪 Bake cookies", "du.eatLunch": "🥪 Eat lunch",
  "du.movie": "🎬 Watch a film", "du.schoolDay": "🏫 A school day", "du.sleep": "😴 A night's sleep", "du.carTrip": "🚗 A long car trip",
};
const FR_DUR: Record<string, string> = {
  "du.blink": "👁️ Cligner des yeux", "du.clap": "👏 Taper des mains", "du.jump": "🦘 Un saut", "du.washHands": "🧼 Se laver les mains", "du.tieShoes": "👟 Lacer ses souliers",
  "du.brushTeeth": "🪥 Se brosser les dents", "du.sing": "🎵 Chanter une chanson", "du.walkSchool": "🚶 Marcher vers l'école", "du.bakeCookies": "🍪 Cuire des biscuits", "du.eatLunch": "🥪 Manger le dîner",
  "du.movie": "🎬 Regarder un film", "du.schoolDay": "🏫 Une journée d'école", "du.sleep": "😴 Une nuit de sommeil", "du.carTrip": "🚗 Un long trajet en auto",
};
const EN_ROUTINES: Record<string, string> = {
  "rt.0.0": "⏰ Wake up", "rt.0.1": "🪥 Brush teeth", "rt.0.2": "🥣 Eat breakfast", "rt.0.3": "🎒 Pack the bag",
  "rt.1.0": "🎒 Pick up the bag", "rt.1.1": "🚌 Ride the bus", "rt.1.2": "📚 Start class", "rt.1.3": "🏠 Go home",
  "rt.2.0": "🌱 Plant the seed", "rt.2.1": "💧 Water it", "rt.2.2": "🌿 It grows", "rt.2.3": "🌻 It blooms",
  "rt.3.0": "🥚 Mix the batter", "rt.3.1": "🔥 Bake it", "rt.3.2": "🎂 Decorate it", "rt.3.3": "😋 Eat the cake",
};
const FR_ROUTINES: Record<string, string> = {
  "rt.0.0": "⏰ Se réveiller", "rt.0.1": "🪥 Se brosser les dents", "rt.0.2": "🥣 Prendre le déjeuner", "rt.0.3": "🎒 Préparer le sac",
  "rt.1.0": "🎒 Prendre son sac", "rt.1.1": "🚌 Monter dans l'autobus", "rt.1.2": "📚 Commencer la classe", "rt.1.3": "🏠 Rentrer à la maison",
  "rt.2.0": "🌱 Planter la graine", "rt.2.1": "💧 L'arroser", "rt.2.2": "🌿 Elle pousse", "rt.2.3": "🌻 Elle fleurit",
  "rt.3.0": "🥚 Mélanger la pâte", "rt.3.1": "🔥 La cuire", "rt.3.2": "🎂 La décorer", "rt.3.3": "😋 Manger le gâteau",
};

const EN_PLACES: Record<string, string> = {
  "place.ns.K": "Counting Creek", "place.ns.G1": "Tally Bridge", "place.ns.G2": "Hundred Hills", "place.ns.G3": "Thousand Falls", "place.ns.G4": "Million Mesa", "place.ns.G5": "Negative Narrows", "place.ns.G6": "Infinity Isles",
  "place.tim.K": "Day & Night Dunes", "place.tim.G1": "O'Clock Orchard", "place.tim.G2": "Quarter-Hour Quarry", "place.tim.G3": "Calendar Canyon", "place.tim.G4": "Elapsed Estuary", "place.tim.G5": "Timetable Tundra", "place.tim.G6": "Time Zone Terraces",
  "place.mon.K": "Penny Pond", "place.mon.G1": "Coin Cove", "place.mon.G2": "Note Nook", "place.mon.G3": "Change Chasm", "place.mon.G4": "Budget Bazaar", "place.mon.G5": "Discount District", "place.mon.G6": "Profit Peak",
};
const FR_PLACES: Record<string, string> = {
  "place.ns.K": "Ruisseau du Compte", "place.ns.G1": "Pont des Bâtons", "place.ns.G2": "Collines des Cent", "place.ns.G3": "Chutes des Mille", "place.ns.G4": "Mesa du Million", "place.ns.G5": "Détroit des Négatifs", "place.ns.G6": "Îles de l'Infini",
  "place.tim.K": "Dunes du Jour et de la Nuit", "place.tim.G1": "Verger de l'Heure Pile", "place.tim.G2": "Carrière du Quart d'Heure", "place.tim.G3": "Canyon du Calendrier", "place.tim.G4": "Estuaire du Temps Écoulé", "place.tim.G5": "Toundra des Horaires", "place.tim.G6": "Terrasses des Fuseaux",
  "place.mon.K": "Mare des Sous", "place.mon.G1": "Crique des Pièces", "place.mon.G2": "Recoin des Billets", "place.mon.G3": "Gouffre de la Monnaie", "place.mon.G4": "Bazar du Budget", "place.mon.G5": "Quartier des Soldes", "place.mon.G6": "Pic du Profit",
};

const EN_TITLES: Record<string, string> = {
  "ui.title.ns.pick": "Number Pop", "ui.title.ns.sort": "Bridge Sorter", "ui.title.ns.order": "Number Parade", "ui.title.ns.keypad": "Number Cruncher", "ui.title.ns.tray": "Count Basket",
  "ui.title.ns.clock": "Number Clock", "ui.title.ns.hop": "Line Hopper", "ui.title.ns.duel": "Number Showdown", "ui.title.ns.catch": "Number Catch",
  "ui.title.tim.pick": "Bell Ringer", "ui.title.tim.sort": "Sundial Sorter", "ui.title.tim.order": "Time Train", "ui.title.tim.keypad": "Time Counter", "ui.title.tim.tray": "Time Tray",
  "ui.title.tim.clock": "Clock Tower", "ui.title.tim.hop": "Time Hopper", "ui.title.tim.duel": "Time Duel", "ui.title.tim.catch": "Calendar Catch",
  "ui.title.mon.pick": "Coin Toss", "ui.title.mon.sort": "Market Sorter", "ui.title.mon.order": "Market Cart", "ui.title.mon.keypad": "Cash Register", "ui.title.mon.tray": "Fill the Till",
  "ui.title.mon.clock": "Shop Clock", "ui.title.mon.hop": "Price Hopper", "ui.title.mon.duel": "Price Duel", "ui.title.mon.catch": "Bargain Catch",
};
const FR_TITLES: Record<string, string> = {
  "ui.title.ns.pick": "Éclate le nombre", "ui.title.ns.sort": "Trieur du pont", "ui.title.ns.order": "Défilé des nombres", "ui.title.ns.keypad": "Croqueur de nombres", "ui.title.ns.tray": "Panier à compter",
  "ui.title.ns.clock": "Horloge des nombres", "ui.title.ns.hop": "Sauteur de droite", "ui.title.ns.duel": "Duel de nombres", "ui.title.ns.catch": "Attrape-nombres",
  "ui.title.tim.pick": "Sonneur de cloches", "ui.title.tim.sort": "Trieur du cadran", "ui.title.tim.order": "Train du temps", "ui.title.tim.keypad": "Compteur de temps", "ui.title.tim.tray": "Plateau du temps",
  "ui.title.tim.clock": "Tour de l'horloge", "ui.title.tim.hop": "Sauteur du temps", "ui.title.tim.duel": "Duel du temps", "ui.title.tim.catch": "Attrape-calendrier",
  "ui.title.mon.pick": "Pile ou pièce", "ui.title.mon.sort": "Trieur du marché", "ui.title.mon.order": "Charrette du marché", "ui.title.mon.keypad": "Caisse enregistreuse", "ui.title.mon.tray": "Remplis le tiroir-caisse",
  "ui.title.mon.clock": "Horloge de la boutique", "ui.title.mon.hop": "Sauteur de prix", "ui.title.mon.duel": "Duel de prix", "ui.title.mon.catch": "Attrape-aubaines",
};

const EN: Record<string, string> = {
  ...EN_PLACES,
  ...EN_TITLES,
  ...EN_EVENTS,
  ...EN_DUR,
  ...EN_ROUTINES,
  ...lists("day", EN_DAYS),
  ...lists("mon", EN_MONTHS),
  ...lists("ord", EN_ORD, 1),
  "lang": "en",
  "season.winter": "Winter", "season.spring": "Spring", "season.summer": "Summer", "season.autumn": "Autumn",
  "u.seconds": "seconds", "u.minutes": "minutes", "u.hours": "hours", "u.days": "days", "u.weeks": "weeks", "u.months": "months", "u.years": "years",
  "u1.minute": "minute", "u1.hour": "hour", "u1.day": "day", "u1.week": "week", "u1.year": "year",
  "pn.thousand": "thousand", "pn.million": "million", "pn.billion": "billion",
  "cur.euro": "euro", "cur.dollar": "dollar", "cur.pound": "pound", "cur.yen": "yen",
  "o.yes": "Yes", "o.no": "No", "o.odd": "Odd", "o.even": "Even", "o.colder": "colder", "o.warmer": "warmer",
  "o.famWhole": "Whole numbers", "o.famNeg": "Negative whole numbers", "o.famRat": "Fractions & decimals", "o.famIntAll": "integers (whole numbers, negative or not)",
  "o.day": "Day", "o.night": "Night", "o.morning": "Morning", "o.afternoon": "Afternoon", "o.evening": "Evening & night",
  "o.isLeap": "is a leap year", "o.notLeap": "is not a leap year", "o.leapYears": "leap years", "o.slips": "lines with a mistake",
  "o.stallFruit": "Fruit stall", "o.stallToys": "Toy stall", "o.stallBakery": "Bakery",
  "ui.pile": "Cards to sort", "ui.pickCard": "Tap a card.", "ui.pickBin": "Now tap where it goes.", "ui.bin": "Put it in", "ui.undo": "Take back",
  "ui.asc": "Smallest first!", "ui.desc": "Biggest first!", "ui.yard": "Waiting cards", "ui.reset": "Start again", "ui.go": "Go!", "ui.done": "Done!",
  "ui.catch": "Catch everything that is", "ui.caught": "caught", "ui.screen": "Your answer",
  "ui.minus": "Minus sign", "ui.dot": "Decimal point", "ui.erase": "Erase", "ui.cleared": "Cleared",
  "ui.tray": "Your tray", "ui.shelf": "Pieces to pick", "ui.add": "Add", "ui.remove": "Take off", "ui.empty": "Tap a piece to start",
  "ui.hours": "Hours", "ui.minutes": "Minutes", "ui.hourUp": "Hour +", "ui.hourDown": "Hour −", "ui.minUp": "Minutes +", "ui.minDown": "Minutes −", "ui.set": "Set it!",
  "ui.bigger": "Tap the BIGGER one", "ui.smaller": "Tap the SMALLER one", "ui.same": "They are the same",
  "ui.right": "Right!", "ui.wrong": "Not quite",
  // The label of the shared hint / reason line; only added to a scene that has a hint or a reason (see feedbackUi).
  "fb.help": "Help",
  // Numeria
  "q.count": "How many are there? Pop the right number.",
  "q.give": "Put exactly {n} on the tray.",
  "q.moreBig": "Which is more?", "q.moreSmall": "Which is less?",
  "q.show": "Pop the basket that shows {n}.",
  "q.writeFirst": "You write {n}. Which digit do you write first?",
  "q.twin": "Find the twin of {n}.",
  "q.nextUp": "Count on. What comes next? Pop it!", "q.nextDown": "Count back. What comes next? Pop it!",
  "q.nextType": "Count in steps of {s}. Type the missing number.",
  "q.nextMissing": "Which number is missing? Pop it!",
  "q.oneMore": "What is one more than {n}?", "q.oneLess": "What is one less than {n}?", "q.tenMore": "What is 10 more than {n}?", "q.tenLess": "What is 10 less than {n}?",
  "q.orderAsc": "Line them up, smallest first.", "q.orderDesc": "Line them up, biggest first.",
  "q.sign": "Which sign fits: <, > or =?",
  "q.hop": "Hop to {n}.", "q.readLine": "Which number is the frog on?",
  "q.typeWord": "Type the number: {w}", "q.sayNumber": "Which words say {n}?", "q.expandedPick": "Which number is this?", "q.expandedOf": "Which shows {n} in expanded form?", "q.whichWord": "Which number is {w}?",
  "q.romanToNum": "Which number is {r}?", "q.romanToRoman": "How do you write {n} in Roman numerals?",
  "q.oddEven": "Is each number odd or even? Look at the last digit.",
  "q.signedEval": "Work it out.", "q.tempWalk": "It is {start}°. It gets {change}° {dir}. What is the temperature now?", "q.tempGap": "How many degrees from {a}° to {b}°?",
  "q.distZero": "How far is {a} from zero?", "q.signOf": "Is the answer positive (+) or negative (−)?",
  "q.round": "Round {n} to the nearest {to}.", "q.between": "Type a number strictly between {lo} and {hi}.", "q.midpoint": "Type the number exactly halfway between {a} and {b}.",
  "q.kinCatch": "Catch every integer.", "q.kinSort": "Put each number in its smallest family.",
  "q.ladder": "How many {small}s make one {big}?",
  "q.place": "What is the value of the digit {d} in {n}?",
  "q.lakh": "Which number is this, written the international way?",
  "q.bond": "How many more make {total}?",
  "q.estimate": "About how many are there? Pop the best guess.",
  "q.storyAdd": "How many all together?", "q.storySub": "There are {total}. {gone} go away. How many are left?",
  "q.ordinal": "Tap the {ord}. Start at the flag.",
  // Chronia
  "q.readClock": "What time does the clock show?", "q.setClock": "Set the clock to {time}.",
  "q.routine": "Put the story in order: first, next, last.",
  "q.sortDayNight": "Does it happen in the day or at night?", "q.sortAmPm": "Is it a.m. or p.m.?", "q.sortThree": "Morning, afternoon or evening?",
  "q.orderDays": "Put the days in order.", "q.missingDay": "Which day is missing? {seq}", "q.dayBefore": "Today is {today}. What was yesterday?", "q.dayAfter": "Today is {today}. What is tomorrow?",
  "q.monthAfter": "Which month comes after {m}?", "q.orderMonths": "Put the months in order.", "q.monthDays": "How many days does {m} have in a normal year?", "q.monthSeason": "In which season is {m}?",
  "q.sortMonths": "How many days does each month have?",
  "q.sortUnits": "Seconds, minutes or hours? Sort them.", "q.longer": "Which takes longer?", "q.shorter": "Which is quicker?",
  "q.durHours": "How many hours from {from} to {to}?", "q.durMinutes": "How many minutes from {from} to {to}?", "q.durAsk": "How long is it from {from} to {to}?",
  "q.endClock": "It starts at {start} and lasts {add} minutes. Set the clock to the end.", "q.endPick": "It starts at {start} and lasts {add} minutes. When does it end?",
  "q.convOne": "How many {small} are in one {bigOne}?", "q.convBig": "How many {small} are in {n} {big}?", "q.convDecimal": "{h} hours is how many minutes?", "q.convMixed": "{n} minutes is how long in hours and minutes?",
  "q.calWeekday": "The 1st is a {first}. What day is the {d}th?", "q.daysYear": "{y} {leap}. How many days does the year have?",
  "q.weeksAhead": "Today is {m} {d}. What is the date {w} week(s) later?", "q.calJump": "Today is the {d}. The month has {len} days. What is the date {w} week(s) later?",
  "q.leap": "Catch every leap year.",
  "q.to24": "{t} in 24-hour time?", "q.to12": "{t} on a 12-hour clock?",
  "q.plan": "Put the trips in order so you never leave before the last one.", "q.connect": "Arrive at {arrive}. The next one leaves at {leave}. You need {need} minutes to change. Can you catch it?",
  "q.lookup": "The bus leaves {a} at {at}. When does it reach {b}?", "q.tripMinutes": "How many minutes is the trip?", "q.gapMinutes": "How long from {a} to {b}?",
  "q.zoneBehind": "It is {t} here. A friend is {diff} hours behind. What time is it there?", "q.zoneAhead": "It is {t} here. A friend is {diff} hours ahead. What time is it there?",
  "q.romanFace": "Which Roman numeral is at {n} on a clock?", "q.romanHour": "The hand points at {r}. Which hour is that?",
  "q.sayTime": "How do you say this time?", "q.unitOrder": "Put the units of time in order, shortest first.",
  // Mintopia
  "q.coinMatch": "The {toy} is worth {n}. Pop the coin that pays for it.",
  "q.payOne": "Pay {n} with just one coin.", "q.payFewest": "Pay {n} with only {k} coins.", "q.pay": "Pay exactly {n} with coins.",
  "q.purse": "How much money is in the purse?",
  "q.enough": "The {toy} costs {price}. The purse has {has}. Is it enough?",
  "q.basket": "What is the total of the basket?", "q.change": "It costs {cost}. You pay {paid}. What is the change?",
  "q.cheaper": "Which costs less?", "q.dearer": "Which costs more?",
  "q.writePrice": "{d} dollars and {c} cents. How is it written?", "q.toCents": "{amount} is how many cents?", "q.toDollars": "{cents} cents. How is it written in dollars?",
  "q.coinSet": "Which coins make {n}{unit}?", "q.greedy": "To pay {n}¢ with the fewest coins, which coin goes first?",
  "q.times": "{qty} items cost {each} each. What is the total?", "q.split": "A bill of {bill} is shared by {people} people. How much does each pay?",
  "q.bestBuy": "Which is the better price for one item?", "q.perUnit": "A {size} g pack costs {price}. What is the price per 100 g?",
  "q.saleOff": "{pct}% off {price}. How much is taken off?", "q.salePrice": "{pct}% off {price}. What is the sale price?",
  "q.budget": "Your budget is {limit}. Catch every basket that fits.", "q.receipt": "Catch every receipt line that is wrong.",
  "q.affordEstimate": "The basket is about {est}. You have {has}. Can you afford it?", "q.estimateTotal": "{a} and {b}. About how much altogether?",
  "q.shopSort": "Take each item to its stall.", "q.coinShelf": "Put each handful of coins on the shelf of its value.",
  "q.snap": "Do these have the same value? SNAP if they do!",
  "q.symbol": "Which symbol is used for the {name}?", "q.symbolPrice": "Which price is in {name}s?",
};

const FR: Record<string, string> = {
  ...FR_PLACES,
  ...FR_TITLES,
  ...FR_EVENTS,
  ...FR_DUR,
  ...FR_ROUTINES,
  ...lists("day", FR_DAYS),
  ...lists("mon", FR_MONTHS),
  ...lists("ord", FR_ORD, 1),
  "lang": "fr",
  "season.winter": "Hiver", "season.spring": "Printemps", "season.summer": "Été", "season.autumn": "Automne",
  "u.seconds": "secondes", "u.minutes": "minutes", "u.hours": "heures", "u.days": "jours", "u.weeks": "semaines", "u.months": "mois", "u.years": "années",
  "u1.minute": "minute", "u1.hour": "heure", "u1.day": "jour", "u1.week": "semaine", "u1.year": "année",
  "pn.thousand": "mille", "pn.million": "million", "pn.billion": "milliard",
  "cur.euro": "euro", "cur.dollar": "dollar", "cur.pound": "livre", "cur.yen": "yen",
  "o.yes": "Oui", "o.no": "Non", "o.odd": "Impair", "o.even": "Pair", "o.colder": "plus froid", "o.warmer": "plus chaud",
  "o.famWhole": "Nombres entiers", "o.famNeg": "Entiers négatifs", "o.famRat": "Fractions et décimaux", "o.famIntAll": "entiers relatifs (positifs ou négatifs)",
  "o.day": "Jour", "o.night": "Nuit", "o.morning": "Matin", "o.afternoon": "Après-midi", "o.evening": "Soir et nuit",
  "o.isLeap": "est une année bissextile", "o.notLeap": "n'est pas une année bissextile", "o.leapYears": "années bissextiles", "o.slips": "lignes avec une erreur",
  "o.stallFruit": "Étal de fruits", "o.stallToys": "Étal de jouets", "o.stallBakery": "Boulangerie",
  "ui.pile": "Cartes à trier", "ui.pickCard": "Touche une carte.", "ui.pickBin": "Touche maintenant où elle va.", "ui.bin": "Mettre dans", "ui.undo": "Reprendre",
  "ui.asc": "Le plus petit d'abord !", "ui.desc": "Le plus grand d'abord !", "ui.yard": "Cartes en attente", "ui.reset": "Recommencer", "ui.go": "Go !", "ui.done": "Terminé !",
  "ui.catch": "Attrape tout ce qui est", "ui.caught": "attrapés", "ui.screen": "Ta réponse",
  "ui.minus": "Signe moins", "ui.dot": "Virgule décimale", "ui.erase": "Effacer", "ui.cleared": "Effacé",
  "ui.tray": "Ton plateau", "ui.shelf": "Pièces à choisir", "ui.add": "Ajouter", "ui.remove": "Retirer", "ui.empty": "Touche une pièce pour commencer",
  "ui.hours": "Heures", "ui.minutes": "Minutes", "ui.hourUp": "Heure +", "ui.hourDown": "Heure −", "ui.minUp": "Minutes +", "ui.minDown": "Minutes −", "ui.set": "Règle-la !",
  "ui.bigger": "Touche le PLUS GRAND", "ui.smaller": "Touche le PLUS PETIT", "ui.same": "Ils sont pareils",
  "ui.right": "Bravo !", "ui.wrong": "Pas tout à fait",
  "fb.help": "Aide",
  // Numéria
  "q.count": "Combien y en a-t-il ? Éclate le bon nombre.",
  "q.give": "Mets exactement {n} sur le plateau.",
  "q.moreBig": "Lequel en a le plus ?", "q.moreSmall": "Lequel en a le moins ?",
  "q.show": "Éclate le panier qui montre {n}.",
  "q.writeFirst": "Tu écris {n}. Quel chiffre écris-tu en premier ?",
  "q.twin": "Trouve le jumeau de {n}.",
  "q.nextUp": "Compte en avançant. Que vient-il ensuite ? Éclate-le !", "q.nextDown": "Compte à rebours. Que vient-il ensuite ? Éclate-le !",
  "q.nextType": "Compte par sauts de {s}. Écris le nombre manquant.",
  "q.nextMissing": "Quel nombre manque ? Éclate-le !",
  "q.oneMore": "Quel nombre vaut un de plus que {n} ?", "q.oneLess": "Quel nombre vaut un de moins que {n} ?", "q.tenMore": "Quel nombre vaut 10 de plus que {n} ?", "q.tenLess": "Quel nombre vaut 10 de moins que {n} ?",
  "q.orderAsc": "Range-les du plus petit au plus grand.", "q.orderDesc": "Range-les du plus grand au plus petit.",
  "q.sign": "Quel signe convient : <, > ou = ?",
  "q.hop": "Saute sur {n}.", "q.readLine": "Sur quel nombre se trouve la grenouille ?",
  "q.typeWord": "Écris le nombre : {w}", "q.sayNumber": "Quels mots disent {n} ?", "q.expandedPick": "Quel est ce nombre ?", "q.expandedOf": "Quelle décomposition correspond à {n} ?", "q.whichWord": "Quel nombre est {w} ?",
  "q.romanToNum": "Quel nombre est {r} ?", "q.romanToRoman": "Comment écrit-on {n} en chiffres romains ?",
  "q.oddEven": "Chaque nombre est-il pair ou impair ? Regarde le dernier chiffre.",
  "q.signedEval": "Calcule.", "q.tempWalk": "Il fait {start}°. Il fait {change}° {dir}. Quelle est la température maintenant ?", "q.tempGap": "Combien de degrés de {a}° à {b}° ?",
  "q.distZero": "À quelle distance de zéro est {a} ?", "q.signOf": "La réponse est-elle positive (+) ou négative (−) ?",
  "q.round": "Arrondis {n} au {to} le plus proche.", "q.between": "Écris un nombre strictement entre {lo} et {hi}.", "q.midpoint": "Écris le nombre exactement au milieu de {a} et {b}.",
  "q.kinCatch": "Attrape tous les entiers relatifs.", "q.kinSort": "Mets chaque nombre dans sa plus petite famille.",
  "q.ladder": "Combien de {small} font un {big} ?",
  "q.place": "Quelle est la valeur du chiffre {d} dans {n} ?",
  "q.lakh": "Quel est ce nombre écrit à la manière internationale ?",
  "q.bond": "Combien en faut-il de plus pour faire {total} ?",
  "q.estimate": "Environ combien y en a-t-il ? Éclate la meilleure estimation.",
  "q.storyAdd": "Combien y en a-t-il en tout ?", "q.storySub": "Il y en a {total}. {gone} s'en vont. Combien en reste-t-il ?",
  "q.ordinal": "Touche le {ord}. Commence au drapeau.",
  // Chronia
  "q.readClock": "Quelle heure l'horloge indique-t-elle ?", "q.setClock": "Règle l'horloge à {time}.",
  "q.routine": "Mets l'histoire en ordre : d'abord, ensuite, enfin.",
  "q.sortDayNight": "Est-ce que ça arrive le jour ou la nuit ?", "q.sortAmPm": "Est-ce a.m. ou p.m. ?", "q.sortThree": "Matin, après-midi ou soir ?",
  "q.orderDays": "Mets les jours en ordre.", "q.missingDay": "Quel jour manque ? {seq}", "q.dayBefore": "Aujourd'hui, c'est {today}. Quel jour était-ce hier ?", "q.dayAfter": "Aujourd'hui, c'est {today}. Quel jour sera-ce demain ?",
  "q.monthAfter": "Quel mois vient après {m} ?", "q.orderMonths": "Mets les mois en ordre.", "q.monthDays": "Combien de jours a {m} dans une année normale ?", "q.monthSeason": "Dans quelle saison est {m} ?",
  "q.sortMonths": "Combien de jours chaque mois a-t-il ?",
  "q.sortUnits": "Secondes, minutes ou heures ? Trie-les.", "q.longer": "Lequel dure le plus longtemps ?", "q.shorter": "Lequel est le plus rapide ?",
  "q.durHours": "Combien d'heures de {from} à {to} ?", "q.durMinutes": "Combien de minutes de {from} à {to} ?", "q.durAsk": "Combien de temps de {from} à {to} ?",
  "q.endClock": "Ça commence à {start} et dure {add} minutes. Règle l'horloge sur la fin.", "q.endPick": "Ça commence à {start} et dure {add} minutes. Quand est-ce fini ?",
  "q.convOne": "Combien de {small} y a-t-il dans une {bigOne} ?", "q.convBig": "Combien de {small} y a-t-il dans {n} {big} ?", "q.convDecimal": "{h} heures, c'est combien de minutes ?", "q.convMixed": "{n} minutes, c'est combien en heures et minutes ?",
  "q.calWeekday": "Le 1er est un {first}. Quel jour est le {d} ?", "q.daysYear": "{y} {leap}. Combien de jours l'année a-t-elle ?",
  "q.weeksAhead": "Aujourd'hui, c'est le {d} {m}. Quelle est la date dans {w} semaine(s) ?", "q.calJump": "Aujourd'hui, c'est le {d}. Le mois a {len} jours. Quelle est la date dans {w} semaine(s) ?",
  "q.leap": "Attrape toutes les années bissextiles.",
  "q.to24": "{t}, en heures sur 24 h ?", "q.to12": "{t}, sur une horloge de 12 heures ?",
  "q.plan": "Mets les trajets en ordre pour ne jamais partir avant le précédent.", "q.connect": "Tu arrives à {arrive}. Le suivant part à {leave}. Il te faut {need} minutes pour changer. Peux-tu l'attraper ?",
  "q.lookup": "L'autobus part de {a} à {at}. Quand arrive-t-il à {b} ?", "q.tripMinutes": "Combien de minutes dure le trajet ?", "q.gapMinutes": "Combien de temps de {a} à {b} ?",
  "q.zoneBehind": "Il est {t} ici. Une amie a {diff} heures de retard. Quelle heure est-il chez elle ?", "q.zoneAhead": "Il est {t} ici. Une amie a {diff} heures d'avance. Quelle heure est-il chez elle ?",
  "q.romanFace": "Quel chiffre romain est à {n} sur une horloge ?", "q.romanHour": "L'aiguille montre {r}. Quelle heure est-ce ?",
  "q.sayTime": "Comment dit-on cette heure ?", "q.unitOrder": "Mets les unités de temps en ordre, de la plus courte à la plus longue.",
  // Monnaïa
  "q.coinMatch": "Le {toy} vaut {n}. Éclate la pièce qui le paie.",
  "q.payOne": "Paie {n} avec une seule pièce.", "q.payFewest": "Paie {n} avec seulement {k} pièces.", "q.pay": "Paie exactement {n} avec des pièces.",
  "q.purse": "Combien d'argent y a-t-il dans la bourse ?",
  "q.enough": "Le {toy} coûte {price}. La bourse contient {has}. Est-ce assez ?",
  "q.basket": "Quel est le total du panier ?", "q.change": "Ça coûte {cost}. Tu paies {paid}. Quelle est la monnaie ?",
  "q.cheaper": "Lequel coûte le moins cher ?", "q.dearer": "Lequel coûte le plus cher ?",
  "q.writePrice": "{d} dollars et {c} cents. Comment l'écrit-on ?", "q.toCents": "{amount}, c'est combien de cents ?", "q.toDollars": "{cents} cents. Comment l'écrit-on en dollars ?",
  "q.coinSet": "Quelles pièces font {n}{unit} ?", "q.greedy": "Pour payer {n} ¢ avec le moins de pièces, par quelle pièce commence-t-on ?",
  "q.times": "{qty} articles coûtent {each} chacun. Quel est le total ?", "q.split": "Une facture de {bill} est partagée entre {people} personnes. Combien chacun paie-t-il ?",
  "q.bestBuy": "Quel est le meilleur prix pour un article ?", "q.perUnit": "Un paquet de {size} g coûte {price}. Quel est le prix par 100 g ?",
  "q.saleOff": "{pct} % de rabais sur {price}. Combien enlève-t-on ?", "q.salePrice": "{pct} % de rabais sur {price}. Quel est le prix en solde ?",
  "q.budget": "Ton budget est de {limit}. Attrape tous les paniers qui y entrent.", "q.receipt": "Attrape chaque ligne du reçu qui est fausse.",
  "q.affordEstimate": "Le panier coûte environ {est}. Tu as {has}. Peux-tu te l'offrir ?", "q.estimateTotal": "{a} et {b}. Environ combien en tout ?",
  "q.shopSort": "Porte chaque article à son étal.", "q.coinShelf": "Mets chaque poignée de pièces sur l'étagère de sa valeur.",
  "q.snap": "Est-ce que ça vaut la même chose ? CLAC si oui !",
  "q.symbol": "Quel symbole utilise-t-on pour le {name} ?", "q.symbolPrice": "Quel prix est en {name}s ?",
};

export const WORLD_STRINGS_EN = { ...EN, ...EN_PV, ...EN_NT, ...EN_OP , ...EN_RP , ...EN_PB , ...EN_FL , ...EN_AL , ...EN_ME , ...EN_GE , ...EN_WF , ...EN_DT , ...EN_PS };
export const WORLD_STRINGS_FR = { ...FR, ...FR_PV, ...FR_NT, ...FR_OP , ...FR_RP , ...FR_PB , ...FR_FL , ...FR_AL , ...FR_ME , ...FR_GE , ...FR_WF , ...FR_DT , ...FR_PS };
export const UI_KEYS = Object.keys(EN).filter((k) => k.startsWith("ui.") && !k.startsWith("ui.title."));
