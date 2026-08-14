/**
 * The declaration and the implementation, driven against each other.
 *
 * Every `platform-*` repo has one of these and the argument is always the same: a
 * capability's shape used to be proved by the kernel's suite or by nothing at all,
 * and `assemble.js`'s `checkedCall` — the only thing that ever compared a
 * declaration to an implementation — runs at runtime, on a device, for whichever
 * operation an artifact happened to call. So this suite reads the *shipped*
 * declaration, walks every operation in it, and does to each what `checkedCall`
 * does: arguments in through the declared parameter schemas, the answer back through
 * the declared return schema, both with `contract.validate`. Nothing here restates a
 * shape.
 *
 * ## What this capability adds to that pattern, and it is the reason to read on
 *
 * The other six count as a win if the implementation satisfies its declaration. This
 * one has a second obligation that is a *security* property rather than a
 * conformance one, and it is the harder half:
 *
 *   **no free text may cross.** The substrate is a ring of sentences written by
 *   authors this device's owner did not choose — `boot.js` carries `artifact-net`'s
 *   `err.message` through verbatim and says so in as many words — and the journal is
 *   allowed to hold them because it dies with the process. An artifact holding this
 *   port is not the process: from inside a realm a string can reach a
 *   `platform:feed`, which is append-only, replicating and not confidential.
 *
 * So half the cases below are the leak cases, and they are written the way
 * `ArtifactPatform/test/journal.test.js` writes its secret cases, for the reason
 * that file gives: an `artifact-operator` case named "no secret key reaches a
 * stream" passed while broken because it asserted over wrapped words, and a
 * 128-character key contains no space. Every assertion here is an `includes` of a
 * whole unbroken string against the *whole serialised answer*, never against a
 * field somebody remembered to check.
 *
 * The one case in the file that would be worth writing even if everything else were
 * deleted: a ring whose entries carry a `kind` that is itself an attacker's string,
 * with a secret inside it, alongside a `subject` and a `detail` that are secrets
 * too. `journal.js`'s `note()` documents a closed vocabulary and does **not** check
 * it, so this is not a hypothetical about a hostile kernel — it is what a single
 * future call site passing a variable would produce.
 *
 * ## What the substrate is, and the exact edge of what that proves
 *
 * The real substrate is `ArtifactPatform/lib/journal.js`, a ring filled by call
 * sites in `boot.js` and `source.js`. None of that is here and an in-memory
 * stand-in is used instead, at exactly the two members `lib/diagnostics.js`
 * declares it needs.
 *
 *   - **What this proves.** That the one declared operation exists and answers in
 *     the declared shape; that every kind the kernel documents has a field and every
 *     kind it does not is bucketed; that the answer is closed, so the kernel's own
 *     `checkedCall` would refuse an undeclared key; that no `kind`, `subject` or
 *     `detail` reaches the answer in any form; that `dropped` is read and not
 *     derived; that the call is a pure read, taking nothing from the ring's write
 *     surface and leaving its contents alone; and that a caller cannot edit what it
 *     was handed into something the next caller sees.
 *
 *   - **What it cannot prove.** That the kernel's journal actually records a zone
 *     death, that `boot.js` subscribes to `Zones.watch` at all, that a fetch failure
 *     never reaches a realm because the boot it happened on threw, or that
 *     `journal.js`'s six documented kinds are the six named in `lib/declaration.js`.
 *     Every one of those is a fact about the kernel, and
 *     `ArtifactPatform/test/diagnostics.test.js` is the only suite that can see a
 *     real boot, this implementation and `artifact-health` at once. A suite here
 *     that stood up a `Journal` would be re-testing the kernel through a capability,
 *     which is how you end up with two half-proofs of one property and no owner for
 *     either.
 *
 * ## Why the fixture is asserted before anything uses it
 *
 * The first case checks the stand-in against the properties the rest of the file
 * relies on — that it holds the kinds it was given, in order, and that its `dropped`
 * is whatever it was told rather than a count of anything. A conformance suite
 * driving a fixture that quietly stopped holding entries would pass everything and
 * mean nothing, and this file has no network and no timing to blame for a silence.
 */
