# AI log

## 2026-12-11: building the app

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** A website and phone app for our inventory spreadsheet. Type your name, pick from a dropdown, get a 1-hour timer with a 1-hour extension, flag people who don't return things, show the reports to admin emails, and find a photo of each item. Then we gave it this assignment and our team size and told it to follow them.
- **What it did:** Wrote the first version of all the code, the tests and these documents, and found the photos. It chose Firebase and the overall design, and explained why in DESIGN.md.
- **What it got wrong, and how that was caught:**
  - Its first offline version opened to a blank page. It had looked right in the code. Reloading with the network off showed it.
  - Its demo script crashed on Windows the first time it ran.
- **What it left out on purpose:** Two things on the spreadsheet, "Flamethrower" and "Knife collection", because the sheet says they're unconfirmed.
- **What we kept, changed or rejected, and why:** Ivan: "The first version very closely matched what I wanted originally. Originally, I wanted a website that anyone in MorTorq could use on their phone or computer that would easily allow people to check out and return parts. One thing that was pretty difficult to implement that I'm glad we kept was the huge list of parts. To get it, we made a voice memo of Wolf walking around the shop and telling us each part one by one. It was such a hassle, but the specificity that we got with the parts list makes sure that no one gets confused with what part they're using."

## 2026-12-11: putting it online

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Set up the Firebase project, publish the site and turn on Google sign-in for admins.
- **What it did:** Published the site, turned on sign-in and added the first admin.
- **What it got wrong, and how that was caught:** The live site had no items on it. Ilay opened it and asked where they were. Claude then loaded all 150.
- **What we kept, changed or rejected, and why:** Ilay: "The database was empty, so we had to load all the items to fix it. This mattered a LOT, because the entire point of this website is to help our team using the most accurate data we could get."

## 2026-12-11: phones, tablets and computers

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Make sure it works on computers, phones and tablets.
- **What it did:** Measured every page at six screen sizes. Made admin sign-in work when a phone blocks pop-ups, and fixed buttons that stayed shaded after a tap.
- **What we kept, changed or rejected, and why:** Ivan: "Yes, the website feels and works great. I really enjoy the clean design of the search function because it makes it easy to find the exact part that you want. I think that we can use this throughout the whole season, and especially while building. In the rush of the last few weeks before comp, things get really hectic and sometimes parts aren't looked after carefully and go missing. So, this organized system is really useful to keep everything in place. Something I'd still like to change is to add more total items for some parts, so we know exactly how many are in the shop."

## 2026-12-11: animations and our own dropdown

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Make the site more interactive: things appear smoothly one after another, and grow when you hover over them.
- **What it did:** Added the animations. It said a normal dropdown list can't be animated and offered to build one, and we said yes.
- **What it got wrong, and how that was caught:** A browser test showed the item cards covering the open Category list, and the list running off the screen on a phone turned sideways. Both were fixed.
- **What we kept, changed or rejected, and why:** Kept. Ilay: "I really like when a website is interactive, so I wanted ours to be like that. That's why I added animations when you open a tab, a dropdown and so on. I'm really happy with how it turned out."

## 2026-12-11: README and screenshots

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Add what the README was missing.
- **What it did:** Added the live link, team, screenshots and test steps.
- **What it got wrong, and how that was caught:** Admin sign-in was broken in practice mode. Taking the admin screenshot showed it, and it was fixed.
- **What we kept, changed or rejected, and why:** Ivan: "I think that since we put the website really front and center in the README, it will be very easy to find. Maybe we could put it higher to make it easier to find for people who don't know GitHub well, so maybe I would change the order of the information."

## 2026-12-16: Inventory Config

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Let admins add items to the inventory. Its first version had no photos, so Ilay asked for a way to add one. Then Ilay said "Add item" was the wrong idea and asked for an Inventory Config section instead, where admins add and remove items and set the checkout and extension time for each one.
- **What it did:** Wrote Inventory Config, its tests, a photo picker that shrinks the picture, and a drawing for items that have no photo. Changed the database rules so each checkout has to use its item's own times, and so only admins can remove items.
- **What we kept, changed or rejected, and why:** Ilay changed the admin page a lot, because admins should get a reasonable amount of customization. That meant rejecting the add-only version and asking for Inventory Config instead.

