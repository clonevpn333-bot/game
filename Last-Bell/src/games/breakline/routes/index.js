import harborL from './harbor.layout.js'; import harbor from './harbor.scene.js'; import harborI from '../assets/harbor.jpg';
import relayL from './relay.layout.js'; import relay from './relay.scene.js'; import relayI from '../assets/relay.jpg';
import quarryL from './quarry.layout.js'; import quarry from './quarry.scene.js'; import quarryI from '../assets/quarry.jpg';
export const ROUTES = [{ id: 'harbor', layout: harborL, scene: harbor, img: harborI, line: 'Ferry traffic, one bridge, bad timing.' }, { id: 'relay', layout: relayL, scene: relay, img: relayI, line: 'Neon, rain and a train overhead.' }, { id: 'quarry', layout: quarryL, scene: quarry, img: quarryI, line: 'Red rock, long drops, one big storm.' }];
export const routeById = id => ROUTES.find(r => r.id === id) || ROUTES[0];
