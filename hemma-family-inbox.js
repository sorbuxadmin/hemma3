'use strict';

let inboxRows = [], inboxEnabledForHousehold = false, inboxLoadedAt = 0, inboxLoading = null;
let inboxObserver;
const inboxSeenPending = new Set();

async function markVisibleFamilyInboxPosts(observations) {
  if (hubView !== 'family' || document.hidden || !familyInboxEnabled() || demoMode) return;
  const sessionEpoch = epoch;
  const items = observations.filter(({intersectionRatio,target}) => intersectionRatio >= 1 && target.isConnected)
    .map(({target}) => ({id:target.dataset.item, revision:Number(target.dataset.revision)}))
    .filter(({id,revision}) => !inboxSeenPending.has(sessionEpoch + ':' + id + ':' + revision));
  if (!items.length) return;
  const keys = items.map(({id,revision}) => sessionEpoch + ':' + id + ':' + revision);
  keys.forEach(key => inboxSeenPending.add(key));
  try {
    unwrap(await db.rpc('family_inbox_mark_seen',{p_household:household,p_items:items}));
    if (epoch !== sessionEpoch) return;
    for (const {id,revision} of items) {
      const row = inboxRows.find(entry => entry.id === id && entry.revision === revision);
      if (!row) continue;
      row.is_new = false;
      const marker = $('familyInbox-' + id)?.parentElement.querySelector('.hub-inbox-unread');
      if (marker?.dataset.revision === String(revision)) {
        inboxObserver?.unobserve(marker);
        marker.remove();
      }
    }
    updateFamilyInboxBadge(inboxRows.filter(row => row.is_new).length);
  } catch {
    // The unread markers stay visible so a later visit can retry.
  } finally {
    keys.forEach(key => inboxSeenPending.delete(key));
  }
}

function familyInboxAvailable() {
  if (!user || !household || authenticatedChild) return false;
  return !demoMode || (document.documentElement.dataset.hemmaLab === 'true'
    && typeof labInboxEntries === 'function' && demoState.active === user.id
    && demoState.people.some(person => person.id === user.id && ['admin','adult'].includes(person.role)));
}

function familyInboxTaskEntry(task) {
  if (!familyInboxAvailable()) return null;
  return demoMode ? labInboxEntries().find(entry => entry.id === task.inbox_source_id)
    : inboxRows.find(entry => entry.task_id === task.id);
}

function familyInboxEnabled() {
  return familyInboxAvailable() && (demoMode || inboxEnabledForHousehold);
}

async function refreshFamilyInbox(force = false) {
  if (!familyInboxAvailable() || demoMode || (!force && Date.now() - inboxLoadedAt < 30000)) return;
  const sessionEpoch = epoch;
  if (inboxLoading) {
    if (!force) return inboxLoading;
    await inboxLoading;
    if (epoch !== sessionEpoch || !familyInboxAvailable() || demoMode) return;
  }
  inboxLoadedAt = Date.now();
  const pending = db.rpc('family_inbox_list',{p_household:household}).then(result => {
    if (epoch !== sessionEpoch) return;
    if (result.error) {
      if (result.error.code !== 'PGRST202' && $('familyInbox')) msg('Kunde inte hämta Familjeinkorgen.');
      return;
    }
    const rows = Array.isArray(result.data) ? result.data : [];
    const enabled = Array.isArray(result.data);
    if (enabled === inboxEnabledForHousehold && JSON.stringify(rows) === JSON.stringify(inboxRows)) return;
    const priorRevisions = new Map(inboxRows.map(row => [row.id, row.revision]));
    const arrived = inboxEnabledForHousehold
      ? rows.filter(row => row.is_new && row.revision !== priorRevisions.get(row.id)).length : 0;
    inboxRows = rows;
    inboxEnabledForHousehold = enabled;
    render();
    if (arrived && hubView !== 'family') showFamilyInboxNotice(arrived);
  }).catch(() => {
    if (epoch === sessionEpoch && $('familyInbox')) msg('Kunde inte hämta Familjeinkorgen.');
  }).finally(() => {
    if (inboxLoading === pending) inboxLoading = null;
  });
  inboxLoading = pending;
  return pending;
}

setInterval(() => {
  if (!document.hidden) void refreshFamilyInbox();
}, 60000);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void refreshFamilyInbox(true);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) void refreshFamilyInbox(true);
});

function resetFamilyInbox() {
  inboxObserver?.disconnect();
  inboxObserver = null;
  inboxRows = [];
  inboxEnabledForHousehold = false;
  inboxLoadedAt = 0;
  inboxLoading = null;
  $('hemmaDocumentImport')?.close();
  renderFamilyInboxHeader(false);
  for (const id of ['familyInbox','familyInboxTaskDialog','familyInboxNotice']) $(id)?.remove();
  updateFamilyInboxBadge(0);
}

