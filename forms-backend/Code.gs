/**
 * ACFM FUTA: website forms → Google Sheet + Gmail + Brevo
 *
 * What it does with every form on acfmfuta.org:
 *   1. Saves the entry as a row in this Google Sheet (one tab per form).
 *   2. Emails the entry to the church inbox (reply goes straight to the sender).
 *   3. Sends the person a thank-you email from the church's Gmail.
 *   4. If they ticked "updates", adds them to your Brevo contact list.
 * Plus an "ACFM" menu in the sheet to reply to a person and mark them as replied.
 *
 * Setup steps are in SETUP.md next to this file.
 * The Brevo API key is NOT written here: it goes in Project Settings → Script properties
 * as BREVO_API_KEY, so it never sits in the code.
 */

const CONFIG = {
  NOTIFY_TO: 'acfmfuta@gmail.com',   // where new entries are emailed
  SENDER_NAME: 'ACFM FUTA',          // name people see on emails from this script
  BREVO_LIST_ID: 0,                  // your Brevo list number (Contacts → Lists); 0 = don't sync
  SEND_THANK_YOU: true,              // email the person a thank-you
};

const FORMS = {
  contact: { tab: 'Prayer & Contact', title: 'Prayer request / message',
    thanks: 'Thank you for reaching out to ACFM FUTA. Your message has reached the pastorate, and every prayer request is treated with care and confidentiality. Someone from the church will get back to you soon.' },
  welcome: { tab: 'New Here', title: 'New visitor',
    thanks: 'Thank you for saying hello to ACFM FUTA! Someone from the church will reach out to you soon. Our Sunday service holds at 9:00 AM at the ACFM Auditorium, FUTA Southgate, Akure. You are welcome home.' },
  join: { tab: 'Join a Unit', title: 'Wants to join a unit',
    thanks: 'Thank you for stepping up to serve. The unit head has your details and will reach out to you shortly.' },
};

const FIRST_COLS = ['Received', 'Status', 'Name', 'Email', 'Phone'];
const SKIP = ['_honey', '_subject', '_autoresponse', '_template', '_captcha', '_replyto', 'form'];

// ---------- web endpoint ----------
function doGet() { return json({ ok: true, service: 'ACFM FUTA forms' }); }