const t = require('bare-tap')
const assert = require('bare-assert')

const { contract } = require('artifact-protocol')
const {
  DECLARATION, DECLARATION_1, DECLARATIONS,
  ID, VERSION, VERSION_1, KINDS, COARSE, FOLD, OTHER, diagnostics
} = require('..')

/** @type {[string, () => Promise<void> | void][]} */
const cases = []
const test = (/** @type {string} */ n, /** @type {any} */ f) => cases.push([n, f])

/**
 * Narrow a thrown value, loudly.
 *
 * Duck-typed rather than `instanceof Error`, matching every other suite in this
 * tree: a value thrown across a realm boundary carries that realm's
 * `Error.prototype` and fails the host's check while being an error in every sense a
 * test cares about. Nothing here crosses a realm, and copying the strict version
 * would be a difference between suites with no argument behind it.
 *
 * @param {unknown} err
 * @returns {asserts err is Error}
 */
function threw (err) {
  const shape = /** @type {{ message?: unknown } | null | undefined} */ (err)
  assert.ok(typeof shape?.message === 'string', `threw something with no message: ${String(err)}`)
}

/**
 * The two published versions, each as the three facts a case needs about it: the
 * declaration to drive against, the operation name that version answers on, and
 * the field set its `kinds` object carries.
 *
 * Every driven case below runs over both, in a loop, and that is the point rather
 * than economy. Two versions of one capability minted as **one native object** is
 * the arrangement `assemble.js` has always allowed and nothing had ever built, so
 * the failure mode to guard is not that either version is wrong on its own — it is
 * that the second one, added later, quietly stops the first from being what it
 * promised. A suite that drove only the current version would pass on the day that
 * happened.
 *
 * `all` is derived from each version's own exported vocabulary rather than
 * written out, so a field added to a shape and not to the list fails here instead
 * of being asserted against itself.
 */
const VERSIONS = [
  { name: '1.0.0', decl: DECLARATION_1, op: 'counts', all: [...COARSE, OTHER] },
  { name: '2.0.0', decl: DECLARATION, op: 'tally', all: [...KINDS, OTHER] }
]

/** @typedef {(typeof VERSIONS)[number]} Version */

/** The current version, for the cases that are about what changed rather than about both. */
const V2 = VERSIONS[1]
/** The first, for the same reason facing the other way. */
const V1 = VERSIONS[0]

/** One declared operation, by name, failing loudly rather than returning undefined. */
function operation (/** @type {Version} */ v, /** @type {string} */ name) {
  const op = v.decl.shape.operations.find((o) => o.name === name)
  // Not `?.` and not a default. A renamed operation means every case below is
  // exercising a shape of this file's invention, which is the whole failure mode the
  // "read the shipped declaration" argument is about.
  assert.ok(op !== undefined,
    `${ID}@${v.name} no longer declares ${name}; it declares ` +
    v.decl.shape.operations.map((o) => o.name).join(', '))
  return op
}

/**
 * Do to one call exactly what `assemble.js`'s `checkedCall` does to it.
 *
 * Arguments through the declared parameter schemas, the answer through the declared
 * return schema, both with `contract.validate`, which throws on a fault. That is the
 * point of driving it this way rather than writing `assert.equal` on each shape by
 * hand: the kernel's check and this one are the *same function over the same
 * document*, so a declaration this implementation cannot satisfy fails here rather
 * than on somebody's device mid-call.
 *
 * For this capability the return check is doing more work than it looks. The
 * declared `kinds` object is **closed**, and `contract.validate` refuses a key an
 * object schema does not declare — so every call routed through here is also an
 * assertion that no journal string became a field name.
 *
 * The declared params are walked rather than the supplied args, so a call that
 * forgot a required argument is a fault and not a silent skip. `optional` is the
 * declaration's way of saying an absence is legal, and `validate` reads it.
 *
 * The version is a parameter because that is exactly what `targetChecks` resolves
 * on a device: the port names a range, the range selects one of the declarations
 * in `DECLARATIONS`, and the answer is validated against *that* one. Passing the
 * pair through here is what makes this the same operation the kernel performs
 * rather than a check against whichever declaration this file happened to import.
 *
 * @param {Version} v @param {any} instance @param {any[]} [args]
 */
