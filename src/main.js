import './style.css';
import { Game } from './game.js';
import { Scene } from './render/scene.js';
import { createUI } from './ui/ui.js';
import { loadAssets, iconHTML } from './render/assets.js';
import { setLang, t } from './i18n/index.js';
import { sfx, setSoundEnabled, setMusicEnabled, unlockAudio, pauseAudio } from './audio.js';
import { fmt } from './core/format.js';
import { isNative } from './services/platform.js';
import { initConsent } from './services/consent.js';
import { initAds } from './services/ads.js';
import { initIap } from './services/iap.js';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

async function boot() {
  await loadAssets();
  const game = new Game();
  await game.init();
  setLang(game.s.settings.lang); setSoundEnabled(game.s.settings.sound); setMusicEnabled(game.s.settings.music);
  window.addEventListener('pointerdown', unlockAudio); // le son ne démarre qu'après un premier geste (règle des navigateurs)

  const canvas = document.getElementById('scene');
  let ui;
  const scene = new Scene(canvas, { onTip: (room, amount) => game.tip(room, amount), onGolden: () => ui.showGolden() });
  scene.onPay = () => sfx('coin');
  ui = createUI(game, scene);
  ui.init(); scene.setRoom(game.room);
  new ResizeObserver(() => scene.resize()).observe(canvas);

  const buzz = (style = ImpactStyle.Light) => { if (isNative && game.s.settings.haptics) Haptics.impact({ style }).catch(() => {}); };

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const res = scene.pointer(e.clientX - r.left, e.clientY - r.top, game.s, game.now());
    if (res === 'tip') { sfx('tap'); buzz(); } else if (res === 'golden') { sfx('golden'); buzz(ImpactStyle.Medium); }
  });

  game.on((type, d) => {
    switch (type) {
      case 'buy': sfx('buy'); buzz(); break;
      case 'milestone': sfx('level'); scene.burst(); ui.toast(t('menu.milestone', { product: t('product.' + d.id) })); buzz(ImpactStyle.Medium); break;
      case 'deny': sfx('error'); break;
      case 'ach': sfx('reward'); ui.toast(t('ach.unlocked', { name: `${t('ach.' + d.group)} ${d.tier}` })); break;
      case 'reward': sfx('reward'); if (d.coins || d.honey) ui.toast(t('toast.reward', { text: [d.coins ? `${iconHTML('ui_coin', '🪙')} ${fmt(d.coins)}` : '', d.honey ? `${iconHTML('ui_honey', '🍯')} ${d.honey}` : ''].filter(Boolean).join(' ') }), true); break;
      case 'room': sfx('level'); scene.burst(); break;
      case 'reno': sfx('reno'); scene.burst(); break;
      case 'warp': sfx('reward'); ui.toast(t('shop.warped', { n: fmt(d.coins) })); break;
      case 'toast': ui.toast(t(d.key)); break;
      case 'spawnGolden': scene.spawnGolden(); break;
      case 'offline': ui.showOffline(d); break;
      case 'newday': ui.showLogin(); break;
      case 'reset': break;
      default: break;
    }
  });

  // Fenêtres d'accueil : gains hors ligne puis récompense quotidienne.
  if (game.offline) ui.showOffline(game.offline);
  if (!game.fresh) ui.showLogin();

  // Services (non bloquants) : consentement UMP -> pubs ; achats ; synchronisation VIP.
  (async () => { await initConsent(); await initAds(); await initIap(); await game.syncStore(); })().catch((e) => console.warn('[services]', e));

  // Boucle principale
  let last = performance.now(); let acc = 0; let panelAcc = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    game.tick(dt);
    scene.update(dt, game.s, game.now()); scene.draw(game.s, game.now());
    acc += dt; panelAcc += dt;
    if (acc >= 0.1) { acc = 0; ui.updateAll(panelAcc >= 0.25); if (panelAcc >= 0.25) panelAcc = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Arrière-plan / retour
  const onHide = () => { game.save(); pauseAudio(true); };
  const onShow = () => {
    pauseAudio(false);
    const elapsed = (game.now() - game.s.lastSeen) / 1000;
    game.handleAway(elapsed); game.s.lastSeen = game.now(); last = performance.now();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));
  window.addEventListener('pagehide', onHide);
  if (isNative) {
    App.addListener('appStateChange', ({ isActive }) => (isActive ? onShow() : onHide()));
    App.addListener('backButton', () => { const m = ui.state.currentModal; if (m && m.isConnected && m.close) m.close(null); else App.minimizeApp(); });
    StatusBar.setStyle({ style: Style.Light }).catch(() => {}); StatusBar.setBackgroundColor({ color: '#FFE8C4' }).catch(() => {});
    SplashScreen.hide().catch(() => {});
  }
  window.__scene = scene;
  window.__game = game; // pratique pour le débogage et les tests (lecture seule en production)
  document.documentElement.dataset.ready = '1';
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="padding:16px">${String(e.stack || e)}</pre>`); });
