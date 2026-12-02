// Atelier Suflé: page entry point.
// Visitors get the static page only: no request to Firebase or any other backend.
// The admin module (Firebase SDK) loads only on a click on "Admin" (footer), on …/#admin,
// or when the owner already has a session on this device.
import { renderApp, jsData } from './render.mjs';
import { initBehaviors } from './behaviors.mjs';
import config from './firebase-config.js';

const baked = JSON.parse(document.getElementById('i18n').textContent);
const lang = baked.lang;
const root = document.body.dataset.root || '';
const app = document.getElementById('app');

let adminModule = null;
async function openAdmin(action) {
  adminModule ||= await import('./admin.mjs');
  adminModule.start(site, action);
}
function bindLogin() {
  const button = document.getElementById('login-btn');
  if (button) button.addEventListener('click', () => openAdmin('login'));
}

// The published content shipped with the site (without private settings), used by the admin
// mode as a starting point when nothing has been published from the admin mode yet.
async function fetchBuilt() {
  const res = await fetch(`${root}content/site.json`, { cache: 'no-store' });
  return res.ok ? res.json() : null;
}

export const site = {
  lang, root, config, baked,
  content: null,
  fetchBuilt,
  render(content, { edit = false } = {}) {
    app.innerHTML = renderApp(content, { lang, root, edit });
    initBehaviors(jsData(content, lang), root, { edit });
    bindLogin();
    document.dispatchEvent(new CustomEvent('sufle:render', { detail: { edit } }));
  }
};

initBehaviors(baked, root);
bindLogin();

let resume = false;
try { resume = localStorage.getItem('sufle-auth') === '1'; } catch (e) { /* storage blocked */ }
if (location.hash === '#admin') openAdmin('login');
else if (resume) openAdmin('resume');
