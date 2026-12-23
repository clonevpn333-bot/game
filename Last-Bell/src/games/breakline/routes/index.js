import harborL from './harbor.layout.js'; import harbor from './harbor.scene.js'; import harborI from '../assets/harbor.jpg';
export const ROUTES = [{ id: 'harbor', layout: harborL, scene: harbor, img: harborI, line: 'Ferry traffic, one bridge, bad timing.' }];
export const routeById = id => ROUTES.find(r => r.id === id) || ROUTES[0];
