'use strict';
window.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('curtain');
  const find = sel => modal.querySelector(sel);
  const film = find('video'), play = find('.film-play'), audio = find('.film-audio');
  const skip = find('.film-skip'), expand = find('.film-expand'), note = find('.film-note');
  const seek = find('input'), clock = find('.film-clock');
  const key = 'ai-practice-room.intro.v1', reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const src = 'media/AI-Practice-Room-Intro.mp4';
  const svg = paths => '<svg aria-hidden="true" viewBox="0 0 24 24">'+paths+'</svg>';
  const speaker = '<path d="M3 9h4l5-4v14l-5-4H3z"/>';
  const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2,'0');
  let seen = false, closer = 0;
  try { seen = sessionStorage.getItem(key) === '1' } catch {}
  function message(text) {
    note.hidden = !text;
    note.textContent = text;
  }
  function button(el, label, icon) {
    el.title = label;
    el.setAttribute('aria-label', label);
    el.innerHTML = svg(icon);
  }
  function status() {
    if (film.paused) button(play,'Play intro','<path fill="currentColor" d="M6 4l13 8-13 8z"/>');
    else button(play,'Pause intro','<path stroke-width="4" d="M8 5v14m8-14v14"/>');
    if (film.muted) button(audio,'Unmute music',speaker+'<path d="m16 10 5 5m0-5-5 5"/>');
    else button(audio,'Mute music',speaker+'<path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>');
  }
  function update() {
    const duration = film.duration || 48;
    seek.max = duration;
    seek.value = film.currentTime;
    seek.style.setProperty('--at', (100 * film.currentTime / duration) + '%');
    seek.setAttribute('aria-valuetext', time(film.currentTime) + ' of ' + time(duration));
    clock.textContent = time(film.currentTime) + ' / ' + time(duration);
  }
  function start() {
    message('');
    if (film.error) film.load();
    film.play().catch(err => {
      if (!modal.open || err.name === 'AbortError') return;
      if (film.error) unavailable();
      else message('Press play to watch the intro.');
    });
  }
  function unavailable() {
    message('Video unavailable. Read the transcript or skip to the missions.');
    seek.disabled = true;
  }
  function show() {
    if (modal.open) return;
    modal.showModal();
    film.muted = true;
    film.poster = 'media/AI-Practice-Room-Poster.jpg';
    if (!film.hasAttribute('src') || film.error) film.src = src;
    else film.currentTime = 0;
    status(); update(); message('');
    if (!reduced.matches && !navigator.connection?.saveData) start();
    else message('Press play to watch the intro.');
  }
  function dismiss(animate = true) {
    if (!modal.open) return;
    clearTimeout(closer);
    film.pause();
    seen = true;
    try { sessionStorage.setItem(key,'1') } catch {}
    if (location.hash === '#intro') {
      history.replaceState(null,'',location.pathname + location.search + '#explore');
    }
    function close() {
      modal.close();
      modal.classList.remove('leaving');
      if (location.hash === '#explore' || !location.hash) {
        document.querySelector('[data-hero]')?.focus({preventScroll:true});
      }
    }
    if (animate && !reduced.matches) {
      modal.classList.add('leaving');
      closer = setTimeout(close, 320);
    } else close();
  }
  function toggle() {
    if (!modal.classList.contains('leaving')) film.paused ? start() : film.pause();
  }
  film.addEventListener('error', unavailable);
  film.addEventListener('loadedmetadata', () => { seek.disabled = false; update() });
  film.addEventListener('playing', () => { message(''); status() });
  film.addEventListener('pause', status);
  film.addEventListener('volumechange', status);
  film.addEventListener('timeupdate', update);
  film.addEventListener('ended', () => dismiss());
  film.addEventListener('click', () => { if (!film.controls) toggle() });
  play.addEventListener('click', toggle);
  audio.addEventListener('click', () => { film.muted = !film.muted });
  seek.addEventListener('input', () => { if(film.readyState) film.currentTime = Number(seek.value); update() });
  expand.hidden = !(film.requestFullscreen && document.fullscreenEnabled || film.webkitEnterFullscreen);
  expand.addEventListener('click', async () => {
    try {
      if (film.requestFullscreen && document.fullscreenEnabled) {
        film.controls = true;
        await film.requestFullscreen();
      } else film.webkitEnterFullscreen();
    } catch { film.controls = false; message('Full screen is unavailable in this browser.') }
  });
  document.addEventListener('fullscreenchange', () => { film.controls = document.fullscreenElement === film });
  skip.addEventListener('click', () => dismiss());
  modal.addEventListener('cancel', event => { event.preventDefault(); dismiss() });
  document.addEventListener('click', event => { if (event.target.closest('[data-replay]')) show() });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#intro') show();
    else dismiss(false);
  });
  if (location.hash === '#intro' || (!seen && (!location.hash || location.hash === '#explore'))) show();
});
