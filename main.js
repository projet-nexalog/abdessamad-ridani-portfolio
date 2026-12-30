const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const nav = $('#nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) toggleMenu(false);
});

const clock = $('#clock');
const casablanca = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit', second: '2-digit'
});
function updateClock() {
  clock.textContent = casablanca.format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

const nameLine = $('#name');
const mobile = matchMedia('(max-width: 700px)');
function fitName() {
  nameLine.style.fontSize = '';
  const range = document.createRange();
  range.selectNodeContents(mobile.matches ? nameLine.firstElementChild : nameLine);
  const width = range.getBoundingClientRect().width;
  const baseSize = parseFloat(getComputedStyle(nameLine).fontSize);
  const maxHeight = $('.hero').clientHeight * (mobile.matches ? .145 : .26);
  if (width) nameLine.style.fontSize = Math.min(maxHeight, baseSize * (nameLine.clientWidth - 5) / width) + 'px';
}
document.fonts.ready.then(fitName);
window.addEventListener('resize', fitName);

const scene = $('.scene');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let pending = false;
function moveHands() {
  pending = false;
  const progress = motion.matches ? 0 : Math.min(1, Math.max(0, scrollY / scene.clientHeight));
  scene.style.setProperty('--spread', (.7 + progress * 9) + 'vw');
  scene.style.setProperty('--rise', (-progress * 7) + 'vh');
  scene.style.setProperty('--zoom', 1 + progress * .12);
  $('.target').style.opacity = Math.max(0, .92 - progress * 4);
}
function scheduleMotion() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(moveHands);
}
window.addEventListener('scroll', scheduleMotion, {passive:true});
motion.addEventListener('change', scheduleMotion);
moveHands();

if (!motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('pending');
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.reveal').forEach(el => {
    el.classList.add('pending');
    observer.observe(el);
  });
}

const dialog = $('dialog');
const projects = [...document.querySelectorAll('.project')];
let current = 0;
function openProject(index) {
  current = index;
  const project = projects[index];
  const template = document.getElementById(project.dataset.id);
  $('#category').textContent = project.querySelector('.meta').textContent;
  $('#project-title').textContent = project.querySelector('.project-name').textContent;
  $('#description').replaceChildren(template.content.cloneNode(true));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('.close').focus({preventScroll:true});
}
projects.forEach((project, index) => project.addEventListener('click', () => openProject(index)));
$('.next').addEventListener('click', () => openProject((current + 1) % projects.length));
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
