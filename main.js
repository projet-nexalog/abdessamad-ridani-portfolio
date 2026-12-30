'use strict';

const $ = (sel, scope = document) => scope.querySelector(sel);
const all = (sel, scope = document) => [...scope.querySelectorAll(sel)];
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

const root = document.documentElement;
const systemReduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const mobileQuery = matchMedia('(max-width: 720px)');

const OUT = 'cubic-bezier(0.18, 0.82, 0.2, 1)';
let motionOn = !systemReduced.matches && typeof Element.prototype.animate === 'function';

function syncMotion() {
  motionOn = !systemReduced.matches && typeof Element.prototype.animate === 'function';
  root.classList.toggle('motion', motionOn);
  if (!motionOn) {
    document.getAnimations?.().forEach(a => a.cancel());
    all('.pending').forEach(el => el.classList.remove('pending'));
    hideCursor();
  }
}

const anim = (el, frames, duration, delay = 0, easing = OUT) => {
  if (!motionOn || !el) return null;
  return el.animate(frames, { duration, delay, easing, fill: 'backwards' });
};

/* =========================================================
   MENU MOBILE
   ========================================================= */
const nav = $('#nav');
const menuBtn = $('#menu');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}

menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menuBtn.contains(e.target) && !nav.contains(e.target)) setMenu(false);
});
nav.addEventListener('click', e => {
  if (e.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuBtn.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});

/* =========================================================
   HORLOGE CASABLANCA
   ========================================================= */
const clock = $('#clock');
const hero = $('.hero');
const casablancaFmt = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Casablanca',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

function tickClock() {
  if (document.hidden || hero.classList.contains('away')) return;
  clock.textContent = casablancaFmt.format(new Date());
}
tickClock();
setInterval(tickClock, 1000);

/* =========================================================
   AJUSTEMENT OPTIQUE DU NOM EN HERO
   ========================================================= */
const nameLine = $('#name');

function fitName() {
  nameLine.style.fontSize = '';
  const range = document.createRange();
  range.selectNodeContents(mobileQuery.matches ? nameLine.firstElementChild : nameLine);
  const measured = range.getBoundingClientRect().width;
  const baseSize = parseFloat(getComputedStyle(nameLine).fontSize);
  const maxH = hero.clientHeight * (mobileQuery.matches ? 0.145 : 0.255);
  if (measured > 0) {
    const target = Math.min(maxH, (baseSize * (nameLine.clientWidth - 6)) / measured);
    nameLine.style.fontSize = target.toFixed(2) + 'px';
  }
}

/* =========================================================
   CITATION « À PROPOS » — RÉVÉLATION MOT PAR MOT AU SCROLL
   ========================================================= */
const quoteEl = $('.quote');
const quoteWords = [];

function splitWords(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType !== Node.TEXT_NODE) {
      splitWords(child);
      continue;
    }
    const parts = child.textContent.split(/(\s+)/).map(text => {
      if (!text.trim()) return text;
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = text;
      quoteWords.push(span);
      return span;
    });
    child.replaceWith(...parts);
  }
}
splitWords(quoteEl);

/* =========================================================
   BARRE FLOTTANTE & SECTION ACTIVE
   ========================================================= */
const floatBar = $('.float-bar');
const floatLinks = all('.float-nav a');
const floatFocusables = all('a', floatBar);
const profilSection = $('#profil');
const contactFooter = $('#contact');
const trackedSections = ['projets', 'profil', 'parcours', 'atelier']
  .map(id => document.getElementById(id))
  .filter(Boolean);