async function checked (v, instance, args = []) {
  const op = operation(v, v.op)

  op.params.forEach((param, i) => {
    if (args[i] === undefined && param.optional === true) return
    contract.validate(args[i], param, `${ID}@${v.name}.${v.op}(${param.name})`)
  })

  const method = instance.methods[v.op]
  assert.equal(typeof method, 'function', `${v.op} is not a function on the built instance`)

  const answer = await method(...args)
  if (op.returns !== undefined) contract.validate(answer, op.returns, `${ID}@${v.name}.${v.op}() return value`)
  return answer
}

/* ───────────────────────────── the substrate ────────────────────────────── */

/**
 * A stand-in for the kernel's ring, at exactly the two members
 * `lib/diagnostics.js` declares it needs and not one more.
 *
 * Entries are given as whole journal-shaped records — `seq`, `at`, `kind`,
 * `subject`, `detail` — rather than as bare kinds, and that is the decision in this
 * fixture worth arguing. A fixture supplying `{ kind }` alone would make every leak
 * case in this file vacuous: there would be nothing to leak, and the assertions
 * would be theatre. So the fixture is as wide as the real thing, and the narrowness
 * lives where it belongs, in the implementation's typedef.
 *
 * `note` is deliberately present **and poisoned**. The real `Journal` has one, this
 * capability must never reach it, and a fixture that simply omitted it would prove
 * only that the code does not call something that does not exist. Calling it fails
 * the run by name.
 *
 * @param {{ kind: string, subject?: string, detail?: string }[]} entries
 * @param {number} [dropped]
 */
function ring (entries, dropped = 0) {
  let seq = 0
  const held = entries.map((e) => ({
    seq: seq++,
    at: 1700000000000 + seq,
    kind: e.kind,
    subject: e.subject ?? 'a-subject',
    detail: e.detail ?? 'a detail sentence, as the kernel writes them'
  }))
  return {
    /** A copy, exactly as `journal.js` answers, so a caller cannot edit history. */
    entries: () => held.map((e) => ({ ...e })),
    dropped,
    /** The write surface this capability must never take. */
    note () { assert.fail('the diagnostics port reached the ring\'s write surface') },
    /** And the bound it must never move. */
    limit: 128
  }
}

/* ───────────────────────── the fixture, checked first ───────────────────── */

test('the stand-in holds what it was given, and its dropped count is told to it', () => {
  const r = ring([{ kind: 'zone' }, { kind: 'network' }], 7)
  assert.equal(r.entries().length, 2, 'the fixture is not holding its entries')
  assert.equal(r.entries().map((e) => e.kind).join(','), 'zone,network', 'and not in the order it was given them')
  assert.equal(r.dropped, 7, 'dropped is a number the ring reports, never one this fixture computed')
  // The five fields a real entry carries, so the leak cases below have something to
  // leak. A fixture that narrowed here would make them all pass for free.
  assert.equal(Object.keys(r.entries()[0]).sort().join(','), 'at,detail,kind,seq,subject')
})

/* ──────────────────── the declared operation, driven ───────────────────── */

