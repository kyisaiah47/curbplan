import {page} from "./app.js";

const names = description => ({
  type:"array",minItems:1,maxItems:12,items:{type:"string",minLength:1,maxLength:100},description
});

export function registerActions(actions) {
  actions.register({
    name:"get_checklist",
    description:"Read the visitor's current list on this page, with each item's category, instruction and NYC311 link, what to arrange first, and every category CurbPlan covers. Call it before answering about the visitor's list, and again in each turn that needs it: the visitor can also edit the list.",
    effect:"read",
    inputSchema:{type:"object",properties:{},additionalProperties:false},
    execute:() => page.getState()
  });
  actions.register({
    name:"look_up_items",
    description:"Look up the NYC311-backed rule for up to 12 items. Returns each item's category, instruction and source link. It matches plain English names, such as \"wooden desk\" or \"TV\". The category \"unknown\" means no rule matched. Does not change the visitor's list.",
    effect:"read",
    inputSchema:{type:"object",additionalProperties:false,required:["items"],properties:{items:names("Plain names, one per item.")}},
    execute:({items}) => page.lookUp(items)
  });
  // The visitor could undo this, but the spec wants a yes before an agent changes
  // something. "irreversible" is the label that makes the runtime ask.
  actions.register({
    name:"change_list",
    description:"Add items to the visitor's list on this page, remove items from it, or both, and show the new checklist. Call it only when the visitor asks. Use the plain names sorter looked up. To remove an item, first call website_get_checklist in the same turn and copy its exact text. The browser asks the visitor to confirm. Returns the new list, or ok false with a reason.",
    effect:"irreversible",
    inputSchema:{type:"object",additionalProperties:false,properties:{add:names("Items to add."),remove:names("Items to remove, exactly as listed.")}},
    execute:change => page.changeList(change)
  });
}