function doPost(e) {
  let data = {};
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (_) { data = (e && e.parameter) || {}; }
  if (data._honey) return json({ success: true });              // spam bot filled the hidden field

  const key = FORMS[data.form] ? data.form : 'contact';
  const form = FORMS[key];
  Object.keys(data).forEach(k => { data[k] = String(data[k] == null ? '' : data[k]).slice(0, 5000).trim(); });
  if (!data.name && !data.email && !data.message) return json({ success: false, message: 'Empty form' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { saveRow(form.tab, data); } finally { lock.releaseLock(); }

  try { notify(form, data); } catch (err) { console.error('notify', err); }
  if (CONFIG.SEND_THANK_YOU && isEmail(data.email)) { try { thankYou(form, data); } catch (err) { console.error('thanks', err); } }
  if (data.updates && isEmail(data.email)) { try { toBrevo(data, form.tab); } catch (err) { console.error('brevo', err); } }

  return json({ success: true });
}

// ---------- sheet ----------
function saveRow(tabName, data) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
  let headers = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].filter(String) : [];
  if (!headers.length) {
    headers = FIRST_COLS.slice();
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#0b4f9c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  const fields = Object.keys(data).filter(k => SKIP.indexOf(k) < 0 && ['name', 'email', 'phone'].indexOf(k) < 0);
  fields.forEach(k => {
    const label = pretty(k);
    if (headers.indexOf(label) < 0) { headers.push(label); sh.getRange(1, headers.length).setValue(label).setFontWeight('bold').setBackground('#0b4f9c').setFontColor('#ffffff'); }
  });
  const row = headers.map(h => {
    if (h === 'Received') return new Date();
    if (h === 'Status') return 'New';
    const k = Object.keys(data).find(x => pretty(x) === h);
    return k ? safe(data[k]) : '';
  });
  sh.appendRow(row);
}

// ---------- emails ----------
function notify(form, data) {
  const rows = Object.keys(data).filter(k => SKIP.indexOf(k) < 0 && data[k])
    .map(k => `<tr><td style="padding:6px 12px;color:#667;vertical-align:top">${esc(pretty(k))}</td><td style="padding:6px 12px">${esc(data[k]).replace(/\n/g, '<br>')}</td></tr>`).join('');
  const confidential = data.confidential ? ' (CONFIDENTIAL)' : '';
  MailApp.sendEmail({
    to: CONFIG.NOTIFY_TO,
    replyTo: isEmail(data.email) ? data.email : CONFIG.NOTIFY_TO,
    name: 'ACFM FUTA website',
    subject: `${form.title}${confidential}: ${data.name || 'someone'}`,
    htmlBody: `<div style="font-family:Arial,sans-serif;font-size:14px"><h2 style="color:#0b4f9c;margin:0 0 12px">${esc(form.title)}${esc(confidential)}</h2><table style="border-collapse:collapse">${rows}</table><p style="color:#889;font-size:12px;margin-top:16px">Saved to the “${esc(form.tab)}” tab of the ACFM forms sheet. Reply to this email to answer ${esc(data.name || 'them')} directly.</p></div>`,
  });
}

function thankYou(form, data) {
  const first = (data.name || '').split(/\s+/)[0];
  MailApp.sendEmail({
    to: data.email,
    replyTo: CONFIG.NOTIFY_TO,
    name: CONFIG.SENDER_NAME,
    subject: 'Thank you, we have received your message | ACFM FUTA',
    htmlBody: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a2233;max-width:560px">
      <p>Hello${first ? ' ' + esc(first) : ''},</p><p>${esc(form.thanks)}</p>
      <p>If it is urgent, chat with us on WhatsApp: <a href="https://wa.me/2349022031420">+234 902 203 1420</a>.</p>
      <p>God bless you,<br><b>All Christian Fellowship Ministry, FUTA Assembly</b><br><a href="https://acfmfuta.org">acfmfuta.org</a></p></div>`,
  });
}

// ---------- Brevo ----------
function toBrevo(data, source) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('BREVO_API_KEY');
  if (!apiKey || !CONFIG.BREVO_LIST_ID) return;
  const parts = (data.name || '').trim().split(/\s+/);
  const res = UrlFetchApp.fetch('https://api.brevo.com/v3/contacts', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'api-key': apiKey, accept: 'application/json' },
    payload: JSON.stringify({
      email: data.email, updateEnabled: true, listIds: [Number(CONFIG.BREVO_LIST_ID)],
      attributes: { FIRSTNAME: parts[0] || '', LASTNAME: parts.slice(1).join(' ') },
    }),
  });
  if (res.getResponseCode() >= 300) console.error('Brevo', res.getResponseCode(), res.getContentText());
}

// ---------- reply from the sheet ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('ACFM')
    .addItem('Reply to selected person', 'replySelected')
    .addItem('Mark selected as replied', 'markReplied')
    .addToUi();
}

function replySelected() {
  const ui = SpreadsheetApp.getUi();
  const sh = SpreadsheetApp.getActiveSheet(), r = sh.getActiveRange().getRow();
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  if (r < 2) return ui.alert('Click a person’s row first.');
  const row = sh.getRange(r, 1, 1, headers.length).getValues()[0];
  const email = row[headers.indexOf('Email')], name = row[headers.indexOf('Name')];
  if (!isEmail(email)) return ui.alert('This row has no valid email address.');
  const ans = ui.prompt(`Reply to ${name || email}`, 'Type your message. It will be sent from this Gmail account.', ui.ButtonSet.OK_CANCEL);
  if (ans.getSelectedButton() !== ui.Button.OK || !ans.getResponseText().trim()) return;
  MailApp.sendEmail({ to: email, name: CONFIG.SENDER_NAME, subject: 'A reply from ACFM FUTA',
    htmlBody: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${esc(ans.getResponseText()).replace(/\n/g, '<br>')}<p>God bless you,<br><b>ACFM FUTA</b></p></div>` });
  sh.getRange(r, headers.indexOf('Status') + 1).setValue('Replied ' + Utilities.formatDate(new Date(), 'Africa/Lagos', 'd MMM yyyy'));
  ui.alert('Sent.');
}

function markReplied() {
  const sh = SpreadsheetApp.getActiveSheet(), rng = sh.getActiveRange();
  const col = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('Status') + 1;
  if (!col) return;
  for (let r = Math.max(2, rng.getRow()); r < rng.getRow() + rng.getNumRows(); r++) sh.getRange(r, col).setValue('Replied');
}

// ---------- helpers ----------
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '')); }
function esc(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function safe(s) { s = String(s || ''); return /^[=+\-@]/.test(s) ? "'" + s : s; }   // stop formulas being injected into the sheet
function pretty(k) { return ({ type: 'Type', message: 'Message', confidential: 'Confidential', updates: 'Wants updates', source: 'Page', unit: 'Unit', visitor: 'Visitor', help: 'Needs help with', reach: 'Best way to reach' })[k] || k.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase()); }

/** Run this once from the editor to grant permissions and check email sending works. */
function testSetup() {
  MailApp.sendEmail(CONFIG.NOTIFY_TO, 'ACFM forms script is connected', 'The ACFM FUTA forms script can send email. You can delete this message.');
  console.log('Emails left today:', MailApp.getRemainingDailyQuota());
}