for (const v of VERSIONS) {
  test(`${v.name}: ${v.op} answers every declared kind, at zero, on an empty ring`, async () => {
    // The case that decides the hardest small question in the declaration: a kind with
    // nothing in it is reported as zero rather than omitted. An absent key and a
    // measured zero read identically to a caller and mean different things, and this
    // capability would rather say zero and be qualified than be silent and be guessed
    // at — which is `artifact-health`'s argument for `limits()`, one layer down.
    const built = diagnostics('@diagnostics', ring([]))
    const answer = await checked(v, built)

    for (const kind of v.all) {
      assert.equal(answer.kinds[kind], 0, `${kind} is absent or non-zero on an empty ring`)
    }
    assert.equal(Object.keys(answer.kinds).sort().join(','), v.all.slice().sort().join(','),
      'the answer carries a different set of kinds than the declaration names')
    assert.equal(answer.dropped, 0)
  })

  test(`${v.name}: a kind is counted once per entry, and the names do not bleed into each other`, async () => {
    const answer = await checked(v, diagnostics('@diagnostics', ring([
      { kind: 'zone' }, { kind: 'zone' }, { kind: 'zone' },
      { kind: 'network' }, { kind: 'network' },
      { kind: 'fetch' },
      { kind: 'platform' },
      { kind: 'discovery' },
      { kind: 'command' }
    ])))

    assert.equal(answer.kinds.zone, 3, 'three zone deaths went in')
    assert.equal(answer.kinds.network, 2)
    assert.equal(answer.kinds.fetch, 1)
    assert.equal(answer.kinds.platform, 1)
    assert.equal(answer.kinds.discovery, 1)
    assert.equal(answer.kinds.command, 1)
    assert.equal(answer.kinds.other, 0, 'a documented kind was bucketed as other')

    // The invariant that makes the answer complete: every entry the ring holds is
    // counted somewhere, because `other` catches whatever the named kinds do not.
    // Without this, a projection that silently dropped an entry would pass every case
    // above — and it is the invariant the fold has to preserve as well, which is why
    // it is asserted for both versions rather than only for the finer one.
    const total = v.all.reduce((n, kind) => n + answer.kinds[kind], 0)
    assert.equal(total, 9, `nine entries went in and ${total} were counted`)
  })

  test(`${v.name}: dropped is reported from the ring and is not a count of anything here`, async () => {
    // The field that keeps the counts honest. `journal.js` drops the oldest entry and
    // increments this, so above zero every count is a lower bound — and a caller that
    // never sees the number would read a churning ring's counts as the whole history.
    const answer = await checked(v, diagnostics('@diagnostics', ring([{ kind: 'zone' }], 41)))
    assert.equal(answer.dropped, 41, 'dropped did not come off the ring')
    assert.equal(answer.kinds.zone, 1, 'and it was not folded into a count')
  })
}

/* ─────────── the two versions over one ring, which is the new part ───────── */

test('a fetch that succeeded is not in 2.0.0\'s fetch count, which is the promise this version added', async () => {
  // The whole of why the kernel's vocabulary was widened and this contract went to a
  // major, asserted as the one sentence a caller is now allowed to believe: `fetch`
  // is failures. The ring below is the shape a healthy device produces — one release
  // served by a member, one version turned away by the anti-rollback floor, and no
  // failure at all — and under `1.0.0` two of those three land in `fetch`, which is
  // why that version's own text has to warn a reader off the obvious reading.
  const r = ring([
    { kind: 'served', detail: '1.2.0 came from a member, not the author\'s repository' },
    { kind: 'refused', detail: '1.0.1 is below the 1.1.0 this device has already run' }
  ])
  const built = diagnostics('@diagnostics', r)

  const fine = await checked(V2, built)
  assert.equal(fine.kinds.fetch, 0, 'a fetch that worked was counted as a fetch failure')
  assert.equal(fine.kinds.served, 1, 'the success went somewhere other than served')
  assert.equal(fine.kinds.refused, 1, 'the floor engaging went somewhere other than refused')
  assert.equal(fine.kinds.other, 0, 'the kernel\'s two new kinds are not in this version\'s vocabulary')
})

test('and 1.0.0 still counts them the way its own text says it does', async () => {
  // The compatibility claim, measured rather than asserted in a comment. `1.0.0` says
  // `fetch` is "every event about fetching an artifact" and that `network` "includes
  // refusals and is not a count of them". Both are still true of what it answers,
  // because `counts` folds — and a change that quietly stopped folding would make
  // that version's shipped prose a lie on every device holding it.
  const r = ring([
    { kind: 'served' },
    { kind: 'refused' },
    { kind: 'network' }
  ])
  const built = diagnostics('@diagnostics', r)

  const coarse = await checked(V1, built)
  assert.equal(coarse.kinds.fetch, 1, 'served did not fold into fetch, so 1.0.0\'s fetch sentence is now false')
  assert.equal(coarse.kinds.network, 2, 'refused did not fold into network, so 1.0.0 would under-report refusals')
  assert.equal(coarse.kinds.other, 0,
    'the kernel\'s two new kinds arrived at 1.0.0 as other, which drops them out of the counts that describe them')

  // The fold is the declaration's, not this file's. A row added to `FOLD` and not to
  // the assertions above would go unmeasured; a row removed shows up here.
  assert.equal(Object.keys(FOLD).sort().join(','), 'refused,served',
    'the fold changed and the cases that measure it did not')
  for (const [from, to] of Object.entries(FOLD)) {
    assert.equal(KINDS.includes(from), true, `${from} is folded and is not a kind this version names`)
    assert.equal(COARSE.includes(to), true, `${from} folds to ${to}, which 1.0.0 does not name`)
  }
})

