/**
 * What `platform:diagnostics` promises, as the capability's own document.
 *
 * This is the first platform declaration that was never in
 * `artifact-protocol/lib/capability.js`'s `RAW` table, because the capability did
 * not exist when that table did. Everything the split's four waves argued about a
 * *moved* declaration still applies to a new one, and one thing more: there is no
 * "moved verbatim" defence available here, so every sentence below has to be right
 * the first time. A declaration is what every device reads through
 * `platform:documentation`, and this one's whole job is to stop a reader believing
 * a number means more than it does.
 *
 * ## The shape is parsed, not merely written
 *
 * `parseShape` is the same validator a manifest's declaration goes through, and it
 * runs at **load**. Same argument the other six make: a shape that is quietly
 * malformed surfaces at a call boundary on a device, mid-call, blaming the kernel
 * for a fault in this file's prose.
 *
 * ## The return object is closed, and that is the security property
 *
 * `contract.validate` refuses a key an object schema does not declare unless the
 * schema says `open: true`. Every `kinds` object below is a **closed** object of
 * named numeric fields, so "no string out of the journal can become a key in this
 * answer" is enforced by `assemble.js`'s `checkedCall` — the kernel's own check,
 * on every call, on every device — rather than by this repo's implementation being
 * careful.
 *
 * No count of those fields is written here. This sentence said "seven" from the day
 * it shipped and was wrong from the day `2.0.0` published nine, because a number
 * beside a list it does not live next to is a second copy of the list. Each version's
 * own shape states its own field count, next to the fields.
 *
 * That matters more here than for any other platform capability. The substrate is
 * a ring of free text written by authors this device's owner did not choose:
 * `journal.js`'s `note()` takes a `kind`, a `subject` and a `detail`, it runs all
 * three through the same redaction, and it does **not** check the kind against its
 * own documented vocabulary. So a kind is, structurally, an attacker-influenceable
 * string, and a declaration that let one through as a key or a value would be a
 * leak the kernel would validate on its way past. An array of `{ kind, count }`
 * rows was the obvious first draft and was rejected for exactly that: `kind` would
 * have been a declared `string`, and a declared `string` is a hole this shape
 * cannot afford.
 *
 * ## What this deliberately does not promise, in the declaration rather than a README
 *
 * A **kind is not a category**, and how far that is true is *what each version is*.
 * The kernel's vocabulary was chosen for a person reading `artifact run`'s output,
 * not for a monitor, and the history of this file is three rounds of the same
 * argument: which names mix things an operator would want counted apart.
 *
 *   - `zone` has been the sharp one since `1.0.0`. `boot.js` notes it from exactly
 *     one place — a `Zones.watch` subscription — and that place is a thread that died
 *     after `build`. So this count *is* the zone-death count, and it was the first row
 *     here to answer one of §5's questions in the words §5 asks it.
 *   - `fetch` was the misleading one in `1.0.0`, and the direction it misled in was
 *     the dangerous one: two of its three writers were on the success path, so a
 *     reader taking it for "fetch failures" read a rollback refusal — a defence
 *     working — as a fault. `2.0.0` fixed it by splitting `served` and `refused` out,
 *     and from that version on `fetch` is failures and that is a promise. `1.0.0`'s
 *     text still warns a reader off, and is still true of what `counts` answers,
 *     because `FOLD` puts them back.
 *   - `network` was the blunt one for two versions. A contract refusal, an
 *     undeliverable instance, a network that could not be reached, a device not yet
 *     admitted, a raised platform pin and a replication settle that expired were all
 *     `network`, so a `network` count included refusals and was not a refusal count.
 *     `2.0.0` took the refusals out. `3.0.0` takes the other four out —
 *     `unreachable`, `unadmitted`, `moved`, `expired` — and what is left under the old
 *     word is a *residue* that still holds one thing the actor rule says belongs
 *     elsewhere. `FOLD_2` is where that is written down, and it is the one place in
 *     this file where the vocabulary is knowingly wrong rather than merely coarse.
 *
 * Every one of those sentences is in the relevant operation's own description below
 * rather than only here, because the description is what a caller sees and the honest
 * failure mode of this capability is a dashboard that renders a count under a heading
 * the kernel never promised. **And each older version's sentences are kept true
 * arithmetically rather than editorially**: a fold per published version, each with a
 * hard literal measuring it in `test/conformance.test.js`. An unedited promise is not
 * the same thing as a kept one, which is the lesson `3.0.0` cost.
 *
 * ## The namespace check
 *
 * Same as the other six, for the same reason: an unprefixed id is one an artifact
 * may legitimately declare for itself, and the shape resolvers seed the platform
 * table before they read a manifest — so this file would silently override a
 * signed declaration and the author would have no way to see why. It costs a line
 * and it fails at load rather than on a device.
 *
 * What it does **not** check is that this id is one the runtime actually mints.
 * That is `artifact-planner`'s `NATIVE` table and the kernel's `mintNatives`
 * switch, and `ArtifactPatform/test/chain.test.js` is where the three lists are
 * pinned to each other — this repo can see none of them and must not pretend to.
 */
const { capability, contract } = require('artifact-protocol')

/** The contract id. The repo's name is this with the `:` turned into a `-`. */
const ID = `${capability.PLATFORM_PREFIX}diagnostics`

