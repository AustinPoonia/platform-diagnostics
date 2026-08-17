/**
 * platform-diagnostics — the `platform:diagnostics` capability: its declaration, its
 * implementation, and the suite that holds one to the other.
 *
 * ## Why this is its own repository
 *
 * The capability rule is **the kernel wires capabilities; it does not implement
 * them** — and observability is why this capability exists at all: logging and
 * metrics are the second thing that must not be kernel code, `artifact-health`
 * covers one of `ROADMAP.md` §5's four categories, and the one kernel change recorded
 * as closing the rest is a read-only port onto the `Journal` the kernel already
 * keeps. So the port is a capability, and a capability is a repository named by
 * turning the contract id's `:` into a `-`.
 *
 * It is the first of the seven that was **written rather than moved**, and that
 * changes exactly one thing about how to read it: there is no "moved verbatim"
 * defence for any sentence in `lib/declaration.js`. Every other rule the four
 * sub-waves settled applies unchanged, including the one that mattered most — the
 * kernel gains the wiring and nothing else, and `lib/capabilities.js` gained its row
 * in the same commit as this declaration, because `assemble.js`'s `targetChecks`
 * returns `null` for a declaration it cannot resolve and `null` means *unchecked*
 * rather than *missing*.
 *
 * ## What is here and what stayed in the kernel
 *
 * Here: the declaration (`lib/declaration.js`), the implementation
 * (`lib/diagnostics.js`) and a conformance suite that drives the second against the
 * first through the same `contract.validate` the kernel's port uses.
 *
 * Stayed, and this one is emphatic because the substrate is the sensitive half:
 *
 *   - **`lib/journal.js`.** The ring is device-local, bounded on count *and* on
 *     width, redacts key material and this device's own identity, is created by
 *     `bin/artifact.js` before `boot` has read `device.json`, and dies with the
 *     process. Every one of those is a property of the kernel's process, and the
 *     last one is the reason the ring may hold free text at all. It does not move.
 *   - **the call sites.** Which events are worth writing down, and in which of the
 *     six kinds, is `boot.js`'s and `source.js`'s. This repo counts what they wrote;
 *     it does not get an opinion about what they should have written, and the
 *     mismatch between the kernel's vocabulary and the categories §5 asks about is
 *     reported in the declaration rather than papered over here.
 *   - **`chain.js`'s `NATIVE` table**, which lives in `artifact-planner` and decides
 *     that `@diagnostics` is unscoped. That is an *isolation* statement, and the
 *     thing being scoped does not write its own scope. `lib/diagnostics.js`'s header
 *     has the argument for why no scope is available over this substrate and what
 *     that discloses.
 *   - **minting in `boot.js`**, which is the only place holding the journal.
 *
 * ## It is not an artifact
 *
 * No `manifest.json`, no `build`, no ports. It is an ordinary Bare module the kernel
 * requires directly, and it sits on the far side of the boundary an artifact sees: an
 * artifact *binds* `platform:diagnostics` and can never reach this package. That
 * matters more here than for the other six, because the whole point of the design is
 * that the free text stays on this side.
 *
 * ## Types come through `platform-diagnostics/diagnostics` and `/declaration`
 *
 * There is no `@typedef` in this file. This is a `module.exports = <expression>`
 * file, which TypeScript reads as `export =`; a JSDoc typedef in such a file is not
 * a named type export of it, and re-declaring one here as an alias of the
 * declaration it points at collides with that declaration the moment a consumer
 * compiles both packages as one program — `TS2300: Duplicate identifier`, invisible
 * in this repo's own typecheck and reported only in the repo that sees both.
 * `artifact-net/lib/lan.js` has the full account; it cost a day there.
 *
 * ## The re-export is written out rather than spread
 *
 * `{ ...require('./lib/diagnostics') }` would be shorter and would make this file
 * stop being a document. Naming each member is how a reader learns what the front
 * door is without opening two more files, and it is what makes *adding* to the
 * surface a visible decision rather than a side effect of adding an export three
 * directories down.
 *
 * `KINDS` and `OTHER` are on the door deliberately. They are the vocabulary the
 * counts are projected onto, the kernel's own suite compares them against
 * `journal.js`'s documented list, and a consumer that had to reach a subpath to
 * learn what the fields are called would be a consumer restating them. No number
 * is quoted for how many there are: this door said "the nine fields" while there
 * were nine, and the list has since grown twice.
 *
 * `COARSE`, `UNSPLIT`, `FOLD` and `FOLD_2` went on for the same reason and one
 * more. They are what makes `1.0.0` and `2.0.0` still *true* rather than merely
 * still listed, so the only suite that can see a real kernel journal and this
 * implementation at once — `ArtifactPatform/test/diagnostics.test.js` — has to be
 * able to assert each fold against the pair of answers it relates. A compatibility
 * rule nobody can measure is a comment, and there are two of them now: one table
 * per published version below the current one.
 */
const declaration = require('./lib/declaration')
const implementation = require('./lib/diagnostics')

module.exports = {
  ID: declaration.ID,
  VERSION: declaration.VERSION,
  VERSION_1: declaration.VERSION_1,
  VERSION_2: declaration.VERSION_2,
  KINDS: declaration.KINDS,
  UNSPLIT: declaration.UNSPLIT,
  COARSE: declaration.COARSE,
  FOLD: declaration.FOLD,
  FOLD_2: declaration.FOLD_2,
  OTHER: declaration.OTHER,
  DECLARATION: declaration.DECLARATION,
  DECLARATION_1: declaration.DECLARATION_1,
  DECLARATION_2: declaration.DECLARATION_2,
  DECLARATIONS: declaration.DECLARATIONS,
  diagnostics: implementation.diagnostics
}