function updateFloatBar(scrollPos) {
  const footerInView = contactFooter && contactFooter.getBoundingClientRect().top <= innerHeight * 0.42;
  const show = scrollPos > hero.offsetHeight * 0.85 && !footerInView && !caseDialog.open && !viewerDialog.open;
  if (floatBar.classList.contains('visible') !== show) {
    floatBar.classList.toggle('visible', show);
    floatBar.setAttribute('aria-hidden', String(!show));
    floatFocusables.forEach(a => (a.tabIndex = show ? 0 : -1));
  }
  if (!show) return;
  const pr = profilSection.getBoundingClientRect();
  floatBar.classList.toggle('dark', pr.top <= 56 && pr.bottom > 56);

  let activeId = trackedSections[0]?.id || '';
  for (const sec of trackedSections) {
    if (sec.getBoundingClientRect().top <= innerHeight * 0.35) activeId = sec.id;
  }
  floatLinks.forEach(link => {
    link.classList.toggle('active', link.hash === '#' + activeId);
  });
}

/* =========================================================
   CHORÉGRAPHIE SCROLL & PARALLAXE DAMPÉE DU HERO
   ========================================================= */
const scene = $('.scene');
const hands = $('.hands');
const targetEl = $('.target');
const projetsSec = $('#projets');
const toTop = $('.to-top');
const featureEl = $('.feature');
const portraitEl = $('.portrait');

const magnet = { tx: 0, ty: 0, x: 0, y: 0, tNear: 0, near: 0, raf: 0 };
let scrollTick = false;

function paintScroll() {
  scrollTick = false;
  const y = Math.max(0, scrollY);
  const vh = innerHeight;
  const maxScroll = Math.max(1, root.scrollHeight - vh);
  const h = hero.offsetHeight || vh;

  toTop.hidden = y < h * 0.82 || y > maxScroll - 120;
  toTop.style.setProperty('--remaining', String(1 - clamp(y / maxScroll)));

  updateFloatBar(y);

  const heroVisible = y < h * 1.15;
  hero.classList.toggle('away', !heroVisible);

  if (heroVisible || !motionOn) {
    const p = motionOn && !mobileQuery.matches ? clamp(y / h) : 0;
    hero.style.setProperty('--exit', p.toFixed(4));
    hero.style.setProperty('--lift', (-0.18 * p * h).toFixed(1) + 'px');
    scene.style.setProperty('--rise', (-0.1 * p * h).toFixed(1) + 'px');
    scene.style.setProperty('--zoom', (1 + 0.28 * p).toFixed(4));
    const spread = 0.65 - 0.82 * clamp(p * 4.5) - 0.55 * magnet.near + Math.max(p - 0.22, 0) * 14;
    scene.style.setProperty('--spread', spread.toFixed(3) + 'vw');
    targetEl.style.opacity = String(Math.max(0, 0.92 - p * 3.4));
    projetsSec.style.setProperty('--radius', motionOn && !mobileQuery.matches ? (4.8 * (1 - p)).toFixed(2) + 'vw' : '0px');
  }

  if (motionOn) {
    const qr = quoteEl.getBoundingClientRect();
    if (qr.top < vh && qr.bottom > 0) {
      const progress = clamp((vh * 0.9 - qr.top) / Math.max(1, Math.min(vh * 0.52, qr.height + vh * 0.18)));
      const total = quoteWords.length + 2;
      quoteWords.forEach((word, i) => {
        const level = 0.24 + 0.76 * clamp(progress * total - i);
        word.style.setProperty('--ink-level', level.toFixed(3));
      });
    }

    const fr = featureEl.getBoundingClientRect();
    if (fr.top < vh && fr.bottom > 0) {
      const k = (vh - fr.top) / (fr.height + vh) - 0.5;
      featureEl.style.setProperty('--drift', (k * 8).toFixed(2) + '%');
    }

    const pr = portraitEl.getBoundingClientRect();
    if (pr.top < vh && pr.bottom > 0) {
      const k = (vh - pr.top) / (pr.height + vh) - 0.5;
      portraitEl.style.setProperty('--p-drift', (k * 18).toFixed(1) + 'px');
    }
  }
}

function scheduleScroll() {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(paintScroll);
}