/**
 * `3.0.0`. `ROADMAP.md` §5's last open half, and the version the `2.0.0` block
 * below predicted without being able to name.
 *
 * ## What moved, and why it could not be `2.1`
 *
 * The kernel split `network`. It was four questions under one word — a network that
 * could not be reached, one that has not admitted this device, one that changed
 * underneath it, and a bounded wait it gave up on — and `journal.js`'s own ceiling
 * said so in those words. Four kinds arrive with the split: `unreachable`,
 * `unadmitted`, `moved`, `expired`. `network` **survives**, as the residue rather
 * than as a synonym, and that is a finding rather than caution — see `FOLD_2`.
 *
 * A major, for the reason `2.0.0` was one: `kinds` is a **closed** object and its
 * field set is the whole content of the answer. `contract.validate` refuses a key
 * the schema does not declare, so four more fields is not an addition a `^2.0.0`
 * consumer can absorb — the same call would fail on the way out.
 *
 * And a third operation, for the reason there was a second: the kernel mints **one**
 * native for `@diagnostics` and `assemble.js`'s `targetChecks` picks the declaration
 * by the *port's* range, so one object is held to three shapes in one graph. One
 * name carries one implementation and one implementation cannot satisfy three closed
 * shapes. `counts` is `1.0.0`'s, `tally` is `2.0.0`'s, `census` is this one's.
 *
 * ## Why all three versions stay alive
 *
 * The `2.0.0` block's rejection of dropping `1.0.0` is the argument, and it applies
 * twice now rather than once, so it is worth restating as the rule it became: **a
 * version this package stops publishing is a version that silently stops being
 * enforced.** `targetChecks` returns `null` for a range no declaration satisfies,
 * `null` means *unchecked* rather than *missing*, and nothing in the graph layer
 * refuses a platform port whose range no declaration admits —
 * `artifact-planner`'s `chain.js` checks that the contract exists and never that the
 * range is satisfiable. Retiring a version here would not break a consumer ported at
 * it. It would leave that consumer running with **no validation at all** on the one
 * capability whose substrate is free text.
 *
 * The limit in the same breath, because three live versions are not free: each has
 * to be kept *arithmetically* true and not merely unedited. That is what `FOLD` and
 * `FOLD_2` are, and it is why each has a hard literal measuring it in
 * `test/conformance.test.js`. A fourth version costs three folds to keep honest, not
 * one — and the fold cannot be skipped, because `1.0.0`'s and `2.0.0`'s text
 * enumerate what their `network` covers and an unfolded split makes those
 * enumerations arithmetically false rather than merely coarse.
 *
 * **Why now, which is a decision and not a property of the change.** `PLATFORM_ROOT`
 * is `null` and nothing in this tree is signed, so no device in the field reads
 * `2.0.0`. After `ROADMAP.md` §7's key ceremony the same edit is a fleet migration.
 * That is the operator's recorded reason for the timing; it is not a claim that the
 * change is small.
 */
const VERSION = '3.0.0'

/**
 * `2.0.0`. The prediction below was right and this is the version it named.
 *
 * > The upgrade this capability is most likely to need is a *finer* vocabulary —
 * > counting refusals apart from pin moves, and fetch failures apart from fetch
 * > warnings. That cannot be done here: it is a change to the kind each
 * > `journal.note` call site passes, which is the kernel's own diagnostic
 * > vocabulary and is read by `bin/artifact.js` and by whoever is standing at the
 * > machine. So a second version of this contract arrives with a kernel change and
 * > as a second entry in `DECLARATIONS`, never as an edit to the first — every
 * > device holding a signed release of an artifact ported at `^1.0.0` reads this
 * > text.
 *
 * It happened exactly that way. `ROADMAP.md` §5's forced order ran — the call
 * sites first, then this — and the paragraph's last clause is the one that
 * shaped the file: **`1.0.0` is still here, un-edited, and still answers what it
 * promised.** `DECLARATIONS` holds both.
 *
 * **And that forced order did not run the second time, which is worth recording
 * here rather than only in the roadmap.** `3.0.0` moved *with* the kernel's call
 * sites in one commit, because it could not move after them: `tally` read through
 * an **empty** fold, so a kind the kernel wrote and this file did not name reached
 * `1.0.0` through `FOLD` and reached `2.0.0` as `other`. The order this block claims
 * as a precedent held only because that split was allowed to add to `KINDS`.
 *
 * ## Why `2` and not `1.1`, and why the operation has a new name
 *
 * A major, because the `kinds` object is **closed** and its field set is the
 * whole content of the answer. Two more fields is not an addition a `^1.0.0`
 * consumer can absorb: `contract.validate` refuses a key the schema does not
 * declare, so the same call would fail on the way out.
 *
 * That is also why the new answer could not be `counts` again. The kernel mints
 * **one** native for `@diagnostics` and `assemble.js`'s `targetChecks` picks the
 * declaration by the *port's* range, so a single object can be held to `1.0.0`
 * for one consumer and `2.0.0` for another in the same graph. One name can carry
 * one implementation and one implementation cannot satisfy two closed shapes. So
 * `2.0.0` declares `tally`, `1.0.0` keeps `counts`, and the native implements
 * both.
 *
 * Rejected: dropping `1.0.0` from the list. It is one line and it looks like
 * tidiness, and it would have created the exact hole `lib/capabilities.js`'s
 * header calls the worst outcome available — `targetChecks` returns `null` for a
 * range it cannot satisfy, `null` means *unchecked* rather than *missing*, and a
 * consumer ported at `^1.0.0` would have gone on working with no validation at
 * all on the one capability whose substrate is free text. Nothing in the graph
 * layer refuses a platform port whose range no declaration admits;
 * `artifact-planner`'s `chain.js` checks that the contract exists and never that
 * the range is satisfiable. So a version this package stops publishing is a
 * version that silently stops being enforced, which is an argument for keeping
 * one alive rather than an argument about how many consumers it has.
 *
 * Rejected also: leaving `1.0.0`'s text and letting the fold change under it.
 * The kernel's `fetch` no longer means what `1.0.0` says it means. Folding
 * `served` back into `fetch` and `refused` back into `network` — which is what
 * `counts` now does — is what keeps those sentences true rather than merely
 * unedited, and it is the only reason the un-edited text is honest.
 */