test('one walk, two vocabularies, and the totals agree', async () => {
  // The invariant that makes the two answers one reading rather than two readings.
  // Every entry is counted exactly once under each version, so the sums are equal
  // whatever the fold does — which is the property that would break first if the two
  // operations were ever written as two walks.
  const built = diagnostics('@diagnostics', ring([
    { kind: 'fetch' }, { kind: 'served' }, { kind: 'refused' }, { kind: 'refused' },
    { kind: 'network' }, { kind: 'zone' }, { kind: 'nonsense' }
  ], 5))

  const fine = await checked(V2, built)
  const coarse = await checked(V1, built)

  const sum = (/** @type {any} */ a, /** @type {readonly string[]} */ names) =>
    [...names, OTHER].reduce((n, k) => n + a.kinds[k], 0)

  assert.equal(sum(fine, KINDS), 7, 'the fine reading lost or invented an entry')
  assert.equal(sum(coarse, COARSE), 7, 'the coarse reading lost or invented an entry')
  assert.equal(fine.dropped, coarse.dropped, 'the two versions disagree about the bound')
  assert.equal(fine.kinds.other, 1, 'a kind neither version names must bucket in the fine reading')
  assert.equal(coarse.kinds.other, 1, 'and in the coarse one, because a fold is not a bucket')
})

/* ───────────────────── no free text crosses, four ways ──────────────────── */

/**
 * A whole unbroken secret, the way `journal.test.js` insists on it.
 *
 * 128 hex characters is this platform's secret-key length and is above
 * `journal.js`'s `KEYISH` threshold, so a string of this shape is exactly what the
 * kernel's own redaction is calibrated to catch — and the point of these cases is
 * that this capability must not need it to.
 */
const SECRET = 'f'.repeat(128)