## 2026-12-16: signing in with an email

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Let admins sign in with an email and password, because school accounts may not work with our site and the district blocks adding personal Google accounts.
- **What it did:** Added the sign-in form, new accounts, password resets, and a check that people own the email they type.
- **What it got wrong, and how that was caught:** The report was refused right after a new admin confirmed their email. Trying it in practice mode showed it, and it was fixed.
- **What we kept, changed or rejected, and why:** Changed. Ilay: "Our school blocks signing in to websites it doesn't approve with school emails, and you can only have your school email connected to Google. Having Google as the only option didn't work well, so I added signing in with your email without having to be signed in to Google."

## 2026-12-16: changes from Ivan's review

- **Tool:** Claude Code (Claude Opus 5.5)
- **What we asked for:** Do what Ilay promised in the review replies: let admins clear flags (#11), make loading the starting items safer (#9), and replace the broken picture icon (#12).
- **What it did:** Added clearing flags for one person or a whole new season, made loading items skip any that already exist, and recolored the box drawing.
- **What we kept, changed or rejected, and why:** Ilay looked at four designs for a missing photo, turned down the category icon Claude recommended, and chose the box on a reddish background. Ilay: "Ivan asked what shows when an image doesn't load. I decided to rework it to have a nice reddish background with a cube icon, to fit our website's style."

## 2026-12-17: fixing the "out" count

- **Tool:** Claude Code
- **What I asked for:** While reviewing #8, I found that anyone could change an item's "out" count by one without checking it out or returning it. I asked Claude to fix it by saving the checkout's ID on the item in the same save and having the rules look that checkout up. I asked that things checked out before the update still be returnable, that admins can still edit items and press Mark returned, and for tests that try to cheat.
- **What it did:** Changed `firestore.rules` so "out" only goes up with a brand new checkout for that item, and only goes down when one of that item's checkouts is returned in the same save. Changed `src/checkouts.ts` to save the checkout's ID on the item (`lastCheckout`). Added 12 database rule tests, and updated DESIGN.md and TESTING.md. Merged in #18, which touched the same files, and kept both sides of each conflict.
- **What it got wrong, and how that was caught:**
  - Adding `lastCheckout` would have made the admin item form ask for it too. It was caught by checking every place that uses the item type, and fixed so admins never set it.
  - One new test ("can't change anything else at the same time") passes even with the old rules, so it doesn't prove the fix. This was found by running the new tests against the old rules. The six cheating tests failed there, which shows they catch the bug.
  - It couldn't push at first, because the Claude GitHub App wasn't approved on our repo. It pushed and opened #19 once Ilay approved it.
  - Phones with the old version of the site still open will have checkouts and returns refused until they reopen the app with wifi.
  - Admin sign-in couldn't be tested in a browser from Claude's session, so pressing Mark returned was only checked by a database rule test.
- **What I kept, changed or rejected, and why:** Ivan: "I really liked Claude's fix for the `out` count problem. It writes the checkout's ID in `lastCheckout`, so the database rules don't let anyone change an item's `out` count by one without a real checkout or return. It worked well, and Ilay and I couldn't find a big fault, so we decided to use Claude's code."

## 2026-12-17: understanding the project, and a feature we didn't add

- **Tool:** Claude Code
- **What I asked for:** A full walkthrough of how the project works and why each file is where it is, so I could understand all of it. Then I asked about fixing one of the known limits in DESIGN.md to add more code before the deadline.
- **What it did:** Explained the whole app. Warned that with the deadline close, the missing deliverables (release, video link, CONTRIBUTING) mattered more than new code. When I asked anyway, it wrote a feature that saves the phone's own time when something is returned with no wifi, so admins can see when a late return was really on time. It ran the tests and made 5 commits on a branch in its own session.
- **What it got wrong, and how that was caught:**
  - It said PR #20 wasn't merged yet. It was, and fetching `main` again showed it.
  - Its first draft of the acceptance criteria in DESIGN.md was guessed from this log, because it couldn't read our issues at first. Once it could, it compared the draft with the kickoff issue (#1). The list was different, so it rewrote the section to match the issue. That's also how we noticed the "Download report" button from the kickoff plan was never built.
- **What I kept, changed or rejected, and why:** Rejected the feature. The branch was deleted without being pushed. Ivan: "I decided not to add new code at the end. I'd have needed to understand every line of a change I didn't write, and finishing the release and the documents mattered more. It's listed as a next step in the v1.0 release instead."
- **Also used for:** Checking the repo against the rubric, and drafting the last changes to CONTRIBUTING.md and DESIGN.md and the v1.0 release notes, which we reviewed before merging.

<!-- Copy this for each new entry:

## DATE: what it was for
- **Tool:**
- **What we asked for:**
- **What we kept:**
- **What we changed or rejected, and why:**
-->