const VERSION_2 = '2.0.0'

/** The first version, kept whole. See `VERSION_2` for why it did not go away. */
const VERSION_1 = '1.0.0'

/**
 * Every kind the kernel's journal documents, plus the bucket for anything else.
 *
 * The twelve are `journal.js`'s own list, copied deliberately rather than imported:
 * an artifact cannot `require` the kernel and neither can this repo, and more to
 * the point the kernel does not *enforce* its list, so importing it would import a
 * comment. This is a closed vocabulary that happens to agree with a comment in
 * another repository, and `other` is what makes the disagreement visible instead
 * of load-bearing — a thirteenth kind appearing in the kernel shows up as a non-zero
 * `other` here rather than as a new key nobody declared.
 *
 * The order is `journal.js`'s. It decides the field order in the shape below and
 * therefore in the parsed declaration a device reads, so it is a fact worth not
 * shuffling for taste. `served` and `refused` sit where the kernel puts them —
 * beside `fetch`, because that is where a reader looks for them — and not at the
 * end where a reader could take them for an afterthought. The four `network` was
 * split into sit immediately *before* it, for the same rule read the other way: a
 * reader who came here looking for `network` finds what it stopped covering before
 * finding what it still does.
 *
 * @type {readonly string[]}
 */
const KINDS = Object.freeze([
  'fetch', 'served', 'refused',
  'unreachable', 'unadmitted', 'moved', 'expired', 'network',
  'platform', 'zone', 'discovery', 'command'
])

/**
 * `2.0.0`'s eight: the kernel's vocabulary with `network` **unsplit**.
 *
 * Not "the old list" and not a subset kept for compatibility — it is a *reading*, the
 * same way `COARSE` is. `2.0.0`'s own text enumerates seven things `network` covers
 * and promises all seven are in that number; `FOLD_2` is what keeps that promise
 * arithmetically rather than by nobody having edited the sentence.
 *
 * @type {readonly string[]}
 */
const UNSPLIT = Object.freeze(['fetch', 'served', 'refused', 'network', 'platform', 'zone', 'discovery', 'command'])

/**
 * `1.0.0`'s six, which are still exactly the six that version's text describes.
 *
 * @type {readonly string[]}
 */
const COARSE = Object.freeze(['fetch', 'network', 'platform', 'zone', 'discovery', 'command'])

/**
 * How a `2.0.0` kind is counted for a `1.0.0` reader, and the whole of why that
 * reader's declaration needed no edit.
 *
 * Both rows are a *widening* being undone, and each one restores a sentence
 * `1.0.0` wrote down:
 *
 *   - `served` → `fetch`, because `1.0.0` says `fetch` is "every event about
 *     fetching an artifact" and that "in practice an artifact reading this sees
 *     the ones that succeeded". A release served by a member is one of the two
 *     notes that sentence is about.
 *   - `refused` → `network`, because `1.0.0` says `network` "includes refusals
 *     and is not a count of them". Sending refusals anywhere else would make that
 *     sentence false in the dangerous direction: a reader looking for refusals in
 *     `network` would find none and conclude there were none.
 *
 * The one thing this cannot restore is the *rollback* note, and it is worth
 * saying rather than leaving to be found. The kernel used to write it under
 * `fetch` and now writes it under `refused`, so a `1.0.0` reader sees it in
 * `network` where it used to be in `fetch`. `1.0.0`'s text covers that too — a
 * refusal counted under `network` is exactly what it describes — but the number
 * moved, and a device comparing two runtimes across the change would see it move.
 * A fold cannot both preserve the sentence and preserve the arithmetic when the
 * kernel decides an event was mis-filed; the sentence is what was chosen, because
 * the sentence is what a reader acts on.
 *
 * And the second thing this is deliberately not doing: `1.0.0` says a kind it
 * does not name shows up as a non-zero `other`, "so that a kernel that grew a
 * seventh kind is visible". Folding means the six rows below do **not** show up
 * that way, and that is the right exception rather than a violation of the
 * rule — they are not new categories the kernel grew, they are old ones told
 * apart, and surfacing them as `other` would make a `1.0.0` reader's `fetch`
 * and `network` counts drop for no reason it could see. A genuinely new
 * thirteenth kind, with no row here, still lands in `other` for every version.
 *
 * ## The limit, which is the whole of what defeated the last attempt at §5
 *
 * **A row here reaches `counts()` and does not reach `tally()`.** This table is
 * `1.0.0`'s and only `1.0.0`'s: `diagnostics.js` passes it to `counts` alone, and
 * every other operation is handed a different table or none. So a kind the kernel
 * adds and this file folds *here* is counted correctly by a `^1.0.0` consumer and
 * lands in `other` for a `^2.0.0` one — the version that publishes an enumeration
 * of what its `network` covers is the version the row does not reach. That
 * asymmetry is why "add a `FOLD` row and touch nothing else" is not a route: it is
 * not a smaller version of this change, it is a change that silently breaks the
 * newer reader while keeping the older one honest.
 *
 * The rule it leaves behind, stated as a rule because the next reader will be here
 * for the same reason: **a new kernel kind needs a row in every fold a published
 * version reads through, one per version below the current one.** Today that is two
 * — this table and `FOLD_2` — and each is measured by its own hard literal in
 * `test/conformance.test.js` so that a table added without its case cannot go green.
 *
 * @type {Readonly<Record<string, string>>}
 */
