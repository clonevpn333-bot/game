/* Friends on other computers. No server of ours: a room code finds the other machine through a public message relay, after that the two browsers talk directly.
   Everything on the relay is encrypted with the code. If a network blocks the relay, the same handshake can be pasted by hand. */
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }], RELAY = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', TE = new TextEncoder(), TD = new TextDecoder(), rnd = n => crypto.getRandomValues(new Uint8Array(n)), relays = () => window.TB_RELAY || RELAY;
export const newCode = () => [...rnd(6)].map(b => AB[b & 31]).join(''), cleanCode = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, 'Q').replace(/[01I]/g, '').slice(0, 6), uid = () => [...rnd(9)].map(b => AB[b & 31]).join('');
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/* ---- the smallest message client that works: connect, listen, say, stay awake ---- */
class Relay {
  constructor(url, topic, got, st) { this.url = url; this.topic = topic; this.got = got; this.st = st; this.up = 0; this.tries = 0; this.open(); }
  str(s) { const b = TE.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  pkt(h, body) { const L = []; let n = body.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; L.push(d); } while (n); try { this.ws.send(Uint8Array.from([h, ...L, ...body])); } catch { } }
  open() { if (this.dead) return; let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    ws.onopen = () => this.pkt(0x10, [...this.str('MQTT'), 4, 2, 0, 50, ...this.str('tb' + uid())]);
    ws.onmessage = e => { const a = new Uint8Array(e.data), t = new Uint8Array(buf.length + a.length); t.set(buf); t.set(a, buf.length); buf = t; for (; ;) { if (buf.length < 2) return; let n = 0, m = 1, i = 1, d; do { if (i >= buf.length) return; if (i > 4) return ws.close(); d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128); if (buf.length < i + n) return; const h = buf[0] >> 4, b = buf.slice(i, i + n); buf = buf.slice(i + n); if (h === 2) { if (b[1]) return ws.close(); this.pkt(0x82, [0, 1, ...this.str(this.topic), 0]); } else if (h === 9) { this.up = 1; this.tries = 0; this.st?.(); } else if (h === 3) { const l = b[0] << 8 | b[1]; this.got(TD.decode(b.slice(2 + l))); } } };
    ws.onclose = () => { this.up = 0; this.st?.(); if (!this.dead) setTimeout(() => this.open(), Math.min(15000, 1500 * 2 ** this.tries++)); }; clearInterval(this.pg); this.pg = setInterval(() => this.up && this.pkt(0xC0, []), 25000); }
  say(topic, s) { if (this.up) this.pkt(0x30, [...this.str(topic), ...TE.encode(s)]); }
  end() { this.dead = 1; clearInterval(this.pg); try { this.ws?.close(); } catch { } }
}
/* one room on every relay at once: whichever answers first will do */
class Post {
  constructor(code, me, got, st) { this.seen = new Set(); this.q = []; this.gone = 0; this.ready = this.start(code, me, got, st); }
  async start(code, me, got, st) { const k = await crypto.subtle.importKey('raw', TE.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: TE.encode('trash-bandits-room-1'), iterations: 150000 }, k, 384)); this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); this.room = 'tbandits1/' + b64(bits.slice(32)); if (this.gone) return;
    const inn = async s => { if (this.seen.has(s) || s.length > 20000) return; this.seen.add(s); try { const u = un64(s), d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, this.key, u.slice(12)); if (!this.gone) got(JSON.parse(TD.decode(d))); } catch { } }; this.R = relays().map(u => new Relay(u, this.room + '/' + me, inn, () => { st?.(this.up); })); }
  get up() { return (this.R || []).filter(r => r.up).length; }
  async say(to, o) { await this.ready; const iv = rnd(12), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, TE.encode(JSON.stringify(o)))), u = new Uint8Array(12 + d.length); u.set(iv); u.set(d, 12); const s = b64(u); for (const r of this.R || []) r.say(this.room + '/' + to, s); }
  end() { this.gone = 1; for (const r of this.R || []) r.end(); }
}
/* ---- one direct line to one other computer ---- */
export class Peer {
  constructor(host) { this.pc = new RTCPeerConnection({ iceServers: window.TB_RELAY ? [] : ICE }); this.host = host; this.ok = 0; this.early = []; this.ear = null; const pc = this.pc; pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'failed' || s === 'closed') this.lost(); if (s === 'disconnected') { clearTimeout(this.dT); this.dT = setTimeout(() => pc.connectionState === 'disconnected' && this.lost(), 9000); } };
    if (!host) { this.wire(pc.createDataChannel('r')); this.wire(pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); } else pc.ondatachannel = e => this.wire(e.channel); }
  wire(c) { if (c.label !== 'r' && c.label !== 'u') return c.close(); this[c.label] = c; const go = () => { if (!this.ok && this.r?.readyState === 'open' && this.u?.readyState === 'open') { this.ok = 1; this.onopen?.(); } }; c.onopen = go; c.onclose = () => this.lost(); c.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 3e5) return; let o; try { o = JSON.parse(e.data); } catch { return; } const u = c.label === 'u'; if (this.ear) this.ear(o, u); else if (!u && this.early.length < 200) this.early.push(o); }; go(); }
  /* one side is always ready a moment before the other: keep what it said */
  set on(f) { this.ear = f; for (const o of this.early.splice(0)) f(o, false); }
  /* wait for our outside address, not for every last road to it */
  async gather() { const pc = this.pc; if (pc.iceGatheringState !== 'complete') await new Promise(f => { let q; const end = () => { clearTimeout(t); clearTimeout(q); f(); }, t = setTimeout(end, 2600); if (/typ srflx/.test(pc.localDescription?.sdp || '')) q = setTimeout(end, 350); pc.addEventListener('icecandidate', e => { if (!e.candidate) end(); else if (/typ srflx/.test(e.candidate.candidate)) q ??= setTimeout(end, 350); }); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') end(); }); }); return pc.localDescription.sdp; }
  async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return this.gather(); }
  async answer(sdp) { await this.pc.setRemoteDescription({ type: 'offer', sdp }); await this.pc.setLocalDescription(await this.pc.createAnswer()); return this.gather(); }
  accept(sdp) { if (this.pc.signalingState === 'have-local-offer') return this.pc.setRemoteDescription({ type: 'answer', sdp }); }
  send(o) { if (this.r?.readyState === 'open') try { this.r.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch { } }
  fast(o) { if (this.u?.readyState === 'open' && this.u.bufferedAmount < 65536) try { this.u.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch { } }
  lost() { if (this.end) return; this.end = 1; clearTimeout(this.dT); try { this.pc.close(); } catch { } this.onlost?.(); }
}
/* ---- pasted by hand ---- */
const squash = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer()), pack = async o => 'TB1.' + b64(await squash(TE.encode(JSON.stringify(o)), new CompressionStream('deflate-raw'))), unpack = async s => { const m = /TB1\.([\w-]+)/.exec(s.replace(/\s+/g, '')); if (!m) throw new Error('That is not an invite'); return JSON.parse(TD.decode(await squash(un64(m[1]), new DecompressionStream('deflate-raw')))); };
export const isInvite = s => /TB1\./.test(s);
/* the friend starts: request text goes to the host, the host's reply text comes back */
export async function askByHand() { const P = new Peer(0), sdp = await P.offer(); return { P, text: await pack({ k: 'ask', sdp }), async reply(s) { const o = await unpack(s); if (o.k !== 'ans') throw new Error('That is the wrong half'); await P.accept(o.sdp); } }; }
export async function answerByHand(s, take) { const o = await unpack(s); if (o.k !== 'ask') throw new Error('That is the wrong half'); const P = new Peer(1); take(P); return pack({ k: 'ans', sdp: await P.answer(o.sdp) }); }
/* ---- the host keeps the door open ---- */
export function openRoom(code, take, st) { const by = new Map(), post = new Post(code, 'h', async m => { if (m.k !== 'ask' || typeof m.id !== 'string' || typeof m.sdp !== 'string') return; const o = by.get(m.id); if (o) { if (o.a) post.say(m.id, o.a); return; } if (by.size > 40) return; const e = { a: null }; by.set(m.id, e); const P = new Peer(1); if (!take(P)) { P.lost(); e.a = { k: 'full' }; return post.say(m.id, e.a); } try { e.a = { k: 'ans', sdp: await P.answer(m.sdp) }; post.say(m.id, e.a); } catch { P.lost(); by.delete(m.id); } }, st); return post; }
/* ---- the friend knocks until somebody opens ---- */
export function findRoom(code, tell) { const id = uid(); let post, dead = 0, timer, P; const stop = () => { dead = 1; clearInterval(timer); post?.end(); };
  const done = new Promise(async (yes, no) => { try { P = new Peer(0); const sdp = await P.offer(); let ans = 0; const t0 = performance.now(), end = m => { if (dead) return; stop(); P.lost(); no(new Error(m)); }; P.onlost = () => end('Found the room, but the two networks would not connect directly. Try the same Wi-Fi, or a different network'); P.onopen = () => { P.onlost = null; stop(); yes(P); }; post = new Post(code, id, m => { if (m.k === 'full') return end('That room is full'); if (m.k === 'ans' && !ans) { ans = 1; tell('Found it. Connecting…'); P.accept(m.sdp).catch(() => end('The connection was refused')); } }, n => { if (n && !first) { first = 1; ask(); } }); let first = 0; const ask = () => { if (!ans) post.say('h', { k: 'ask', id, sdp }); const T = performance.now() - t0; if (T > 22000 && !ans) end(post.up ? 'Nobody is hosting that code. Check it, and make sure their game is open' : 'This network blocks room codes. Use a pasted invite instead'); else if (T > 45000) end('Found the room, but the two networks would not connect directly. Try the same Wi-Fi, or a different network'); }; timer = setInterval(ask, 1600); ask(); } catch (e) { stop(); no(e); } }); return { done, stop: () => { stop(); P?.lost(); } }; }
