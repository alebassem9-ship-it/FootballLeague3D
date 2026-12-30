export class UI {
  constructor(audio) {
    this.audio = audio;
    this.menu = document.querySelector('#menu');
    this.matchHud = document.querySelector('#match-hud');
    this.pauseScreen = document.querySelector('#pause-screen');
    this.scoreHome = document.querySelector('#home-score');
    this.scoreAway = document.querySelector('#away-score');
    this.clock = document.querySelector('#clock');
    this.radar = document.querySelector('#radar-canvas').getContext('2d');
    this.stamina = document.querySelector('#stamina-fill');
    this.toastElement = document.querySelector('#toast');
    this.settings = { lighting: 'Night', language: 'EN', graphics: 'High', camera: 'Wide', duration: 2 };
    this.bindMenuPanels();
  }

  bind(handlers) {
    document.querySelector('#quick-match').addEventListener('click', () => handlers.start());
    document.querySelector('#pause').addEventListener('click', () => handlers.pause());
    document.querySelector('#resume').addEventListener('click', () => handlers.resume());
    document.querySelector('#main-menu').addEventListener('click', () => handlers.menu());
    this.onResult = handlers;
  }

  bindMenuPanels() {
    document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => this.openPanel(button.dataset.panel)));
  }

  openPanel(panel) {
    const root = document.querySelector('#menu-panel');
    const contents = {
      cup: '<h3>CHAMPIONS CUP</h3><p>Four teams. One trophy. Play a quick match to begin your campaign.</p><button class="panel-cta" data-start>START CUP MATCH</button>',
      squad: '<h3>FORMATION</h3><div class="option-row"><button class="choice active">4-3-3</button><button class="choice">4-4-2</button><button class="choice">3-5-2</button></div><p>Pick your shape before kick-off.</p>',
      kit: '<h3>HOME KIT</h3><div class="kit-swatches"><button aria-label="Green kit" style="--swatch:#17c981"></button><button aria-label="Blue kit" style="--swatch:#4089ff"></button><button aria-label="Gold kit" style="--swatch:#f5bd3d"></button></div><p>Choose your club colors.</p>',
      settings: `<h3>GAME SETTINGS</h3><label>LIGHTING <select data-setting="lighting"><option>Day</option><option selected>Night</option><option>Sunset</option></select></label><label>GRAPHICS <select data-setting="graphics"><option>Low</option><option>Medium</option><option selected>High</option></select></label><label>CAMERA <select data-setting="camera"><option>Wide</option><option>Tele</option></select></label><label>MATCH LENGTH <select data-setting="duration"><option value="2">2 min</option><option value="4">4 min</option><option value="6">6 min</option></select></label><label>LANGUAGE <select data-setting="language"><option>EN</option><option>AR</option></select></label>`
    };
    root.innerHTML = contents[panel] || '';
    root.querySelector('[data-start]')?.addEventListener('click', () => document.querySelector('#quick-match').click());
    root.querySelectorAll('select').forEach(select => select.addEventListener('change', () => { this.settings[select.dataset.setting] = select.value; }));
    root.querySelectorAll('.choice').forEach(button => button.addEventListener('click', () => {
      root.querySelectorAll('.choice').forEach(choice => choice.classList.remove('active'));
      button.classList.add('active');
    }));
    root.querySelectorAll('.kit-swatches button').forEach(button => button.addEventListener('click', () => {
      root.querySelectorAll('.kit-swatches button').forEach(item => item.classList.remove('selected'));
      button.classList.add('selected');
    }));
  }

  showMenu() { this.menu.classList.remove('hidden'); this.matchHud.classList.add('hidden'); this.pauseScreen.classList.add('hidden'); }
  showMatch() { this.menu.classList.add('hidden'); this.matchHud.classList.remove('hidden'); this.pauseScreen.classList.add('hidden'); }
  showPause() { this.matchHud.classList.add('hidden'); this.pauseScreen.classList.remove('hidden'); }
  setScore(home, away) { this.scoreHome.textContent = home; this.scoreAway.textContent = away; }
  setClock(seconds) {
    const minute = Math.floor(seconds / 60).toString().padStart(2, '0');
    const second = Math.floor(seconds % 60).toString().padStart(2, '0');
    this.clock.textContent = `${minute}:${second}`;
  }
  setStamina(value) { this.stamina.style.width = `${Math.round(value * 100)}%`; }
  setPossession(attacking) {
    document.querySelector('#action-buttons').classList.toggle('defending', !attacking);
  }

  updateRadar(players, ball, selected) {
    const ctx = this.radar, width = ctx.canvas.width, height = ctx.canvas.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(7, 19, 29, .72)'; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(220,240,231,.55)'; ctx.lineWidth = 1;
    ctx.strokeRect(9, 8, width - 18, height - 16); ctx.beginPath(); ctx.moveTo(width / 2, 8); ctx.lineTo(width / 2, height - 8); ctx.stroke();
    const x = value => 9 + (value + 28) / 56 * (width - 18);
    const y = value => height - 8 - (value + 46) / 92 * (height - 16);
    for (const player of players) {
      ctx.fillStyle = player === selected ? '#fff' : player.team === 0 ? '#21db9a' : '#ff647c';
      ctx.beginPath(); ctx.arc(x(player.position.x), y(player.position.z), player === selected ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x(ball.position.x), y(ball.position.z), 2.8, 0, Math.PI * 2); ctx.fill();
  }

  toast(title, subtitle) {
    this.toastElement.innerHTML = `<strong>${title}</strong><span>${subtitle}</span>`;
    this.toastElement.classList.add('show');
    setTimeout(() => this.toastElement.classList.remove('show'), 1700);
  }

  showResult(score, replay, menu) {
    const modal = document.createElement('div');
    modal.className = 'result-card';
    modal.innerHTML = `<div class="eyebrow">FULL TIME</div><h2>${score[0]} <span>—</span> ${score[1]}</h2><p>${score[0] === score[1] ? 'A hard-fought draw.' : score[0] > score[1] ? 'VICTORY. WHAT A PERFORMANCE.' : 'FULL TIME. COME BACK STRONGER.'}</p><button class="primary-button" data-replay>REMATCH <span>→</span></button><button class="plain-button" data-menu>RETURN TO MENU</button>`;
    document.body.appendChild(modal);
    modal.querySelector('[data-replay]').addEventListener('click', () => { modal.remove(); replay(); });
    modal.querySelector('[data-menu]').addEventListener('click', () => { modal.remove(); menu(); });
  }
}
