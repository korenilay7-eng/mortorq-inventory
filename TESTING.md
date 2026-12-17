# Testing

## Run the tests

```bash
npm install
npm test              # 82 tests: timer rules, screens, item data
npm run test:rules    # 51 tests: tries to break the database rules (needs Java 21+)
```

Both run on every pull request too (`.github/workflows/ci.yml`).

| What's tested | Where | Examples |
|---|---|---|
| Borrowing rules | `src/loan.test.ts` | Not late at exactly 1 hour, late 1 second after. Can't extend twice. Items with their own times. |
| Screens | `src/components/*.test.tsx` | Says what's missing. Won't offer an item that's all out. Won't add an item we already have. Asks before removing one. |
| Item data | `tests/data.test.ts` | All 150 items are there, each with a photo. |
| Database rules | `tests/firestore.rules.test.ts` | Two people tap at the same moment for the last one. Faking a start time. A student opening the admin report. Making up a longer checkout time. Moving the "out" count without a checkout or return. |

## Check it by hand

Run `npm run demo`. Timers last 1 minute.

1. **Bad input.** Press Check out with nothing filled in. It should say what's missing.
2. **Extending.** Check out hammers and press Add 1 min. The timer should pass 1:00 and the button should disappear.
3. **Going overdue.** Wait for the timer to run out. The tag should turn red.
4. **The report.** Open Admin and sign in as Demo Admin. You should be under Not returned.
5. **Adding an item.** On the Admin page, open Inventory Config, press Add an item and add a heat gun with a photo. It should show up on Inventory with your photo (or a drawing of a box if you skip it), and you should be able to check it out. Adding it again should be refused.
6. **An item's own times.** Edit the Caliper to 30 minutes with a 15 minute extension, then check it out. The timer should start at 30:00, with an Add 15 min button. While it's out, you shouldn't be able to remove it.
7. **Not an admin.** Sign out, then sign in with any other made-up email. It should refuse you.

**No wifi** needs the online version, because the saved copy is off in the demo. Open the site, check something out, turn on airplane mode, close the app and open it again. The timer should still be running. Press I returned it, turn airplane mode off, and it should say it's returned.

## Phones, tablets and computers

A script opened every page at each size and checked that nothing runs off the side and that buttons are big enough to tap (44px).

| Device | Size | Result |
|---|---|---|
| Phone | 375 × 812 | Pass. Links move to the bottom of the screen. |
| Phone on its side | 812 × 375 | Pass |
| Tablet | 768 × 1024 | Pass |
| Tablet on its side | 1180 × 820 | Pass |
| Small laptop | 1280 × 720 | Pass |
| Computer | 1440 × 900 | Pass |

Sign-in was also tried on the live site: the pop-up on a tablet, and on a phone that blocks pop-ups (it goes to Google's page instead). Both reached Google's sign-in page. Later, Ilay finished signing in on the live site in a computer browser with pop-ups blocked, and came back to the Admin page with the report open.

## Motion

Checked in a browser with a script:
- Item cards come in one after another: 120 ms after opening Inventory, card 1 was almost in, card 5 had just started and card 13 hadn't started yet. All were fully in by 1.6 s.
- Under a mouse, a card grows 3% and lifts 4px with an orange border, and buttons grow 4%.
- On a phone, a tap doesn't leave a card stuck big.
- With "Reduce motion" turned on, nothing animates or grows.
- An empty name gives the error a small shake.
- The dropdowns (Item and Category) are our own, so their options can slide in one after another: 110 ms after opening, option 1 was almost in, option 4 was a third in and option 9 hadn't started. Mouse, keyboard (arrows, Enter, Escape, typing "dr" picks Drills) and phone taps all pick the right item, and a full checkout still works.
- On a phone the list stops above the bottom bar, and on a phone turned sideways it shrinks to fit the screen.
- Bug found while checking: on Inventory, the item cards covered the open Category list, because each animated card gets its own layer. Fixed by lifting an open list above everything after it.

## Signing in with an email

Tried in practice mode with made-up accounts: an email on the admin list still can't see anything until its link is opened, then the report loads right away. A wrong password is refused, and signing out and back in works. Real emails can only be checked on the live site.

## Bugs we found

| Bug | How it showed up | Cause | Fix |
|---|---|---|---|
| App opened blank with no wifi | Reloaded with the network off | The files were saved, but fetched with different headers than the page uses. The server's `Vary` header made the browser treat them as different files. | `ignoreVary` in `public/sw.js` |
| `npm run demo` crashed on Windows | Never reached the website | The setup script forced itself to quit while a connection was still closing | Let it end by itself |
| The report was refused right after confirming an email | Made a new admin account in practice mode | The app saw the email was confirmed a moment before the database did | Both now go by the same sign-in token (`src/admins.ts`) |
