'use strict';

function makeImportField(form, caption, element) {
  const label = make('label','',caption);
  label.append(element);
  form.append(label);
  return label;
}

const importAction = /^(?:(?:kom ihåg att|glöm inte att|ni behöver|vi behöver)\s+|(?:bekräfta|anmäl|svara|töm|skicka|lämna|ta med|packa|fyll i|boka|skriv under|betala|kontakta)\b)/iu;
const importEvent = /\b(?:stängningsdag|stängt|studiedag|utflykt|lucia|luciatåg|skolavslutning|simning|föräldramöte|utvecklingssamtal|besök|lov|idrott|matsäck|slutar)\b/iu;

function importExplicitDate(text, reference) {
  const match = text.match(/\b(?:(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}))?)\b/u);
  if (!match) return '';
  const [,isoYear,isoMonth,isoDay,day,month,year] = match;
  const candidate = [isoYear || year || reference.slice(0,4), (isoMonth || month).padStart(2,'0'), (isoDay || day).padStart(2,'0')].join('-');
  const date = new Date(candidate + 'T12:00Z');
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0,10) !== candidate ? '' : candidate;
}

function importWeekday(text, reference) {
  const match = text.match(/\b(?:på|senast|före)\s+(måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)\b/iu);
  if (!match) return '';
  const weekdays = ['söndag','måndag','tisdag','onsdag','torsdag','fredag','lördag'];
  const date = new Date(reference + 'T12:00Z');
  const next = weekdays.indexOf(match[1].toLowerCase());
  date.setUTCDate(date.getUTCDate() + (next - date.getUTCDay() + 7) % 7);
  return date.toISOString().slice(0,10);
}

function importActionFromSentence(sentence) {
  if (importAction.test(sentence)) return sentence;
  const bring = sentence.match(/\b(?:ska|behöver|måste)\s+(?:ha|ta)\s+med\s+(.*)/iu)?.[1];
  if (!bring) return '';
  const item = bring.split(/\s+(?:på|senast|före)\s+(?=(?:måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag|\d))/iu)[0];
  return 'Ta med ' + item.replace(/[.!?]+$/u,'');
}

function findImportPosts(raw, reference) {
  const lines = raw.split(/\r?\n|(?<=[.!?])\s+(?=(?:På\s+)?(?:måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)\b)/iu).map(line => line.replace(/^\s*[-•*]+\s*/u,'').replace(/\*\*/g,'').trim());
  const sections = [];
  let section = [];
  for (const line of lines) {
    if (!line || /^(?:hej[!. ]|hälsningar|med vänlig hälsning|har ni frågor|i veckan:)/iu.test(line)) {
      if (section.length) sections.push(section);
      section = [];
      continue;
    }
    const startsEvent = /^(?:(?:på\s+)?(?:måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)\b|\d{1,2}\/\d{1,2}\b)/iu.test(line);
    if ((startsEvent || importAction.test(line)) && section.length) {
      sections.push(section);
      section = [];
    }
    section.push(line);
  }
  if (section.length) sections.push(section);
  const posts = [];
  for (const lines of sections) {
    const sentences = lines.join(' ').split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/u);
    const relevant = sentences.filter(sentence => importEvent.test(sentence) || importActionFromSentence(sentence)
      || importExplicitDate(sentence,reference) || /\b(?:senast|kl\.\s*\d|behöver|ska ha med)\b/iu.test(sentence));
    if (!relevant.length) continue;
    const first = relevant[0];
    const actionSource = relevant.find(importActionFromSentence) || '';
    const action = importActionFromSentence(actionSource);
    const summary = relevant.slice(0,3).join(' ').slice(0,360);
    const title = first.replace(/^(?:på\s+)?(?:måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag)(?:\s+\d{1,2}\/\d{1,2})?\s*/iu,'')
      .split(/[,;.!?]/u)[0].split(/\s+/u).slice(0,10).join(' ').trim() || 'Skolinformation';
    const due = importExplicitDate(actionSource,reference) || importWeekday(actionSource,reference);
    const event = relevant.find(sentence => importExplicitDate(sentence,reference) && !/\bsenast\b/iu.test(sentence));
    posts.push({title:title[0].toUpperCase()+title.slice(1),summary,task:action.slice(0,250),
      due,event:event ? importExplicitDate(event,reference) : ''});
    if (posts.length === 16) break;
  }
  return posts;
}

