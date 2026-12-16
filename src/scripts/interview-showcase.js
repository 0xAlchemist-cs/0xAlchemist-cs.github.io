(() => {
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
  const l = document.querySelector('.lang');
  const update = () => {
    if (l.dataset.page) l.href = l.dataset.page + location.hash;
  };
  window.addEventListener('hashchange', update);
  update();
})();
