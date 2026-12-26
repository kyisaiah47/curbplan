// Uses the official runtime and the real page code with a scripted model. No AI provider
// is called. Run from the repository root: node --test tests/curbplan.test.mjs
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {ActionRegistry} from "../site/runtime/actions.js";
import {AgentNetwork,validateNetwork} from "../site/runtime/kernel.js";
import {runAgent} from "../site/runtime/runner.js";
import {TraceBus} from "../site/runtime/trace.js";
import {ScriptedModel} from "./scripted_model.mjs";
import {StubDocument} from "./stub_document.mjs";

const base = "http://localhost:8080";
const file = path => readFile(new URL(`../site/${path}`,import.meta.url),"utf8");
globalThis.document = StubDocument.fromHtml(await file("index.html"),`${base}/`);
document.provide("[data-item]",[]);
const {registerActions} = await import("../site/site-actions.js");
const {page} = await import("../site/app.js");
const {AssistantMount} = await import("../site/site.js");
const manifest = JSON.parse(await file("agent-manifest.json"));
const config = JSON.parse(await file("curbplan.network.json"));
const box = document.getElementById("items");

async function run(steps,confirm) {
  const actions = new ActionRegistry();
  await registerActions({register:actions.register.bind(actions,{base,network:"curbplan"})});
  const network = new AgentNetwork(config,"curbplan");
  const llm = new ScriptedModel(steps);
  const answer = await runAgent({
    network,manifest,actions,llm,baseOrigin:base,displayOrigin:"localhost:8080",trace:new TraceBus(),
    isTop:true,frontMan:network.findFrontMan(),history:[],confirmWebsiteActions:confirm
  },network.findFrontMan(),{request:"test"});
  return {llm,answer};
}

test("the network is valid and planner answers first",() => {
  const network = new AgentNetwork(config,"curbplan");
  validateNetwork(network);
  assert.equal(network.findFrontMan(),"planner");
});

test("sorter looks items up with the page's rules",async () => {
  const {llm} = await run([
    {tool:"sorter",arguments:{request:"gaming tower, mystery box"}},
    {tool:"website_look_up_items",arguments:{items:["desktop computer","mystery box"]}},
    {text:"Sorted."},{text:"Done."}
  ]);
  const found = JSON.stringify(llm.calls[2].messages);
  assert.match(found,/electronics/);
  assert.match(found,/unknown/);
  assert.ok(!llm.toolNames(1).includes("website_change_list"));
});

test("a declined change leaves the list alone",async () => {
  box.value = "couch";
  await run([{tool:"website_change_list",arguments:{add:["TV"]}},{text:"Kept."}],async () => false);
  assert.equal(box.value,"couch");
});

test("an approved change updates the list and the checklist",async () => {
  box.value = "couch";
  let asked = 0;
  await run([{tool:"website_change_list",arguments:{add:["TV"],remove:["Couch"]}},{text:"Changed."}],async () => {
    asked += 1;
    return true;
  });
  assert.equal(asked,1);
  assert.equal(box.value,"TV");
  assert.equal(document.getElementById("output").hidden,false);
});

test("the page refuses changes that cannot work",() => {
  box.value = "couch";
  assert.equal(page.checkChange({remove:["piano"]}).ok,false);
  assert.equal(page.checkChange({add:["COUCH"]}).ok,false);
  assert.equal(page.checkChange({add:Array.from({length:12},(_,index) => `item ${index}`)}).ok,false);
  assert.match(AssistantMount.reviewDetails("change_list",{remove:["piano"]}).refusal,/piano/);
});

test("every item on the page's buttons matches a rule",async () => {
  const items = [...(await file("index.html")).matchAll(/data-item="([^"]+)"/g)].map(match => match[1]);
  const found = page.lookUp([...items,"couches","metal shelves"]).results.map(({category}) => category);
  assert.deepEqual(found,["mattress","furniture","furniture","metal","electronics","cooling","furniture","metal"]);
});

test("slang for a computer matches the electronics rule",() => {
  assert.deepEqual(page.lookUp(["old gaming tower","mini fridge","mystery box"]).results.map(item => item.category),["electronics","cooling","unknown"]);
});