const FOLD = Object.freeze({
  served: 'fetch',
  refused: 'network',
  unreachable: 'network',
  unadmitted: 'network',
  moved: 'network',
  expired: 'network'
})

/**
 * How a `3.0.0` kind is counted for a `2.0.0` reader: the split, undone.
 *
 * Four rows, all to `network`, and they exist because of one paragraph in `SHAPE_2`.
 * That version's operation description **enumerates** what `network` covers — a
 * network that could not be reached, an invite that did not resolve, a device joined
 * and not yet admitted, a platform pin that moved, a replication wait that expired, a
 * fold that diverged or moved on, a log that could not be re-read — and calls it
 * "everything about a joined network where this device decided nothing". Seven things,
 * named. Without these four rows, five of the seven would be counted somewhere a
 * `2.0.0` reader has no field for, `other` would rise, and that paragraph would be
 * false in the direction that matters: an operator looking for an unreachable network
 * in `network` would find nothing and conclude there were none.
 *
 * So the test of this table is arithmetic and not editorial. `2.0.0`'s `network` is
 * the *same integer* before and after the kernel's split, on the same ring, and
 * `test/conformance.test.js` compares the two rather than asserting the sentence still
 * reads well.
 *
 * **`network` is not in this table, because it is still a kind.** The kernel kept it
 * as the residue, for a reason this file cannot fix and should not hide: one call site
 * (`ArtifactPatform/lib/boot.js`, the invite-resolution loop) can report a state that
 * is *this device's own decision* — a back-off from asking again. By the kernel's
 * actor rule that belongs under `refused`, and `refused` is a number both published
 * versions already report, so moving it would change a published count. It stays under
 * `network`, which is the one place in the split where the vocabulary is knowingly
 * wrong rather than merely coarse.
 *
 * The other limit, in the same breath: this fold makes `2.0.0`'s `network` arithmetic
 * whole, and it cannot make `2.0.0` *finer*. A `^2.0.0` consumer gets the same blunt
 * number it always got and has no way to learn that the device could tell the four
 * apart. That is what a major version is for, and it is why `artifact-health` sees no
 * change from this release at all.
 *
 * @type {Readonly<Record<string, string>>}
 */
const FOLD_2 = Object.freeze({
  unreachable: 'network',
  unadmitted: 'network',
  moved: 'network',
  expired: 'network'
})

/** Where a kind outside the version's own list is counted. Never a key, always this one bucket. */
const OTHER = 'other'

/**
 * One `count` field of the `kinds` object, so the seven are written once.
 *
 * @param {string} what
 * @returns {{ type: 'number', description: string }}
 */
const rowFor = (what) => ({ type: 'number', description: what })

/**
 * `1.0.0`'s shape, un-edited. See `VERSION_2`.
 *
 * Every sentence in it is still true of what `counts` answers, because `counts`
 * folds — see `FOLD`. Read it as the description of a *coarser* reading rather
 * than of an older one: it is what the six names meant, it is what they still
 * mean, and a device that binds this version gets exactly the numbers this text
 * describes.
 *
 * @type {any}
 */
