// Google Apps Script: puts every booking straight into YOUR Google Calendar.
// Setup: script.google.com > New project > paste this > Project Settings: set time zone to Asia/Nicosia
// > Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone > copy the URL into index.html (API).
const DURATION = {Gel:90, Acrylic:120, Shellac:75, Makeup:60}; // minutes
const OWNER_EMAIL = ""; // optional: your email for a notification

function doGet(e){
  const tz = Session.getScriptTimeZone();
  const day = Utilities.parseDate(e.parameter.date + " 00:00", tz, "yyyy-MM-dd HH:mm");
  const end = new Date(day.getTime() + 86400000);
  const events = CalendarApp.getDefaultCalendar().getEvents(day, end);
  const busy = [];
  for (let h = 10; h <= 18; h++) {
    const s = Utilities.parseDate(e.parameter.date + " " + (h<10?"0":"") + h + ":00", tz, "yyyy-MM-dd HH:mm");
    const t = new Date(s.getTime() + 3600000);
    if (events.some(ev => ev.getStartTime() < t && ev.getEndTime() > s)) busy.push((h<10?"0":"") + h + ":00");
  }
  return ContentService.createTextOutput(JSON.stringify({busy})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e){
  const d = JSON.parse(e.postData.contents);
  if (d.website) return ContentService.createTextOutput("ok"); // spam trap
  const tz = Session.getScriptTimeZone();
  const start = Utilities.parseDate(d.date + " " + d.time, tz, "yyyy-MM-dd HH:mm");
  const end = new Date(start.getTime() + (DURATION[d.service] || 90) * 60000);
  const cal = CalendarApp.getDefaultCalendar();
  if (cal.getEvents(start, end).length) return ContentService.createTextOutput("taken");
  cal.createEvent(d.service + " – " + d.name, start, end, {
    description: "Name: " + d.name + "\nPhone: " + d.phone + "\nNotes: " + (d.notes || "") + "\nLanguage: " + d.lang
  });
  if (OWNER_EMAIL) MailApp.sendEmail(OWNER_EMAIL, "New booking: " + d.name, d.service + " " + d.date + " " + d.time + "\n" + d.phone);
  return ContentService.createTextOutput("ok");
}