function showFamilyInboxEntry(id) {
  if (!familyInboxAvailable()) return;
  showHub('family', true);
  const heading = $(id ? 'familyInbox-' + id : 'familyInboxHeading');
  heading?.focus();
  heading?.scrollIntoView({block:'start'});
}

function familyInboxTaskSource(task, container) {
  const entry = familyInboxTaskEntry(task);
  if (!entry) return;
  const link = make('button', 'secondary', 'Visa underlag');
  link.type = 'button';
  link.onclick = () => showFamilyInboxEntry(entry.id);
  container.append(link);
}

function showImportedTaskList() {
  showHub('tasks',true);
  document.querySelector('[data-view="all"]').click();
}

function openImportedTaskDraft(dialog, title, note, date, error) {
  if (['taskTitle','taskNote','dueDate','category','owner'].some(id => $(id).value)
    || $('priority').checked || $('privateToggle').checked) {
    error.textContent = 'Det finns redan ett osparat uppgiftsutkast. Spara det först.';
    return;
  }
  dialog.close();
  showImportedTaskList();
  $('taskTitle').value = title;
  $('taskNote').value = note || '';
  $('newNoteDetails').open = Boolean(note);
  $('dueDate').value = date || '';
  refreshDateButtons();
  $('taskTitle').focus();
}

function openFamilyInboxTask(entry) {
  if (!familyInboxAvailable() || !(entry.taskTitle || entry.task_title) || entry.task_id || (demoMode && demoState.tasks.some(task => task.inbox_source_id === entry.id))) return;
  const dialog = make('dialog');
  dialog.id = 'familyInboxTaskDialog';
  dialog.setAttribute('aria-labelledby','familyInboxTaskHeading');
  const form = make('form');
  const heading = make('h2','', 'Ny gemensam uppgift');
  heading.id = 'familyInboxTaskHeading';
  const titleLabel = make('label','', 'Titel');
  const title = make('input');
  title.value = entry.taskTitle || entry.task_title;
  title.maxLength = 250;
  title.required = true;
  title.autofocus = true;
  titleLabel.append(title);
  const dateLabel = make('label','', 'Klart senast');
  const date = make('input');
  date.type = 'date';
  date.value = entry.due || entry.task_due || '';
  dateLabel.append(date);
  const buttons = make('div','hub-shortcuts');
  const cancel = make('button','secondary','Avbryt');
  cancel.type = 'button';
  cancel.onclick = () => dialog.close();
  const submit = make('button','', 'Skapa gemensam uppgift');
  submit.type = 'submit';
  const more = make('button','secondary','Välj ansvarig eller privat');
  more.type = 'button';
  buttons.append(cancel,more,submit);
  const error = make('p','error');
  error.setAttribute('role','alert');
  more.onclick = () => {
    if (!title.value.trim()) { title.reportValidity(); return; }
    openImportedTaskDraft(dialog,title.value.trim(),'',date.value,error);
  };
  form.append(heading,make('p','meta', entry.source + ' · ' + entry.subject),titleLabel,dateLabel,
    make('p','meta','Båda vuxna ser uppgiften och kan markera den som klar.'),buttons,error);
  form.onsubmit = async event => {
    event.preventDefault();
    const taskTitle = title.value.trim();
    if (!taskTitle || !familyInboxAvailable() || submit.disabled) return;
    if (demoMode && !demoCheck()) return;
    const sessionEpoch = epoch;
    submit.disabled = more.disabled = true;
    try {
      if (demoMode) {
        if (!demoState.tasks.some(task => task.inbox_source_id === entry.id)) {
          addDemoTask({household_id:household, title:taskTitle, description:null, category_id:null,
            owner_id:null, created_by:user.id, visibility:'shared', priority:'normal',
            due_date:date.value || null, inbox_source_id:entry.id});
        }
      } else {
        unwrap(await db.rpc('family_inbox_create_task',{p_household:household,p_item:entry.id,
          p_revision:entry.revision,p_title:taskTitle,p_due:date.value || null}));
        if (epoch !== sessionEpoch) return;
        await refreshFamilyInbox(true);
      }
      if (epoch !== sessionEpoch) return;
      dialog.close();
      await load();
      if (epoch === sessionEpoch) {
        showFamilyInboxEntry(entry.id);
        msg('Gemensam uppgift skapad. Du hittar den under Uppgifter → Alla.');
      }
    } catch {
      if (epoch === sessionEpoch) {
        if (dialog.open) error.textContent = 'Kunde inte spara uppgiften. Uppdatera inkorgen och försök igen.';
        else msg('Uppgiften sparades. Uppdatera vyn för att se den.');
      }
    } finally {
      submit.disabled = more.disabled = false;
    }
  };
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
}

