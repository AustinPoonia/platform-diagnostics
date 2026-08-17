/**
 * `platform:diagnostics` — how many things went wrong on this device, by kind.
 *
 * `ROADMAP.md` §5 asks for four things an operator can see and forbids the kernel any
 * new surface, and `artifact-health` reached one of the four. The other three are
 * only reachable through a port, and the recorded conclusion is this one: a
 * read-only window on the `Journal` the kernel already keeps. What is written here
 * is that window and nothing else. What stayed behind is the ring itself —
 * `ArtifactPatform/lib/journal.js`, which is device-local, bounded twice, redacting,
 * created by `bin/artifact.js` before `boot` runs and dying with the process. It
 * must not move and this file must not become a second one.
 *
 * ## The line, which for this capability is not the usual one
 *
 * Five of the six split-out capabilities drew it at a substrate: the kernel owns a
 * corestore, a realm, a b-tree, a byte store, and the capability owns the promise
 * made over it. `platform-host` drew it at authority instead — who is allowed to
 * decide what the holder of the port may see. This one is drawn at **both, in the
 * same place**, and it is worth being explicit because there is very little code
 * here and a reader could reasonably ask what the repo is for:
 *
 *   - the ring is the kernel's *substrate*: it is memory the host process owns,
 *     filled by call sites in `boot.js` and `source.js`, and it is the only
 *     diagnostic surface that outlives a boot that threw. Nothing in a realm can
 *     hold one and nothing in a realm may write to one.
 *   - what a *count* is, which kinds exist, that a kind outside the vocabulary is
 *     bucketed rather than named, and that no subject and no detail ever cross —
 *     that is the promise, and it is this repo's, held to
 *     `lib/declaration.js` by `test/conformance.test.js`.
 *
 * So the interesting content of this file is the four things it refuses to do, and
 * each of them is one line of code that is absent.
 *
 * ## Read-only, and structurally rather than by a guard
 *
 * There is no write path here to disable. The returned instance has exactly one
 * method, it takes no argument, and the `Ring` typedef below names **two** members
 * — `entries()` and `dropped` — so `note`, `mask`, `limit`, `width` and `log` are
 * not merely unused, they are outside the interface this capability is written
 * against. An artifact that could clear the journal is an artifact that can erase
 * the record of what it did, and the way to make that unreachable is not to check
 * for it but to never take the handle that would allow it.
 *
 * The limit in the same breath: this file cannot *enforce* that the kernel hands it
 * a ring rather than something with a write path on it. It is handed the real
 * `Journal`, which does have `note()`. What this repo guarantees is that nothing
 * here reaches for it, and `test/conformance.test.js` drives a ring that would fail
 * loudly if anything did.
 *
 * ## Only `kind` is read, and that is the whole redaction argument
 *
 * A journal entry is `{ seq, at, kind, subject, detail }`. `subject` is a network
 * key, an artifact name or an instance id; `detail` is a sentence, and on several
 * paths it is `err.message` from code an author this device's owner did not choose
 * — `boot.js` carries `artifact-net`'s wording through verbatim and says so. The
 * journal is allowed to hold that because it dies with the process. A port is not
 * the process: whatever crosses it is inside a realm, and from there it can reach a
 * `platform:feed`, which is append-only, replicating and not confidential.
 * `artifact-health/lib/codes.js` has the argument at length and it is the reason
 * that artifact carries no free text at all.
 *
 * So this file reads `entry.kind` and never touches the other four fields. That is
 * not a promise about care: the `Ring` typedef types `entries()` as returning
 * `{ kind: string }[]`, so a line reading `entry.detail` is a `tsc` error in this
 * repo and in the kernel that links it.
 *
 * **And `kind` itself is not trusted.** `note()`'s own JSDoc calls the vocabulary
 * "a small closed vocabulary" and the function does not check it — every call site
 * in the kernel passes a literal today, and the day one passes a variable, a kind
 * is a string an artifact influenced. So the projection below is onto *this repo's*
 * frozen list and everything else lands in one `other` counter. There is no path
 * from a journal string to a key or a value in the answer, and because the
 * declaration's `kinds` object is closed, `assemble.js`'s `checkedCall` would
 * refuse one on the way past even if there were.
 *
 * ## Why it is not scoped, said as a decision rather than as a default
 *
 * `chain.js`'s `NATIVE` mints `@diagnostics` unscoped, next to `@host` and
 * `@network-view`, and that table is `artifact-planner`'s rather than this repo's
 * or the kernel's. A scope was considered in both available shapes and both are
 * worse:
 *
 *   - **per artifact** (`@diagnostics:<artifact>`, the shape `platform:feed` uses)
 *     cannot be implemented over this substrate. An entry has no artifact on it. The
 *     nearest thing is `subject`, which is an artifact name for `fetch`, an instance
 *     id for `zone` and a network key for `network` — three different things under
 *     one field, matched by string comparison, and matching them would mean reading
 *     the field this file exists not to read. A port that *claimed* per-artifact
 *     scoping and delivered a filter over a field that means three things would be
 *     the failure §5 names in its own words: a capability that appears to
 *     cover a category it cannot observe is worse than the gap.
 *   - **per network** is the same objection one level out. One `Journal` is created
 *     per process, before any network is joined, and `boot` passes the same object
 *     to every network's mint. There is no per-network partition to expose.
 *
 * So the scoping is honest and the disclosure is real, and the disclosure is stated
 * in the declaration where a caller reads it: **an artifact holding this port learns
 * how many diagnostic events of each kind this device recorded, including events
 * belonging to other networks it has joined and to artifacts it cannot otherwise
 * see.** What it does not learn is which, whose, when, or in what words. The
 * containment is that the binding is a *signed* one — a network's admin has to name
 * this port in a graph — and that the artifact holding it is `instances: "explicit"`
 * as well, so nothing runs it because the code is on disk.
 *
 * The residual, in `ROADMAP.md` §8's terms rather than as a claim of purity: two
 * consumers of one instance share the counters of whichever version each bound, an
 * artifact that can cause a journal note can move one, and the other can read it.
 * That is §8's ordinary shared-provider residual, it carries no value the sender
 * chose, its bandwidth is one monotonically-rising integer per declared field per
 * process lifetime, and the closure is the one §2.3 names — sign one binding rather
 * than two. The count of fields is deliberately not written here: it was "seven"
 * while the answer had nine, because a number beside the list it counts is a second
 * copy of the list.
 *
 * ## No timestamp, which was the hardest thing left out
 *
 * The original sketch of this port said "counts per kind, maybe a most-recent
 * timestamp". A timestamp is not here. It would be the only field whose *value* an
 * event's timing sets at millisecond resolution, which is a channel with real
 * bandwidth between two consumers of one instance where the counters are not, and
 * it buys less than it looks: the ring dies with the process, so everything in it
 * happened during this runtime's life, and a caller has its own clock at the moment
 * it reads. `dropped` is the field that carries the honest version of "how much of
 * the window am I seeing", and it is an integer that only rises.
 *
 * ## Why the ring is a parameter and not a dependency
 *
 * Same as the other six: the kernel mints the natives, so it is the consumer, and a
 * capability that reached back into it would make this package uninstallable without
 * the thing that installs it. The interface is two members, written down below, so
 * "what a diagnostics view needs from the runtime" is a document rather than
 * whatever the kernel happened to expose — which is what makes
 * `test/conformance.test.js` a test about this capability instead of a test about
 * the kernel's ring.
 *
 * The limit of that, stated in the same breath: an in-memory stand-in cannot prove
 * that the kernel's `Journal` actually records a zone death, that `boot.js`
 * subscribes to `Zones.watch`, or that a fetch failure never reaches a realm.
 * Those are the kernel's properties and `ArtifactPatform/test/diagnostics.test.js`
 * is the only thing that holds them, because it is the only suite that can see a
 * real boot and this implementation at once.
 */
