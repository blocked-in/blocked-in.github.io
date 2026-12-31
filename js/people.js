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
};
const FIRST = ['Mr. Okafor', 'Ms. Lindqvist', 'The Baxters', 'Dr. Pell', 'Miss Ruiz', 'The Hendersons', 'Mr. Tran', 'Ms. Adeyemi', 'The Novaks', 'Captain Wills', 'Mrs. Castellano', 'Mr. Bloom', 'The Yamadas', 'Ms. Quill', 'Mr. Osei', 'The Fairweathers'];
const COLORS = { pip: [0xf2b63d, 0x7fc4b8, 0xef8a7a, 0xf3efe2], sedan: [0x3f6ea6, 0x9c3a3f, 0xb9bfc4, 0x6f7f56, 0x7a5a86], minivan: [0x3c7f78, 0xa9764a, 0x8f9aa6], marlowe: [0x79b7c9, 0xd98a94] };

export const NIGHTS = [
  { title: 'Gently', note: 'Odile: "The garage is empty and the car is small. Gently."', cars: ['pip', 'sedan', 'pip', 'sedan'], gap: 34, lull: 90, over: 0 },
  { title: 'The dining room is open', note: 'Odile: "Listen when they hand you the keys. They always tell you when they are leaving. Mostly."', cars: ['pip', 'sedan', '@abernathy', 'sedan', 'pip', 'sedan', 'sedan'], gap: 30, lull: 150, over: 1 },
  { title: 'Eleven cars and a minivan', note: 'Odile: "Twelve bays. Eleven cars. What could go wrong?"', cars: ['sedan', 'pip', '@finch', 'marlowe', 'sedan', 'minivan', 'pip', '@abernathy', 'sedan', 'sedan', 'minivan'], gap: 27, lull: 180, over: 2 },
  { title: 'Something very low', note: 'Odile: "The red one goes over the ends of the ramp at an angle. If I hear a scrape, I will know."', cars: ['sedan', 'minivan', '@vesper', 'pip', 'sedan', '@finch', 'marlowe', 'sedan', 'pip', 'sedan', '@abernathy', 'minivan', 'sedan'], gap: 25, lull: 180, over: 2 },
  { title: 'The wedding party', note: 'Odile: "A wedding. They are all coming at once. Tidiness is a thing we used to believe in."', cars: ['sedan', '@lou', 'pip', 'sedan', '@abernathy', 'sedan', 'minivan', 'marlowe', 'pip', 'sedan', 'pip', 'sedan', 'minivan', 'sedan'], gap: 24, burst: [5, 13], lull: 180, over: 3 },
  { title: 'The Duchess', note: 'Odile: "Fifteen cars for twelve bays. I was a rally driver. This frightens me."', cars: ['pip', 'sedan', '@finch', 'sedan', '@lou', 'minivan', '@duchess', 'pip', 'sedan', '@abernathy', '@vesper', 'sedan', 'marlowe', 'sedan', 'pip'], gap: 23, lull: 180, over: 3, dark: true },
];

export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PAY = { pip: 8, sedan: 10, minivan: 11, marlowe: 14, vespertine: 22, bandvan: 13, duchess: 26 };

export function castNight(i, seed) {
  const N = NIGHTS[i], r = rng(seed), deck = (a) => { const b = [...a]; for (let k = b.length; k > 1;) { const j = r() * k-- | 0; [b[k], b[j]] = [b[j], b[k]]; } return b; };
  const names = deck(FIRST), inside = deck(INSIDE), say = { early: deck(SAY.early), late: deck(SAY.late), overnight: deck(SAY.overnight) };
  const plain = N.cars.map((c, k) => k).filter((k) => N.cars[k][0] !== '@'), sleepers = new Set(deck(plain.filter((k) => k > 0)).slice(0, N.over));
  let when = 1.5, liar = i >= 2 ? deck(plain.filter((k) => !sleepers.has(k)))[0] : -1;
  const list = N.cars.map((c, k) => {
    const reg = c[0] === '@' ? c.slice(1) : null, R = REGULARS[reg], kind = R ? R.kind : c;
    const leave = R ? R.leave : sleepers.has(k) ? 'overnight' : r() < 0.5 ? 'early' : 'late';
    const told = k === liar ? (leave === 'early' ? 'late' : 'early') : leave, pool = say[told];
    const g = { id: k + 1, reg, kind, name: R ? R.name : names[k % names.length], color: R ? R.color : COLORS[kind][r() * COLORS[kind].length | 0], leave, says: R ? R.says[i % R.says.length] : pool.length > 1 ? pool.pop() : pool[0], inside: R ? R.inside : inside[k % inside.length], pay: PAY[kind], at: when, hat: r(), coat: r() };
    when += N.burst && k >= N.burst[0] - 1 && k < N.burst[1] - 1 ? 3 : N.gap * (0.8 + r() * 0.4);
    return g;
  });
  // The order they come back out: early guests first, with a little shuffling.
  const key = { early: 0, mid: 1, late: 2 }, out = list.filter((g) => g.leave !== 'overnight').map((g) => ({ g, k: key[g.leave] + r() * 0.9 })).sort((a, b) => a.k - b.k);
  let t = 2; out.forEach(({ g }, k) => { g.call = t; t += k % 4 === 2 ? 9 : 27 + r() * 8; });
  return list;
}