const SHAPE_1 = {
  description:
    'How many diagnostic events this device has written down, by kind. A read-only window on the kernel\'s ' +
    'own device-local journal — the bounded ring `artifact run` prints a tail of — and nothing else: there is ' +
    'no operation here that writes to it, clears it, changes its bounds, or returns one character of what it ' +
    'says. The journal holds free text supplied by whoever wrote the code that failed, so only counts cross ' +
    'this boundary, and the object they cross in is closed: a kind that is not one of the six this kernel ' +
    'documents is counted under "other" rather than appearing as a name. Two things to write against. The ' +
    'ring is device-wide, not per-network and not per-artifact, so what is counted here includes events ' +
    'belonging to other networks this device has joined and to artifacts the caller cannot see — which is a ' +
    'disclosure the network accepted when it signed the binding, and is why nothing here names a subject. ' +
    'And a kind is not a category: read the operation\'s description before putting any of these numbers ' +
    'under a heading, because the kernel chose these six names for a person reading a terminal.',
  operations: [
    {
      name: 'counts',
      description:
        'The counts, taken together in one call so that no caller can render a number without the ' +
        'qualification that comes with it. What each name does and does not mean, because this is the whole ' +
        'content of the capability: "zone" is an instance whose thread died after it was built, and is the ' +
        'one name here that means exactly what an operator would guess. "network" is every event about a ' +
        'joined network — a refused contract, an undeliverable instance, a network that could not be ' +
        'reached, a device not yet admitted, a moved platform pin, a replication wait that expired — so it ' +
        'includes refusals and is not a count of them. "fetch" is every event about fetching an artifact, ' +
        'and in practice an artifact reading this sees the ones that *succeeded*: a release refused as a ' +
        'rollback, or a release served by a member rather than by its author. A fetch that failed takes the ' +
        'boot down before any artifact runs, so it is recorded and then nobody in a realm is left to ask. ' +
        '"platform" is this runtime\'s own state — a version fallback, a release that is not current, a ' +
        'teardown that did not finish. "discovery" is how this device reached the world. "command" is a ' +
        'command name that meant more than one thing. "other" is any kind this contract does not name, ' +
        'which should be zero and is reported so that a kernel that grew a seventh kind is visible rather ' +
        'than silently uncounted.',
      params: [],
      returns: {
        type: 'object',
        description:
          'The whole reading. Closed, and every field a number: there is nowhere in this object for a ' +
          'string to sit, which is the property that makes a journal of free text safe to count from.',
        fields: {
          kinds: {
            type: 'object',
            description:
              'One field per kind, always all seven, always present, zero when nothing of that kind is ' +
              'held. Zero is reported rather than omitted on purpose — an absent key and a measured zero ' +
              'read identically to a caller and mean different things, and this contract would rather say ' +
              'zero and be qualified by the sentences above than be silent and be guessed at. These are ' +
              'counts of what the ring still *holds*, so each is a lower bound whenever "dropped" is ' +
              'above zero.',
            fields: {
              fetch: rowFor('Events about fetching an artifact. Mostly successful fetches worth noting, not failures — see the operation\'s description.'),
              network: rowFor('Events about a joined network. Includes refusals and is not a refusal count.'),
              platform: rowFor('Events about this runtime\'s own version and state.'),
              zone: rowFor('Instances whose thread died after being built. This one is exactly what its name says.'),
              discovery: rowFor('Events about how this device reached the world.'),
              command: rowFor('Command names that meant more than one thing on this device.'),
              other: rowFor('Events whose kind this contract does not name. Should be zero; reported so that a kernel with a seventh kind is visible.')
            }
          },
          dropped: {
            type: 'number',
            description:
              'How many events the ring discarded to stay inside its bound, oldest first, since this ' +
              'process started. Not decoration: above zero it means every count in "kinds" is a lower ' +
              'bound and the events that fell off are unattributed, because the ring drops entries and not ' +
              'counters. It is also the only signal a caller has that this device is producing diagnostics ' +
              'faster than one process\'s worth of memory holds.'
          }
        }
      }
    }
  ]
}

/**
 * `2.0.0`'s shape: the kernel's finer vocabulary, and one new promise the coarse
 * one could not make.
 *
 * The promise is about `fetch`, and it is the reason this version exists rather
 * than a consequence of it. In `1.0.0`, `fetch` was "every event about fetching",
 * two of whose three writers were on the success path — so the honest description
 * had to warn a reader *off* the obvious reading, and a dashboard that ignored
 * the warning would render the anti-rollback floor engaging as a fault. Here
 * `fetch` is failures and nothing else, `served` is the success worth noting, and
 * `refused` is every decision this device made including the floor's. A caller
 * may put `fetch` under a heading that says failures. That sentence is the whole
 * of what changed, and it could not have been written without the kernel change
 * underneath it.
 *
 * @type {any}
 */
