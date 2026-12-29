# Finishing the syllabus, one activity at a time

    powershell -File scripts/finish/schedule.ps1  # keep it running; add -Publish to let it update the live site
    node scripts/finish/run.mjs --count 3         # or by hand (--hours, --id <activity>, --no-push)
    node scripts/finish/run.mjs --status          # progress by grade, and what needs you

- Stop after the current activity: create `scripts/finish/STOP`. Delete it to resume.
- Plan first: all games of a world are designed together (`plan/<topic>.json`, readable in `worlds/`); each activity is built to its plan.
- Order: K to G6, world by world, in skill order. `ledger.json` records each result, so nothing is done twice.
- Each activity: a fresh, lean Claude session (`GUIDE.md` + `ENGINE.md` + `LESSONS.md` + a dossier) -> `gate.mjs` -> independent review (`REVIEW.md`)
  -> one commit -> a Discord message. Failed work is kept in `git stash`; after two failed tries see "Needs you" in `REPORT.md`.
- Deploy (only with publishing on): every 5 finished activities or the next day: full checks, push, publish to `distrib`,
  then confirm the live site serves it. `node scripts/finish/deploy.mjs` does it once.
- Every 10 activities the pipeline rewrites `LESSONS.md` from its results and says what changed.
- Usage limit or credit: it waits and carries on. Other errors never stop it: it backs off, tries a repair after 3 in a row, and continues. Messages are also logged in `%LOCALAPPDATA%\lcs-finish-messages.log`.
- While it runs, do not leave uncommitted changes here: it would commit them with its own work.
