import {loadHandoff,planDisposal} from "./runtime.js";

const $ = id => document.getElementById(id);
let current = [];
const sample = ["queen mattress","wooden desk","TV","window air conditioner","unknown moving box"];
const element = (name,text) => Object.assign(document.createElement(name),{textContent:text});
const status = message => { $("status").textContent = message; };
const onEvent = event => $("trace").append(element("li",`${event.name}: ${event.description}`));

const signs = {
  "Special collection":{style:"special",headline:"Arrange it first",when:"Before move-out day"},
  "Needs review":{style:"review",headline:"Look it up",when:"Before you set it out"},
  "Bulk trash":{style:"bulk",headline:"6 PM to midnight",when:"Evening before bulk trash day"},
  "Recycling":{style:"recycling",headline:"6 PM to midnight",when:"Evening before recycling day"}
};
const picks = [...document.querySelectorAll("[data-item]")];
const lines = () => $("items").value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);

function setBusy(busy) {
  for (const id of ["run","sample","handoff","download"]) $(id).disabled = busy;
}

function syncPicks() {
  const listed = lines();
  for (const pick of picks) pick.setAttribute("aria-pressed",listed.includes(pick.dataset.item));
}

function renderRow(row,index) {
  const entry = element("li","");
  const body = element("div","");
  const done = Object.assign(element("input",""),{type:"checkbox",id:`done-${index}`});
  const name = Object.assign(element("label",row.item),{htmlFor:done.id});
  const source = Object.assign(element("a",row.sourceName),{href:row.source});
  body.append(name,Object.assign(element("p",row.label),{className:"do"}),element("p",row.instruction),source);
  entry.append(done,body);
  return entry;
}

function render(records) {
  $("results").replaceChildren(...Object.entries(signs).flatMap(([type,{style,headline,when}]) => {
    const rows = records.flatMap((row,index) => row.type === type ? [renderRow(row,index)] : []);
    if (!rows.length) return [];
    const group = Object.assign(element("div",""),{className:"group"});
    const sign = Object.assign(element("div",""),{className:`sign ${style}`});
    const list = element("ul","");
    sign.append(element("b",type),element("strong",headline),element("span",when));
    list.append(...rows);
    group.append(sign,list);
    return [group];
  }));
}

$("items").addEventListener("input",syncPicks);
for (const pick of picks) pick.addEventListener("click",() => {
  const listed = lines();
  const next = listed.includes(pick.dataset.item)
    ? listed.filter(item => item !== pick.dataset.item)
    : [...listed,pick.dataset.item];
  if (next.length > 12) {
    status("Your list is full. Remove an item to add another.");
    return;
  }
  $("items").value = next.join("\n");
  status("");
  syncPicks();
});

$("sample").addEventListener("click", () => {
  $("items").value = sample.join("\n");
  syncPicks();
  $("inventory").requestSubmit();
});

$("inventory").addEventListener("submit", async event => {
  event.preventDefault();
  const items = lines();
  if (!items.length || items.length > 12 || items.some(item => item.length > 100)) {
    status("Enter 1 to 12 items, no more than 100 characters per line.");
    return;
  }
  setBusy(true);
  $("output").hidden = true;
  $("trace").replaceChildren();
  $("notes").replaceChildren();
  status("Checking NYC311 rules…");
  try {
    current = await planDisposal(items,{onEvent});
    render(current);
    $("output").hidden = false;
    $("guide").hidden = true;
    const manual = current.filter(row => row.route === "unknown").length;
    status(`${current.length} ${current.length === 1 ? "item" : "items"} checked. ${manual || "None"} ${manual === 1 ? "needs" : "need"} a manual lookup.`);
    $("results-title").focus();
  } catch (error) {
    status(error.message);
  } finally {
    setBusy(false);
  }
});

function approve({origin,purpose}) {
  const dialog = $("consent");
  $("origin").textContent = origin;
  $("purpose").textContent = purpose;
  dialog.returnValue = "no";
  return new Promise(resolve => {
    dialog.addEventListener("close",() => resolve(dialog.returnValue === "yes"),{once:true});
    dialog.showModal();
  });
}

$("handoff").addEventListener("click",async () => {
  setBusy(true);
  $("notes").replaceChildren();
  try {
    const notes = await loadHandoff(current.map(row => row.route),{approve,onEvent});
    $("notes").append(...notes.map(note => element("li",note)));
    status("Move-out reminders ready.");
    $("notes").setAttribute("tabindex","-1");
    $("notes").focus();
  } catch (error) {
    $("notes").append(element("li",error.message));
    status(error.message);
  } finally {
    setBusy(false);
  }
});

$("download").addEventListener("click",() => {
  const summary = current.map(row => `[ ] ${row.item} — ${row.label}\n    ${row.instruction}\n    ${row.source}`).join("\n\n");
  const url = URL.createObjectURL(new Blob([`CurbPlan — NYC move-out checklist\n\n${summary}\n`],{type:"text/plain"}));
  const link = Object.assign(document.createElement("a"),{href:url,download:"curbplan-checklist.txt"});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});
