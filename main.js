import { Game } from './game.js';

const canvas = document.querySelector('#game');
const game = new Game(canvas, {
  onUpdate: (s) => {
    document.querySelector('#score').textContent = String(s.score).padStart(6, '0');
    document.querySelector('#best').textContent = String(s.best).padStart(6, '0');
    document.querySelector('#coins').textContent = `${s.coins} ◈`;
    document.querySelector('#combo').textContent = `x${s.combo}`;
    document.querySelector('#hpText').textContent = `${Math.ceil(s.hp)}%`;
    document.querySelector('#hpBar').style.width = `${s.hp}%`;
    document.querySelector('#shieldText').textContent = s.shield ? 'АКТИВЕН' : 'НЕТ';
    document.querySelector('#shieldBar').style.width = s.shield ? '100%' : '0%';
    document.querySelector('#wave').textContent = String(s.wave).padStart(2, '0');
    document.querySelector('#runTime').textContent = s.time;
    const bossHud = document.querySelector('#bossHud');
    bossHud.classList.toggle('hidden', !s.bossActive);
    if (s.bossActive) document.querySelector('#bossBar').style.width = `${s.bossHp}%`;
  },
  onMessage: (message) => {
    const toast = document.querySelector('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.remove('show'), 1200);
  },
  onGameOver: (score) => {
    showOverlay('КОРАБЛЬ ПОТЕРЯН', `Твой результат: ${score.toLocaleString('ru-RU')} очков. Попробуешь ещё раз?`, 'ПОВТОРИТЬ ЗАБЕГ');
  }
});

const overlay = document.querySelector('#overlay');
const showOverlay = (title, text, button) => {
  document.querySelector('#overlayTitle').textContent = title;
  document.querySelector('#overlayText').textContent = text;
  document.querySelector('#startBtn').innerHTML = `${button} <span>→</span>`;
  overlay.classList.remove('hidden');
};
document.querySelector('#startBtn').addEventListener('click', () => {
  overlay.classList.add('hidden');
  game.start();
});
document.querySelector('#soundBtn').addEventListener('click', (e) => {
  game.toggleSound();
  e.currentTarget.textContent = game.soundEnabled ? '♫' : '♪';
  e.currentTarget.style.opacity = game.soundEnabled ? '1' : '.5';
});
window.addEventListener('keydown', (e) => {
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' && game.running) {
    game.pause();
    showOverlay('ПАУЗА', 'Передохни. Космос подождёт.', 'ПРОДОЛЖИТЬ');
  }
});
game.loop();