function stepMagnet() {
  magnet.raf = 0;
  magnet.x += (magnet.tx - magnet.x) * 0.12;
  magnet.y += (magnet.ty - magnet.y) * 0.12;
  magnet.near += (magnet.tNear - magnet.near) * 0.14;

  hands.style.translate = `${magnet.x.toFixed(2)}px ${magnet.y.toFixed(2)}px`;
  targetEl.style.translate = `${(magnet.x * 1.15).toFixed(2)}px ${(magnet.y * 1.15).toFixed(2)}px`;

  if (scrollY < hero.offsetHeight * 0.5) {
    const p = motionOn && !mobileQuery.matches ? clamp(scrollY / (hero.offsetHeight || 1)) : 0;
    const spread = 0.65 - 0.82 * clamp(p * 4.5) - 0.55 * magnet.near + Math.max(p - 0.22, 0) * 14;
    scene.style.setProperty('--spread', spread.toFixed(3) + 'vw');
  }

  const settled =
    Math.abs(magnet.tx - magnet.x) < 0.08 &&
    Math.abs(magnet.ty - magnet.y) < 0.08 &&
    Math.abs(magnet.tNear - magnet.near) < 0.005;

  if (!settled && motionOn) {
    magnet.raf = requestAnimationFrame(stepMagnet);
  }
}

hero.addEventListener('pointermove', e => {
  if (!motionOn || !finePointer.matches || e.pointerType === 'touch') return;
  const x = (e.clientX / innerWidth - 0.5) * 2;
  const y = (e.clientY / hero.clientHeight - 0.42) * 2;
  magnet.tx = x * 11;
  magnet.ty = y * 10;
  magnet.tNear = Math.pow(clamp(1 - Math.hypot(x, y) * 1.6), 2);
  if (!magnet.raf) magnet.raf = requestAnimationFrame(stepMagnet);
});

hero.addEventListener('pointerleave', () => {
  magnet.tx = 0;
  magnet.ty = 0;
  magnet.tNear = 0;
  if (!magnet.raf && motionOn) magnet.raf = requestAnimationFrame(stepMagnet);
});

/* =========================================================
   CURSEUR ÉDITORIAL MAGNÉTIQUE (DESKTOP UNIQUEMENT)
   ========================================================= */
const cursorEl = $('.pointer');
const cursorText = $('.pointer-text', cursorEl);
const cursorPos = { tx: -100, ty: -100, x: -100, y: -100, active: false, raf: 0 };

function hideCursor() {
  cursorPos.active = false;
  cursorEl.classList.remove('on', 'zoom-mode');
}

function tickCursor() {
  cursorPos.raf = 0;
  cursorPos.x += (cursorPos.tx - cursorPos.x) * 0.2;
  cursorPos.y += (cursorPos.ty - cursorPos.y) * 0.2;
  cursorEl.style.left = cursorPos.x.toFixed(1) + 'px';
  cursorEl.style.top = cursorPos.y.toFixed(1) + 'px';
  if (
    cursorPos.active ||
    Math.abs(cursorPos.tx - cursorPos.x) > 0.5 ||
    Math.abs(cursorPos.ty - cursorPos.y) > 0.5
  ) {
    cursorPos.raf = requestAnimationFrame(tickCursor);
  }
}

