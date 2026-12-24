import { LastWheel } from './index.js';
export default { id: 'lastwheel', title: 'One Last Wheel', art: 'lastWheelArt', playable: true, start: 'Play', players: [1, 1], save: 'olw', font: 'ow', actions: [], mount: (app, intent) => new LastWheel(app, intent) };
