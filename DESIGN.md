# Design

## The problem

Tools and parts leave the shop shelves and nobody knows who has them. In the shop that wastes time. At a competition, with minutes between matches, hunting for the torque wrench can mean going out with a loose battery terminal.

**Who it's for:** anyone in the shop checking out tools during build season, the pit crew finding out whether a tool is in the pit between matches, and leads and mentors checking who still has what at pack-up. Admins (leads and mentors) also set up items and clear late flags.

A sign-out sheet only works if people fill it in, so checking out has to be faster than not bothering: one name (remembered after the first time), one dropdown, one tap.

## How it fits together

```mermaid
flowchart LR
    Phone[Phone app] --> Rules
    Site[Inventory website] --> Rules
    Admin[Admin report] --> Rules
    Rules{firestore.rules} --> DB[(Firestore database)]
```

It's one web app. Phones can install it, so we don't need an app store. There's no server of our own: the app talks straight to Firestore, Google's database, and `firestore.rules` decides what's allowed. Those rules run on Google's side, so nobody can skip them by editing the page.

## Choosing where the data lives

| | Firebase (picked) | Supabase (in our class lessons) | Google Sheet with a form |
|---|---|---|---|
| **Admin by email** | Google sign-in is built in | Google sign-in needs extra setup with Google | Share the sheet with admins |
| **No wifi in the pit** | Built in: saves wait on the phone | We'd write our own queue, like the scouting app does | Doesn't work |
| **Two people want the last one** | The rules refuse the second | SQL refuses the second | Both get it |
| **Left alone over a break** | Keeps running | Free projects pause after a week | Keeps running |
| **Cost to us** | Security rules are a new language to learn. No SQL. | We already know some of it | Nothing to learn |

No wifi and pausing decided it. A pit tool that needs good signal, or that's asleep after winter break, won't get used.

## Choosing a phone app

| | Installable website (picked) | App store app |
|---|---|---|
| iPhone and Android | Same code | Extra work for each |
| Cost | Free | Apple charges $99 a year |
| Updates | Next time you open it | Wait for review |
| Alerts when it's closed | No | Yes |

We gave up alerts. See the limits below.

## Other decisions

**A flag is worked out, not saved.** We store when something was taken and whether it was extended. "Overdue" is just comparing that to the clock (`isOverdue` in `src/loan.ts`). Saving a flag would need a server awake at the right minute, and if it missed, the flag would be wrong. This can't miss.

**The "out" count only moves with a real checkout or return.** Each save that moves it also writes that checkout's ID on the item (`lastCheckout`). The rules look that checkout up: +1 needs a brand new checkout for this item, and -1 needs one of this item's checkouts to be returned in the same save. A return only needs the checkout's own ID, so things checked out before this rule can still be returned.

**Clearing a flag keeps the record.** An admin can clear one person's flags, or everyone's for a new season. The checkout gets marked as cleared instead of deleted, so the history stays. Something still out can't be cleared, only returned. Ivan asked for this in review.

**Loading the starting items never replaces one.** It asks the server which items exist and only adds the missing ones, so it can't reset how many are out. Ivan spotted that risk in review.

**Start times come from the server.** Otherwise changing your phone's clock would buy you more time. The rules refuse any checkout or return whose time isn't the server's own.

**Only admins can list checkouts.** Names of people who are late shouldn't be public. A phone can look up its own checkout because it knows that checkout's random ID.

**Most items have no count, so they have no limit.** Only 7 of the 150 items had a number on our spreadsheet. We store the rest as "not counted" instead of guessing 1, which would block the second person from taking a screwdriver. Admins can add counts.

**Each item can have its own times.** Everything starts at 1 hour plus a 1-hour extension, and an admin can change both for any item. A checkout keeps a copy of the times from when it started, so changing an item never moves a timer that's already running. The rules check that the copy matches the item, or someone could give themselves a week.

**Nothing that's checked out can be removed.** Returning it needs the item to still be there.

**Photos admins add are saved inside the item.** Firebase's file storage needs a paid plan. So the app crops each photo to 400 × 400, which makes it around 20 KB, and saves it as text with the item. Every phone downloads all of them, so this would get slow with hundreds of added photos.

**Admins can use a password instead of Google.** School computers may block personal Google accounts. Anyone can type any email when making an account, so a new one can't see anything until the link we email is opened. The database rules check that too.

**No login for students.** The team wanted to just type a name. Faster, but see the limits.

**React and TypeScript**, the same as the class scouting app, so next year's team can maintain it. React also makes names safe to show: someone who types code as their name just sees it as text.

## Acceptance criteria

From our kickoff issue, and where each one stands at v1.0:

| Criterion | Met? | Where |
|---|---|---|
| Type your name and pick an item from a dropdown | Yes | `src/components/CheckOutForm.tsx` |
| A 1-hour timer, with one 1-hour extension | Yes. Admins can also change both for any item. | `src/loan.ts`, `firestore.rules` |
| Flag people who don't return things on time | Yes | `isOverdue` in `src/loan.ts`, the admin report |
| Only admins see the reports | Yes. Enforced by the database rules, not just hidden. | `firestore.rules`, `src/admins.ts` |
| A photo of each item | Partly. All 150 have one, but it shows the kind of item, not ours. Admins can replace any photo with a real one in Inventory Config. | `public/items/`, `src/components/ItemForm.tsx` |
| Works on phones and computers | Yes, tested at six screen sizes | TESTING.md |

## Known limits

- **You can type someone else's name.** Logins would fix it, but slow everyone down.
- **Your phone won't buzz when time runs out.** That needs a paid Firebase plan. The timer is only visible with the app open.
- **Returning with no wifi counts when the phone reconnects,** so it can look late when it wasn't.
- **With no wifi, two phones can both take the last one.** The second is cancelled when it reconnects.
- **Only open a confirmation email you asked for.** If someone else signs up with an admin's email and the admin opens the link, that person gets in.
- **The photos show the kind of item,** not our exact one.
