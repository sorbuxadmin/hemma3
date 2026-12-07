export function swipe(element, onStep) {
  let start;
  let suppressClick = false;
  element.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    suppressClick = false;
  });
  element.addEventListener('pointercancel', () => { start = null; });
  element.addEventListener('pointerup', event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClick = true;
    onStep(dx < 0 ? 1 : -1);
  });
  element.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

export function arrows(element, onStep) {
  element.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    onStep(event.key === 'ArrowRight' ? 1 : -1);
  });
}

export function pager(container, { count, label, render, railLabels, initial = 0, onSelect }) {
  const button = (text, action) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = text;
    node.onclick = action;
    return node;
  };
  const page = document.createElement('div');
  page.className = 'pager-page swipe-zone';
  const position = document.createElement('p');
  position.className = 'pager-position';
  position.setAttribute('role', 'status');
  const controls = document.createElement('div');
  controls.className = 'pager-controls';
  const previous = button('← Förra', () => move(-1, previous));
  previous.setAttribute('aria-label', 'Föregående ' + label.toLocaleLowerCase('sv'));
  const next = button('Nästa →', () => move(1, next));
  const choices = document.createElement('div');
  choices.className = railLabels ? 'timeline-rail swipe-zone' : 'card-dots';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', label);
  const items = Array.from({ length: count }, (_, index) => {
    const choice = button(railLabels?.[index] ?? '', () => select(index));
    if (!railLabels) choice.setAttribute('aria-label', label + ' ' + (index + 1));
    choices.append(choice);
    return choice;
  });
  let current = 0;
  function select(index, focus = false) {
    if (index < 0 || index >= count) return;
    current = index;
    onSelect?.(index);
    position.textContent = label + ' ' + (index + 1) + ' av ' + count;
    items.forEach((item, i) => item.setAttribute('aria-current', String(i === index)));
    previous.disabled = index === 0;
    next.disabled = index === count - 1;
    page.replaceChildren(render(index));
    if (railLabels) {
      const rail = choices.getBoundingClientRect();
      const item = items[index].getBoundingClientRect();
      if (item.left < rail.left) choices.scrollLeft += item.left - rail.left;
      if (item.right > rail.right) choices.scrollLeft += item.right - rail.right;
    }
    if (focus) items[index].focus();
  }
  function move(delta, from) {
    select(current + delta);
    if (from?.disabled) items[current].focus();
  }
  controls.append(previous, position, next);
  if (railLabels) container.replaceChildren(choices, page, controls);
  else container.replaceChildren(page, controls, choices);
  swipe(page, delta => move(delta));
  if (railLabels) swipe(choices, delta => move(delta));
  arrows(choices, delta => select(current + delta, true));
  select(Number.isInteger(initial) && initial >= 0 && initial < count ? initial : 0);
}