for (const v of VERSIONS) {
  test(`${v.name}: a subject and a detail reach the answer in no form at all`, async () => {
    const built = diagnostics('@diagnostics', ring([
      { kind: 'network', subject: SECRET, detail: `a peer served ${SECRET} and it did not verify` },
      { kind: 'fetch', subject: 'send', detail: `refused ${SECRET} as a rollback` }
    ]))

    const answer = await checked(v, built)
    const serialised = JSON.stringify(answer)

    // The whole string against the whole answer, never a field somebody remembered to
    // check. That is the shape of the bug this pattern exists for.
    assert.equal(serialised.includes(SECRET), false, `a secret crossed the port: ${serialised}`)
    assert.equal(serialised.includes('send'), false, 'an artifact name crossed the port')
    assert.equal(serialised.includes('rollback'), false, 'a detail sentence crossed the port')
    assert.equal(serialised.includes('peer served'), false, 'a detail sentence crossed the port')
  })

  test(`${v.name}: a kind the kernel never documented is bucketed, not named, and carries nothing with it`, async () => {
    // The case that matters most in this file. `journal.js`'s `note()` documents a
    // closed vocabulary and does not check it, so a kind is structurally an
    // attacker-influenceable string the moment one call site passes a variable. If it
    // became a key, the leak would be a field name in a replicating log. Driven over
    // both versions because the fold added a second lookup on the same untrusted
    // string, and a table consulted before the counters is a second chance to get it
    // wrong.
    const built = diagnostics('@diagnostics', ring([
      { kind: `leaked-${SECRET}` },
      { kind: 'Zone' },
      { kind: '' },
      { kind: 'zone' }
    ]))

    const answer = await checked(v, built)
    const serialised = JSON.stringify(answer)

    assert.equal(serialised.includes(SECRET), false, `a kind carried a secret across: ${serialised}`)
    assert.equal(answer.kinds.other, 3, 'three undocumented kinds went in; they must land in one bucket')
    assert.equal(answer.kinds.zone, 1, 'and the documented one is still counted apart — `Zone` is not `zone`')
    assert.equal(Object.keys(answer.kinds).sort().join(','), v.all.slice().sort().join(','),
      'the answer grew a key the declaration does not name')
  })

  test(`${v.name}: a kind that names a member of Object.prototype increments a bucket, not a method`, async () => {
    // `kinds[k] !== undefined` would have been the obvious membership test and would
    // have found `constructor`, `toString` and `hasOwnProperty` truthy on the
    // prototype — so a journal kind of `toString` would have incremented something
    // that is not a counter, and `NaN` would have reached a field the declaration says
    // is a number. `contract.validate` would catch the `NaN`; this catches the reason.
    //
    // The fold table is a plain object too and is consulted with the same untrusted
    // string one line earlier, so `FOLD.constructor` is a function and an unguarded
    // lookup would have used it as a field name. That is why this runs over both.
    const built = diagnostics('@diagnostics', ring([
      { kind: 'constructor' }, { kind: 'toString' }, { kind: 'hasOwnProperty' }, { kind: '__proto__' }
    ]))

    const answer = await checked(v, built)
    assert.equal(answer.kinds.other, 4, `prototype names must bucket: ${JSON.stringify(answer.kinds)}`)
    for (const kind of v.all) {
      assert.equal(typeof answer.kinds[kind], 'number', `${kind} stopped being a number`)
      assert.equal(Number.isFinite(answer.kinds[kind]), true, `${kind} is not finite`)
    }
  })

  test(`${v.name}: the answer is closed, so the kernel would refuse an undeclared key on the way past`, () => {
    // Not a property of this implementation — a property of the declaration, asserted
    // here because it is what makes every case above hold on a device rather than only
    // in this file. `assemble.js`'s `checkedCall` validates a native's return with the
    // same `contract.validate`, and that function rejects an unknown key unless the
    // schema says `open: true`. So even a future implementation that put a journal
    // string in as a field would be refused by the kernel.
    const op = operation(v, v.op)
    assert.ok(op.returns !== undefined, `${v.op} declares no return value, so nothing checks what it answers`)
    const kinds = /** @type {any} */ (op.returns).fields.kinds
    // `strictEqual` and not `equal`, and `test/loose-equality.test.js` in the kernel is what
    // said so — it scans every suite in the tree for `assert.equal(x, undefined)`, because
    // that comparison is `==` and would pass for a `null` the schema parser had left behind.
    // An absent `open` and an `open: null` are different documents.
    assert.strictEqual(kinds.open, undefined, 'the kinds object is open, so an undeclared key would be accepted')
    assert.strictEqual(/** @type {any} */ (op.returns).open, undefined, 'the reading object is open')

    // And the fields really are the vocabulary, rather than the vocabulary being a
    // list this repo keeps somewhere else.
    assert.equal(Object.keys(kinds.fields).sort().join(','), v.all.slice().sort().join(','),
      'the declared fields and the projection vocabulary have drifted apart')
    for (const [name, field] of Object.entries(kinds.fields)) {
      assert.equal(/** @type {any} */ (field).type, 'number', `${name} is declared as something a string could enter`)
    }
  })
}

/* ─────────────────────────── read-only, structurally ────────────────────── */

