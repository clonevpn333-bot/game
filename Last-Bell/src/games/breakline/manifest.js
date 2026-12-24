import { Breakline } from './index.js';
export default { id: 'breakline', title: 'Breakline', art: 'breaklineArt', playable: true, players: [1, 2], save: 'breakline', bindings: ['solo', 'duo1', 'duo2', 'pad'], font: 'bl', actions: [['route', 'Maps'], ['garage', 'Garage'], ['versus', 'Versus'], ['trial', 'Time Trial'], ['cup', 'Cup']], mount: (app, intent) => new Breakline(app, intent) };
