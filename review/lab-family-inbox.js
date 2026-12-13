'use strict';

function labInboxDate(offset) {
  const date = new Date(todayISO() + 'T12:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function labInboxEntries() {
  return [
    {id:'school-picnic', subject:'Charlie', source:'Unikum', date:labInboxDate(2),
      title:'Utflykt med klassen', summary:'Klassen tar med egen matsäck.',
      taskTitle:'Packa matsäck till Charlie', due:labInboxDate(1)},
    {id:'school-celebration', subject:'Kim', source:'Unikum', date:labInboxDate(4),
      title:'Skolavslutning', summary:'Skoldagen slutar kl. 11.00.'},
    {id:'shelf-before-break', subject:'Dani', source:'Pysslingen', date:labInboxDate(5),
      title:'Inför ledigheten', summary:'Töm hyllan före ledigheten.',
      taskTitle:'Töm Danis hylla', due:labInboxDate(5)},
    {id:'preschool-closed', subject:'Lou', source:'Pysslingen', date:labInboxDate(6),
      title:'Förskolan stänger för planering', summary:'Meddela förskolan om ni behöver omsorg.',
      taskTitle:'Svara på frågan om omsorg för Lou', due:labInboxDate(3)},
  ];
}

function labInboxAvailable() {
  return document.documentElement.dataset.hemmaLab === 'true'
    && demoMode && !authenticatedChild && user && household === 'demo'
    && demoState.active === user.id
    && demoState.people.some(person => person.id === user.id && ['admin','adult'].includes(person.role));
}

function resetLabFamilyInbox() {
  for (const id of ['familyInbox','familyInboxShortcut','familyInboxTaskDialog']) $(id)?.remove();
}

function showLabInboxEntry(id) {
  if (!labInboxAvailable()) return;
  showHub('family', true);
  const heading = $(id ? 'familyInbox-' + id : 'familyInboxHeading');
  heading?.focus();
  heading?.scrollIntoView({block:'start'});
}

function labInboxTaskSource(task, container) {
  if (!labInboxAvailable() || !task.inbox_source_id) return;
  const link = make('button', 'secondary', 'Visa underlag');
  link.type = 'button';
  link.onclick = () => showLabInboxEntry(task.inbox_source_id);
  container.append(link);
}

function openLabInboxTask(entry) {
  if (!labInboxAvailable() || !entry.taskTitle || demoState.tasks.some(task => task.inbox_source_id === entry.id)) return;
  const dialog = make('dialog');
  dialog.id = 'familyInboxTaskDialog';
  dialog.setAttribute('aria-labelledby','familyInboxTaskHeading');
  const form = make('form');
  const heading = make('h2','', 'Ny gemensam uppgift');
  heading.id = 'familyInboxTaskHeading';
  const titleLabel = make('label','', 'Titel');
  const title = make('input');
  title.value = entry.taskTitle;
  title.maxLength = 250;
  title.required = true;
  title.autofocus = true;
  titleLabel.append(title);
  const dateLabel = make('label','', 'Klart senast');
  const date = make('input');
  date.type = 'date';
  date.value = entry.due || '';
  dateLabel.append(date);
  const buttons = make('div','hub-shortcuts');
  const cancel = make('button','secondary','Avbryt');
  cancel.type = 'button';
  cancel.onclick = () => dialog.close();
  const submit = make('button','', 'Skapa gemensam uppgift');
  submit.type = 'submit';
  buttons.append(cancel,submit);
  const error = make('p','error');
  error.setAttribute('role','alert');
  form.append(heading,make('p','meta', entry.source + ' · ' + entry.subject),titleLabel,dateLabel,
    make('p','meta','Båda vuxna ser uppgiften och kan markera den som klar.'),buttons,error);
  form.onsubmit = event => {
    event.preventDefault();
    const taskTitle = title.value.trim();
    if (!taskTitle || !labInboxAvailable() || !demoCheck()) return;
    if (demoState.tasks.some(task => task.inbox_source_id === entry.id)) return dialog.close();
    const payload = {household_id:household, title:taskTitle, description:null, category_id:null,
      owner_id:null, created_by:user.id, visibility:'shared', priority:'normal',
      due_date:date.value || null, inbox_source_id:entry.id};
    try {
      addDemoTask(payload);
    } catch {
      error.textContent = 'Kunde inte spara uppgiften. Försök igen.';
      return;
    }
    dialog.close();
    load();
    showLabInboxEntry(entry.id);
  };
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  dialog.append(form);
  document.body.append(dialog);
  dialog.showModal();
}

function renderLabFamilyInbox() {
  if (!labInboxAvailable()) return;
  if (!$('familyInboxShortcut')) {
    const shortcut = make('button','hub-light','Familjeinkorg');
    shortcut.type = 'button';
    shortcut.id = 'familyInboxShortcut';
    shortcut.onclick = () => showLabInboxEntry();
    $('hubEdu').before(shortcut);
  }
  const section = make('section','hub-module');
  section.id = 'familyInbox';
  section.setAttribute('aria-labelledby','familyInboxHeading');
  const heading = make('h3','','Familjeinkorg');
  heading.id = 'familyInboxHeading';
  heading.tabIndex = -1;
  section.append(heading,make('p','meta','Granskad information för båda vuxna.'));
  const labels = new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'long',timeZone:'Europe/Stockholm'});
  const list = make('div','hub-family');
  for (const entry of labInboxEntries()) {
    const card = make('article','hub-card hub-person');
    const title = make('h3','',entry.title);
    title.id = 'familyInbox-' + entry.id;
    title.tabIndex = -1;
    const date = labels.format(new Date(entry.date + 'T12:00Z'));
    card.append(title,make('p','meta',entry.subject + ' · ' + entry.source + ' · ' + date),make('p','',entry.summary));
    const linked = demoState.tasks.find(task => task.inbox_source_id === entry.id);
    if (linked) {
      const status = make('p','meta',linked.status === 'done' ? 'Uppgiften är klar' : 'Gemensam uppgift skapad');
      status.setAttribute('role','status');
      card.append(status);
    } else if (entry.taskTitle) {
      const create = make('button','secondary','Skapa uppgift');
      create.type = 'button';
      create.onclick = () => openLabInboxTask(entry);
      card.append(create);
    }
    list.append(card);
  }
  section.append(list);
  const current = $('familyInbox');
  if (current) current.replaceWith(section);
  else $('hubFamily').before(section);
}
