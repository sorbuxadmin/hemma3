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
