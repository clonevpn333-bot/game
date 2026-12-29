// Places the story knows about but that do not catch him when he falls. He goes back to the last real stop before them.
const SOFT = {
  roofs: 'coop glassy letters',
  sewer: 'plank vault gallery mid s1 s3 s4', park: 'roots strap picnic', car: 'pipe bearing lift alternator head hose seat', pier: 'barrels',
  bakery: 'pipes fan flour shelf larder sink stove belt seen hood rack fan2 last dining booth'
};
const S = {}; export const soft = (ch, name) => (S[ch] ||= new Set((SOFT[ch] || '').split(' '))).has(name);
export const home = (L, i) => { while (i > 0 && soft(L.name, L.cps[i].name)) i--; return i; };
