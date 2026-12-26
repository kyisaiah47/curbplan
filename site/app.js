import {classify,preparation,rules} from "./rules.js";

const $ = id => document.getElementById(id);
let current = [];
const sample = ["queen mattress","wooden desk","TV","window air conditioner","unknown moving box"];
const element = (name,text) => Object.assign(document.createElement(name),{textContent:text});
const status = message => { $("status").textContent = message; };

const signs = {
  "Special collection":{style:"special",headline:"Arrange it first",when:"Before move-out day"},
  "Needs review":{style:"review",headline:"Look it up",when:"Before you set it out"},
  "Bulk trash":{style:"bulk",headline:"6 PM to midnight",when:"Evening before bulk trash day"},
  "Recycling":{style:"recycling",headline:"6 PM to midnight",when:"Evening before recycling day"}
};
const picks = [...document.querySelectorAll("[data-item]")];
const limit = 12;
const same = (left,right) => left.toLowerCase() === right.toLowerCase();
const lines = () => $("items").value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);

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
  if (next.length > limit) {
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

function check(items) {
  if (!items.length) return "The list is empty.";
  if (items.length > limit) return `The list holds up to ${limit} items.`;
  if (items.some(item => item.length > 100)) return "Keep each item under 100 characters.";
  return "";
}

function build(items) {
  current = items.map(item => {
    const route = classify(item);
    return {item,route,...rules[route]};
  });
  render(current);
  $("notes").replaceChildren(...preparation(current.map(row => row.route)).map(note => element("li",note)));
  $("output").hidden = !current.length;
  $("guide").hidden = Boolean(current.length);
  const manual = current.filter(row => row.route === "unknown").length;
  status(current.length
    ? `${current.length} ${current.length === 1 ? "item" : "items"} checked. ${manual || "None"} ${manual === 1 ? "needs" : "need"} a manual lookup.`
    : "Your list is empty.");
}

$("inventory").addEventListener("submit",event => {
  event.preventDefault();
  const items = lines();
  const problem = check(items);
  if (problem) {
    status(problem);
    return;
  }
  build(items);
  $("results-title").focus();
});

$("download").addEventListener("click",() => {
  const summary = current.map(row => `[ ] ${row.item} — ${row.label}\n    ${row.instruction}\n    ${row.source}`).join("\n\n");
  const url = URL.createObjectURL(new Blob([`CurbPlan — NYC move-out checklist\n\n${summary}\n`],{type:"text/plain"}));
  const link = Object.assign(document.createElement("a"),{href:url,download:"curbplan-checklist.txt"});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});

const look = items => items.map(item => {
  const category = classify(item);
  const {type,instruction,source} = rules[category];
  return {item,category,type,instruction,source};
});

function revise({add = [],remove = []}) {
  const before = lines();
  const missing = remove.filter(item => !before.some(line => same(line,item)));
  if (missing.length) return {ok:false,reason:`Not on the list: ${missing.join(", ")}.`,field:"remove"};
  const kept = before.filter(line => !remove.some(item => same(line,item)));
  const items = [...kept];
  for (const item of add.map(entry => entry.replace(/\s+/g," ").trim()).filter(Boolean)) {
    if (!items.some(line => same(line,item))) items.push(item);
  }
  if (items.length === before.length && items.every((item,index) => item === before[index])) {
    return {ok:false,reason:"That would not change the list.",field:"add"};
  }
  const problem = items.length ? check(items) : "";
  return problem ? {ok:false,reason:problem,field:"add"} : {ok:true,items};
}

// The assistant uses the same list, rules and rendering as the page's own controls.
export const page = Object.freeze({
  getState:() => ({
    list:look(lines()),
    limit,
    checklistShown:!$("output").hidden,
    arrangeFirst:preparation(lines().map(classify)),
    categories:Object.entries(rules).map(([category,{type,instruction,source}]) => ({category,type,instruction,source}))
  }),
  lookUp:items => ({results:look(items)}),
  checkChange:revise,
  changeList:change => {
    const result = revise(change);
    if (!result.ok) return result;
    $("items").value = result.items.join("\n");
    syncPicks();
    build(result.items);
    return {ok:true,list:look(result.items)};
  }
});
