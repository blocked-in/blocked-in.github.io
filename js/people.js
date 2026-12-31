// Who comes to the hotel, what they say, and when they really leave.
export const SAY = {
  early: ["We've got a babysitter until ten.", "Just the soup and the show for us.", "Curtain's at nine. We'll be quick about it.", "I'm on call, so I'll be back down soon.", "One course. My sister is cooking later.", "Keep it handy, would you? We won't be long.", "The dog's at home and he sulks."],
  late: ["Is the bar open late?", "We haven't seen each other in twelve years.", "We're here for the band. Both sets.", "It's our anniversary. Take your time.", "I plan to dance until my shoes give out.", "He always orders the cheese course.", "They tell me the piano goes on until midnight."],
  overnight: ["Three suitcases. Yes, all of them.", "Sea view, second floor. See you at breakfast.", "We've driven all day. I'm going straight to bed.", "Room 114, please. I won't need it until tomorrow.", "My flight's at six in the morning. Goodnight."],
};
export const INSIDE = ["A crossword on the seat. Seven across is wrong.", "Eleven parking stubs, all from this hotel.", "A cake box, belted in like a passenger.", "One child's shoe. Just the one.", "The radio is tuned to the shipping forecast.", "A dog in the back who is not supposed to be here.", "Peppermints. So many peppermints.", "A map folded by somebody in a temper.", "A love letter, unsent, under the visor.", "Sand in everything.", "A tuxedo jacket and a pair of gardening gloves.", "Somebody has been practicing a speech on index cards."];
export const REGULARS = {
  abernathy: { name: 'Mrs. Abernathy', kind: 'marlowe', color: 0xe9d3a4, leave: 'early', says: ['I shall be gone before dessert, dear.', 'I never stay for the pudding. You know that.', 'Something nearby, please. I dislike custard.'], inside: 'White gloves on the dash. A spare pair under them.' },
  finch: { name: 'Mr. Finch', kind: 'sedan', color: 0x4d7a63, leave: 'late', says: ["I'm only stopping for one drink.", 'One drink. I mean it this time.', "Won't be ten minutes, old chap. One drink."], inside: 'A receipt for nine drinks, folded very small.' },
  lou: { name: 'Lou, the trumpet player', kind: 'bandvan', color: 0x5a86a8, leave: 'late', says: ["We're done when the band stops arguing.", 'Mind the drum kit. It moves.', 'Last set runs long. It always runs long.'], inside: 'No rear window. A loose drum kit. Brake gently.' },
  duchess: { name: 'the Duchess', kind: 'duchess', color: 0x23232b, leave: 'mid', says: ['One does so hope there is room.', 'The driver has the night off. You will manage.'], inside: 'Thirty feet of limousine. The mirrors are in another postcode.' },
  vesper: { name: 'Mr. Sable', kind: 'vespertine', color: 0xc7402d, leave: 'mid', says: ['If you scrape the chin, I shall hear it from the terrace.', 'Take the ramp at an angle. Never straight.'], inside: 'It sits an inch off the floor. Take the ends of the ramp at an angle.' },
  farmer: { name: 'Hattie Crane', kind: 'farm', color: 0x8c4a32, leave: 'early', says: ['Forty hens. They get opinions on the corners.', 'Mind the pipes, love. She stands tall.', "I've to be up at four. Won't be long."], inside: 'Forty chickens. Corner gently, and mind the low striped pipes.' },
  volt: { name: 'Ms. Ito', kind: 'whisper', color: 0xdfe8ea, leave: 'late', says: ['It wants a charging bay. It gets sad otherwise.', 'Four percent. I coasted the last mile.', 'You will not hear it. Nobody ever does.'], inside: 'Silent, and nearly flat. It wants one of the two green charging bays.' },
};
const FIRST = ['Mr. Okafor', 'Ms. Lindqvist', 'The Baxters', 'Dr. Pell', 'Miss Ruiz', 'The Hendersons', 'Mr. Tran', 'Ms. Adeyemi', 'The Novaks', 'Captain Wills', 'Mrs. Castellano', 'Mr. Bloom', 'The Yamadas', 'Ms. Quill', 'Mr. Osei', 'The Fairweathers'];
const COLORS = { pip: [0xf2b63d, 0x7fc4b8, 0xef8a7a, 0xf3efe2], sedan: [0x3f6ea6, 0x9c3a3f, 0xb9bfc4, 0x6f7f56, 0x7a5a86], minivan: [0x3c7f78, 0xa9764a, 0x8f9aa6], marlowe: [0x79b7c9, 0xd98a94], whisper: [0xdfe8ea, 0x9cc7b6], bandvan: [0x5a86a8] };

