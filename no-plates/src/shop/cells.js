// Every printed thing in a shop has a numbered layer in one texture array. Both the room builder and the painter count from this list.
const many = (n, k) => Array.from({ length: n }, (_, i) => k + i);
export const CELLS = [...many(6, 'cereal'), ...many(6, 'snack'), ...many(4, 'soap'), ...many(6, 'med'), ...many(6, 'can'), ...many(4, 'soda'), ...many(4, 'wine'), ...many(4, 'spirit'), ...many(4, 'mag'), 'news', ...many(3, 'book'), ...many(8, 'lp'), ...many(6, 'poster'), 'chalk', 'menu', 'deals', 'lotto', 'peg0', 'peg1', 'cert', 'tv0', 'tv1', 'desk', 'clock', ...many(5, 'cloth'), 'washer', 'dryer', 'open', 'hours', 'sale', 'tag', 'eyes', 'fruit', 'pastry', 'art0', 'art1', 'lift', 'notice', 'cards', 'keys', 'pole'];
export const CELL = Object.fromEntries(CELLS.map((n, i) => [n, i]));