function showFamilyInboxNotice(count) {
  $('familyInboxNotice')?.remove();
  const notice = make('aside', 'hub-inbox-notice');
  notice.id = 'familyInboxNotice';
  const label = make('span', '', count === 1 ? 'Ny info från skola/förskola' : count + ' nya poster från skola/förskola');
  label.setAttribute('role','status');
  const open = make('button', 'secondary', 'Visa');
  open.type = 'button';
  open.onclick = () => { notice.remove(); showFamilyInboxEntry(); };
  notice.append(label,open);
  $('app').prepend(notice);
  setTimeout(() => {
    if (!notice.contains(document.activeElement)) notice.remove();
  }, 10000);
}

function updateFamilyInboxBadge(count) {
  const badge = $('hubFamilyBadge');
  if (!badge) return;
  badge.hidden = !count;
  badge.textContent = count > 99 ? '99+' : String(count);
  if (count) badge.parentElement.setAttribute('aria-label', 'Familj, ' + count + (count === 1 ? ' ny post' : ' nya poster'));
  else badge.parentElement.removeAttribute('aria-label');
}

function renderFamilyInboxHeader(enabled) {
  const title = $('familyInboxHeading');
  const label = enabled ? 'Info från skola/förskola' : 'Familj';
  if (title.textContent !== label) title.textContent = label;
  const importButton = $('hemmaDocumentImportButton');
  importButton.hidden = !enabled || demoMode || typeof openHemmaDocumentImport !== 'function';
  importButton.onclick = importButton.hidden ? null : openHemmaDocumentImport;
}

function renderFamilyInbox() {
  inboxObserver?.disconnect();
  inboxObserver = null;
  const enabled = familyInboxEnabled();
  renderFamilyInboxHeader(enabled);
  if (!familyInboxAvailable()) return;
  if (!demoMode && !inboxLoadedAt) void refreshFamilyInbox();
  const rows = demoMode ? labInboxEntries() : inboxRows;
  if (!demoMode && !inboxEnabledForHousehold) {
    updateFamilyInboxBadge(0);
    $('familyInbox')?.remove();
    return;
  }
  const unseen = rows.filter(entry => entry.is_new);
  updateFamilyInboxBadge(unseen.length);
  const section = make('section','hub-module');
  section.id = 'familyInbox';
  section.setAttribute('aria-labelledby','familyInboxHeading');
  if (!rows.length) section.append(make('p','meta','Ingen aktuell familjeinformation.'));
  const labels = new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'long',timeZone:'Europe/Stockholm'});
  const list = make('div','hub-family');
  for (const entry of rows) {
    const card = make('article','hub-card hub-person');
    const title = make('h3','',entry.title);
    title.id = 'familyInbox-' + entry.id;
    title.tabIndex = -1;
    const date = labels.format(new Date(entry.date + 'T12:00Z'));
    card.append(title,make('p','meta',entry.subject + ' · ' + entry.source + ' · ' + date),make('p','',entry.summary));
    if (entry.is_new) {
      const marker = make('p','meta hub-inbox-unread','Nytt');
      marker.dataset.item = entry.id;
      marker.dataset.revision = String(entry.revision);
      card.append(marker);
    }
    const linked = demoMode ? demoState.tasks.find(task => task.inbox_source_id === entry.id) : null;
    if (linked || entry.task_id) {
      const status = make('p','meta',(linked?.status || tasks.find(task => task.id === entry.task_id)?.status || entry.task_status) === 'done' ? 'Uppgiften är klar' : 'Gemensam uppgift skapad');
      status.setAttribute('role','status');
      card.append(status);
    } else if (entry.taskTitle || entry.task_title) {
      const create = make('button','secondary','Skapa uppgift');
      create.type = 'button';
      create.onclick = () => openFamilyInboxTask(entry);
      card.append(create);
    }
    list.append(card);
  }
  section.append(list);
  const current = $('familyInbox');
  if (current) current.replaceWith(section);
  else $('hubFamily').before(section);
  if (!demoMode && unseen.length && typeof IntersectionObserver === 'function') {
    inboxObserver = new IntersectionObserver(markVisibleFamilyInboxPosts,{threshold:1});
    section.querySelectorAll('.hub-inbox-unread').forEach(marker => inboxObserver.observe(marker));
  }
}