const SHAPE_2 = {
  description:
    'How many diagnostic events this device has written down, by kind. A read-only window on the kernel\'s ' +
    'own device-local journal — the bounded ring `artifact run` prints a tail of — and nothing else: there is ' +
    'no operation here that writes to it, clears it, changes its bounds, or returns one character of what it ' +
    'says. The journal holds free text supplied by whoever wrote the code that failed, so only counts cross ' +
    'this boundary, and the object they cross in is closed: a kind that is not one of the eight this kernel ' +
    'documents is counted under "other" rather than appearing as a name. Two things to write against. The ' +
    'ring is device-wide, not per-network and not per-artifact, so what is counted here includes events ' +
    'belonging to other networks this device has joined and to artifacts the caller cannot see — which is a ' +
    'disclosure the network accepted when it signed the binding, and is why nothing here names a subject. ' +
    'And these names are the kernel\'s own, chosen so that a person reading a terminal understands the line ' +
    'and a caller counting them is counting one thing per name: the kind says who decided and whether the ' +
    'thing happened. Four of the eight are exactly one thing each and one of them is still four questions ' +
    'under one word — read the operation\'s description before putting any of these numbers under a heading.',
  operations: [
    {
      name: 'tally',
      description:
        'The counts, taken together in one call so that no caller can render a number without the ' +
        'qualification that comes with it. A different name from version 1\'s "counts" because the kernel ' +
        'mints one object for this port and one method cannot answer two closed shapes; both are on it, and ' +
        'which one a caller may reach is decided by the range its port declares. What each name means. ' +
        '"fetch" is an artifact that could not be obtained, and this version promises it is failures and ' +
        'nothing else — the successes that used to be in it are under "served", so a caller may put this ' +
        'number under a heading that says failures, which version 1 could not say. In practice an artifact ' +
        'reading this sees zero, and the zero is honest rather than empty: the one call site that fetches ' +
        'throws out of the boot, uncaught, and tears the device down before any artifact runs, so a device ' +
        'you can ask has not had one. Whoever is standing at the machine reads it in `artifact run`. ' +
        '"served" is an artifact that did arrive with something worth knowing about how — today, a release a ' +
        'member supplied because the author could not be reached, which is verified byte for byte and may ' +
        'still be behind. "refused" is this device declining something it could have used: a version below ' +
        'the anti-rollback floor, a contract no instance in the graph satisfies, an instance nothing could ' +
        'deliver, a network whose platform pin this runtime cannot meet, a network retired mid-session ' +
        'because the fold stopped naming a right it was using. Some of those are defences working exactly as ' +
        'designed, which is why they are their own count and not an error count. "network" is the one name ' +
        'here that is still several questions: a network that could not be reached, an invite that did not ' +
        'resolve, a device joined and not yet admitted, a platform pin that moved, a replication wait that ' +
        'expired, a fold that diverged or moved on, a log that could not be re-read — everything about a ' +
        'joined network where this device decided nothing. "platform" is this runtime\'s own state — a ' +
        'version fallback, a release that is not current, a teardown that did not finish. "zone" is an ' +
        'instance whose thread died after it was built, and has exactly one writer. "discovery" is how this ' +
        'device reached the world. "command" is a command name that meant more than one thing. "other" is ' +
        'any kind this contract does not name, which should be zero and is reported so that a kernel that ' +
        'grew a ninth kind is visible rather than silently uncounted.',
      params: [],
      returns: {
        type: 'object',
        description:
          'The whole reading. Closed, and every field a number: there is nowhere in this object for a ' +
          'string to sit, which is the property that makes a journal of free text safe to count from.',
        fields: {
          kinds: {
            type: 'object',
            description:
              'One field per kind, always all nine, always present, zero when nothing of that kind is ' +
              'held. Zero is reported rather than omitted on purpose — an absent key and a measured zero ' +
              'read identically to a caller and mean different things, and this contract would rather say ' +
              'zero and be qualified by the sentences above than be silent and be guessed at. These are ' +
              'counts of what the ring still *holds*, so each is a lower bound whenever "dropped" is ' +
              'above zero.',
            fields: {
              fetch: rowFor('Artifacts that could not be obtained. Failures only — nothing on a success path is counted here, and this is a promise rather than a description.'),
              served: rowFor('Artifacts that did arrive, with something about how worth an operator\'s attention. A success, never a fault.'),
              refused: rowFor('Things this device declined to use. A decision, so neither a fault nor a success; some of these are defences engaging.'),
              network: rowFor('Events about a joined network where this device decided nothing. Still several questions under one name — see the operation.'),
              platform: rowFor('Events about this runtime\'s own version and state.'),
              zone: rowFor('Instances whose thread died after being built. This one is exactly what its name says.'),
              discovery: rowFor('Events about how this device reached the world.'),
              command: rowFor('Command names that meant more than one thing on this device.'),
              other: rowFor('Events whose kind this contract does not name. Should be zero; reported so that a kernel with a ninth kind is visible.')
            }
          },
          dropped: {
            type: 'number',
            description:
              'How many events the ring discarded to stay inside its bound, oldest first, since this ' +
              'process started. Not decoration: above zero it means every count in "kinds" is a lower ' +
              'bound and the events that fell off are unattributed, because the ring drops entries and not ' +
              'counters. It is also the only signal a caller has that this device is producing diagnostics ' +
              'faster than one process\'s worth of memory holds.'
          }
        }
      }
    }
  ]
}

/**
 * `3.0.0`'s shape: `network` told apart, and one name kept that is not a synonym.
 *
 * The new promise is about the four, and it is stated as a promise rather than a
 * description for the same reason `2.0.0` did that for `fetch`: a caller may put
 * `unreachable` under a heading that says a network could not be answered, and could
 * not have done that with `2.0.0`'s `network`, which also held pins and admissions.
 *
 * What this version deliberately does **not** claim is that `network` is now empty.
 * It is the residue and it is documented as one, with the single thing that is in it
 * named: an invite this device has decided not to ask about again. That is a decision
 * and by the kernel's own actor rule it belongs under `refused` — but `refused` is a
 * number `1.0.0` and `2.0.0` both publish, and moving an event into it would move a
 * count two live versions already promised. So the residue is the price of not
 * breaking arithmetic that is already published, said in the declaration a caller
 * reads rather than left in a commit message. See `FOLD_2`.
 *
 * @type {any}
 */
