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

- Pavel runs tests in the game on request. Ask for every test a ticket or a stack of tickets leaves open at once, as soon as the engine has the code they exercise, so each report can be replayed at once: list every [W?] or [T] rule it left open and file a sheet for each. Don't hold any back for a later round; tests that wait get forgotten. Each test is a GitHub issue labelled `in-game test`, `help wanted` and its gate's (`gate 3`), titled by it (`T-16: stance combos hit by hit`). Its body is the sheet, and it stands on its own, since anyone may answer it and the BIBLE is private: what the test asks, what the wiki says and what the engine assumes, the ticket, the request, and a table that the results come back in, or a comment. The ticket links the issue, and the test's row in BIBLE §16 names it. Closing the issue means the test is answered and recorded: its fixture, the BIBLE and the ticket. In Linear, write the issue's full URL: Linear reads `#76` as another repository's. Drafts stay in `.cases/` at the repo root, which git ignores: a sheet before it goes out, and draft fixtures.
- **Readings from other players** (`CONTRIBUTING.md`, ABA-112) come as a reply on a test's issue, or through the In-game reading form (`.github/ISSUE_TEMPLATE/in-game-reading.yml`), with a video. One counts once Pavel or another player reads the same; until then its issue has `needs confirmation`. Push back on them as on Pavel's.
- Use the request template in BIBLE §16: Simulacrum, enemy and level, weapon and rank, every mod and its rank, no arcanes, companion or abilities unless they are the variable, body or head, and what to report. Change one variable per test.
- **When a report differs from the wiki, push back.** Quote what the wiki says, repeat the conditions as you understood them (enemy and body part, weapon, firing mode, every mod and its rank, aiming, what was read off), and ask for the conditions and results to be stated back. Until they are, the wiki's rule stands, the fixture waits, and nothing is written down as wrong. Look for the mundane reason first: another enemy, another variant of the weapon, a Riven, a buff.
- Ask for the numbers that were seen, not whether predictions match, when the wiki says something else.
- **Distances in the Simulacrum:** the lines of the floor are 4 m apart, and Follie's barrel on a crossing is a neutral target that stays put. Readings of a waypoint are a metre coarse.
- Gates: Gate 1 is T-1 to T-4, T-14, T-17 to T-35 and T-41, all answered; Gate 2 is T-5 to T-10, T-13, T-36 to T-40 and T-44 to T-63, all answered; Gate 3 is T-11 (settled from the wiki, see the GunCO gotcha in `packages/engine/CLAUDE.md`), T-12, T-15, T-16 and T-64 to T-88, all answered (T-84, T-85 and T-87 settled by Pavel's word, with no readings); Gate 4 is T-89 to T-93 (T-91, T-92 and T-93 answered, T-93's 151 and 0.6 still unexplained) and the sample builds.