function bindCursorSurface(el, label, isZoom = false) {
  el.addEventListener('pointerenter', e => {
    if (!motionOn || !finePointer.matches || e.pointerType === 'touch' || caseDialog.open) return;
    cursorText.textContent = label;
    cursorEl.classList.toggle('zoom-mode', isZoom);
    cursorEl.classList.add('on');
    cursorPos.active = true;
    cursorPos.x = cursorPos.tx = e.clientX;
    cursorPos.y = cursorPos.ty = e.clientY;
    cursorEl.style.left = e.clientX + 'px';
    cursorEl.style.top = e.clientY + 'px';
  });
  el.addEventListener('pointermove', e => {
    if (!motionOn || !finePointer.matches || e.pointerType === 'touch' || caseDialog.open) return;
    cursorPos.tx = e.clientX;
    cursorPos.ty = e.clientY;
    if (!cursorPos.raf) cursorPos.raf = requestAnimationFrame(tickCursor);
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((0.5 - (e.clientX - r.left) / r.width) * 5).toFixed(2) + '%');
    el.style.setProperty('--my', ((0.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2) + '%');
  });
  el.addEventListener('pointerleave', () => {
    hideCursor();
    el.style.setProperty('--mx', '0%');
    el.style.setProperty('--my', '0%');
  });
}

all('.project').forEach(card => {
  const media = $('.cover, .work-img', card);
  if (media) bindCursorSurface(media, 'Voir', false);
});
bindCursorSurface($('.feature-photo'), 'Zoom', true);

window.addEventListener('blur', hideCursor);
window.addEventListener('scroll', hideCursor, { passive: true });

/* =========================================================
   RÉVÉLATIONS ÉDITORIALES AU DÉFILEMENT
   ========================================================= */
const WIPE = [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 -10% 0)' }];
const RISE = [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }];

function revealEl(el, delay = 0) {
  el.classList.remove('pending');
  if (el.matches('.project')) {
    anim(el.firstElementChild, WIPE, 680, delay);
    anim($('.meta-row, .meta', el), RISE, 500, delay + 90);
    anim($('.project-name', el), RISE, 560, delay + 130);
    anim($('.card-note', el), RISE, 520, delay + 170);
  } else if (el.matches('.feature')) {
    anim($('.feature-photo', el), WIPE, 820, delay);
    anim($('.feature-copy', el), RISE, 760, delay + 130);
  } else {
    anim(el, RISE, 700, delay);
  }
}

