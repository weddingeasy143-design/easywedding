/* Easy Wedding (easywedding.in) — original design & code © 2026 Chandan Kumar Mahato. All rights reserved. Origin fingerprint: EW-ORIGIN-2026-369eafc22a98. Unauthorised copying is prohibited. */
/* Guest photo page: a wedding guest who holds the couple's guest link (or
   scanned their QR) adds photographs here. Nothing becomes public from
   this page — every photo waits for the couple's approval. */
import { compressPhoto } from './photo-upload.js';

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_FILES = 6, MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const token = new URLSearchParams(location.search).get('g') || '';
let picked = []; // [{file, url}]

function showError(text) {
  $('#ga-loading').hidden = true;
  $('#ga-main').hidden = true;
  $('#ga-done').hidden = true;
  if (text) $('#ga-error-text').textContent = text;
  $('#ga-error').hidden = false;
}
function renderPreviews() {
  $('#ga-previews').innerHTML = picked.map((p, i) =>
    '<div class="fx-photo"><img src="' + p.url + '" alt="">' +
    '<div class="fx-pbtns"><button type="button" data-rm="' + i + '" aria-label="Remove photo">✕</button></div></div>').join('');
  $('#ga-previews').querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
    const p = picked[Number(b.dataset.rm)];
    if (p) URL.revokeObjectURL(p.url);
    picked = picked.filter((_, i) => i !== Number(b.dataset.rm));
    renderPreviews();
  }));
  $('#ga-count').textContent = picked.length
    ? picked.length + ' of ' + MAX_FILES + ' photos chosen — tap Send when you are ready.'
    : 'You can add up to ' + MAX_FILES + ' photos at a time, each under 10 MB.';
}

(async function init() {
  if (!/^[a-f0-9]{32,64}$/.test(token)) { showError(); return; }
  let album = null;
  try {
    const r = await fetch('/api/guest-album/' + encodeURIComponent(token));
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'not-found');
    album = d.album;
  } catch { showError(); return; }
  const names = [album.partner1, album.partner2].filter(Boolean).join('  ♥  ');
  if (album.title) $('#ga-title').textContent = album.title;
  $('#ga-sub').innerHTML = (names ? '<b>' + esc(names) + '</b><br>' : '') +
    'Were you at the wedding? Share the photographs you took — the couple will add the ones they love to their wedding album.';
  document.title = (album.title || 'Wedding Album') + ' · Add Your Photos · Easy Wedding';
  $('#ga-loading').hidden = true;
  $('#ga-main').hidden = false;

  $('#ga-files').addEventListener('change', e => {
    const files = [...e.target.files]; e.target.value = '';
    $('#ga-form-error').textContent = '';
    for (const file of files) {
      if (picked.length >= MAX_FILES) { $('#ga-form-error').textContent = 'You can add up to ' + MAX_FILES + ' photos at a time — send these first, then add more.'; break; }
      if (!TYPES.includes(file.type)) { $('#ga-form-error').textContent = '“' + file.name + '” is not a JPG, PNG or WebP photo.'; continue; }
      if (file.size > MAX_BYTES) { $('#ga-form-error').textContent = '“' + file.name + '” is larger than 10 MB. Please choose a smaller copy.'; continue; }
      if (file.size < 12) { $('#ga-form-error').textContent = '“' + file.name + '” does not look like a photo.'; continue; }
      picked.push({ file, url: URL.createObjectURL(file) });
    }
    renderPreviews();
  });

  $('#ga-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('#ga-form-error').textContent = '';
    if (!picked.length) { $('#ga-form-error').textContent = 'Choose at least one photo first.'; return; }
    const btn = $('#ga-submit'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const fd = new FormData();
      fd.append('name', $('#ga-name').value.trim());
      for (const p of picked) {
        let ready = p.file;
        try { ready = await compressPhoto(p.file, { maxEdge: 1600, targetBytes: 1400 * 1024 }); } catch { ready = p.file; }
        fd.append('files', ready, ready.name || 'photo.jpg');
      }
      const r = await fetch('/api/guest-album/' + encodeURIComponent(token) + '/photos', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || 'Something went wrong. Please try again.');
      picked.forEach(p => URL.revokeObjectURL(p.url)); picked = []; renderPreviews();
      $('#ga-main').hidden = true;
      $('#ga-done').hidden = false;
      $('#ga-done').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      $('#ga-form-error').textContent = err.message;
    } finally {
      btn.disabled = false; btn.textContent = 'Send photos to the couple';
    }
  });

  $('#ga-more').addEventListener('click', () => {
    $('#ga-done').hidden = true;
    $('#ga-main').hidden = false;
    $('#ga-main').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