export const GARAGES = { one: ['Deck One', 'One flat floor. Learn where your corners are.'], ramps: ['The Ramps', 'Nothing here is level. Set the handbrake.'], carousel: ['The Carousel', 'The whole floor turns, and you are the one turning it.'] };
export const NIGHTS = [
  { title: 'Gently', note: 'The garage is empty and the car is small. Gently.', cars: ['pip', 'sedan', 'pip', 'sedan'], gap: 32, lull: 75, over: 0 },
  { title: 'The dining room is open', note: 'Listen when they hand you the keys. They always tell you when they are leaving. Mostly.', cars: ['pip', 'sedan', '@abernathy', 'sedan', 'pip', 'sedan', 'sedan'], gap: 28, lull: 120, over: 1 },
  { title: 'Enter the minivan', note: 'Twelve bays, one ramp and a minivan. What could go wrong?', cars: ['sedan', 'pip', '@finch', 'marlowe', 'sedan', 'minivan', 'pip', '@abernathy', 'sedan', 'sedan', 'minivan'], gap: 25, lull: 150, over: 2 },
  { title: 'Something very low', note: 'The red one goes over the ends of the ramp at an angle. If I hear a scrape, I will know.', cars: ['sedan', 'minivan', '@vesper', 'pip', 'sedan', '@finch', '@farmer', 'sedan', 'pip', 'sedan', '@abernathy', 'sedan'], gap: 24, lull: 180, over: 2 },
  { title: 'The wedding party', note: 'A wedding. They are all coming at once. Tidiness is a thing we used to believe in.', cars: ['sedan', '@lou', 'pip', 'sedan', '@abernathy', 'sedan', '@volt', 'marlowe', 'pip', 'sedan', 'pip', 'sedan', 'minivan', 'sedan'], gap: 22, burst: [5, 13], lull: 180, over: 3 },
  { title: 'The Duchess', note: 'She is longer than any bay we have. I was a rally driver. This frightens me.', cars: ['pip', 'sedan', '@finch', 'sedan', '@lou', 'minivan', '@duchess', 'pip', 'sedan', '@abernathy', '@vesper', 'sedan', 'marlowe', 'sedan', 'pip'], gap: 21, lull: 180, over: 3, dark: true },
  { title: 'Nothing is level', deck: 'ramps', note: 'We have opened the old part. It slopes. Space sets the handbrake. You will forget once.', cars: ['pip', 'sedan', 'sedan', 'pip', '@finch', 'sedan', 'pip'], gap: 32, lull: 120, over: 1 },
  { title: 'Along the wall', deck: 'ramps', note: 'Everybody is afraid of parallel parking. Everybody. Do it slowly and look bored.', cars: ['sedan', 'pip', '@abernathy', 'sedan', 'whisper', 'sedan', 'pip', 'sedan', 'minivan'], gap: 28, lull: 150, over: 1 },
  { title: 'Hens on a hill', deck: 'ramps', note: 'A truck of chickens on a slope. I will be listening from the bar.', cars: ['sedan', '@farmer', 'pip', '@finch', 'sedan', 'minivan', '@volt', 'sedan', 'pip', '@abernathy', 'sedan'], gap: 26, lull: 180, over: 2 },
  { title: 'The band is back', deck: 'ramps', note: 'Drums, on a slope. Brake early. Then brake earlier than that.', cars: ['pip', '@lou', 'sedan', 'marlowe', 'sedan', '@vesper', 'pip', 'sedan', '@abernathy', 'whisper', 'sedan', '@finch'], gap: 25, lull: 180, over: 2 },
  { title: 'Lights out below', deck: 'ramps', note: 'The electrician has been. This is why I am worried about the electricity.', cars: ['sedan', 'pip', '@farmer', 'sedan', '@volt', 'minivan', 'sedan', '@finch', 'pip', 'sedan', 'marlowe', 'sedan', 'pip'], gap: 23, burst: [4, 9], lull: 180, over: 3, dark: true },
  { title: 'The Duchess goes down', deck: 'ramps', note: 'She will not turn round down there. Think before you go forwards.', cars: ['pip', 'sedan', '@lou', 'sedan', '@duchess', 'pip', '@abernathy', 'sedan', '@vesper', 'whisper', 'sedan', '@finch', 'pip', 'sedan'], gap: 23, lull: 180, over: 3 },
  { title: 'The floor turns', deck: 'carousel', note: 'From 1931. Drive on, hold Q or R, and the whole floor turns. Please stop it gently.', cars: ['pip', 'sedan', 'sedan', '@finch', 'pip', 'sedan', 'sedan'], gap: 30, lull: 120, over: 1 },
  { title: 'Round and round', deck: 'carousel', note: 'Let the floor do the steering. That is what we paid for, in 1931.', cars: ['sedan', '@abernathy', 'pip', 'minivan', 'sedan', '@volt', 'sedan', 'pip', '@finch'], gap: 27, lull: 150, over: 1 },
  { title: 'A dizzy hen', deck: 'carousel', note: 'Do not spin the chickens. I should not have to say this.', cars: ['sedan', '@farmer', 'sedan', 'pip', '@vesper', 'sedan', '@abernathy', 'whisper', 'pip', 'sedan', 'minivan'], gap: 25, lull: 180, over: 2 },
  { title: 'Eleven bays', deck: 'carousel', note: 'Eleven bays, and never enough of them. The floor is also a place to leave a car. Briefly.', cars: ['pip', 'sedan', '@lou', 'sedan', 'marlowe', 'pip', '@volt', 'sedan', '@finch', 'sedan', 'pip', '@abernathy', 'sedan'], gap: 24, lull: 180, over: 2 },
  { title: 'Conference season', deck: 'carousel', note: 'Dentists. Two hundred of them. They all arrive at once and they all leave early.', cars: ['sedan', 'pip', 'sedan', '@farmer', 'sedan', 'minivan', 'whisper', 'sedan', 'pip', 'sedan', 'marlowe', 'sedan', 'pip'], gap: 22, burst: [4, 12], lull: 180, over: 2, dark: true },
  { title: 'Everyone we know', deck: 'carousel', note: 'All of our regulars, on one night. I have put on the good jacket.', cars: ['@finch', '@lou', 'pip', '@farmer', 'sedan', '@duchess', '@volt', 'sedan', '@abernathy', 'pip', '@vesper', 'marlowe', 'sedan', 'pip'], gap: 22, lull: 180, over: 2 },
];
const BETS = [['neat', 'Park 3 cars neatly between the lines', 10], ['doors', 'Always leave by a door, never a window or a hatch', 10], ['clean', 'Touch nothing before the lull', 15], ['shave', 'Three close shaves', 15], ['quick', 'Four quick returns in a row', 20], ['wait', 'Nobody waits more than two minutes at the steps', 20], ['neat', 'Park 6 cars neatly between the lines', 20]];
// How hard an evening is. Hard is the garage as Odile runs it; the other two take cars away, widen the bays and slow the clock.
export const LEVELS = {
  easy: { name: 'Easy', text: 'Half the cars, wide bays, no dents and no hurry.', few: 0.55, gap: 1.7, wait: 0, slow: true, wide: true, soft: true, autoHand: true, turn: 1.2, careful: true, calm: 0.35, show: true },
  normal: { name: 'Normal', text: 'Fewer cars, wider bays and patient guests. The car brakes itself before a bump.', few: 0.7, gap: 1.4, wait: 0.5, wide: true, turn: 1.15, careful: true, calm: 0.55, show: true },
  hard: { name: 'Hard', text: 'Every car, narrow bays, and nobody helps.' },
};
export function carsFor(i, few = 1) {
  const cars = [...NIGHTS[i].cars], want = Math.max(4, Math.round(cars.length * few));
  for (let k = cars.length - 1; k > 0 && cars.length > want; k--) if ((cars[k] === 'sedan' || cars[k] === 'pip') && cars.filter((c) => c === 'sedan' || c === 'pip').length > 2) cars.splice(k, 1);
  return cars;
}
export const betFor = (i) => { const [id, text, pay] = BETS[[0, 1, 2, 3, 4, 5, 0, 6, 3, 2, 4, 5, 0, 6, 1, 3, 4, 5][i]]; return { id, text, pay, n: id === 'neat' ? +text.match(/\d/)[0] : 0 }; };

