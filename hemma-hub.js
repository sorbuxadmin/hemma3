'use strict';

const hubViews = [
  ['today', 'Idag', '<path d="M3 10 12 3l9 7v10H3z"/><path d="M9 20v-6h6v6"/>'],
  ['tasks', 'Uppgifter', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>'],
  ['family', 'Familj', '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-3-4"/>'],
  ['modules', 'Moduler', '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],
  ['more', 'Mer', '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'],
];
let hubView = 'today';

function initHub() {
  const nav = $('hubNav');
  trackHemmaKeyboard();
  for (const [view, title, icon] of hubViews) {
    const button = make('button', '', title);
    button.type = 'button';
    button.dataset.hubView = view;
    button.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg>');
    if (view === 'family') {
      const badge = make('span', 'hub-nav-badge');
      badge.id = 'hubFamilyBadge';
      badge.hidden = true;
      badge.setAttribute('aria-hidden', 'true');
      button.append(badge);
    }
    button.onclick = () => {
      showHub(view, true);
      if (view === 'family' && !demoMode && !authenticatedChild) void refreshFamilyInbox();
    };
    nav.append(button);
  }
  for (const button of document.querySelectorAll('[data-hub-jump]')) {
    button.onclick = () => {
      const action = button.dataset.hubJump;
      if (action === 'agenda') {
        document.querySelector('[data-view="agenda"]').click();
        showHub('tasks', true);
        const overdue = document.querySelector('[data-key="agenda-late"]');
        if (overdue) {
          overdue.open = true;
          overdue.querySelector('summary').focus();
          overdue.scrollIntoView({block:'start'});
        }
      } else if (action === 'mine') {
        document.querySelector('[data-view="mine"]').click();
        showHub('tasks', true);
      } else if (action === 'tasks') {
        showHub('tasks', true);
      } else if (action === 'admin') {
        openAdmin();
      } else {
        $(({ profile: 'username', principles: 'principlesTrigger', version: 'version' })[action]).click();
      }
    };
  }
  $('hubDemoAdult').onclick = () => {
    demoState.active = 'a';
    persistDemo();
    demoStart();
  };
}

function trackHemmaKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  function fit() {
    const input = document.activeElement?.matches('textarea, input:not([type]), input[type="text"], input[type="email"], input[type="password"], input[type="search"], input[type="number"]');
    const height = Math.round(viewport.height);
    const keyboard = matchMedia('(pointer: coarse)').matches && input
      && Math.abs(viewport.scale - 1) < 0.02 && root.clientHeight - height > 120;
    if (keyboard) root.style.setProperty('--hemma-keyboard-height', height + 'px');
    else root.style.removeProperty('--hemma-keyboard-height');
  }
  viewport.addEventListener('resize', fit);
  document.addEventListener('focusin', fit);
  document.addEventListener('focusout', () => requestAnimationFrame(fit));
}

function showHub(view, focus = false) {
  hubView = view;
  const isChild = authenticatedChild;
  for (const panel of document.querySelectorAll('[data-hub-panel]')) panel.hidden = panel.dataset.hubPanel !== view;
  $('hubTodayIntro').hidden = view !== 'today';
  $('hubTasksIntro').hidden = view !== 'tasks';
  $('hubQuick').hidden = !['today', 'tasks'].includes(view);
  $('childTasks').hidden = !['today', 'tasks'].includes(view);
  $('childFamily').hidden = view !== 'family';
  $('childModules').hidden = view !== 'modules';
  $('childMore').hidden = view !== 'more';
  for (const button of $('hubNav').querySelectorAll('button')) {
    if (button.dataset.hubView === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (focus) {
    const panel = isChild ? $('childView') : $('app');
    const heading = [...panel.querySelectorAll('h2, #childName')].find(node => !node.closest('[hidden]'));
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    document.querySelector("body > main").scrollTop = 0;
  }
}

function resetHub() {
  if (typeof resetFamilyInbox === 'function') resetFamilyInbox();
  $('hubNav').hidden = true;
  hubView = 'today';
  for (const id of ['hubPriority','hubAgenda','hubMine','hubFamily','childEduLinks']) $(id).replaceChildren();
  $('hubAgendaJump').hidden = true;
  $('hubQuickStatus').textContent = '';
}

function hubEduLink(link) {
  if (!demoMode) return;
  const url = new URL(link.href);
  let token = demoToken;
  if (document.documentElement.dataset.hemmaLab === 'true') {
    // Each synthetic persona gets its own EDU storage namespace.
    const suffix = ({a: 'a', b: 'b', c: 'c'})[demoState.active];
    token = demoToken.slice(0, -1) + suffix;
    sessionStorage.setItem('hemma-lab-return:' + token, demoToken);
  }
  url.searchParams.set('demo', token);
  if (url.pathname.endsWith('/edu-input.html')) url.searchParams.set('preview', '1');
  link.href = url.href;
}

function renderHub() {
  $('hubDate').textContent = new Intl.DateTimeFormat('sv-SE', {
    weekday:'long', day:'numeric', month:'long', timeZone:'Europe/Stockholm',
  }).format(new Date());
  $('hubNav').hidden = false;
  showHub(hubView);
  const ownOrUnassigned = tasks.filter(task => task.status !== 'done'
    && (taskHasOwner(task,user.id) || (task.visibility === 'shared' && !task.owner_id)));
  const sortDue = (a,b) => (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
  const priorities = ownOrUnassigned.filter(task => task.priority === 'high').sort(sortDue);
  const agenda = ownOrUnassigned.filter(task => task.priority !== 'high' && task.due_date).sort(sortDue);
  const scheduled = tasks.filter(task => task.status !== 'done' && task.visibility === 'shared' && task.due_date);
  const overdue = scheduled.filter(task => daysUntil(task.due_date) < 0).length;
  const jump = $('hubAgendaJump');
  jump.hidden = !scheduled.length;
  jump.textContent = overdue ? 'Förfallna · ' + overdue : 'Agenda · ' + scheduled.length;
  fill($('hubPriority'), priorities.slice(0,3));
  fill($('hubAgenda'), agenda.slice(0,4));
  fill($('hubMine'), ownOrUnassigned.filter(task => taskHasOwner(task,user.id) && task.priority !== 'high' && !task.due_date).slice(0,4));
  const shared = tasks.filter(task => task.visibility === 'shared' && task.status !== 'done');
  const household = people.map(person => [person.display_name, person.color, shared.filter(task => taskHasOwner(task,person.id))]);
  const inboxEnabled = typeof familyInboxEnabled === 'function' && familyInboxEnabled();
  household.push([inboxEnabled ? 'Gemensamt' : 'Otilldelat', '#E9E9E9', shared.filter(task => !task.owner_id)]);
  $('hubFamily').replaceChildren(...household.map(([label, color, list]) => {
    const card = make('section', 'hub-card hub-person');
    const heading = make('h3', '', label);
    heading.style.setProperty('--persona', validColor(color));
    card.append(heading, make('p', 'meta', list.length + ' gemensamma uppgifter kvar'));
    if (list.length) {
      const titles = make('ul');
      for (const task of list.slice(0, 4)) titles.append(make('li', '', task.title));
      card.append(titles);
    }
    return card;
  }));
  for (const link of document.querySelectorAll('.hub-module a')) hubEduLink(link);
  if (typeof renderFamilyInbox === 'function') renderFamilyInbox();
}

function renderChildHub() {
  $('hubNav').hidden = false;
  $('hubDemoAdult').hidden = !demoMode;
  $('childEduLinks').replaceChildren();
  for (const [page, label] of [['edu','Öppna Min EDU'], ['geometri','Geometri'], ['algebra','Algebra'], ['edu-guide','Så fungerar EDU'], ['edu-input','Studieavsnitt']]) {
    const link = make('a', page === 'edu' ? 'hub-primary' : '', label);
    link.href = './' + page + '.html';
    link.rel = 'noreferrer';
    hubEduLink(link);
    $('childEduLinks').append(link);
  }
  showHub(hubView);
}

function demoChildRpc(name, body) {
  if (!demoCheck()) throw Error('Demolänken har gått ut.');
  const person = demoState.people.find(profile => profile.id === demoState.active && profile.role === 'child');
  if (!person) throw Error('Åtkomst saknas');
  const today = todayISO();
  const weekday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1;
  const assigned = demoState.tasks.filter(task => {
    if (task.inbox_source_id || task.visibility !== 'shared' || !taskHasOwner(task,person.id)) return false;
    if (!task.recurrence_type || task.recurrence_type === 'none') return true;
    return task.status !== 'done' && task.recurrence_start <= today
      && (task.recurrence_type === 'daily' || task.recurrence_days?.includes(weekday));
  });
  const recurring = task => task.recurrence_type && task.recurrence_type !== 'none';
  if (name === 'child_get_tasks') return {
    ...person, tasks: assigned.map(task => ({
      ...task,
      done: recurring(task) ? task.demoCompleted === today : task.status === 'done',
      upcoming: Boolean(task.due_date && task.due_date > today),
    })),
  };
  const task = assigned.find(candidate => candidate.id === body.p_task_id);
  if (name !== 'child_set_done' || !task) throw Error('Åtkomst saknas');
  if (recurring(task)) {
    task.demoCompleted = body.p_done ? today : null;
    persistDemo();
  } else {
    demoUpdate(task.id, {status:body.p_done?'done':'todo'});
  }
  return true;
}
