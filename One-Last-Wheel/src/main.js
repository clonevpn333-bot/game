import { Game } from './game.js'; import { rideMesh } from './ride.js'; import { ui } from './ui.js';
import { noise } from './scenes-car.js'; import { tumble, golden } from './scenes-pier.js';
const g = window.OLW = new Game(); if (/[#&]manual/.test(location.hash)) g.manual = 1; addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); g.dbg = !g.dbg; } });
window.ready = g.init(document.getElementById('c')).catch(e => { console.error(e); const l = document.getElementById('load'); if (l) l.textContent = 'This browser could not start the 3D picture. Try Chrome or Edge with hardware acceleration on.'; });
// Test helper: run the clock without drawing, then draw once
window.sim = (sec, robot, dt = 1 / 60) => { const E = g.E, f = E.frame; g.noPace = 1; E.frame = d => { E.time += d; }; if (robot) g.robot = robot; for (let t = 0; t < sec; t += dt) g.tick(dt); E.frame = f; E.snap = true; g.tick(1 / 60); E.snap = false; g.tick(1 / 60); E.r.getContext().finish(); return `${g.state} ${g.scene ? 'scene ' + g.scene.i : ''} ${g.cp?.name} ${g.rider.pos.map(v => v.toFixed(1))} fade ${g.f.a.toFixed(2)}`; };
window.RIDEMESH = rideMesh; window.peek = (p, l, f = 60) => { const E = g.E; g.noPace = 1; g.f.a = g.f.to = 0; ui.close(); document.getElementById('ui') && (document.getElementById('ui').style.display = 'none'); g.view(p, l, f); E.look.fade = 0; E.look.iris = 1; E.look.blur = 0; E.snap = true; E.frame(1 / 60, l); g.view(p, l, f); E.frame(1 / 60, l); E.snap = false; E.r.getContext().finish(); return p.join(); };
window.SCENES = { noise, tumble, golden };
