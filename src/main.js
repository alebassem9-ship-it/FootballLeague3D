import './style.css';
import { Game } from './engine/Game.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { UI } from './ui/UI.js';

const audio = new AudioEngine();
const ui = new UI(audio);
const game = new Game(document.querySelector('#game'), ui, audio);
ui.bind({
  start: () => game.startMatch(),
  pause: () => game.pause(),
  resume: () => game.resume(),
  menu: () => game.returnToMenu()
});
game.run();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error => console.warn('Offline cache could not be registered:', error)));
}