const { DECLARATION, KINDS, UNSPLIT, COARSE, FOLD, FOLD_2, OTHER } = require('./declaration')

/**
 * One pass over the ring, counted into one version's vocabulary.
 *
 * All three operations are this function with a different table, which is the
 * point: the answers cannot disagree about what the ring holds, because there is
 * one walk and one rule for filing an entry. Written three times they would drift,
 * and they would drift in the direction that matters — a `1.0.0` reader, a `2.0.0`
 * reader and a `3.0.0` reader on the same device reporting different totals, with
 * nothing to say which was right.
 *
 * **Every version but the newest is handed a non-empty fold, and that is now a
 * rule rather than an accident.** `tally` used to be handed `{}`, on the reasoning
 * that the kernel's vocabulary and the current version's were the same list. They
 * were, until the kernel split one of them — and an empty fold cannot express a
 * split, only a rename that never happened. What the empty literal actually
 * guaranteed was that the next kernel kind would reach `1.0.0` through `FOLD` and
 * reach `2.0.0` as `other`, silently, on the version with the newer promise. So
 * the empty fold belongs to exactly one operation: the one answering the kernel's
 * own list, where there is nothing to fold *to*.
 *
 * Built fresh on every call, and the tally starts from a literal rather than from
 * a stored object, so there is no accumulator to leak between calls and nothing a
 * caller receives is a handle on anything this capability keeps.
 *
 * @param {Ring} ring
 * @param {readonly string[]} names   the version's own field set, `other` aside
 * @param {Readonly<Record<string, string>>} fold   kind the kernel writes → field it is counted in
 */
