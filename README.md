# platform-diagnostics

The `platform:diagnostics` capability: a read-only count of what this device wrote
down in its own diagnostic ring, the declaration that says what each count is *not*,
and the suite that drives the second against the first.

```js
const { DECLARATION, diagnostics } = require('platform-diagnostics')

const view = diagnostics('@diagnostics', journal)   // the kernel does this, not you
view.methods.counts()
// { kinds: { fetch: 0, network: 2, platform: 1, zone: 3, discovery: 1, command: 0, other: 0 },
//   dropped: 0 }
```

Three zone deaths, two network events, one platform note. No subject, no sentence,
no timestamp, and no way to write anything.

## Why this is a repository

`ROADMAP.md` Phase 6a states the rule and
`ArtifactPatform/scripts/all-repos.sh --check-doors` enforces it: **the kernel wires
capabilities; it does not implement them.** §6b is why this capability exists.
Logging and metrics are the second thing that must not be kernel code, so
observability was built as an artifact — [`artifact-health`](https://github.com/AustinPoonia/artifact-health) —
and that artifact reached **one** of the four things §6b asked for. The other three
are only reachable through a port, and the one kernel change §6b records as the way
to reach them is this one: a read-only window on the `Journal` the kernel already
keeps, answering *counts per kind*, so that the journal's free text never reaches a
replicating feed.

This is the seventh `platform-*` repo and the first that was **written rather than
moved**. That changes exactly one thing about how to read it: there is no "moved
verbatim" defence for a sentence in `lib/declaration.js`, so every promise in it had
to be right the first time. Everything else the four sub-waves settled applies
unchanged — most importantly that the kernel gains the *wiring* and nothing else, and
that `ArtifactPatform/lib/capabilities.js` gained its row in the same commit as this
declaration, because `assemble.js`'s `targetChecks` returns `null` for a declaration
it cannot resolve and `null` means **unchecked**, not missing.

## What is here, and what is deliberately not

Here:

- `lib/declaration.js` — the shape, parsed at load through `artifact-protocol`'s
  `parseShape`, the same validator a manifest's declaration goes through.
- `lib/diagnostics.js` — the implementation: one projection, seven counters.
- `test/conformance.test.js` — every declared operation's arguments *and* return
  value through `contract.validate` against the declaration itself, plus the leak
  cases, which are the half of the suite this capability needs and the others do not.

Not here, and each for a different reason:

- **`ArtifactPatform/lib/journal.js`.** The ring is device-local, bounded on count
  *and* on width, redacts key material and this device's own identity, is created by
  `bin/artifact.js` before `boot` has read `device.json`, and dies with the process.
  Every one of those is a property of the kernel's process, and the last is the reason
  the ring may hold free text at all. It does not move.
- **the call sites.** Which events are worth writing down, and under which of the six
  kinds, is `boot.js`'s and `source.js`'s. This repo counts what they wrote. Where the
  kernel's vocabulary does not line up with the categories §6b asked about, that is
  reported in the declaration rather than papered over here.
- **`chain.js`'s `NATIVE` table**, which lives in
  [`artifact-planner`](https://github.com/AustinPoonia/artifact-planner) and decides
  that `@diagnostics` is unscoped. Scoping is an *isolation* statement and the thing
  being scoped does not write its own scope.
- **minting in `boot.js`**, which is the only place that holds a journal.

## The one thing to understand before using a number from here

**A kind is not a category.** The kernel chose its six names for a person reading a
terminal, not for a monitor, and three of them mix things an operator would want
counted apart:

| Field | What it actually counts |
|---|---|
| `zone` | An instance whose thread died after `build`. Exactly what it says — one call site, and it is a `Zones.watch` subscription. |
| `network` | Every event about a joined network: a refused contract, an undeliverable instance, a network that could not be reached, a device not yet admitted, a moved platform pin, a replication wait that expired. **Includes refusals; is not a refusal count.** |
| `fetch` | Every event about fetching an artifact. In practice an artifact reading this sees the ones that *succeeded* — a release refused as a rollback, a release served by a member rather than by its author. A fetch that *failed* takes the boot down before any artifact runs. |
| `platform` | This runtime's own state: a version fallback, a release that is not current, a teardown that did not finish. |
| `discovery` | How this device reached the world. |
| `command` | A command name that meant more than one thing on this device. |
| `other` | Any kind this contract does not name. Should be zero; reported so a kernel that grew a seventh kind is visible rather than silently uncounted. |

Those sentences are in the declaration itself, not only here, because the
declaration is what a caller reads through `platform:documentation` and the honest
failure mode of this capability is a dashboard rendering `network` under a heading
that says "refusals". `test/conformance.test.js` pins the wording for the same reason
`platform-host`'s suite pins "Adapters only".

`dropped` is the field that keeps the rest honest. Above zero, every count is a
*lower bound*: the ring drops entries and not counters, so what fell off the front is
unattributed.

## No free text crosses, and it is the declaration that guarantees it

The substrate is a ring of sentences written by authors this device's owner did not
choose — `boot.js` carries `artifact-net`'s `err.message` through verbatim and says
so. The journal is allowed to hold that because it dies with the process. An artifact
holding this port is not the process: from inside a realm a string can reach a
`platform:feed`, which is append-only, replicating and not confidential.
`artifact-health/lib/codes.js` has the argument at length.

So the guarantee is arranged in three layers, outermost first:

1. **The declared return object is closed.** `contract.validate` refuses a key an
   object schema does not declare, and `assemble.js`'s `checkedCall` runs it on every
   call on every device. An array of `{ kind, count }` rows was the obvious first
   draft and was rejected for exactly this: `kind` would have been a declared
   `string`, and a declared `string` is a hole this shape cannot afford.
2. **The projection is onto this repo's own frozen vocabulary.** `journal.js`'s
   `note()` documents a closed set of kinds and does **not** check it, so a kind is
   structurally an attacker-influenceable string the day one call site passes a
   variable. Anything outside the seven lands in `other`. Membership is tested with
   `hasOwnProperty`, because `kinds[k] !== undefined` finds `constructor` and
   `toString` on the prototype.
3. **Only `kind` is reachable.** The `Ring` typedef types an entry as carrying a
   `kind` and nothing else, so a line reaching for `subject` or `detail` is a `tsc`
   error here *and* in the kernel that links this package. That is a redaction
   property rather than a redaction promise.

There is no timestamp, and it is the hardest thing left out. §6b's own sketch said
"counts per kind, maybe a most-recent timestamp". A timestamp would be the only field
whose value an event's timing sets at millisecond resolution — a channel with real
bandwidth between two consumers of one instance, where seven monotonically-rising
integers are not — and it buys little: the ring dies with the process, so everything
in it happened during this runtime's life, and a caller has its own clock.

## Read-only, and what an artifact learns about another artifact

There is no write path to disable. The instance has one method, it takes no argument,
and the `Ring` interface names **two** members — `entries()` and `dropped` — so
`note`, `mask`, `limit` and `log` are outside the interface this capability is
written against rather than merely unused. An artifact that could clear the journal
is an artifact that can erase the record of what it did.

The disclosure is real and is stated rather than minimised. The ring is **device-wide**:
one `Journal` per process, created before any network is joined, shared by every
network's graph. So an artifact holding this port learns how many diagnostic events
of each kind this device recorded, *including events belonging to other networks it
has joined and to artifacts it cannot otherwise see*. What it does not learn is
which, whose, when, or in what words.

A scope was considered in both available shapes and both are worse:

- **per artifact** (`@diagnostics:<artifact>`, `platform:feed`'s shape) cannot be
  implemented over this substrate. An entry has no artifact on it; the nearest field
  is `subject`, which is an artifact name for `fetch`, an instance id for `zone` and a
  network key for `network` — three things under one name, matchable only by reading
  the field this capability exists not to read. A port that *claimed* per-artifact
  scoping and delivered that filter would be the failure §6b names in its own words:
  a capability that appears to cover a category it cannot observe is worse than the gap.
- **per network** is the same objection one level out. There is no per-network
  partition in the substrate to expose.

The containment is therefore not scoping. It is that the binding is **signed** — an
admin has to name this port in a graph — and that the only artifact in the tree that
binds it is `instances: "explicit"`, so nothing runs it because the code is on disk.
`@host` is device-wide across networks on the same argument and has been since before
this repo existed.

The residual, in ROADMAP 4f's terms rather than as a claim of purity: two consumers of
one instance share seven counters, an artifact that can cause a journal note can move
one, and the other can read it. That is 4f's ordinary shared-provider residual. It
carries no value the sender chose, its bandwidth is seven integers that only rise per
process lifetime, and the closure is the one `THREAT-MODEL.md` §2.3 names — sign one
binding rather than two.

## The conformance suite, and the exact edge of what it proves

An in-memory ring, at the two members the implementation declares it needs.

**Proves:** that the declared operation answers in the declared shape; that every
documented kind has a field and every undocumented one is bucketed; that the answer
is closed; that no `kind`, `subject` or `detail` reaches it in any form, asserted as
an `includes` of a whole unbroken string against the whole serialised answer (the
shape `ArtifactPatform/test/journal.test.js` insists on, because an
`artifact-operator` case that asserted over wrapped words passed while a secret was
on stdout); that `dropped` is read rather than derived; that reading leaves the ring
alone; and that a caller cannot edit one reading into the next.

**Cannot prove:** that the kernel's journal actually records a zone death, that
`boot.js` subscribes to `Zones.watch`, that a fetch failure never reaches a realm, or
that `journal.js`'s six documented kinds are the six named here. Those are facts about
the kernel, and `ArtifactPatform/test/diagnostics.test.js` is the only suite that can
see a real boot, this implementation and `artifact-health` at once — which is where
the end-to-end measurement lives.

## Development

```sh
npm install        # links artifact-protocol through file:../artifact-protocol
npm test           # the conformance suite, under Bare
npm run typecheck  # plain JS with JSDoc, checked by tsc; never TypeScript
```

Nothing here is run alone in anger: this repo is one of thirty checked out side by
side under a common parent. `ArtifactPatform/scripts/all-repos.sh` is the run that
counts.
