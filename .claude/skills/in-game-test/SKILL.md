---
name: in-game-test
description: Ask for, read and record in-game tests (numbered T-1, T-2 and on) from Pavel and other players. Use when the user or an issue mentions an in-game test, a test number such as T-93, readings, numbers seen or read in game, test results, a recording or video of a test, the Simulacrum, a tester's reply (Pavel, rho or any player), a GitHub issue labelled in-game test or needs confirmation, asking for a new test, writing or updating a golden fixture from a report, or a reading that disagrees with the wiki or the engine.
---

# In-game tests

## Recording a reading

1. Read the issue and every reply (`gh issue view <n> --comments`), and the fixture if there is one.
2. Work out what the engine gives for each reading (a scratch script through `node tools/run.ts`), before you trust a match or a miss.
3. A reading that differs from the wiki: push back (below) before anything is written down.
4. A reading that fits, or whose conditions came back: the fixture, as `tests/golden/CLAUDE.md` says, and the engine change with it, where it settles a rule.
5. The BIBLE's row for the test in §16 and the sections it cites, the ticket, and a reply on the issue. Close the issue once all of it is recorded; what is still unexplained gets a ticket of its own.

## The process

- **When to ask for one** (Pavel, ABA-452): a test is a regression. When the engine is off on something, a test pins the right number down and its fixture keeps it there. An unknown rule is not a test by itself: if the wiki answers it, follow the wiki; if not, ask Pavel first, who may settle it from what he knows. File a test only when he says it needs one, as soon as the engine has the code it exercises, so the report can be replayed at once.
- Pavel runs tests in the game on request. Each test is a GitHub issue labelled `in-game test`, `help wanted` and its gate's (`gate 3`), titled by it (`T-16: stance combos hit by hit`). Its body is the sheet, and it stands on its own, since anyone may answer it and the BIBLE is private: what the test asks, what the wiki says and what the engine assumes, the ticket, the request, and a table that the results come back in, or a comment. The ticket links the issue, and the test's row in BIBLE §16 names it. Closing the issue means the test is answered and recorded: its fixture, the BIBLE and the ticket. In Linear, write the issue's full URL: Linear reads `#76` as another repository's. Drafts stay in `.cases/` at the repo root, which git ignores: a sheet before it goes out, and draft fixtures.
- **Readings from other players** (`CONTRIBUTING.md`, ABA-112) come as a reply on a test's issue, or through the In-game reading form (`.github/ISSUE_TEMPLATE/in-game-reading.yml`), with a video. One counts once Pavel or another player reads the same; until then its issue has `needs confirmation`. Push back on them as on Pavel's.
- Use the request template in BIBLE §16: Simulacrum, enemy and level, weapon and rank, every mod and its rank, no arcanes, companion or abilities unless they are the variable, body or head, and what to report. Change one variable per test.
- **When a report differs from the wiki, push back.** Quote what the wiki says, repeat the conditions as you understood them (enemy and body part, weapon, firing mode, every mod and its rank, aiming, what was read off), and ask for the conditions and results to be stated back. Until they are, the wiki's rule stands, the fixture waits, and nothing is written down as wrong. Look for the mundane reason first: another enemy, another variant of the weapon, a Riven, a buff.
- Ask for the numbers that were seen, not whether predictions match, when the wiki says something else.
- **Distances in the Simulacrum:** the lines of the floor are 4 m apart, and Follie's barrel on a crossing is a neutral target that stays put. Readings of a waypoint are a metre coarse.
- **Gates:** each project ends in a gate ticket in Linear, and each test carries its gate's label (`gate 4`). Don't list tests or their state here, since such a list goes stale: `gh issue list --label "in-game test" --label "gate 4" --state all` shows a gate's tests, each open until it is answered and recorded, and BIBLE §16 has a row for every test.