test('the instance offers exactly the operations the published versions declare, and no way to write', () => {
  const built = diagnostics('@diagnostics', ring([{ kind: 'zone' }]))
  // The union across every published version, because the kernel mints one object
  // and holds it to whichever declaration the port's range selected. A method beyond
  // that union is a surface no version declares and therefore one nothing validates —
  // `route` falls through to the native's own dispatch for a method the selected
  // declaration does not name, so an undeclared method here is reachable and
  // unchecked rather than refused.
  const declared = [...new Set(DECLARATIONS.flatMap((d) => d.shape.operations.map((o) => o.name)))].sort()

  assert.equal(Object.keys(built.methods).sort().join(','), declared.join(','),
    'the built instance carries methods no published declaration names')
  assert.equal(declared.join(','), 'counts,tally',
    'a version was published or retired and this list did not move')
  // Spelled out as well as compared, because the comparison above would be satisfied
  // by a declaration that had grown a `clear` too. An artifact that can erase
  // diagnostics is an artifact that can cover its own tracks.
  for (const forbidden of ['note', 'clear', 'mask', 'entries', 'lines', 'since', 'setLimit']) {
    assert.strictEqual(built.methods[forbidden], undefined, `the port offers ${forbidden}`)
  }
  assert.equal(built.contract, ID, 'the instance names a contract that is not this one')
  assert.equal(VERSION, DECLARATION.version, 'the exported version and the declaration disagree')
  assert.equal(VERSION_1, DECLARATION_1.version, 'the exported first version and its declaration disagree')
})

for (const v of VERSIONS) {
  test(`${v.name}: reading leaves the ring exactly as it was, twice over`, async () => {
    const r = ring([{ kind: 'zone' }, { kind: 'network' }], 3)
    const built = diagnostics('@diagnostics', r)

    const first = await checked(v, built)
    const second = await checked(v, built)

    assert.equal(JSON.stringify(first), JSON.stringify(second), 'the second read of an unchanged ring differs')
    assert.equal(r.entries().length, 2, 'the ring lost entries to being read')
    assert.equal(r.dropped, 3, 'the ring\'s dropped count moved')
  })

  test(`${v.name}: a caller cannot edit one reading into the next one`, async () => {
    // `journal.js` answers `entries()` with copies for this reason, stated in its own
    // words: a report surface a reader can mutate is a report surface that stops being
    // what happened. The same has to hold one layer out — a native's answer crosses
    // into a realm, and an artifact that could hold and edit the counter object would
    // be writing this device's diagnostics.
    const built = diagnostics('@diagnostics', ring([{ kind: 'zone' }]))

    const first = await checked(v, built)
    first.kinds.zone = 999
    first.dropped = 999
    delete first.kinds.network

    const second = await checked(v, built)
    assert.equal(second.kinds.zone, 1, 'a caller edited the count the next caller reads')
    assert.equal(second.dropped, 0)
    assert.equal(second.kinds.network, 0, 'a caller deleted a declared field from the next answer')
  })
}

test('and one version\'s answer is not the other version\'s object', async () => {
  // Two readings out of one walk have to be two objects. A shared accumulator would
  // make `counts` and `tally` the same handle under two names, so an artifact holding
  // one could edit what a differently-ported artifact in the same graph reads next —
  // the shared-provider channel `ROADMAP.md` §8 names, arrived at through a memo
  // nobody meant as one.
  const built = diagnostics('@diagnostics', ring([{ kind: 'refused' }]))

  const coarse = await checked(V1, built)
  const fine = await checked(V2, built)
  assert.notEqual(coarse, fine, 'the two versions answered with one object')
  assert.notEqual(coarse.kinds, fine.kinds, 'the two versions share one counter object')

  coarse.kinds.network = 999
  const again = await checked(V2, built)
  assert.equal(again.kinds.refused, 1, 'editing one version\'s answer moved the other\'s')
})

/* ─────────────────── the declaration is the shipped one ─────────────────── */

