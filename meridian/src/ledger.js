// What happened to whom. The outcome of a chapter is one fixed fact, the same whether it was played, skipped or jumped past,
// so it is worked out from the running order and can never be counted twice.
import { Save, store } from './core.js';
export const OUTCOMES = {
  '17': [['vesper', 'dead', 'Vesper is dead, and the Green Heart is gone.']], '21': [['orsonmire', 'dead', 'Orson Mire was killed on the school lawn.']],
  '22': [[null, 'gun', 'The gun under Pelagos fired into closed water and went dark.', 2]],
  '23': [['ellisdray', 'dead', 'Ellis Dray died disconnecting the gun on Canto. The leads had to come out while it was live.'], [null, 'gun', '', 1]],
  '25': [['lyraslate', 'missing', 'Lyra Slate never reached the jet. Pax looked for her and did not find her.'], ['paxvenn', 'dead', 'Pax Venn got five people aboard and died beside the ramp.'], ...['catolark', 'eliasorr', 'jinrho', 'kellanfrost', 'anyamarr'].map(a => [a, 'aboard', ''])],
  '26': [['tallisgrey', 'dead', 'Tallis Grey stayed behind so the jet could leave. Oris is gone.']],
  '33': [['kellanfrost', 'taken', 'Kellan Frost went into the smoke over High Veyr and did not come out.', 6], ['nicofinch', 'taken', 'Nico Finch went in behind him.', 7], ['holliscrag', 'taken', 'Hollis Crag was gone from the courtyard.', 8], ['noorbell', 'taken', 'Noor Bell was gone from the courtyard.', 9], ['daxharlow', 'taken', 'Dax Harlow was gone from the courtyard.', 11]],
  '34x': [['zolaekene', 'taken', 'Zola Ekene had beaten Silas once. The second time he was ready.', 4]],
  '35x': [['sorenfenn', 'taken', 'Soren Fenn walked at him with his hands open.', 10], ['ashcalder', 'taken', 'Ash Calder ran, and the ground ran out.', 5], ['goranmarr', 'taken', 'Goran Marr was gone from the courtyard.', 2], ['grantmoss', 'taken', 'Grant Moss was gone from the courtyard.', 3]],
  '39': [['irisfenn', 'taken', 'Iris Fenn is in the vault, in the place beside Soren.', 12]],
  '40': [['rurik', 'dead', 'Rurik tore the mask off, saw a dead friend’s face, and stopped. Silas killed him.']],
  '43': [['lioholt', 'lost', 'Lio Holt was lost when the last two worlds met.'], [null, 'worlds', 'Canto and Pelagos are gone.']]
};
let ORDER = []; export const setOrder = l => ORDER = l;
// everyone's state at the moment a chapter opens (or, with `after`, once it has closed)
export function fates(id, after) { const F = {}, n = ORDER.indexOf(id) + (after ? 1 : 0); for (const b of ORDER.slice(0, n < 0 ? 0 : n)) for (const [who, s, t, x] of OUTCOMES[b] || []) if (who) F[who] = { s, b, t, bay: s === 'taken' ? x : undefined }; return F; }
export const gone = (who, id) => { const f = fates(id)[who]; return !!f && f.s !== 'aboard'; };
export const guns = id => { let g = 3; for (const b of ORDER.slice(0, Math.max(0, ORDER.indexOf(id)))) for (const o of OUTCOMES[b] || []) if (o[1] === 'gun') g = o[3]; return g; };
// one entry for each person taken: who, the last thing they were seen doing, and the bay. The first record stands until a new campaign.
export function record(who, act, x = {}) { const C = Save.cap ||= {}; if (!C[who]) C[who] = { act, ...x }; store(); }
// the six takes, as they stand if nobody played them
const D = { kellanfrost: ['dive', 'the end of a banking turn'], nicofinch: ['cross', 'a fast pass across the smoke'], holliscrag: ['smash', 'both fists over his head'], noorbell: ['phase', 'the instant she was solid'], daxharlow: ['roll', 'a roll, close in'], zolaekene: ['lunge', 'a strike he had already seen'], sorenfenn: ['reach', 'an open hand'], ashcalder: ['run', 'a full run'], goranmarr: ['shield', 'behind his shield'], grantmoss: ['rush', 'a straight rush'] };
export const taken = who => ({ act: D[who]?.[0], how: D[who]?.[1], ...(Save.cap?.[who] || {}) });
export const STAGED = Object.keys(D);
export function recap(id) { const L = []; for (const b of ORDER.slice(0, id === 'zz' ? undefined : Math.max(0, ORDER.indexOf(id)))) for (const o of OUTCOMES[b] || []) if (o[2]) L.push([b, o[2]]); return L; }

// who stands in which bay. Bays 0 and 1, by the door, are empty.
export const BAYS = { 2: 'goranmarr', 3: 'grantmoss', 4: 'zolaekene', 5: 'ashcalder', 6: 'kellanfrost', 7: 'nicofinch', 8: 'holliscrag', 9: 'noorbell', 10: 'sorenfenn', 11: 'daxharlow', 12: 'irisfenn', 13: 'theheir', 14: 'jossflint', 15: 'orenvale', 16: 'thetempest' };
export const PRESENT = ['jossflint', 'orenvale', 'theheir']; // no capture was ever shown, so none is claimed
