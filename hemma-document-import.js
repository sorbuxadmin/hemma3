'use strict';

function makeImportField(form, caption, element) {
  const label = make('label','',caption);
  label.append(element);
  form.append(label);
  return label;
}

function importTextSuggestion(text) {
  const lines = text.split(/\r?\n/).map(line => line.trim().replace(/^[-•*]\s*/, '')).filter(Boolean);
  return lines.flatMap(line => line.split(/(?<=[.!?])\s+/)).map(line => line.trim()).find(line =>
    /^(?:(?:kom ihåg att|glöm inte att|ni behöver|vi behöver)\s+|(?:bekräfta|anmäl|svara|töm|skicka|lämna|ta med|packa|fyll i|boka|skriv under|betala)\b)/iu.test(line)
  )?.slice(0,250) || '';
}

function openHemmaDocumentImport() {
  if (!familyInboxAvailable() || demoMode || $('hemmaDocumentImport')) return;
  const sessionEpoch = epoch;
  const currentHousehold = household;
  const currentUser = user.id;
  const dialog = make('dialog');
  dialog.id = 'hemmaDocumentImport';
  dialog.setAttribute('aria-labelledby','hemmaImportHeading');
  const form = make('form');
  const heading = make('h2','', 'Importera underlag');
  heading.id = 'hemmaImportHeading';
  form.append(heading);
  const source = make('select');
  source.required = true;
  source.append(new Option('Välj källa',''),new Option('Övrigt – skapa uppgift','other'));
  makeImportField(form,'Källa',source);
  const subject = make('select');
  const subjectLabel = makeImportField(form,'Barn',subject);
  const file = make('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,application/pdf,.pdf';
  makeImportField(form,'Välj bild eller PDF',file);
  const text = make('textarea');
  text.rows = 3;
  text.maxLength = 40000;
  text.placeholder = 'Tryck här och välj Klistra in';
  makeImportField(form,'Klistra in skärmdump eller text',text);
  const reading = make('p','meta');
  reading.setAttribute('role','status');
  form.append(reading);
  const review = make('fieldset');
  review.append(make('legend','','Granska innan du sparar'));
  const title = make('input');
  title.maxLength = 250;
  title.required = true;
  const titleLabel = makeImportField(review,'Rubrik',title);
  const note = make('textarea');
  note.rows = 3;
  const noteLabel = makeImportField(review,'Sammanfattning',note);
  const original = make('input');
  original.type = 'date';
  original.min = '2026-12-01';
  original.max = todayISO();
  const originalLabel = makeImportField(review,'Publiceringsdatum',original);
  const eventOn = make('input');
  eventOn.type = 'date';
  const eventLabel = makeImportField(review,'Datum för händelsen (frivilligt)',eventOn);
  const task = make('input');
  task.maxLength = 250;
  const taskLabel = makeImportField(review,'Förslag på gemensam uppgift (frivilligt)',task);
  const due = make('input');
  due.type = 'date';
  const dueLabel = makeImportField(review,'Klart senast (frivilligt)',due);
  form.append(review);
  const controls = make('div','hub-shortcuts');
  const save = make('button','','Spara');
  save.type = 'submit';
  const close = make('button','secondary','Stäng');
  close.type = 'button';
  close.onclick = () => dialog.close();
  controls.append(close,save);
  const error = make('p','error');
  error.setAttribute('role','alert');
  form.append(controls,error);
  dialog.append(form);
  document.body.append(dialog);

  let options = [], pendingRead, readingFile = false, saving = false, savedTaskId, taskPayloadKey;
  let originalFingerprint = '', suggestedTitle = '', suggestedTask = '';
  const sessionActive = () => sessionEpoch === epoch && dialog.isConnected && dialog.open;
  const setSaveState = () => { save.disabled = readingFile || saving || !source.value; close.disabled = saving; };
  function renderSource() {
    const school = source.value !== 'other';
    subject.replaceChildren(new Option('Gemensamt / inget barn',''), ...options
      .filter(option => option.source === source.value)
      .map(option => new Option(option.subject,option.subject)));
    subjectLabel.hidden = !school || !source.value;
    titleLabel.firstChild.textContent = school ? 'Rubrik' : 'Uppgift';
    title.maxLength = school ? 200 : 250;
    noteLabel.firstChild.textContent = school ? 'Sammanfattning' : 'Anteckning (frivillig)';
    note.maxLength = school ? 600 : 4000;
    original.required = note.required = school;
    originalLabel.hidden = eventLabel.hidden = taskLabel.hidden = !school;
    dueLabel.hidden = school && !task.value.trim();
    due.disabled = dueLabel.hidden;
    review.hidden = !source.value;
    save.textContent = school ? 'Spara i Familjeinkorgen' : 'Skapa gemensam uppgift';
    suggestFromText();
    setSaveState();
  }
  source.onchange = renderSource;
  task.oninput = () => {
    dueLabel.hidden = !task.value.trim();
    due.disabled = dueLabel.hidden;
  };
  function suggestFromText() {
    const lines = text.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const suggestion = importTextSuggestion(text.value);
    const titleSuggestion = source.value === 'other' ? suggestion : lines[0];
    if ((!title.value || title.value === suggestedTitle) && titleSuggestion) {
      title.value = suggestedTitle = titleSuggestion.slice(0,title.maxLength);
    }
    if (!task.value || task.value === suggestedTask) {
      task.value = suggestedTask = suggestion;
      task.oninput();
    }
  }
  text.onchange = suggestFromText;
  async function digest(data) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
      byte => byte.toString(16).padStart(2,'0')).join('');
  }
  async function receive(input) {
    if (!input || saving) return;
    if (!/^(image\/(png|jpeg|webp|gif|bmp)|application\/pdf)$/.test(input.type)
      && !(input.type === '' && /\.pdf$/i.test(input.name))) {
      reading.textContent = 'Välj en PDF eller en bild i PNG, JPEG, WebP, GIF eller BMP.';
      return;
    }
    if (input.size > 12 * 1024 * 1024) {
      reading.textContent = 'Filen får vara högst 12 MB.';
      return;
    }
    pendingRead?.abort();
    const controller = new AbortController();
    pendingRead = controller;
    const isCurrent = () => sessionActive() && pendingRead === controller;
    originalFingerprint = '';
    if (title.value === suggestedTitle) title.value = '';
    if (task.value === suggestedTask) { task.value = ''; task.oninput(); }
    text.value = '';
    error.textContent = '';
    reading.textContent = 'Läser underlaget…';
    readingFile = true;
    setSaveState();
    const timeout = setTimeout(() => {
      controller.abort();
      if (isCurrent()) {
        pendingRead = null;
        readingFile = false;
        setSaveState();
        reading.textContent = 'Läsningen tog för lång tid. Försök igen eller skriv uppgifterna själv.';
      }
    },90000);
    try {
      const fileDigest = await digest(await input.arrayBuffer());
      const extracted = await readHemmaDocument(input,controller.signal,
        status => { if (isCurrent()) reading.textContent = status; });
      if (!isCurrent()) return;
      originalFingerprint = fileDigest;
      text.value = extracted.slice(0,text.maxLength);
      suggestFromText();
      reading.textContent = text.value ? 'Texten är klar att granska.' : 'Ingen text hittades. Fyll i uppgifterna själv.';
    } catch (failure) {
      if (isCurrent()) {
        reading.textContent = failure.message === 'page-limit' ? 'Välj en PDF med högst åtta sidor.'
          : 'Texten kunde inte läsas. Försök med en annan fil eller fyll i uppgifterna själv.';
      }
    } finally {
      clearTimeout(timeout);
      if (isCurrent()) {
        pendingRead = null;
        readingFile = false;
        setSaveState();
      }
    }
  }
  file.onchange = () => { void receive(file.files[0]); file.value = ''; };
  text.onpaste = event => {
    const image = [...(event.clipboardData?.files || [])].find(item => item.type.startsWith('image/'))
      || [...(event.clipboardData?.items || [])].find(item => item.type.startsWith('image/'))?.getAsFile();
    if (image) { event.preventDefault(); void receive(image); }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!sessionActive() || readingFile || saving || !source.value) return;
    const school = source.value !== 'other';
    const reviewedTitle = title.value.trim();
    const reviewedNote = note.value.trim();
    if (!reviewedTitle || (school && !reviewedNote)) {
      error.textContent = 'Fyll i titel' + (school ? ' och sammanfattning.' : '.');
      return;
    }
    const schoolFields = {
      p_household:currentHousehold,p_source:source.value,p_subject:subject.value || null,
      p_title:reviewedTitle,p_summary:reviewedNote,p_original_on:original.value,p_event_on:eventOn.value || null,
      p_task_title:task.value.trim() || null,p_task_due:task.value.trim() ? due.value || null : null
    };
    saving = true;
    setSaveState();
    error.textContent = '';
    try {
      let result;
      if (school) {
        const fingerprint = originalFingerprint || await digest(new TextEncoder().encode(text.value.trim()
          || [schoolFields.p_original_on,reviewedTitle,reviewedNote].join('\n')));
        if (!sessionActive()) return;
        result = unwrap(await db.rpc('family_inbox_import_save',{...schoolFields,p_fingerprint:fingerprint}));
        if (result.duplicate && sessionActive()) {
          error.textContent = 'Underlaget finns redan i Familjeinkorgen för den valda källan och barnet.';
          return;
        }
      } else {
        const payload = {household_id:currentHousehold,created_by:currentUser,title:reviewedTitle,
          description:reviewedNote || null,visibility:'shared',priority:'normal',due_date:due.value || null};
        const key = JSON.stringify(payload);
        if (key !== taskPayloadKey) { savedTaskId = crypto.randomUUID(); taskPayloadKey = key; }
        unwrap(await db.from('tasks').upsert({id:savedTaskId,...payload},{onConflict:'id',ignoreDuplicates:true}));
      }
      if (!sessionActive()) return;
      dialog.close();
      if (school) {
        await refreshFamilyInbox(true);
        if (sessionEpoch === epoch) {
          showFamilyInboxEntry(result.id);
          msg($('familyInbox-' + result.id) ? 'Underlaget sparades i Familjeinkorgen.'
            : 'Underlaget sparades. Datumet ligger utanför Familjeinkorgens aktuella vy.');
        }
      } else {
        await load();
        if (sessionEpoch === epoch) {
          showHub('tasks',true);
          msg('Gemensam uppgift skapad.');
        }
      }
    } catch {
      if (sessionActive()) error.textContent = 'Kunde inte spara. Kontrollera uppgifterna och försök igen.';
      else if (sessionEpoch === epoch) msg('Sparat. Uppdatera vyn för att se innehållet.');
    } finally {
      saving = false;
      setSaveState();
    }
  };
  dialog.addEventListener('cancel',event => { if (saving) event.preventDefault(); });
  dialog.addEventListener('close',() => {
    pendingRead?.abort();
    const restoreFocus = dialog.contains(document.activeElement) || document.activeElement === document.body;
    dialog.remove();
    if (restoreFocus && sessionEpoch === epoch) $('hemmaDocumentImportButton')?.focus();
  },{once:true});
  dialog.showModal();
  renderSource();
  void db.rpc('family_inbox_import_options',{p_household:currentHousehold}).then(response => {
    if (!sessionActive()) return;
    options = unwrap(response) || [];
    const fallback = source.querySelector('option[value="other"]');
    for (const name of [...new Set(options.map(option => option.source))]) source.insertBefore(new Option(name,name),fallback);
    if (!options.length) reading.textContent = 'Skolkällor är ännu inte aktiverade för hushållet.';
  }).catch(() => {
    if (sessionActive()) reading.textContent = 'Skolkällorna kunde inte hämtas. Övriga uppgifter går fortfarande att skapa.';
  });
}