function count (ring, names, fold) {
  /** @type {Record<string, number>} */
  const kinds = {}
  // Every declared field present at zero *before* the walk, which is what makes
  // the answer's shape independent of what happened to be recorded. Omitting empty
  // kinds was rejected: an absent key and a measured zero read identically to a
  // caller and mean different things, and the declaration closes this object, so a
  // missing field is a validation fault on a device rather than a smaller answer.
  for (const name of names) kinds[name] = 0
  kinds[OTHER] = 0

  for (const entry of ring.entries()) {
    // The fold is consulted first and is a plain object, so `hasOwnProperty` guards
    // it for the same reason it guards the counters below: a journal kind of
    // `constructor` must not resolve through a prototype to a function and be used
    // as a field name.
    const named = Object.prototype.hasOwnProperty.call(fold, entry.kind) ? fold[entry.kind] : entry.kind
    // `Object.prototype.hasOwnProperty` and not `kinds[k] !== undefined`: a journal
    // kind of `constructor` or `toString` would find a truthy inherited member and
    // increment something that is not a counter. That is the whole shape of the "a
    // kind is attacker-influenceable" argument in the header, and
    // `test/conformance.test.js` fires it.
    const kind = Object.prototype.hasOwnProperty.call(kinds, named) ? named : OTHER
    kinds[kind]++
  }

  return {
    kinds,
    // Read rather than derived. `entries()` answers what the ring still holds and
    // `dropped` is what it discarded, so the two together are the whole history and
    // neither can be computed from the other.
    dropped: ring.dropped
  }
}

/**
 * A read-only window on one device's diagnostic ring.
 *
 * `id` is the target the plan minted this under, which is `@diagnostics` — the
 * table maps this contract unscoped, so there is one per network's graph over one
 * ring, exactly as there is one `@host` per network's graph over one `binDir`.
 *
 * ## Three methods, one per published version, and why that is not a choice
 *
 * The kernel mints **one** native per capability target, and `assemble.js`'s
 * `targetChecks` resolves the shape to hold it to from the *port's* range. So one
 * object can be a `1.0.0` provider to one consumer and a `3.0.0` provider to
 * another in the same graph, and the three versions' returns are closed objects
 * with different field sets. One name, one function, one shape: to publish three
 * versions each needs its own name. `counts` is `1.0.0`'s and stays exactly what
 * it promised; `tally` is `2.0.0`'s and stays exactly what *it* promised, which
 * this time took a fold rather than only a table; `census` is `3.0.0`'s.
 *
 * A caller can only reach the one its port's range selected — `route` looks the
 * method up in the declaration's operation map and `checkedCall` validates
 * against it. The limit, in the same breath: a method the *selected* declaration
 * does not name falls through `route`'s shaped branch to the native's own
 * dispatch and is called **unchecked**. That is the kernel's behaviour and not
 * this repo's to change, and what makes it harmless here is that neither answer
 * can carry a string from the ring under any circumstances — the field names come
 * off this package's own frozen lists and the values are integers. It would not
 * be harmless on a capability that returned free text, which is worth knowing
 * before anyone copies this shape.
 *
 * @param {string} id
 * @param {Ring} ring
 * @returns {NativeInstance}
 */