test('every shipped declaration is parsed, frozen, and in the platform namespace', () => {
  // The case that would notice this file testing a shape of its own invention, and
  // the case that would notice a declaration having stopped going through
  // `artifact-protocol`'s parser — which is what makes it the same kind of object a
  // manifest's declaration is, rather than an object literal that looks like one.
  assert.equal(ID.startsWith('platform:'), true)
  assert.equal(ID, 'platform:diagnostics', 'the repo name is the id with the colon turned into a dash; one of them moved')
  assert.equal(Object.isFrozen(DECLARATIONS), true, 'a consumer could add a version to the platform\'s promise')
  assert.equal(Object.isFrozen(KINDS), true, 'the vocabulary is editable, so a consumer could widen what is counted')
  assert.equal(Object.isFrozen(COARSE), true, 'the first version\'s vocabulary is editable')
  assert.equal(Object.isFrozen(FOLD), true, 'the fold is editable, so a consumer could redirect a count')

  // Ascending, because `targetChecks` takes the *first* declaration whose version
  // satisfies the port's range. Today `^1.0.0` admits only one of the two either way;
  // the day a `1.1.0` exists, a reversed list starts answering `^1.0.0` ports with the
  // higher of them and nothing else in the tree would say so.
  assert.equal(DECLARATIONS.map((d) => d.version).join(','), '1.0.0,2.0.0',
    'the published versions are not in ascending order, which decides which one a range selects')

  for (const d of DECLARATIONS) {
    assert.equal(d.id, ID, `a declaration in the list names ${d.id}`)
    assert.equal(Object.isFrozen(d), true, `${d.version} is editable, so a consumer could edit the platform's promise`)

    // `parseShape` normalises and refuses; re-parsing what it produced has to be a
    // fixed point, and if it throws then what the kernel resolves is not what this
    // package validated at load.
    const reparsed = contract.parseShape(d.shape, `${ID}@${d.version}.shape`)
    assert.equal(JSON.stringify(reparsed), JSON.stringify(d.shape),
      `${d.version}'s parsed shape is not stable under its own parser`)

    // Every operation carries the two things `checkedCall` needs, or an operation is
    // declared and unenforceable.
    for (const op of d.shape.operations) {
      assert.ok(typeof op.description === 'string' && op.description.length > 0, `${op.name} has no description`)
      assert.ok(Array.isArray(op.params), `${op.name} has no params list`)
      assert.ok(op.returns !== undefined, `${op.name} declares no return value, so nothing checks what it answers`)
      assert.equal(op.params.length, 0,
        `${op.name} takes an argument; every operation here is a pure read and a parameter is the beginning of a channel`)
    }
  }
})

test('the declarations say out loud what each version\'s numbers do and do not mean', () => {
  // The one group of assertions in this file about *prose*, and they are here for the
  // reason `platform-host`'s suite pins "Adapters only": the honest failure mode of
  // this capability is a dashboard rendering a count under a heading the contract
  // never promised, and the only defence against it is that the declaration a caller
  // reads says otherwise. A relocation or a tidy-up that softened these would take the
  // defence away silently.
  //
  // `1.0.0`'s warnings are pinned **unchanged**, and that is the load-bearing half:
  // its text was not edited when the kernel's vocabulary changed, so the only thing
  // keeping it true is the fold. A change that dropped the fold would leave these
  // sentences in place and false — this is the assertion that would still be green,
  // which is why the fold has cases of its own above rather than only this.
  const coarse = operation(V1, 'counts')
  assert.ok(/includes refusals and is not a count of them/.test(coarse.description),
    '1.0.0 no longer warns that a network count is not a refusal count')
  assert.ok(/before any artifact runs/.test(coarse.description),
    '1.0.0 no longer says a fetch failure is gone before an artifact could read it')
  assert.ok(/a kind is not a category/.test(DECLARATION_1.shape.description),
    '1.0.0 no longer states the one thing a caller must not assume')

  // `2.0.0`'s is the opposite promise and is the reason the version exists, so it is
  // pinned as tightly: a caller is now allowed to read `fetch` as failures, and the
  // sentence granting that has to survive an edit.
  const fine = operation(V2, 'tally')
  assert.ok(/failures and\s+.?nothing else/.test(fine.description.replace(/\s+/g, ' ')),
    '2.0.0 no longer promises that fetch is failures only, which is the whole of what it added')
  assert.ok(/defences working exactly as/.test(fine.description),
    '2.0.0 no longer says that some refusals are defences rather than faults')
  assert.ok(/still several questions/.test(fine.description),
    '2.0.0 no longer admits that network is more than one thing, which is the ceiling it did not close')

  for (const d of DECLARATIONS) {
    assert.ok(/device-wide/.test(d.shape.description),
      `${d.version} no longer discloses that the ring spans networks this caller cannot see`)
  }
})

/* ─────────────────────────────── run them ───────────────────────────────── */

async function main () {
  t.plan(cases.length)
  for (const [name, fn] of cases) {
    try { await fn(); t.pass(name) } catch (err) { threw(err); t.fail(`${name} — ${err.message}`) }
  }
}

main()
