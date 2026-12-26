import {loadHandoff,planDisposal} from "./runtime.js";

const $ = id => document.getElementById(id);
let current = [];
const sample = ["queen mattress","wooden desk","TV","window air conditioner","unknown moving box"];
const element = (name,text) => Object.assign(document.createElement(name),{textContent:text});
const status = message => { $("status").textContent = message; };
const onEvent = event => $("trace").append(element("li",`${event.name} · ${event.description}`));

function setBusy(busy) {
  for (const id of ["run","sample","handoff","download"]) $(id).disabled = busy;
}

function render(records) {
  $("results").replaceChildren(...records.map(row => {
    const card = element("li","");
    const badge = element("span",row.type);
    badge.className = "kind";
    const source = element("a",row.sourceName + " ↗");
    source.href = row.source;
    card.append(badge,element("h3",row.item),element("p",row.label),element("p",row.instruction),source);
    return card;
  }));
}

$("sample").addEventListener("click", () => {
  $("items").value = sample.join("\n");
  $("inventory").requestSubmit();
});

$("inventory").addEventListener("submit", async event => {
  event.preventDefault();
  const items = $("items").value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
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
    status(`${current.length} items checked. ${current.filter(row => row.route === "unknown").length} need a manual lookup.`);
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
