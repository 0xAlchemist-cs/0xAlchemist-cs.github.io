import { globe } from '../lib/portfolio-globe';

const swap = (group, panels) => {
  const buttons = [...document.querySelectorAll(group + ' button')],
    items = [...document.querySelectorAll(panels)];
  buttons.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      buttons.forEach((b, j) =>
        b.setAttribute('aria-pressed', String(j === i)),
      );
      items.forEach((node, j) => (node.hidden = j !== i));
    }),
  );
};
swap('.toggle', '.message');
swap('.mail-tabs', '.evidence');
const link = document.querySelector('.lang');
const update = () => {
  if (link?.dataset.page) link.href = link.dataset.page + location.hash;
};
window.addEventListener('hashchange', update);
update();

const canvas = document.querySelector('#atlas-canvas');
const motion = document.querySelector('#atlas-motion');
const dialog = document.querySelector('#atlas-state');
if (
  canvas instanceof HTMLCanvasElement &&
  motion instanceof HTMLButtonElement
) {
  globe(canvas, motion, dialog instanceof HTMLDialogElement ? dialog : null, {
    color: [144, 207, 226],
    autoplay: false,
    onReady() {
      canvas.closest('.atlas')?.classList.add('is-live');
      motion.hidden = false;
    },
  }).catch(() => {
    motion.hidden = true;
    canvas.hidden = true;
  });
}
