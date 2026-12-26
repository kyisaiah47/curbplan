const city = code => `https://portal.311.nyc.gov/article/?kanumber=${code}`;
export const rules = Object.freeze({
  mattress: {label:"Seal for bulk trash", type:"Bulk trash", instruction:"Seal it in a plastic bag. Use any color except red or orange. Set it out from 6 PM to midnight the evening before your bulk trash collection day.", source:city("KA-02378"), sourceName:"NYC311 mattress rules"},
  furniture: {label:"Set out for bulk trash", type:"Bulk trash", instruction:"For a large non-recyclable furniture item, use the curb from 6 PM to midnight on the evening before your bulk trash collection day. Up to six bulk items per collection day.", source:city("KA-01969"), sourceName:"NYC311 bulk item rules"},
  metal: {label:"Set out for recycling", type:"Recycling", instruction:"For large metal or rigid plastic items, use the curb from 6 PM to midnight on the evening before your recycling collection day.", source:city("KA-01969"), sourceName:"NYC311 bulk item rules"},
  electronics: {label:"Use an electronics collection option", type:"Special collection", instruction:"Check NYC311 for a drop-off or collection option. If it still works, the city also lists donation options.", source:city("KA-02385"), sourceName:"NYC311 electronics options"},
  cooling: {label:"Check for an appointment", type:"Special collection", instruction:"NYC311 requires an appointment for appliances containing CFC gas, such as certain air conditioners and refrigerators. Use the official page to check your appliance and see the booking steps.", source:city("KA-01792"), sourceName:"NYC311 cooling appliance rules"},
  unknown: {label:"Check this item with NYC311", type:"Needs review", instruction:"CurbPlan could not match this item to a supported rule. Check NYC311 before setting it out.", source:"https://portal.311.nyc.gov/", sourceName:"Search NYC311"}
});

const supported = [
  ["mattress",/\b(mattress(?:es)?|box springs?|futons?)\b/],
  ["cooling",/\b(air conditioners?|a\/c|ac units?|refrigerators?|fridges?|freezers?|dehumidifiers?)\b/],
  ["electronics",/\b(tvs?|televisions?|monitors?|laptops?|computers?|gaming (?:towers?|pcs?|rigs?)|printers?|tablets?)\b/],
  ["metal",/\b(metal|rigid plastic)\b.*\b(?:(?:desk|chair|bookcase|table|cabinet|bed frame)s?|shelf|shelves|shelving)\b/],
  ["furniture",/\b(couch(?:es)?|sofas?|armchairs?|wooden (?:(?:desk|chair|table|cabinet|bed frame)s?|shelf|shelves)|upholstered chairs?|dressers?)\b/]
];

export function classify(item) {
  const matches = supported.filter(([,pattern]) => pattern.test(item.toLowerCase()));
  return matches.length === 1 ? matches[0][0] : "unknown";
}

export function preparation(routes) {
  const notes = [];
  if (routes.includes("cooling")) notes.push("Check the appliance and arrange the NYC311 appointment first if it is required.");
  if (routes.includes("electronics")) notes.push("Pick an electronics drop-off or collection option before move-out day.");
  if (routes.includes("mattress")) notes.push("Get a mattress bag before the evening you set it out.");
  if (routes.includes("unknown")) notes.push("Look up the unrecognized items before putting them out.");
  if (routes.some(route => ["furniture","metal","mattress"].includes(route))) notes.push("Confirm your building’s collection days before choosing a set-out night.");
  return notes;
}