function playEntrance() {
  if (!motionOn || scrollY > 10) return;
  const wordFrames = [
    { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(42%)' },
    { clipPath: 'inset(-18% -6%)', transform: 'none' }
  ];
  [...nameLine.children].forEach((word, i) => anim(word, wordFrames, 860, 120 + i * 105));
  anim($('header'), [{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], 660, 100);
  anim($('.intro'), RISE, 720, 260);
  anim($('.hero-base'), RISE, 680, 400);
  anim($('.stone'), [{ translate: '-18vw 0' }, { translate: '0 0' }], 1200, 0);
  anim($('.steel'), [{ translate: '18vw 0' }, { translate: '0 0' }], 1200, 0);
  anim(targetEl, [{ scale: 1.55, opacity: 0 }, { scale: 1, opacity: 0.92 }], 780, 380);
}

/* =========================================================
   FILTRES FLIP — CATALOGUE DES 11 PROJETS
   ========================================================= */
const catalogue = $('#catalogue');
const filterBtns = all('.filters button');
const countEl = $('#count');
const catalogCards = all('.project', catalogue);

function applyFilter(topic, animateFlip = true) {
  if (!filterBtns.some(b => b.dataset.filter === topic)) topic = 'tous';
  filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === topic)));

  const beforeRects = new Map();
  if (animateFlip && motionOn) {
    catalogCards.forEach(c => {
      if (!c.hidden) beforeRects.set(c, c.getBoundingClientRect());
      c.getAnimations({ subtree: true }).forEach(a => a.cancel());
    });
  }

  let visibleCount = 0;
  catalogCards.forEach(card => {
    const show = topic === 'tous' || card.dataset.topics.split(' ').includes(topic);
    card.hidden = !show;
    if (show) visibleCount++;
  });

  catalogue.classList.toggle('filtered', topic !== 'tous');
  catalogue.dataset.visible = String(visibleCount);
  countEl.textContent =
    topic === 'tous'
      ? '01 — ' + String(visibleCount).padStart(2, '0')
      : String(visibleCount).padStart(2, '0') + (visibleCount > 1 ? ' projets' : ' projet');

  if (animateFlip && motionOn) {
    anim(countEl, RISE, 340);
    const visible = catalogCards.filter(c => !c.hidden);
    const afterRects = visible.map(c => c.getBoundingClientRect());
    visible.forEach((card, i) => {
      const prev = beforeRects.get(card);
      const now = afterRects[i];
      if (now.top > innerHeight + 60) return;
      card.classList.remove('pending');
      if (!prev || prev.top > innerHeight) {
        revealEl(card, Math.min(i, 4) * 50);
      } else {
        const dx = prev.left - now.left;
        const dy = prev.top - now.top;
        const sx = prev.width / Math.max(1, now.width);
        anim(
          card,
          [
            { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx})` },
            { transformOrigin: 'top left', transform: 'none' }
          ],
          520
        );
      }
    });
  }
  scheduleScroll();
}

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed') === 'true') return;
    applyFilter(btn.dataset.filter, true);
  });
});

/* =========================================================
   ACCORDÉONS ANIMÉS (#parcours)
   ========================================================= */
all('#parcours details').forEach(item => {
  const sum = $('summary', item);
  let tween = null;
  let expanding = false;

  sum.addEventListener('click', e => {
    if (!motionOn) return;
    e.preventDefault();
    const startH = item.offsetHeight;
    expanding = tween ? !expanding : !item.open;
    tween?.cancel();
    item.open = true;
    const endH = expanding ? item.offsetHeight : sum.offsetHeight + 1;
    tween = anim(item, [{ height: startH + 'px' }, { height: endH + 'px' }], 360);
    if (!tween) {
      item.open = expanding;
      return;
    }
    tween.onfinish = () => {
      item.open = expanding;
      tween = null;
      scheduleScroll();
    };
    tween.oncancel = ev => {
      if (ev.target === tween) tween = null;
    };
  });
});

/* =========================================================
   SIMULATEUR BRANCH & BOUND + ÉTAPES FOUR IOT
   ========================================================= */
function bindOptimizer(scope) {
  const mix = $('.mix', scope);
  if (!mix) return;
  const hIn = $('#hours', mix);
  const mIn = $('#material', mix);
  const hOut = $('output[for="hours"]', mix);
  const mOut = $('output[for="material"]', mix);
  const resEl = $('.result', mix);
  const useEl = $('.usage', mix);
  const fillH = $('.fill-h', mix);
  const fillM = $('.fill-m', mix);

  function compute() {
    const h = hIn.valueAsNumber;
    const kg = mIn.valueAsNumber;
    hOut.textContent = h + ' h';
    mOut.textContent = kg + ' kg';

    let best = { a: 0, b: 0, gain: 0 };
    let ties = 0;
    for (let a = 0; 6 * a <= h && a <= kg; a++) {
      const b = Math.floor(Math.min((h - 6 * a) / 4, (kg - a) / 2));
      const gain = 500 * a + 600 * b;
      if (gain > best.gain) {
        best = { a, b, gain };
        ties = 0;
      } else if (gain === best.gain && gain > 0) {
        ties++;
      }
    }

    const usedH = 6 * best.a + 4 * best.b;
    const usedM = best.a + 2 * best.b;
    resEl.textContent = `${best.a} × A  +  ${best.b} × B  →  ${best.gain.toLocaleString('fr-FR')} DH`;
    useEl.textContent =
      (best.gain === 0
        ? 'Capacité insuffisante pour produire une pièce. '
        : ties > 0
          ? 'Plusieurs combinaisons optimales. '
          : '') +
      `Utilisé : ${usedH} h et ${usedM} kg · Reste : ${h - usedH} h et ${kg - usedM} kg.`;

    fillH.style.width = ((usedH / h) * 100).toFixed(1) + '%';
    fillM.style.width = ((usedM / kg) * 100).toFixed(1) + '%';
  }

  mix.addEventListener('input', compute);
  $('.reset-plan', mix).addEventListener('click', () => {
    hIn.value = 24;
    mIn.value = 6;
    compute();
  });
  compute();
}

const FOUR_NOTES = [
  'En bas à droite, la commande de démarrage transmet une requête MQTT — le clic seul ne confirme jamais l’état du four.',
  'À droite, le retour « ON » et l’horodatage de la dernière mesure confirment que la consigne a bien été exécutée.',
  'À gauche, la scène 3D et le bandeau d’état se mettent à jour uniquement à réception de l’état confirmé.'
];

function bindFourStages(scope) {
  const tabs = all('.stages button', scope);
  const note = $('.stage-note', scope);
  if (!tabs.length || !note) return;
  tabs.forEach((btn, i) => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.setAttribute('aria-selected', String(t === btn)));
      note.textContent = FOUR_NOTES[i];
      anim(note, [{ opacity: 0.45 }, { opacity: 1 }], 180);
    });
  });
}

/* =========================================================
   FICHES PROJETS & ROUTAGE SILENCIEUX (#projet/..., #atelier/...)
   ========================================================= */
const caseDialog = $('#case');
const viewerDialog = $('#viewer');
const caseArt = $('.case-art');
const caseBody = $('.case-body');
const allCards = all('.project');
const slugToCard = new Map(allCards.map(c => ['#' + c.dataset.slug, c]));
const baseTitle = document.title;

let currentCard = null;
let lastTrigger = null;

function groupOf(card) {
  return all('.project', card.parentElement).filter(c => !c.hidden);
}

function renderCase(card, dir = 1, mode = 'open') {
  if (card.hidden) applyFilter('tous', false);
  const isFirst = !caseDialog.open;
  hideCursor();

  currentCard = card;
  const group = groupOf(card);
  const idx = group.indexOf(card);
  const nextCard = group[(idx + 1) % group.length];
  const isWork = !!card.closest('#atelier');

  const title = $('.project-name span', card).textContent.trim();
  const meta = $('.meta', card).textContent.trim();
  const tpl = document.getElementById(card.dataset.id);

  document.title = `${title} — Abdessamad Ridani`;
  $('#category').textContent = meta;
  $('#project-title').textContent = title;
  $('#position').textContent = `${idx + 1} / ${group.length}`;
  $('.stepper').hidden = $('.next').hidden = group.length < 2;
  $('.next span').textContent = 'Suivant · ' + $('.project-name span', nextCard).textContent.trim();

  caseDialog.classList.toggle('work', isWork);
  caseArt.replaceChildren();
  if (!isWork) {
    const coverImg = $('.cover img', card);
    if (coverImg) caseArt.append(coverImg.cloneNode(true));
  }

  const desc = $('#description');
  desc.replaceChildren(tpl.content.cloneNode(true));
  bindOptimizer(desc);
  bindFourStages(desc);

  if (isFirst) {
    caseDialog.showModal();
    updateFloatBar(scrollY);
  }
  caseDialog.scrollTop = 0;
  $('.close', caseDialog).focus({ preventScroll: true });

  if (mode === 'open' && isFirst) {
    anim(caseDialog, [{ opacity: 0, transform: 'translateY(22px) scale(0.97)' }, { opacity: 1, transform: 'none' }], 380);
    if (!isWork && caseArt.firstChild) {
      anim(caseArt.firstChild, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 720);
    }
    anim(caseBody, RISE, 460, 80);
  } else if (mode === 'step') {
    anim(caseBody, [{ opacity: 0, transform: `translateX(${dir * 32}px)` }, { opacity: 1, transform: 'none' }], 340);
    if (!isWork) {
      anim(caseArt, [{ opacity: 0.4 }, { opacity: 1 }], 320);
    }
  }
}

function openCard(card, triggerEl = null, pushHistory = true) {
  if (caseDialog.classList.contains('closing')) return;
  lastTrigger = triggerEl || $('.case-trigger', card);
  const hash = '#' + card.dataset.slug;
  if (pushHistory && location.hash !== hash) {
    try {
      history.pushState({ card: hash }, '', hash);
    } catch {
      location.hash = hash;
    }
  }
  renderCase(card, 1, 'open');
}

function stepCard(dir) {
  if (!currentCard || viewerDialog.open) return;
  const group = groupOf(currentCard);
  if (group.length < 2) return;
  const next = group[(group.indexOf(currentCard) + dir + group.length) % group.length];
  const hash = '#' + next.dataset.slug;
  try {
    history.replaceState({ card: hash }, '', hash);
  } catch {}
  renderCase(next, dir, 'step');
}

async function closeCase(fromHistory = false) {
  if (viewerDialog.open) {
    closeViewer();
    return;
  }
  if (!caseDialog.open || caseDialog.classList.contains('closing')) return;
  caseDialog.classList.add('closing');
  const t = anim(
    caseDialog,
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(0.97)' }],
    220,
    0,
    'cubic-bezier(0.5, 0, 0.7, 0.45)'
  );
  if (t) await t.finished.catch(() => {});
  caseDialog.close();
  caseDialog.classList.remove('closing');
  document.title = baseTitle;

  const returnSection = currentCard?.closest('#atelier') ? '#atelier' : '#projets';
  currentCard = null;
  updateFloatBar(scrollY);

  if (!fromHistory && slugToCard.has(location.hash)) {
    try {
      history.replaceState(null, '', returnSection);
    } catch {}
  }
  if (lastTrigger && lastTrigger.getClientRects().length) {
    lastTrigger.focus({ preventScroll: true });
  }
}

/* Déclencheurs de cartes et liens internes du parcours */
document.addEventListener('click', e => {
  const trigger = e.target.closest('a.case-trigger, a.inline-case');
  if (!trigger || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const card = slugToCard.get(trigger.hash);
  if (!card) return;
  e.preventDefault();
  openCard(card, trigger, true);
});

$('.next', caseDialog).addEventListener('click', () => stepCard(1));
$('.next-case', caseDialog).addEventListener('click', () => stepCard(1));
$('.prev-case', caseDialog).addEventListener('click', () => stepCard(-1));
$('.close', caseDialog).addEventListener('click', () => closeCase(false));

caseDialog.addEventListener('cancel', e => {
  e.preventDefault();
  closeCase(false);
});
caseDialog.addEventListener('click', e => {
  if (e.target === caseDialog) closeCase(false);
});
caseDialog.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') stepCard(1);
  if (e.key === 'ArrowLeft') stepCard(-1);
});

/* Balayage horizontal tactile dans la fiche */
let touchOrigin = null;
caseDialog.addEventListener(
  'touchstart',
  e => {
    touchOrigin = e.touches.length === 1 && !e.target.closest('input, button, a') ? e.touches[0] : null;
  },
  { passive: true }
);
caseDialog.addEventListener(
  'touchend',
  e => {
    if (!touchOrigin || e.touches.length || (window.visualViewport && window.visualViewport.scale > 1)) return;
    const dx = e.changedTouches[0].clientX - touchOrigin.clientX;
    const dy = e.changedTouches[0].clientY - touchOrigin.clientY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 2) {
      stepCard(dx < 0 ? 1 : -1);
    }
    touchOrigin = null;
  },
  { passive: true }
);

/* Synchronisation hash / bouton retour navigateur */
function syncHash() {
  const card = slugToCard.get(location.hash);
  if (card) {
    if (card !== currentCard) {
      card.scrollIntoView({ block: 'center', behavior: 'instant' });
      renderCase(card, 1, 'open');
    }
  } else if (caseDialog.open) {
    closeCase(true);
  }
}
window.addEventListener('popstate', syncHash);
window.addEventListener('hashchange', syncHash);

/* =========================================================
   VISIONNEUSE PLEIN ÉCRAN (#viewer)
   ========================================================= */
const viewerPane = $('.viewer-pane', viewerDialog);
const viewerImg = $('img', viewerPane);
const viewerOrig = $('.viewer-orig', viewerDialog);
const zoomBtns = all('.zoom-bar button', viewerDialog);
let zoomLevel = 1;

function setZoom(level, rx = 0.5, ry = 0.5) {
  zoomLevel = clamp(level, 1, 4);
  viewerPane.classList.remove('zoom');
  viewerImg.style.width = '';
  if (zoomLevel > 1) {
    const baseW = viewerImg.clientWidth || viewerImg.naturalWidth;
    viewerImg.style.width = Math.round(baseW * zoomLevel) + 'px';
    viewerPane.classList.add('zoom');
  }
  viewerPane.scrollLeft = viewerImg.offsetWidth * rx - viewerPane.clientWidth / 2;
  viewerPane.scrollTop = viewerImg.offsetHeight * ry - viewerPane.clientHeight / 2;
  zoomBtns[0].disabled = zoomLevel <= 1;
  zoomBtns[2].disabled = zoomLevel >= 4;
  zoomBtns[1].textContent = Math.round(zoomLevel * 100) + ' %';
}

zoomBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const d = Number(btn.dataset.zoom);
    setZoom(d === 0 ? 1 : zoomLevel + d);
  });
});

viewerImg.addEventListener('click', e => {
  const r = viewerImg.getBoundingClientRect();
  setZoom(zoomLevel > 1 ? 1 : 2.5, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});

async function closeViewer() {
  if (!viewerDialog.open || viewerDialog.classList.contains('closing')) return;
  viewerDialog.classList.add('closing');
  const t = anim(viewerDialog, [{ opacity: 1 }, { opacity: 0 }], 180);
  if (t) await t.finished.catch(() => {});
  viewerDialog.close();
  viewerDialog.classList.remove('closing');
  updateFloatBar(scrollY);
}

$('.dismiss', viewerDialog).addEventListener('click', closeViewer);
viewerDialog.addEventListener('cancel', e => {
  e.preventDefault();
  closeViewer();
});
viewerDialog.addEventListener('click', e => {
  if (e.target === viewerDialog || e.target === viewerPane) closeViewer();
});

document.addEventListener('click', e => {
  const link = e.target.closest('#description figure a, .feature-photo, .feature-copy .pill');
  if (!link || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const img = $('img', link) || $('.feature-photo img');
  viewerImg.src = link.href;
  viewerImg.alt = img ? img.alt : '';
  viewerOrig.href = link.href;
  viewerDialog.showModal();
  updateFloatBar(scrollY);
  setZoom(1);
  anim(viewerImg, [{ opacity: 0.4, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], 280);
});

/* =========================================================
   INITIALISATION
   ========================================================= */
syncMotion();
if (motionOn && scrollY < 10 && !slugToCard.has(location.hash)) {
  root.classList.add('entering');
}

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    entries => {
      let n = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (entry.target.classList.contains('pending')) {
          revealEl(entry.target, Math.min(n++, 3) * 60);
        }
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.08 }
  );

  all('.reveal').forEach(el => {
    if (motionOn) el.classList.add('pending');
    io.observe(el);
  });
}

document.fonts.ready.then(() => {
  fitName();
  root.classList.remove('entering');
  paintScroll();
  if (slugToCard.has(location.hash)) {
    syncHash();
  } else {
    playEntrance();
  }
});

window.addEventListener('resize', () => {
  fitName();
  scheduleScroll();
});
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('pageshow', scheduleScroll);
systemReduced.addEventListener('change', () => {
  syncMotion();
  scheduleScroll();
});
