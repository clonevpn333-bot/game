import { open } from './play.mjs'; const p = await open({ n: 1, q: 'mid' }); const S = '/tmp/claude-0/s/384168467104/scratchpad/shots/';
const shot = async (k, f, cam) => { await p.evaluate(f); await p.evaluate(c => { const P = T.players[0], r = P.camera; const F = T.v3(Math.sin(P.by), 0, Math.cos(P.by)), R = T.v3(-F.z, 0, F.x), o = c.t ?? 1.25; P.camera = () => { P.eye.copy(P.rp).addScaledVector(F, c.f).addScaledVector(R, c.r); P.eye.y = P.rp.y + c.y; P.cam.position.copy(P.eye); P.cam.fov = c.v || 40; P.cam.lookAt(P.rp.x + F.x * (c.tf || 0), P.rp.y + o, P.rp.z + F.z * (c.tf || 0)); P.dist = 2; }; for (let i = 0; i < 30; i++) { T.G.dt = .016; P.render(1, .016); } T.render(1, .016); P.camera = r; }, cam); await p.screenshot({ path: S + 'p_' + k + '.png' }); };
const at = `const P=T.players[0];P.pos.set(-46,.2,7);P.p1.copy(P.pos);P.p0.copy(P.pos);P.yaw=P.by=2.4;P.pitch=0;document.querySelectorAll('.toast').forEach(e=>e.remove());`;
const W = i => `const P=T.players[0];P.vault=null;P.rel=0;P.dev.want={};P.wi=${i};`;
if (process.argv[2] === 'a') {
await p.evaluate(at + `P.guns.push({k:'rifle',a:20,r:30},{k:'pump',a:5,r:9},{k:'bomb',n:2});`); await shot('a1', W(1) + `T.frame(6);P.dev.want={aim:1};T.frame(30)`, { f: 1.25, r: .75, y: 1.45, v: 36 });
await shot('a2', W(3) + `P.dev.want={aim:1};T.frame(30)`, { f: 1.0, r: 1.3, y: 1.4, v: 40, tf: .3 });
await shot('a3', W(3) + `P.fired=9;T.frame(90)`, { f: 1.6, r: .7, y: 1.3, t: 1.0 });
await shot('a4', W(4) + `P.dev.want={aim:1};T.frame(30)`, { f: .9, r: -1.4, y: 1.4, v: 40, tf: .3 });
await shot('a5', W(0) + `P.dev.want={aim:1};T.frame(30)`, { f: 1.5, r: .9, y: 1.3, t: 1.1 });
await shot('a6', W(1) + `P.fired=9;T.frame(90)`, { f: 1.4, r: .9, y: 1.1, t: .95 });
await shot('a7', W(5) + `P.dev.want={aim:1};T.frame(30)`, { f: 1.4, r: .8, y: 1.4, t: 1.2 });
await shot('a8', W(3) + `P.dev.want={aim:1};T.frame(30);P.rel=.75`, { f: 1.3, r: .6, y: 1.4, t: 1.15 });
} else if (process.argv[2] === 'c') {
await p.evaluate(`T.G.calm();const P=T.players[0];P.guns.push({k:'rifle',a:20,r:30});P.wi=1;P.pos.set(-20,.2,7.4);P.p1.copy(P.pos);P.cp.copy(P.pos);P.yaw=P.by=-1.57;window.N=T.G.npcs.filter(n=>n.role==='civ');window.side=(q,a,d,h=1.2,t=.9)=>{window.SC=[q,a,d,h,t]};`);
const g = async (k, f, n = 24) => { await p.evaluate(([f, n]) => { const P = T.players[0]; eval(f); for (let i = 0; i < n; i++) { P.dev.poll(1/60); P.look2(); T.step(); T.G.dt = 1/60; T.fx(1/60); P.render(1, 1/60); for (const q of T.G.npcs) q.render(1, 1/60); for (const c of T.G.items) c.render(1); T.G.van.render(1, 1/60); } const c = P.camera; if (window.SC) { const [q, a, d, h, t] = SC; P.camera = () => { P.eye.set(q.rp.x + Math.sin(a) * d, q.rp.y + h, q.rp.z + Math.cos(a) * d); P.cam.position.copy(P.eye); P.cam.fov = 45; P.cam.lookAt(q.rp.x, q.rp.y + t, q.rp.z); }; } T.render(1, .001); P.camera = c; T.huds.forEach(h => h.draw()); }, [f.replace(/T\.render/g, ''), n]); await p.screenshot({ path: S + 'p_' + k + '.png' }); };
const put = (i, x, z) => `{const n=N[${i}];n.pos.set(${x},.2,${z});n.p1.copy(n.pos);n.st='idle';n.goal2=[${x},${z}];n.t=99;n.yaw=1.57;}`;
if (process.argv[3] === '1') {
await g('d1', put(0, -23, 7.4) + `side(N[0],1.0,2.0);N[0].hurt(20,P,T.v3(-1,0,0),T.v3(N[0].pos.x+.27,1.20,7.45),{force:3});N[0].hurt(4,P,T.v3(-1,0,0),T.v3(N[0].pos.x+.26,1.0,7.5),{force:3})`, 7);
await g('d2', put(2, -22, 7) + `side(N[2],.9,3.4);P.pos.set(-19,.2,7);P.yaw=P.by=-1.57;P.pitch=-.05;P.wi=2;P.tap.fire=true`, 95);
for (let i = 0; i < 4; i++) await g('d' + (3 + i), i ? `` : `P.wi=-1;P.burn=0;P.pos.set(20,.2,7.4);P.p1.copy(P.pos);side(P,0,2.9,1.0,.85);P.dev.want={sprint:1};P.dev.wmv=[0,-1]`, i ? 5 : 46);
await g('d7', `P.dev.want={sprint:1,jump:1}`, 9); await g('d8', `P.dev.want={};P.dev.wmv=[0,0]`, 34);
} else {
await g('e1', `P.pos.set(-20,.2,7.4);P.p1.copy(P.pos);P.cp.copy(P.pos);P.wi=3;P.bag=300;P.dev.want={aim:1};T.G.wanted(P,2);window.CC=1`, 30);
await g('e2', `P.wi=-1;P.dev.want={};const it=T.G.items.filter(i=>!i.prop&&i.d.c==='B')[0]||T.G.items[0];P.grab(it);it.body.setTranslation({x:P.pos.x-.6,y:1,z:P.pos.z},true);side(P,-1.0,2.4)`, 60);
await g('e3', `P.dev.wmv=[0,-1]`, 40);
await g('e4', `P.dev.wmv=[0,0];P.drop();P.pos.copy(T.G.van.p1);SC=null;P.sit(T.G.van,0);P.dev.want={};P.dev.wmv=[0,-1]`, 90);
await g('e5', `const m=T.G.npcs.find(n=>n.role==='guard');m.hurt(1,P,T.v3(1,0,0));P.leave();P.pos.set(6,.3,-13);P.p1.copy(P.pos);P.cp.copy(P.pos);P.yaw=1.57;side(m,m.yaw+.6,2.4);window.GG=m`, 30);
await g('e6', `SC=null;P.pos.set(30,.2,8);P.p1.copy(P.pos);P.cp.copy(P.pos);P.yaw=P.by=1.57;P.wi=1;P.dev.wmv=[0,0]`, 700);
await g('e7', `const c=T.G.npcs.find(n=>n.role==='cop');window.CP=c;if(c){side(c,c.yaw+.7,2.2);}`, 3);
await g('e8', `P.wi=0;SC=null;P.dev.want={};P.tap.fire=true;P.down=0;side(P,P.yaw+.8,2.4)`, 14);
}
console.log(await p.evaluate(() => JSON.stringify({ err: window.ERR, n: N.map(n => [n.st, n.hp, n.burn]), cop: T.G.npcs.filter(n => n.role === 'cop').length, heat: T.G.heat, hp: T.players[0].hp, down: T.players[0].down })));
} else {
await p.evaluate(at + `P.guns.push({k:'rifle',a:20,r:30});P.wi=3;P.yaw=P.by=-1.6;P.pos.set(-20,.2,7.6);P.p1.copy(P.pos);P.cp.copy(P.pos)`);
const g = async (k, f, n = 24) => { await p.evaluate(([f, n]) => { const P = T.players[0]; eval(f); for (let i = 0; i < n; i++) { P.dev.poll(1/60); P.look2(); T.step(); T.G.dt = 1/60; P.render(1, 1/60); } for (const q of T.G.npcs) q.render(1, 1/60); T.render(1, .001); T.huds.forEach(h => h.draw()); }, [f, n]); await p.screenshot({ path: S + 'p_' + k + '.png' }); };
await g('b1', `P.dev.want={};`, 40); await g('b2', `P.dev.want={sprint:1};P.dev.wmv=[0,-1]`, 50); await g('b3', `P.dev.want={sprint:1};P.dev.wmv=[.8,-.6]`, 14); await g('b4', `P.dev.want={aim:1,fire:1};P.dev.wmv=[0,0]`, 26);
await g('b5', `P.dev.want={};P.pos.set(-54,.3,-13);P.p1.copy(P.pos);P.cp.copy(P.pos);window.N=T.G.npcs.find(n=>n.key==='nessa');N.pos.set(-54.3,.12,-16);N.p1.copy(N.pos);N.st='idle';P.yaw=P.by=Math.atan2(N.pos.x-P.pos.x,N.pos.z-P.pos.z);P.pitch=-.05;P.wi=1;P.dev.want={aim:1}`, 60);
await g('b6', `P.pitch=-.12;P.dev.want={aim:1};P.tap.fire=true`, 6); await g('b7', `N.hurt(80,P,P.dir(),T.v3(N.pos.x,1.2,N.pos.z+.1),{force:6})`, 14); await g('b8', `P.dev.want={}`, 50);
console.log(await p.evaluate(() => JSON.stringify({ bag: T.players[0].bag, st: N.st, hp: N.hp, al: T.G.alarm?.t, err: window.ERR })));
}
await p.done();