function openHemmaDocumentImport() {
  if (!familyInboxAvailable() || demoMode || $('hemmaDocumentImport')) return;
  const sessionEpoch = epoch;
  const currentHousehold = household;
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
  file.accept = 'image/*,application/pdf,.pdf';
  makeImportField(form,'Välj bild eller PDF',file);
  const text = make('textarea');
  text.rows = 3;
  text.maxLength = 40000;
  text.placeholder = 'Tryck här och välj Klistra in';
  makeImportField(form,'Underlag – klistra in text eller bild',text);
  const intakeActions = make('div','hub-shortcuts');
  const pasteImage = make('button','secondary','Klistra in bild');
  pasteImage.type = 'button';
  pasteImage.hidden = typeof navigator.clipboard?.read !== 'function';
  const analyze = make('button','secondary','Hitta poster');
  analyze.type = 'button';
  intakeActions.append(pasteImage,analyze);
  form.append(intakeActions);
  const reading = make('p','meta');
  reading.setAttribute('role','status');
  form.append(reading);
  const proposals = make('div','hub-shortcuts hub-import-proposals');
  proposals.setAttribute('aria-label','Förslag från underlaget');
  form.append(proposals);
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
  original.value = original.max;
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
  const more = make('button','secondary','Välj ansvarig eller privat');
  more.type = 'button';
  controls.append(close,more,save);
  const error = make('p','error');
  error.setAttribute('role','alert');
  form.append(controls,error);
  dialog.append(form);
  document.body.append(dialog);

  let options = [], pendingRead, readingFile = false, saving = false, savedTaskId, taskPayloadKey;
  let originalFingerprint = '', analyzedText = '', activeProposal = -1, drafts = [];
  const sessionActive = () => sessionEpoch === epoch && dialog.isConnected && dialog.open;
  const setSaveState = () => {
    save.disabled = readingFile || saving || !source.value || (text.value.trim() && text.value !== analyzedText);
    analyze.disabled = readingFile || saving;
    more.disabled = save.disabled;
    more.hidden = source.value !== 'other';
    close.disabled = saving;
  };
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
    save.textContent = school ? 'Spara i skolinformationen' : 'Skapa gemensam uppgift';
    if (analyzedText) showSuggestions(true);
    setSaveState();
  }
  source.onchange = renderSource;
  task.oninput = () => {
    dueLabel.hidden = !task.value.trim();
    due.disabled = dueLabel.hidden;
  };
  function selectDraft(index) {
    activeProposal = index;
    const draft = drafts[index];
    title.value = source.value === 'other' ? draft?.task || '' : draft?.title || '';
    note.value = source.value === 'other' ? '' : draft?.summary || '';
    eventOn.value = draft?.event || '';
    task.value = draft?.task || '';
    due.value = draft?.due || '';
    task.oninput();
    if (source.value === 'other') {
      dueLabel.hidden = false;
      due.disabled = false;
    }
    for (const button of proposals.children) {
      button.setAttribute('aria-pressed',String(Number(button.dataset.index) === index));
    }
  }
  function showSuggestions(reuse = false) {
    if (!reuse) {
      analyzedText = text.value;
      drafts = findImportPosts(analyzedText,original.value || todayISO());
    }
    proposals.replaceChildren();
    drafts.forEach((draft,index) => {
      if (draft.saved || (source.value === 'other' && !draft.task)) return;
      const button = make('button','secondary',source.value === 'other' ? draft.task : draft.title);
      button.type = 'button';
      button.dataset.index = String(index);
      button.onclick = () => {
        if (saving || activeProposal === index) return;
        selectDraft(index);
      };
      proposals.append(button);
    });
    selectDraft(proposals.firstElementChild ? Number(proposals.firstElementChild.dataset.index) : -1);
    setSaveState();
    reading.textContent = proposals.childElementCount
      ? 'Granska förslagen och spara de poster du vill behålla.'
      : 'Inga tydliga händelser eller uppgifter hittades i underlaget.';
  }
  analyze.onclick = () => showSuggestions();
  text.oninput = () => { originalFingerprint = ''; setSaveState(); };
  async function digest(data) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
      byte => byte.toString(16).padStart(2,'0')).join('');
  }
  async function receive(input) {
    if (!input || saving) return;
    if ((!input.type.startsWith('image/') || input.type === 'image/svg+xml') && input.type !== 'application/pdf'
      && !/\.(?:pdf|png|jpe?g|webp|gif|bmp|heic|heif|tiff?)$/i.test(input.name || '')) {
      reading.textContent = 'Välj en bild eller en PDF.';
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
    analyzedText = '';
    drafts = [];
    proposals.replaceChildren();
    selectDraft(-1);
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
      showSuggestions();
      if (!text.value) reading.textContent = 'Ingen text hittades i filen. Prova en tydligare skärmdump.';
    } catch (failure) {
      if (isCurrent()) {
        reading.textContent = failure.message === 'page-limit' ? 'Välj en PDF med högst åtta sidor.'
          : 'Filen kunde inte läsas. Prova en skärmdump i PNG eller JPEG, eller en vanlig PDF.';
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
    else if (event.clipboardData?.getData('text/plain')) {
      requestAnimationFrame(() => { if (sessionActive()) showSuggestions(); });
    }
  };
  pasteImage.onclick = async () => {
    try {
      const items = await navigator.clipboard.read();
      if (!sessionActive()) return;
      for (const item of items) {
        const imageType = item.types.find(type => type.startsWith('image/'));
        if (imageType) {
          const image = await item.getType(imageType);
          if (sessionActive()) void receive(image);
          return;
        }
      }
      reading.textContent = 'Ingen bild hittades i urklippet. Välj bilden från bildbiblioteket.';
    } catch {
      if (sessionActive()) reading.textContent = 'Urklippet kunde inte öppnas. Välj bilden från bildbiblioteket.';
    }
  };
  more.onclick = () => {
    if (!title.value.trim()) { title.reportValidity(); return; }
    openImportedTaskDraft(dialog,title.value.trim(),note.value.trim(),due.value,error);
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!sessionActive() || save.disabled) return;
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
    const savedIndex = activeProposal;
    saving = true;
    setSaveState();
    error.textContent = '';
    try {
      let result;
      if (school) {
        const base = originalFingerprint || await digest(new TextEncoder().encode(text.value.trim()
          || [schoolFields.p_original_on,reviewedTitle,reviewedNote].join('\n')));
        const fingerprint = savedIndex > 0
          ? await digest(new TextEncoder().encode(base + ':post:' + savedIndex))
          : base;
        if (!sessionActive()) return;
        result = unwrap(await db.rpc('family_inbox_import_save',{...schoolFields,p_fingerprint:fingerprint}));
        if (result.duplicate && sessionActive()) {
          error.textContent = 'Underlaget finns redan i skolinformationen för den valda källan och barnet.';
          return;
        }
      } else {
        const payload = {p_household:currentHousehold,p_title:reviewedTitle,
          p_note:reviewedNote || null,p_due:due.value || null};
        const key = JSON.stringify(payload);
        if (key !== taskPayloadKey) { savedTaskId = crypto.randomUUID(); taskPayloadKey = key; }
        unwrap(await db.rpc('family_inbox_import_task',{p_request:savedTaskId,...payload}));
      }
      if (!sessionActive()) return;
      if (drafts[savedIndex]) {
        drafts[savedIndex].saved = true;
        showSuggestions(true);
        if (proposals.childElementCount) {
          reading.textContent = 'Sparat. Granska nästa förslag.';
          if (school) void refreshFamilyInbox(true);
          return;
        }
      }
      dialog.close();
      if (school) {
        await refreshFamilyInbox(true);
        if (sessionEpoch === epoch) {
          showFamilyInboxEntry(result.id);
          msg($('familyInbox-' + result.id) ? 'Underlaget sparades i skolinformationen.'
            : 'Underlaget sparades. Datumet ligger utanför skolinformationens aktuella vy.');
        }
      } else {
        await load();
        if (sessionEpoch === epoch) {
          showImportedTaskList();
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
