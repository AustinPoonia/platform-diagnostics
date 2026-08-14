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
 * schema says `open: true`. `kinds` below is a closed object of **seven named
 * numeric fields**, so "no string out of the journal can become a key in this
 * answer" is enforced by `assemble.js`'s `checkedCall` — the kernel's own check,
 * on every call, on every device — rather than by this repo's implementation being
 * careful.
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
 * A **kind is not a category**. The kernel's vocabulary was chosen for a person
 * reading `artifact run`'s output, not for a monitor, and three of the seven names
 * below mix things an operator would want counted apart:
 *
 *   - `zone` is the sharp one. `boot.js` notes it from exactly one place — a
 *     `Zones.watch` subscription — and that place is a thread that died after
 *     `build`. So this count *is* the zone-death count, and it is the one row here
 *     that answers one of §5's questions in the words §5 asks it.
 *   - `network` is the blunt one. A contract refusal, an undeliverable instance, a
 *     network that could not be reached, a device not yet admitted, a raised
 *     platform pin and a replication settle that expired are all `network`. So a
 *     `network` count includes refusals and is **not** a refusal count.
 *   - `fetch` is the misleading one, and the direction it misleads in is the
 *     dangerous one. The only fetch *failure* the kernel writes is thrown out of
 *     `bootNetwork` and tears the device down before any artifact runs, so an
 *     artifact reading this will essentially never see one. What it will see are
 *     the two notes a *successful* fetch leaves: a release refused as a rollback,
 *     and a release that came from a member rather than from its author. A reader
 *     who takes `fetch` for "fetch failures" reads a rollback refusal — which is a
 *     defence working — as a fault.
 *
 * Those three sentences are in the operation's own description below rather than
 * only here, because the description is what a caller sees and the honest failure
 * mode of this capability is a dashboard that renders a count under a heading the
 * kernel never promised.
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
 * `1.0.0`, and the second version is already predictable, which is why this is a
 * list below rather than a constant.
 *
 * The upgrade this capability is most likely to need is a *finer* vocabulary —
 * counting refusals apart from pin moves, and fetch failures apart from fetch
 * warnings. That cannot be done here: it is a change to the kind each
 * `journal.note` call site passes, which is the kernel's own diagnostic
 * vocabulary and is read by `bin/artifact.js` and by whoever is standing at the
 * machine. So a second version of this contract arrives with a kernel change and
 * as a second entry in `DECLARATIONS`, never as an edit to the first — every
 * device holding a signed release of an artifact ported at `^1.0.0` reads this
 * text.
 */
const VERSION = '1.0.0'

/**
 * Every kind the kernel's journal documents, plus the bucket for anything else.
 *
 * The six are `journal.js`'s own list, copied deliberately rather than imported:
 * an artifact cannot `require` the kernel and neither can this repo, and more to
 * the point the kernel does not *enforce* its list, so importing it would import a
 * comment. This is a closed vocabulary that happens to agree with a comment in
 * another repository, and `other` is what makes the disagreement visible instead
 * of load-bearing — a seventh kind appearing in the kernel shows up as a non-zero
 * `other` here rather than as a new key nobody declared.
 *
 * The order is `journal.js`'s. It decides the field order in the shape below and
 * therefore in the parsed declaration a device reads, so it is a fact worth not
 * shuffling for taste.
 *
 * @type {readonly string[]}
 */
const KINDS = Object.freeze(['fetch', 'network', 'platform', 'zone', 'discovery', 'command'])

/** Where a kind outside `KINDS` is counted. Never a key, always this one bucket. */
const OTHER = 'other'

/**
 * One `count` field of the `kinds` object, so the seven are written once.
 *
 * @param {string} what
 * @returns {{ type: 'number', description: string }}
 */
const rowFor = (what) => ({ type: 'number', description: what })

/** @type {any} */
const SHAPE = {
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

if (!capability.isPlatformContract(ID)) {
  throw new Error(
    `platform-diagnostics: ${JSON.stringify(ID)} is outside the ${capability.PLATFORM_PREFIX} namespace; ` +
    'an id without the prefix is one an artifact may declare for itself, and the shape resolvers seed the ' +
    'platform table before they read a manifest — so this entry would silently override a signed declaration'
  )
}

/**
 * The declaration, shaped exactly like `manifest.contracts[i]` holds one, so a
 * consumer needs no translation step and cannot drift from the manifest
 * vocabulary it is standing in for.
 *
 * @type {Declaration}
 */
const DECLARATION = Object.freeze({
  id: ID,
  version: VERSION,
  shape: contract.parseShape(SHAPE, `platform declaration ${ID}.shape`)
})

/**
 * Every version of this capability this package knows, as a list.
 *
 * One entry today. The list rather than the entry because `chain.js`'s `visible`
 * feeds a substitution rule that picks a baseline out of the versions in range,
 * and `assemble.js` filters these by the port's range — a consumer that had to
 * know the count is a consumer that breaks on the day there are two.
 *
 * @type {readonly Declaration[]}
 */
const DECLARATIONS = Object.freeze([DECLARATION])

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

module.exports = { ID, VERSION, KINDS, OTHER, DECLARATION, DECLARATIONS }
