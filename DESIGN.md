# CurbPlan design

A moving-truck-yellow street. Items stand on a curb, the road below carries the one main button, and each answer is a street sign that says what to do in words as well as color.

## References opened, and what each one changed

- [Cal.com on WebInspoo](https://webinspoo.com/inspiration/cal): a very large plain headline and one dark main button. CurbPlan opens with "What goes to the curb?" and a single main action.
- [LoadUp junk removal](https://goloadup.com/): a short headline, a high-contrast button, and services sorted by item. CurbPlan lets renters tap the item they have.
- [NYC Sanitation, large items](https://www.nyc.gov/site/dsny/collection/get-rid-of/large-items.page): trash day versus recycling day is the split that matters. Results are grouped that way. We avoid the city's green so CurbPlan doesn't look official.
- [Recology, What Goes Where](https://www.recology.com/recology-san-francisco/what-goes-where/): every destination has a color and a written name. Our four signs do the same.
- [GOV.UK, Register to vote](https://www.gov.uk/register-to-vote): a plain explanation, then one start action.
- [Stripe API reference](https://docs.stripe.com/api/charges/create): the call sits beside its response. The Agent network page uses this for its live run.

## Look

- Type: Overpass, based on US road-sign lettering, with Overpass Mono for code. Both are self-hosted under the Open Font License.
- Colors: yellow `#ffc71f`, ink `#1d2326`, page `#eef0f0`, white. Signs: black for bulk trash, blue `#0b4f9e` for recycling, red `#b3241c` for special collection, dashed black for a manual lookup.
- Layout changes at 60rem, 46rem and 34rem.

## Pictures

Original pictures, made with Codex ImageGen. All seven are in `site/images/` and in use. `preview.jpg` there is a capture of the real start screen, for link previews.

Six objects for the item row. One object per file, straight-on view, standing on the bottom edge of the frame with no floor or cast shadow, transparent background, no text or logos. They sit on `#ffc71f`, so avoid yellow objects. About 600 px wide, shown at 74 to 130 px tall, so keep shapes bold and detail low.

| File | Object |
| --- | --- |
| `mattress.webp` | Queen mattress on its side, sealed in a clear plastic bag |
| `couch.webp` | Two-seat couch, brick red |
| `desk.webp` | Wooden desk with drawers |
| `shelf.webp` | Metal shelf unit |
| `tv.webp` | Flat-screen TV on its stand |
| `air-conditioner.webp` | Window air conditioner |

One wide scene, `curb-evening.webp`, 1942 x 809: a New York residential block at dusk with a bagged mattress and a few pieces of furniture set neatly at the curb. No people, readable signs or city logos. It goes under the four signs, above the 6 PM to midnight set-out time. Keep the main objects in the middle half so the phone crop works.
