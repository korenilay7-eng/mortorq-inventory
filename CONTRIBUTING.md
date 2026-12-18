# Who built what

**TO DO before v1.0:** each of you fills in your own empty boxes and adds links to your pull requests.

| | Ilay (@korenilay7-eng) | Ivan (@Ivan-Paige) |
|---|---|---|
| **What I did** | Designed the app and how it operates | Came up with the idea |
| **Feature I built myself** | Admin Item Config (built with Claude Code) | Out count fix: items can only be marked out or returned with a real checkout (built with Claude Code) |
| **My main pull requests** | | #19 (out count fix). Reviewed #8 to #18, and my reviews of #9, #11, #12 and #13 led to fixes in #18. |
| **Hardest problem I solved** | The live site opened with an empty database, so there was nothing to check out. I noticed it and we loaded all 150 items. It was hard because it meant working with Firebase, which was pretty confusing at first. | The `out` count bug in #19. While reviewing #8, I found that anyone could change how many of an item were checked out without really checking it out. It was hard because the fix had to block cheating without breaking things that were already checked out or the admin buttons, and it needed tests that try to cheat to prove it works. It was also my first pull request, so I had to learn GitHub and Claude Code for the first time, including fixing merge conflicts and getting the Claude app approved on our repo. |

The first version of the code was written with Claude Code. See [AI_LOG.md](AI_LOG.md).

## Working on it

We follow the team's git rules: branches named `feat/thing/name`, commits like `feat(checkout): add the timer`, and someone else reviews every pull request.
