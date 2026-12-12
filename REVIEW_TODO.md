# Portfolio Review TODOs

Running list of gaps found while walking through each domain before launch. Not bugs unless noted — mostly missing features or follow-ups deferred for later.

## Persons
- No way to remove an uploaded avatar (upload works, removal does not exist yet).

## Theatres
- No dedicated client-facing page to browse all theatres. Currently the only theatre-facing page filters to theatres with a valid upcoming showing — there's no general theatre directory/browse page.

## Seats
- No way to create an entire row of seats at once — seats are created one at a time.

## Showings
- No query options on the showing index page yet — should be able to filter by `status`, `isActive`, and reservation type.

## Seat Maps
- Query invalidation on update needs work (todo, revisit).

## Backend / Infra
- `backend/tsconfig.json` has `"module": "NodeNext"` with `"moduleResolution": "Bundler"` — an invalid pairing that makes `tsc --noEmit -p backend/tsconfig.json` fail immediately on the config itself, before checking any files. Dev work via `tsx --watch` never surfaces this (no typecheck/build script exists in `backend/package.json`), so it's gone unnoticed. Worth deciding the intended resolution mode (most of the codebase assumes Bundler-style resolution; a few newer model files use explicit `.js` import extensions, which is the NodeNext convention) and fixing the mismatch, otherwise `tsc` can never be used to verify backend changes.