const SHAPE_3 = {
  description:
    'How many diagnostic events this device has written down, by kind. A read-only window on the kernel\'s ' +
    'own device-local journal — the bounded ring `artifact run` prints a tail of — and nothing else: there is ' +
    'no operation here that writes to it, clears it, changes its bounds, or returns one character of what it ' +
    'says. The journal holds free text supplied by whoever wrote the code that failed, so only counts cross ' +
    'this boundary, and the object they cross in is closed: a kind that is not one of the twelve this kernel ' +
    'documents is counted under "other" rather than appearing as a name. Two things to write against. The ' +
    'ring is device-wide, not per-network and not per-artifact, so what is counted here includes events ' +
    'belonging to other networks this device has joined and to artifacts the caller cannot see — which is a ' +
    'disclosure the network accepted when it signed the binding, and is why nothing here names a subject. ' +
    'And these names are the kernel\'s own, chosen so that a person reading a terminal understands the line ' +
    'and a caller counting them is counting one thing per name: the kind says who decided and whether the ' +
    'thing happened. Eleven of the twelve are exactly one thing each. The twelfth is "network", which this ' +
    'version keeps as a named residue rather than deleting — read the operation\'s description for what is ' +
    'in it and why it is not zero.',
  operations: [
    {
      name: 'census',
      description:
        'The counts, taken together in one call so that no caller can render a number without the ' +
        'qualification that comes with it. A third name, after version 1\'s "counts" and version 2\'s ' +
        '"tally", because the kernel mints one object for this port and one method cannot answer three ' +
        'closed shapes; all three are on it, and which one a caller may reach is decided by the range its ' +
        'port declares. What each name means. "fetch" is an artifact that could not be obtained, failures ' +
        'and nothing else, and in practice an artifact reading this sees zero: the one call site that ' +
        'fetches throws out of the boot, uncaught, and tears the device down before any artifact runs, so a ' +
        'device you can ask has not had one. Whoever is standing at the machine reads it in `artifact run`. ' +
        '"served" is an artifact that did arrive with something worth knowing about how — today, a release a ' +
        'member supplied because the author could not be reached, which is verified byte for byte and may ' +
        'still be behind. "refused" is this device declining something it could have used: a version below ' +
        'the anti-rollback floor, a contract no instance in the graph satisfies, an instance nothing could ' +
        'deliver, a network whose platform pin this runtime cannot meet, a network retired mid-session ' +
        'because the fold stopped naming a right it was using. Some of those are defences working exactly as ' +
        'designed, which is why they are their own count and not an error count. The next four are what ' +
        'version 2 counted under one word, and each is now one question: "unreachable" is a joined network ' +
        'this device could get no answer out of — no peer served its manifest, or its log could not be ' +
        're-read. "unadmitted" is joined and not yet a member, where the repair is an append somebody else ' +
        'has to sign, which is why it is not a refusal. "moved" is the network having changed while this ' +
        'device went on running what it was given — a platform pin raised above the manifest it was founded ' +
        'on, or a fold that diverged or moved on. "expired" is a bounded wait this device gave up on having ' +
        'decided nothing — a replication settle, or an invite past its own deadline. "network" is what is ' +
        'left, and it is a real count rather than a legacy zero: today it is an invite that did not resolve ' +
        'because this device is deliberately not asking again yet. By the rule above that is a decision and ' +
        'belongs under "refused"; it is here because "refused" is a number two earlier versions of this ' +
        'contract already publish and moving an event into it would change a count they promised. Treat ' +
        '"network" as "something about a joined network that none of the four names covers" and expect it to ' +
        'shrink, not as a synonym for any of them. "platform" is this runtime\'s own state — a version ' +
        'fallback, a release that is not current, a teardown that did not finish. "zone" is an instance ' +
        'whose thread died after it was built, and has exactly one writer. "discovery" is how this device ' +
        'reached the world. "command" is a command name that meant more than one thing. "other" is any kind ' +
        'this contract does not name, which should be zero and is reported so that a kernel that grew a ' +
        'thirteenth kind is visible rather than silently uncounted.',
      params: [],
      returns: {
        type: 'object',
        description:
          'The whole reading. Closed, and every field a number: there is nowhere in this object for a ' +
          'string to sit, which is the property that makes a journal of free text safe to count from.',
        fields: {
          kinds: {
            type: 'object',
            description:
              'One field per kind, always all thirteen, always present, zero when nothing of that kind is ' +
              'held. Zero is reported rather than omitted on purpose — an absent key and a measured zero ' +
              'read identically to a caller and mean different things, and this contract would rather say ' +
              'zero and be qualified by the sentences above than be silent and be guessed at. These are ' +
              'counts of what the ring still *holds*, so each is a lower bound whenever "dropped" is ' +
              'above zero.',
            fields: {
              fetch: rowFor('Artifacts that could not be obtained. Failures only — nothing on a success path is counted here, and this is a promise rather than a description.'),
              served: rowFor('Artifacts that did arrive, with something about how worth an operator\'s attention. A success, never a fault.'),
              refused: rowFor('Things this device declined to use. A decision, so neither a fault nor a success; some of these are defences engaging.'),
              unreachable: rowFor('Joined networks that could not be made to answer: no peer served a manifest, or a log could not be re-read.'),
              unadmitted: rowFor('Joined networks where no signed entry makes this device a member yet. Repaired by somebody else\'s append, which is why it is not a refusal.'),
              moved: rowFor('Networks that changed while this device went on running what it was given: a raised platform pin, a fold that diverged or moved on.'),
              expired: rowFor('Bounded waits this device gave up on, having decided nothing: a replication settle, an invite past its own deadline.'),
              network: rowFor('The residue: something about a joined network that none of the four names above covers. Not a synonym for any of them — see the operation.'),
              platform: rowFor('Events about this runtime\'s own version and state.'),
              zone: rowFor('Instances whose thread died after being built. This one is exactly what its name says.'),
              discovery: rowFor('Events about how this device reached the world.'),
              command: rowFor('Command names that meant more than one thing on this device.'),
              other: rowFor('Events whose kind this contract does not name. Should be zero; reported so that a kernel with a thirteenth kind is visible.')
            }
          },
          dropped: {
            type: 'number',
            description:
              'How many events the ring discarded to stay inside its bound, oldest first, since this ' +
              'process started. Not decoration: above zero it means every count in "kinds" is a lower ' +
              'bound and the events that fell off are unattributed, because the ring drops entries and not ' +
              'counters. It is also the only signal a caller has that this device is producing diagnostics ' +
              'faster than one process\'s worth of memory holds.'
          }
        }
      }
    }
  ]
}