function diagnostics (id, ring) {
  return {
    id,
    contract: DECLARATION.id,
    methods: {
      /**
       * `1.0.0`'s answer: six kinds and a bucket.
       *
       * Not deprecated and not a stub. It answers the vocabulary that version's
       * text describes, computed from the kernel's finer one through `FOLD`, which
       * is why that text needed no edit — see `declaration.js`.
       *
       * One operation and not two, because `dropped` is what qualifies the counts:
       * split across two calls a caller could render the numbers without ever
       * asking whether the ring had churned, and a count nobody qualified is the
       * thing `artifact-health` exists to argue against. It is the same reason that
       * artifact returns its blind spots as data instead of documenting them.
       *
       * Synchronous, unlike five of the six capabilities' operations. There is
       * nothing to await — the ring is memory in this process — and `platform:host`
       * already establishes that a native method answers however it can honestly
       * answer (`os()`, `columns()`), with the router awaiting whatever comes back.
       * A gratuitous `async` here would suggest a substrate that can be slow, and
       * the one property this call must have is that it cannot be the reason a
       * device is slow: it is one pass over at most `journal.js`'s `LIMIT` entries,
       * reading one field of each.
       */
      counts () {
        return count(ring, COARSE, FOLD)
      },

      /**
       * `2.0.0`'s answer: eight kinds and a bucket, with `network` unsplit.
       *
       * `fetch` is failures, `served` is the success that used to inflate it, and
       * `refused` is every decision this device made — including the anti-rollback
       * floor, which `counts` can only report inside `network`. Those three are why
       * the version exists and none of them moved here.
       *
       * **`FOLD_2` and not `{}`, and this line is the version staying true rather
       * than staying listed.** The kernel has split `network` into four, and this
       * version's own operation description *enumerates* seven things `network`
       * covers. Handed an empty fold, five of those seven would land in `other` on
       * a `^2.0.0` port — the number would drop, the prose would be false, and
       * nothing would say so, because `other` is exactly the field that is supposed
       * to be zero. Folding the four back is what makes that paragraph
       * arithmetically true, and `test/conformance.test.js` measures the integer
       * rather than re-reading the paragraph.
       */
      tally () {
        return count(ring, UNSPLIT, FOLD_2)
      },

      /**
       * `3.0.0`'s answer: the kernel's own twelve kinds and a bucket, unfolded.
       *
       * The empty fold belongs here and only here — see `count`'s header. This is
       * the operation whose field set *is* the kernel's list, so there is no coarser
       * vocabulary to fold into and a row would be a rename of something nobody
       * renamed.
       *
       * What a caller gets that `tally` could not give it: `network`'s four
       * questions apart. Which network could not be answered, which has not admitted
       * this device, which changed underneath it, and which wait ran out — four
       * repairs owned by four different people, where `tally` reports one integer
       * that could be any of them.
       *
       * The limit in the same breath: `network` is still here and is still non-zero,
       * because one kernel call site reports a state that is this device's own
       * decision and `refused` cannot grow without moving a count `1.0.0` and
       * `2.0.0` both publish. `declaration.js`'s `FOLD_2` has the full account.
       */
      census () {
        return count(ring, KINDS, {})
      }
    }
  }
}

/**
 * What this capability needs from the runtime, and the *whole* of it.
 *
 * Two members, and the narrowness is the design rather than economy. `entries()`
 * is typed as answering objects with a `kind` and nothing else, so a line in this
 * repo that reached for `subject` or `detail` is a compile error rather than a
 * review comment — which is the difference between a redaction argument and a
 * redaction property. The kernel hands over its real `Journal`, whose entries carry
 * five fields and whose surface carries `note()`; structural typing is what makes
 * the wider object satisfy the narrower promise, and the narrower promise is what
 * is checkable.
 *
 * `dropped` is a number and not a method for one reason: it is a counter on the
 * ring, `journal.js` exposes it as a field, and a typedef that asked for a getter
 * would be this repo inventing a shape for the kernel to grow into.
 *
 * @typedef {object} Ring
 * @property {() => { kind: string }[]} entries   what the ring still holds, oldest first; a copy
 * @property {number} dropped                     how many it discarded to stay inside its bound
 */

/**
 * One native instance, as `assemble.js` holds them.
 *
 * Declared here rather than imported, for the reason every one of these files
 * gives: this is a `module.exports = <expression>` file, so a typedef in it is not
 * a named type export, and aliasing the kernel's would both collide and point a
 * capability at the runtime it exists to be provable without.
 *
 * @typedef {object} NativeInstance
 * @property {string} id
 * @property {string} contract
 * @property {Record<string, (...args: any[]) => any>} methods
 */

module.exports = { diagnostics }
