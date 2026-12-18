# MorTorq Inventory

An inventory system that tracks everything in the Team 1515 shop and who has it right now. It works on computers, phones and tablets.

**Live site:** https://mortorq-inventory.web.app
**Team:** Ilay ([@korenilay7-eng](https://github.com/korenilay7-eng)) and Ivan ([@Ivan-Paige](https://github.com/Ivan-Paige)), MorTorq 1515, Beverly Hills High School

- **On a phone:** type your name, pick an item from the dropdown and get a timer. It's 1 hour, and you can add one more hour, once, unless an admin set different times for that item. If it isn't back in time, your name is flagged.
- **On the website:** browse all 150 items with photos and see what's checked out.
- **For admins:** sign in with Google, or an email and password, to see who hasn't returned what, clear late flags for a new season, add, change or remove items, and set how long each one can be borrowed.
- **On any device:** it's one website. On a phone or tablet, add it to the home screen and it opens like an app, even with no wifi.

Demo video: (https://youtu.be/_SecrTvUNl4)

| Inventory on a computer | Admin report |
|---|---|
| ![All items with photos, a search box and a category dropdown](docs/screenshots/inventory.jpg) | ![The admin report: one person flagged for a late item, one returned late](docs/screenshots/admin-report.jpg) |

| Picking an item on a phone | The timer |
|---|---|
| <img src="docs/screenshots/phone-dropdown.jpg" alt="The item dropdown open on a phone, with photos and categories" width="300"> | <img src="docs/screenshots/phone-timer.jpg" alt="A checkout timer on a phone with 57 seconds left in practice mode" width="300"> |

## Who uses it

| Who | When | What for |
|---|---|---|
| Anyone in the shop | Build season | Checking out tools and parts |
| Pit crew | Between matches | Finding out if a tool is in the pit before hunting for it. Works with no wifi. |
| Leads and mentors | End of the day, pack-up | Seeing who still has what before the trailer leaves |

## Try it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer (we use 24) and [Java](https://adoptium.net) 21 or newer (it runs the practice database).

```bash
npm install
npm run demo
```

Open http://localhost:5173. This uses a pretend database on your own computer, so you can't break anything. **Timers last 1 minute instead of 1 hour**, so you can watch something go overdue. To see the reports, open Admin, sign in and choose Demo Admin.

## Run the tests

```bash
npm test             # timer, flag, form and dropdown tests
npm run test:rules   # database security rules, against the practice database (needs Java)
npm run typecheck    # TypeScript checks the whole project
```

What each test proves, and the steps to check it by hand, are in [TESTING.md](TESTING.md).

## Put it online

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) (the free plan is enough) and add a web app to it.
2. Under Authentication, turn on Google and Email/Password sign-in. Under Firestore Database, create a database.
3. Copy `.env.example` to `.env.local` and fill it in from Project settings. For `VITE_FIREBASE_AUTH_DOMAIN`, use your site's own address (`your-project.web.app`), not `firebaseapp.com`: iPhones and iPads block sign-in that goes through a different address. Then add `https://your-project.web.app/__/auth/handler` as an authorized redirect URI on the web client in Google Cloud Console, under APIs & Services, Credentials.
4. Run `npx firebase login`, then `npx firebase use --add` and pick your project.
5. Run `npm run deploy`. It prints the website's address.
6. Make yourself the first admin: in the console, under Firestore Database, start a collection called `admins` and add a document whose ID is your email in lowercase.
7. Open the site, sign in on the Admin page and press **Load items**.

**On a phone:** open the address. On iPhone, tap Share, then Add to Home Screen. On Android, tap the menu, then Install app.

## Where things are

| File | What it does |
|---|---|
| `src/loan.ts` | The borrowing rules: when it's due, when it's late, who can extend |
| `firestore.rules` | What the database allows, and who can read what |
| `src/checkouts.ts`, `src/items.ts`, `src/admins.ts` | Everything that talks to the database |
| `src/pages/` | The three screens: check out, inventory, admin |
| `src/components/` | Pieces of the screens, like the timer card and the dropdown (`Picker.tsx`) |
| `src/style.css` | How it looks, the phone layout and the animations |
| `public/sw.js` | Saves the app on the phone so it opens with no wifi |
| `data/inventory.json` | The items from the team spreadsheet |

More: [why it's built this way](DESIGN.md), [how it's tested](TESTING.md), [who built what](CONTRIBUTING.md), [how we used AI](AI_LOG.md).