export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PAY = { pip: 8, sedan: 10, minivan: 11, marlowe: 14, vespertine: 22, bandvan: 13, duchess: 26, farm: 15, whisper: 15 };

export function castNight(i, seed, { few = 1, gap = 1 } = {}) {
  const N = { ...NIGHTS[i], cars: carsFor(i, few), gap: NIGHTS[i].gap * gap, over: Math.round(NIGHTS[i].over * few) }, r = rng(seed), deck = (a) => { const b = [...a]; for (let k = b.length; k > 1;) { const j = r() * k-- | 0; [b[k], b[j]] = [b[j], b[k]]; } return b; };
  const names = deck(FIRST), inside = deck(INSIDE), say = { early: deck(SAY.early), late: deck(SAY.late), overnight: deck(SAY.overnight) };
  const plain = N.cars.map((c, k) => k).filter((k) => N.cars[k][0] !== '@'), sleepers = new Set(deck(plain.filter((k) => k > 0)).slice(0, N.over));
  let when = 1.5, liar = i >= 2 ? deck(plain.filter((k) => !sleepers.has(k)))[0] : -1;
  const list = N.cars.map((c, k) => {
    const reg = c[0] === '@' ? c.slice(1) : null, R = REGULARS[reg], kind = R ? R.kind : c;
    const leave = R ? R.leave : sleepers.has(k) ? 'overnight' : r() < 0.5 ? 'early' : 'late';
    const told = k === liar ? (leave === 'early' ? 'late' : 'early') : leave, pool = say[told];
    const g = { id: k + 1, reg, kind, name: R ? R.name : names[k % names.length], color: R ? R.color : COLORS[kind][r() * COLORS[kind].length | 0], leave, says: R ? R.says[i % R.says.length] : pool.length > 1 ? pool.pop() : pool[0], inside: R ? R.inside : kind === 'whisper' ? REGULARS.volt.inside : inside[k % inside.length], pay: PAY[kind], at: when, hat: r(), coat: r() };
    when += N.burst && k >= N.burst[0] - 1 && k < N.burst[1] - 1 ? (gap > 1 ? 12 : 3) : N.gap * (0.8 + r() * 0.4);
    return g;
  });
  // A cake on one passenger seat and a lonely dog in another.
  const ride = deck(plain.filter((k) => !['whisper', 'bandvan'].includes(N.cars[k]))); if (i >= 1) Object.assign(list[ride[0]], { cargo: 'cake', inside: 'A wedding cake on the passenger seat, not strapped in. Corner like a waiter.', says: list[ride[0]].leave === 'overnight' ? "The cake's for breakfast. Don't ask. Goodnight." : list[ride[0]].says }); if (i >= 2) Object.assign(list[ride[1]], { cargo: 'dog', inside: 'A dog. He honks the horn when he is lonely. Visit him.' });
  // The order they come back out: early guests first, with a little shuffling.
  const key = { early: 0, mid: 1, late: 2 }, out = list.filter((g) => g.leave !== 'overnight').map((g) => ({ g, k: key[g.leave] + r() * 0.9 })).sort((a, b) => a.k - b.k);
  let t = 2; out.forEach(({ g }, k) => { g.call = t; t += k % 4 === 2 ? 9 : 24 + r() * 8; });
  return list;
}
