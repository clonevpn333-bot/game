// Puts raw bytes into a page without the third that base64 adds. The page declares windows-1252, where every byte is exactly one character;
// only the four bytes an HTML parser would touch are written as two.
export const SHELL = '<meta charset="windows-1252">';
export function tuck(buf) { const o = Buffer.alloc(buf.length * 2); let n = 0; for (const b of buf) { if (b === 0 || b === 13 || b === 60 || b === 61) { o[n++] = 61; o[n++] = b + 64 & 255; } else o[n++] = b; } return o.toString('latin1', 0, n); }
// the other way round, as source for the page: UNTUCK(text) -> Uint8Array
export const UNTUCK = `(t=>{const T=new TextDecoder('windows-1252'),M={};for(let i=128;i<160;i++)M[T.decode(Uint8Array.of(i)).charCodeAt(0)]=i;const n=t.length,o=new Uint8Array(n);let j=0;for(let i=0;i<n;i++){let c=t.charCodeAt(i);if(c===61){c=t.charCodeAt(++i);if(c>255)c=M[c];c=c-64&255}else if(c>255)c=M[c];o[j++]=c}return o.subarray(0,j)})`;
// everything else on the page has to be plain ASCII
export const plain = s => s.replace(/<meta charset="utf-8">/i, SHELL).replace(/[^\x00-\x7f]/g, c => `&#${c.codePointAt(0)};`);
