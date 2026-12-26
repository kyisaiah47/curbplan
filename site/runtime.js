import { classify, preparation, rules } from "./rules.js";

const base = new URL(".", import.meta.url);
const remoteOrigin = "https://raw.githubusercontent.com";
const routes = Object.keys(rules);
const capability = new Map([
  ["lookup_rule", {effect:"read", execute:({route}) => rules[route]}],
  ["move_preparation", {effect:"read", execute:({routes}) => preparation(routes)}]
]);

function validate(value, schema) {
  const valid = schema && (
    (schema.type === "object" && value && typeof value === "object" && !Array.isArray(value) &&
      (schema.required ?? []).every(key => Object.hasOwn(value, key)) &&
      Object.entries(value).every(([key, entry]) => Object.hasOwn(schema.properties, key) && validate(entry, schema.properties[key]))) ||
    (schema.type === "array" && Array.isArray(value) && value.length >= (schema.minItems ?? 0) &&
      value.length <= (schema.maxItems ?? 12) && value.every(entry => validate(entry, schema.items))) ||
    (schema.type === "string" && typeof value === "string" && value.length >= (schema.minLength ?? 0) &&
      value.length <= (schema.maxLength ?? 100) && (!schema.enum || schema.enum.includes(value)))
  );
  return Boolean(valid);
}

export function parseNetwork(document, front, external = []) {
  if (!document?.metadata?.description || !Array.isArray(document.tools) || document.tools.length > 16) {
    throw Error("Invalid agent network.");
  }
  const agents = new Map();
  for (const agent of document.tools) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(agent?.name ?? "") || agents.has(agent.name) ||
        !agent.function?.description || agent.function.parameters?.type !== "object" ||
        !Array.isArray(agent.tools) || agent.tools.length > 10 || Object.hasOwn(agent, "class")) {
      throw Error("Invalid or unsupported agent definition.");
    }
    agents.set(agent.name, agent);
  }
  if (!agents.has(front)) throw Error("The network does not have its declared front agent.");
  const visit = (name, stack = []) => {
    if (stack.includes(name)) throw Error("The network contains a cycle.");
    if (stack.length > 4) throw Error("The network exceeds its depth limit.");
    for (const child of agents.get(name).tools) {
      if (agents.has(child)) visit(child, [...stack, name]);
      else if (!capability.has(child) && !external.includes(child)) throw Error("Unknown agent or site action.");
    }
  };
  for (const name of agents.keys()) visit(name);
  return agents;
}

async function getJson(url) {
  const result = await fetch(url, {
    credentials:"omit", redirect:"error", referrerPolicy:"no-referrer", signal:AbortSignal.timeout(5000)
  });
  if (!result.ok) throw Error(`Could not load ${url.pathname} (HTTP ${result.status}).`);
  const body = await result.text();
  if (body.length > 40000) throw Error("Agent artifact is too large.");
  return JSON.parse(body);
}

function openNetwork(agents, signal) {
  let calls = 0;
  return async function invoke(name, input, runner, caller) {
    if (++calls > 28) throw Error("Agent call limit reached.");
    const agent = agents.get(name);
    if ((caller && !caller.tools.includes(name)) || !agent || !validate(input, agent.function.parameters)) {
      throw Error("The agent call did not match its declared input.");
    }
    signal({name, description:agent.function.description, type:"agent"});
    const use = (action, args) => {
      if (++calls > 28) throw Error("Site action limit reached.");
      const schema = action === "lookup_rule"
        ? {type:"object",properties:{route:{type:"string",enum:routes}},required:["route"]}
        : {type:"object",properties:{routes:{type:"array",items:{type:"string",enum:routes}}},required:["routes"]};
      const handler = capability.get(action);
      if (!agent.tools.includes(action) || handler?.effect !== "read" || !validate(args, schema)) {
        throw Error("The site action is unavailable.");
      }
      signal({name:action, description:"Read a registered browser capability.", type:"action"});
      return handler.execute(args);
    };
    return runner(agent, use);
  };
}

const localModel = Object.freeze({
  id:"curbplan-router-v1",
  dispatch:item => {
    const route = classify(item);
    const specialist = ["furniture","metal","mattress"].includes(route) ? "bulk" : route;
    return {route,specialist};
  }
});

export async function planDisposal(items, {onEvent = () => {}, router = localModel} = {}) {
  const manifest = await getJson(new URL("agent-manifest.json", base));
  const definition = manifest.networks.find(entry => entry.name === "curbplan");
  const network = await getJson(new URL(definition.hocon, base));
  const agents = parseNetwork(network, definition.front_man, ["handoff"]);
  const invoke = openNetwork(agents, onEvent);

  return invoke(definition.front_man, {items}, async planner => {
    const result = [];
    for (const item of items) {
      const {route,specialist} = await router.dispatch(item);
      const rule = await invoke(specialist, {route}, (_, use) => use("lookup_rule",{route}), planner);
      result.push({item, route, ...rule});
    }
    return result;
  });
}

export async function loadHandoff(routeCodes, {approve, onEvent = () => {}}) {
  const links = await getJson(new URL("links.json", base));
  const target = new URL(links.networks.curbplan.handoff);
  if (target.protocol !== "https:" || target.origin !== remoteOrigin || target.search || target.hash ||
      target.username || target.password) throw Error("This peer origin is unavailable.");
  const peerBase = new URL(".", target);
  async function readWithConsent(url, purpose) {
    if (url.origin !== remoteOrigin || !await approve({origin:url.origin,purpose})) {
      throw Error("Peer contact declined.");
    }
    onEvent({name:url.hostname,description:purpose,type:"peer"});
    return getJson(url);
  }
  const name = target.pathname.split("/").pop();
  const peer = await readWithConsent(new URL("agent-manifest.json", peerBase), "Read the handoff peer’s public manifest");
  const record = peer.networks?.find(candidate => candidate.name === name);
  if (!record) throw Error("The peer does not publish that exact network.");
  const network = await readWithConsent(new URL(record.hocon, peerBase), "Load the public handoff network definition");
  const agents = parseNetwork(network, record.front_man);
  const invoke = openNetwork(agents, onEvent);
  return invoke(record.front_man, {routes:[...new Set(routeCodes)]}, (_, use) =>
    use("move_preparation",{routes:[...new Set(routeCodes)]}));
}