if (!capability.isPlatformContract(ID)) {
  throw new Error(
    `platform-diagnostics: ${JSON.stringify(ID)} is outside the ${capability.PLATFORM_PREFIX} namespace; ` +
    'an id without the prefix is one an artifact may declare for itself, and the shape resolvers seed the ' +
    'platform table before they read a manifest — so this entry would silently override a signed declaration'
  )
}

/**
 * The first version, still published and still answering what it promised.
 *
 * @type {Declaration}
 */
const DECLARATION_1 = Object.freeze({
  id: ID,
  version: VERSION_1,
  shape: contract.parseShape(SHAPE_1, `platform declaration ${ID}@${VERSION_1}.shape`)
})

/**
 * The second version, still published and still *arithmetically* true — a stronger
 * claim than still listed, and the whole of what `FOLD_2` is for.
 *
 * Not a compatibility shim for a hypothetical consumer: `artifact-health` binds
 * `^2.0.0`, so this is the live path for the only artifact in the tree that reads
 * this capability at all.
 *
 * @type {Declaration}
 */
const DECLARATION_2 = Object.freeze({
  id: ID,
  version: VERSION_2,
  shape: contract.parseShape(SHAPE_2, `platform declaration ${ID}@${VERSION_2}.shape`)
})

/**
 * The current declaration, shaped exactly like `manifest.contracts[i]` holds one,
 * so a consumer needs no translation step and cannot drift from the manifest
 * vocabulary it is standing in for.
 *
 * `DECLARATION` is the *current* one rather than the first, which matters for one
 * consumer: `ArtifactPatform/test/chain.test.js` asserts that each capability id
 * resolves to the object its own package froze, so that a `file:../` link
 * pointing somewhere plausible fails there rather than as an unchecked call on a
 * device. That assertion asks whether the composed list *contains* this object,
 * not whether it is the only one.
 *
 * @type {Declaration}
 */
const DECLARATION = Object.freeze({
  id: ID,
  version: VERSION,
  shape: contract.parseShape(SHAPE_3, `platform declaration ${ID}@${VERSION}.shape`)
})

/**
 * Every version of this capability this package knows, as a list.
 *
 * **Three entries, and this is the day the list shape stopped being a prediction.**
 * It said:
 *
 * > The list rather than the entry because `chain.js`'s `visible` feeds a
 * > substitution rule that picks a baseline out of the versions in range, and
 * > `assemble.js` filters these by the port's range — a consumer that had to know
 * > the count is a consumer that breaks on the day there are two.
 *
 * Two happened and nothing downstream changed for it. Three happened and nothing
 * changed again, and *that* is the measurement worth recording: `lib/capabilities.js`
 * composes by spread and checks by summing the sources' own lengths, so the kernel
 * has no count of this list anywhere to keep in step.
 *
 * Ascending, because `targetChecks` takes the *first* declaration whose version
 * satisfies the port's range and a port at `^1.0.0` must land on `1.0.0`. Order
 * is load-bearing rather than tidy: reversed, nothing would change today — no
 * caret range in the tree admits two of these — and the day a `1.1.0` exists it
 * would silently start answering `^1.0.0` ports with the higher of the two.
 *
 * @type {readonly Declaration[]}
 */
const DECLARATIONS = Object.freeze([DECLARATION_1, DECLARATION_2, DECLARATION])

/**
 * One platform capability declaration.
 *
 * Declared here rather than aliased from `artifact-protocol`: this file is
 * `module.exports = <expression>`, which TypeScript reads as `export =`, and a
 * typedef in such a file is not a named type export of it — so re-declaring one as
 * an alias of the protocol's `Declaration` collides with that declaration in
 * whichever repository compiles both packages as one program, invisibly here.
 * `artifact-net/lib/lan.js` has the full account; it cost a day there.
 *
 * @typedef {object} Declaration
 * @property {string} id
 * @property {string} version
 * @property {import('artifact-protocol/contract').Shape} shape
 */

module.exports = {
  ID,
  VERSION,
  VERSION_1,
  VERSION_2,
  KINDS,
  UNSPLIT,
  COARSE,
  FOLD,
  FOLD_2,
  OTHER,
  DECLARATION,
  DECLARATION_1,
  DECLARATION_2,
  DECLARATIONS
}
