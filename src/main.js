import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource-variable/public-sans';
import './styles.css';
import { start } from './ui/app.js';

start();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
