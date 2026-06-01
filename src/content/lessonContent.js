// Lesson content keyed by "courseId.moduleId.lessonId"
// Each lesson has: explanation (HTML), syntax, examples, gotchas, sampleDoc, challenges, starterCode, compassSteps

import batch2a from './lessonContent_batch2a'
import batch2b from './lessonContent_batch2b'
import batch3a from './lessonContent_batch3a'
import batch3b from './lessonContent_batch3b'
import batch4 from './lessonContent_batch4'

const lessonContent = {
  // ============================================================
  // COURSE 1: QUERY LANGUAGE
  // ============================================================

  // --- Module: CRUD Foundations ---

  'query-language.crud.document-model': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">The Document Model</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB stores data as <strong>documents</strong> -- flexible, JSON-like structures called <strong>BSON</strong> (Binary JSON). Unlike relational tables with rigid rows and columns, each document can have its own shape.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">BSON vs JSON</h3>
      <p class="text-sm text-ink-secondary mb-3">BSON extends JSON with additional types: <code>ObjectId</code>, <code>Date</code>, <code>Decimal128</code>, <code>Binary</code>, <code>Timestamp</code>, <code>Int32</code>, <code>Int64</code>, and more. BSON is binary-encoded for efficient storage and traversal.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Field</h3>
      <p class="text-sm text-ink-secondary mb-3">Every document MUST have an <code>_id</code> field. If you don't provide one, MongoDB auto-generates an <code>ObjectId</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">ObjectId Anatomy (12 bytes)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Bytes 1-4: <strong>Unix timestamp</strong> (seconds since epoch)</li>
        <li>Bytes 5-9: <strong>Random value</strong> (unique per machine/process)</li>
        <li>Bytes 10-12: <strong>Incrementing counter</strong> (starts from random)</li>
      </ul>
      <p class="text-sm text-ink-secondary mb-3">This means ObjectIds are <em>roughly sortable by creation time</em>. You can extract the timestamp with <code>ObjectId.getTimestamp()</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Document Size Limit</h3>
      <p class="text-sm text-ink-secondary">Maximum document size: <strong>16 MB</strong>. This is a hard limit. For larger data, use GridFS.</p>
    `,
    syntax: `// A MongoDB document
{
  _id: ObjectId("507f1f77bcf86cd799439011"),
  name: "Alice Chen",
  age: 28,
  email: "alice@example.com",
  tags: ["developer", "lead"],       // Array
  address: {                          // Embedded document
    city: "San Francisco",
    state: "CA"
  },
  scores: [88, 92, 76],             // Array of numbers
  joinedAt: ISODate("2023-01-15"),   // Date type
  active: true                        // Boolean
}`,
    examples: [
      {
        title: 'ObjectId breakdown',
        description: 'Extracting the timestamp from an ObjectId',
        code: `ObjectId("507f1f77bcf86cd799439011").getTimestamp()`,
        result: `ISODate("2012-10-17T20:46:31Z")`
      },
      {
        title: 'BSON Types',
        description: 'MongoDB supports these BSON types (partial list)',
        code: `// Type    Number    Alias
// Double    1      "double"
// String    2      "string"
// Object    3      "object"
// Array     4      "array"
// Binary    5      "binData"
// ObjectId  7      "objectId"
// Boolean   8      "bool"
// Date      9      "date"
// Null     10      "null"
// Int32    16      "int"
// Int64    18      "long"
// Decimal  19      "decimal"`,
        result: null
      }
    ],
    gotchas: [
      '_id can be ANY type (string, number, object) -- not just ObjectId. But ObjectId is the default.',
      'BSON field order matters for comparison. { a: 1, b: 2 } !== { b: 2, a: 1 }',
      'MongoDB uses 0-indexed arrays internally. The first element is at index 0.',
      '16MB limit includes all nested content. A document with a 15MB array and 2MB of other fields will FAIL to insert.',
      'ObjectId is NOT a UUID. It contains a timestamp, making it partially predictable.',
    ],
    sampleDoc: {
      _id: 'ObjectId("507f1f77bcf86cd799439011")',
      name: 'Alice Chen',
      age: 28,
      email: 'alice@example.com',
      tags: ['developer', 'lead'],
      address: { city: 'San Francisco', state: 'CA', zip: '94102' },
      scores: [88, 92, 76],
      joinedAt: new Date('2023-01-15'),
      active: true,
    },
    challenges: [
      { prompt: 'Run db.users.find({}) to see all documents in the users collection', hint: 'Just type it and press Run' },
      { prompt: 'How many fields does the first user document have?', hint: 'Count the top-level keys' },
    ],
    starterCode: `// Explore the document model\n// Try: db.users.find({})\ndb.users.find({})`,
  },

  'query-language.crud.insert-one-many': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">insertOne & insertMany</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>insertOne()</code> inserts a single document. <code>insertMany()</code> inserts an array of documents. Both return acknowledgment with the inserted <code>_id</code>(s).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Write Concern</h3>
      <p class="text-sm text-ink-secondary mb-3">Controls how many replica set members must acknowledge the write:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>w: 0</code> -- Fire and forget. No acknowledgment.</li>
        <li><code>w: 1</code> -- (Default) Acknowledged by primary only.</li>
        <li><code>w: "majority"</code> -- Acknowledged by majority of replica set. Safest.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ordered vs Unordered</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>insertMany</code> defaults to <strong>ordered: true</strong>. If one insert fails, all subsequent inserts stop. Set <code>ordered: false</code> to continue past errors -- useful for bulk data loading where some duplicates are expected.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">_id Generation</h3>
      <p class="text-sm text-ink-secondary">If you omit <code>_id</code>, the <strong>driver generates it client-side</strong> before sending to the server. This is faster than server-side generation.</p>
    `,
    syntax: `// insertOne
db.collection.insertOne(
  { document },
  { writeConcern: { w: "majority" } }   // optional
)

// insertMany
db.collection.insertMany(
  [ { doc1 }, { doc2 }, { doc3 } ],
  { ordered: false }                      // optional
)`,
    examples: [
      {
        title: 'Insert a single document',
        code: `db.users.insertOne({
  name: "Zara Ahmed",
  email: "zara@example.com",
  age: 26,
  role: "developer"
})`,
        result: `{
  acknowledged: true,
  insertedId: ObjectId("65d2f3a1b2c3d4e5f6a7b8c9")
}`
      },
      {
        title: 'Insert many with ordered: false',
        description: 'Continues inserting even if one document has a duplicate _id',
        code: `db.users.insertMany([
  { _id: "custom-1", name: "User A" },
  { _id: "custom-1", name: "User B" },  // duplicate!
  { _id: "custom-3", name: "User C" },  // still inserted
], { ordered: false })`,
        result: `BulkWriteError: duplicate key error
// But "custom-1" (first) and "custom-3" ARE inserted
// Only "custom-1" (second) fails`
      },
      {
        title: 'With write concern majority',
        code: `db.orders.insertOne(
  { userId: "u123", total: 99.99, status: "pending" },
  { writeConcern: { w: "majority", wtimeout: 5000 } }
)`,
        result: `// Waits for majority of replica set to acknowledge
// Times out after 5000ms if not acknowledged`
      }
    ],
    gotchas: [
      'insertOne returns { insertedId } but insertMany returns { insertedIds: { 0: id1, 1: id2 } } -- it is an object, not an array!',
      'With ordered: true (default), if doc 3 of 100 fails, docs 4-100 are NOT inserted.',
      'With ordered: false, all valid docs are inserted regardless of individual failures.',
      'The _id is generated CLIENT-SIDE by the driver. If your clock is skewed, ObjectId timestamps will be wrong.',
      'insertMany has a batch limit. The driver auto-splits into 100,000-doc batches. Very large inserts may cause multiple round-trips.',
      'Write concern w:0 can lose data. A network error or server crash means the write is gone.',
    ],
    challenges: [
      { prompt: 'Find all users in the database', hint: 'db.users.find({})' },
      { prompt: 'Count total users', hint: 'db.users.countDocuments({})' },
    ],
    starterCode: `// insertOne and insertMany\n// Note: the shell simulator is read-only\n// Try querying the existing data:\ndb.users.find({})`,
  },

  'query-language.crud.find-basics': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">find() Basics</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>find()</code> is the primary read operation. It takes a <strong>filter</strong> and an optional <strong>projection</strong>, and returns a <strong>cursor</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Exact Match</h3>
      <p class="text-sm text-ink-secondary mb-3">Pass a document where each field must match exactly. This is an implicit <code>$and</code> -- all conditions must be true.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Projection</h3>
      <p class="text-sm text-ink-secondary mb-3">The second argument controls which fields to return. <code>1</code> means include, <code>0</code> means exclude. You cannot mix inclusion and exclusion (except for <code>_id</code>).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Cursor</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>find()</code> returns a cursor, not an array. The cursor fetches documents in batches (default 101 docs or 16MB in first batch). This is memory-efficient for large result sets.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Dot Notation</h3>
      <p class="text-sm text-ink-secondary">Query nested fields with dot notation: <code>{ "address.city": "Chicago" }</code></p>
    `,
    syntax: `// Basic find
db.collection.find(filter, projection)

// Examples
db.users.find({})                         // all docs
db.users.find({ role: "admin" })          // exact match
db.users.find({ age: { $gt: 25 } })      // with operator
db.users.find(
  { role: "admin" },
  { name: 1, email: 1, _id: 0 }          // projection
)
db.users.find({ "address.city": "SF" })   // nested field`,
    examples: [
      {
        title: 'Find all admins',
        code: `db.users.find({ role: "admin" })`,
        result: `// Returns all users where role === "admin"`
      },
      {
        title: 'Find with projection',
        description: 'Only return name and email, exclude _id',
        code: `db.users.find(
  { role: "admin" },
  { name: 1, email: 1, _id: 0 }
)`,
        result: `[
  { name: "Alice Chen", email: "alice@example.com" },
  { name: "Carol Wright", email: "carol@example.com" },
  { name: "Hank Wilson", email: "hank@example.com" }
]`
      },
      {
        title: 'Query nested field with dot notation',
        code: `db.users.find({ "address.state": "CA" })`,
        result: `// Returns Alice Chen and Frank Li (both in CA)`
      },
      {
        title: 'Query array field',
        description: 'Find users who have "developer" in their tags array',
        code: `db.users.find({ tags: "developer" })`,
        result: `// MongoDB checks if "developer" is IN the tags array
// Returns Alice, Bob, Eve, Frank`
      }
    ],
    gotchas: [
      'find({}) returns ALL documents. On a 100M collection, this will try to transfer all of them.',
      'Projection cannot mix 1s and 0s. { name: 1, age: 0 } is INVALID. Exception: _id can always be excluded.',
      'Querying an array field with an exact value checks if the VALUE IS IN the array, not if the array equals that value.',
      'Dot notation for arrays: "scores.0" targets the first element. "scores.2" targets the third.',
      'Cursor timeout: cursors expire after 10 minutes of inactivity by default (noCursorTimeout option exists).',
      'The shell auto-iterates the first 20 results. Use .toArray() or iterate to see all.',
    ],
    challenges: [
      { prompt: 'Find all users with role "admin"', hint: 'db.users.find({ role: "admin" })' },
      { prompt: 'Find users in California (state: "CA")', hint: 'Use dot notation on address.state' },
      { prompt: 'Find users with "developer" tag', hint: 'Query the tags field directly with the string value' },
      { prompt: 'Find products in the "electronics" category', hint: 'db.products.find({ category: "electronics" })' },
    ],
    starterCode: `// find() basics\n// Try these queries:\ndb.users.find({ role: "admin" })`,
  },

  'query-language.crud.find-one-vs-find': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">findOne vs find</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>findOne()</code> returns a <strong>single document</strong> (or null). <code>find()</code> returns a <strong>cursor</strong>. Understanding the difference is critical for performance.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">findOne()</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Returns the FIRST matching document (or null)</li>
        <li>Equivalent to <code>find().limit(1)</code></li>
        <li>Returns a document directly, not a cursor</li>
        <li>Good for: lookups by _id, checking existence</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">find() + cursor</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Returns a cursor that you iterate over</li>
        <li>Fetches in batches (101 docs first batch, then 16MB batches)</li>
        <li>Chainable: <code>.sort()</code>, <code>.limit()</code>, <code>.skip()</code>, <code>.projection()</code></li>
        <li>Memory-efficient: does NOT load all results into RAM</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory at Scale</h3>
      <p class="text-sm text-ink-secondary">On a collection with 50M documents, <code>find({}).toArray()</code> would try to load ALL 50M docs into memory. Use cursors, or add <code>.limit()</code>.</p>
    `,
    syntax: `// findOne -- returns single document or null
db.users.findOne({ _id: ObjectId("...") })

// find -- returns cursor
const cursor = db.users.find({ age: { $gt: 25 } })
cursor.sort({ age: 1 }).limit(10).skip(0)

// Cursor methods (chainable)
.sort({ field: 1 })     // 1 = ascending, -1 = descending
.limit(n)               // max n results
.skip(n)                // skip first n
.count()                // count matching (deprecated, use countDocuments)
.toArray()              // load all into array (careful with large sets!)
.forEach(fn)            // iterate one by one
.hasNext()              // check if more docs
.next()                 // get next doc`,
    examples: [
      {
        title: 'findOne by _id',
        code: `db.users.findOne({ _id: "507f1f77bcf86cd799439011" })`,
        result: `{ _id: "507f...", name: "Alice Chen", ... }
// or null if not found`
      },
      {
        title: 'find with sort + limit',
        code: `db.users.find({ active: true })
  .sort({ loginCount: -1 })
  .limit(3)`,
        result: `// Top 3 most active users, sorted by loginCount descending`
      }
    ],
    gotchas: [
      'findOne() does NOT guarantee which document is returned if multiple match. Without a sort, it returns in natural order (usually insertion order).',
      '.toArray() on a large cursor WILL blow up your memory. Always use .limit() or iterate with .forEach().',
      '.skip() at large offsets is SLOW. skip(1000000) still scans 1M documents. Use range-based pagination instead.',
      'Cursor methods like .sort() and .limit() are not executed until you iterate. They modify the cursor, not the results.',
      'find() returns a cursor even if 0 documents match. It does NOT return null (unlike findOne).',
    ],
    challenges: [
      { prompt: 'Find the first user', hint: 'db.users.findOne({})' },
      { prompt: 'Find all users sorted by age', hint: 'This shell does not support chaining, try db.users.find({})' },
    ],
    starterCode: `// findOne vs find\ndb.users.findOne({ role: "admin" })`,
  },

  'query-language.crud.update-one-many': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">updateOne & updateMany</h2>
      <p class="text-sm text-ink-secondary mb-4">Updates modify existing documents. The first argument is the <strong>filter</strong> (which docs to update), and the second is the <strong>update document</strong> using update operators.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Update Operators</h3>
      <p class="text-sm text-ink-secondary mb-3">You MUST use update operators like <code>$set</code>, <code>$inc</code>, etc. Passing a plain document without operators will throw an error (unlike replaceOne).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">matchedCount vs modifiedCount</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>matchedCount</code> -- how many docs matched the filter</li>
        <li><code>modifiedCount</code> -- how many were actually changed</li>
        <li>If you $set a field to its current value, matched > 0 but modified = 0</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Upsert</h3>
      <p class="text-sm text-ink-secondary">Set <code>upsert: true</code> to insert a new document if no match is found. Combines the filter fields with the update operators.</p>
    `,
    syntax: `// updateOne
db.collection.updateOne(
  { filter },
  { $set: { field: value } },
  { upsert: false }               // optional
)

// updateMany
db.collection.updateMany(
  { status: "pending" },
  { $set: { status: "active" }, $inc: { version: 1 } }
)`,
    examples: [
      {
        title: 'Update a single user',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { role: "superadmin" }, $inc: { loginCount: 1 } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1, upsertedId: null }`
      },
      {
        title: 'Update many -- deactivate old users',
        code: `db.users.updateMany(
  { loginCount: { $lt: 10 } },
  { $set: { active: false } }
)`,
        result: `{ matchedCount: 2, modifiedCount: 2, upsertedId: null }`
      },
      {
        title: 'Upsert -- create if not exists',
        code: `db.pageViews.updateOne(
  { page: "/about" },
  { $inc: { count: 1 }, $setOnInsert: { firstVisit: new Date() } },
  { upsert: true }
)`,
        result: `// If /about exists: increments count
// If not: creates { page: "/about", count: 1, firstVisit: <now> }`
      }
    ],
    gotchas: [
      'updateOne without $ operators throws an error. Use replaceOne if you want to replace the entire document.',
      'updateOne only updates the FIRST matching document. If 100 docs match, 99 are untouched.',
      'matchedCount and modifiedCount can differ. Setting age: 28 on a doc where age is already 28 matches but does NOT modify.',
      'Upsert with updateMany: if no docs match, only ONE document is inserted (not many).',
      '$set on a non-existent field CREATES it. $set on a nested path creates intermediate objects too.',
    ],
    challenges: [
      { prompt: 'Find users with age greater than 30', hint: 'db.users.find({ age: { $gt: 30 } })' },
      { prompt: 'Count active users', hint: 'db.users.countDocuments({ active: true })' },
    ],
    starterCode: `// updateOne & updateMany\n// Explore the data first:\ndb.users.find({ active: true })`,
  },

  // --- Module: Comparison Operators ---

  'query-language.comparison-ops.eq': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$eq -- Equality</h2>
      <p class="text-sm text-ink-secondary mb-4">The <code>$eq</code> operator matches values that are equal. Most of the time you use <strong>implicit equality</strong> (just pass the value), but explicit <code>$eq</code> is sometimes needed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Implicit vs Explicit</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ age: 28 }</code> is the same as <code>{ age: { $eq: 28 } }</code>. The implicit form is preferred for readability.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Type Matching</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB uses <strong>strict type matching</strong>. <code>{ age: "28" }</code> will NOT match <code>{ age: 28 }</code>. String "28" !== Number 28.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">null vs Missing</h3>
      <p class="text-sm text-ink-secondary"><code>{ age: null }</code> matches documents where age is <strong>explicitly null</strong> OR where the <strong>age field does not exist</strong>. This is one of MongoDB's most surprising behaviors.</p>
    `,
    syntax: `// Implicit equality (preferred)
db.users.find({ age: 28 })

// Explicit $eq
db.users.find({ age: { $eq: 28 } })

// Array matching -- $eq matches if value is IN the array
db.users.find({ tags: "developer" })
// matches { tags: ["developer", "lead"] }

// null matches both null AND missing
db.users.find({ middleName: null })
// matches { middleName: null } AND { } (field missing)`,
    examples: [
      {
        title: 'Find users aged 28',
        code: `db.users.find({ age: 28 })`,
        result: `[{ name: "Alice Chen", age: 28, ... }]`
      },
      {
        title: 'null matches missing fields',
        description: 'This is a major gotcha. null matches BOTH null values and missing fields.',
        code: `// Grace has age: null, but no user is missing the age field
db.users.find({ age: null })`,
        result: `[{ name: "Grace Patel", age: null, ... }]`
      },
      {
        title: 'Array element matching',
        code: `db.users.find({ tags: "developer" })`,
        result: `// Returns users where "developer" is in the tags array
// Alice (["developer","lead"]), Bob (["developer"]),
// Eve (["developer","reviewer"]), Frank (["developer"])`
      }
    ],
    gotchas: [
      '{ field: null } matches BOTH null values AND missing fields. To match ONLY null, combine with $exists: { field: { $eq: null, $exists: true } }',
      'Type-strict: { age: "28" } does NOT match { age: 28 }. String vs Number.',
      'For arrays, { tags: "dev" } checks if "dev" is IN the array. { tags: ["dev"] } checks if the array is EXACTLY ["dev"].',
      'NaN === NaN in MongoDB (unlike JavaScript). { val: NaN } matches { val: NaN }.',
      'Comparing different BSON types follows the BSON comparison order: MinKey < Null < Numbers < String < Object < Array < Binary < ObjectId < Boolean < Date < Timestamp < RegExp < MaxKey',
    ],
    challenges: [
      { prompt: 'Find users with age 28', hint: 'db.users.find({ age: 28 })' },
      { prompt: 'Find users with null age', hint: 'db.users.find({ age: null })' },
      { prompt: 'Find products priced at 29.99', hint: 'db.products.find({ price: 29.99 })' },
      { prompt: 'Find users who are developers', hint: 'db.users.find({ tags: "developer" })' },
    ],
    starterCode: `// $eq operator\n// Try: find users aged 28\ndb.users.find({ age: 28 })`,
  },

  'query-language.comparison-ops.ne': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$ne -- Not Equal</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$ne</code> selects documents where the field is NOT equal to the specified value. But it has a major performance trap.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$ne</code> can use an index, but it does an <strong>index scan of all values EXCEPT the specified one</strong>. On a collection with 10M documents where only 100 have role: "admin", <code>{ role: { $ne: "admin" } }</code> scans 9,999,900 index entries. This is often worse than a collection scan.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Missing Fields</h3>
      <p class="text-sm text-ink-secondary"><code>$ne</code> includes documents where the field <strong>does not exist</strong>. This is different from <code>$not: { $eq: ... }</code> in subtle ways.</p>
    `,
    syntax: `db.users.find({ role: { $ne: "admin" } })
// Returns all users where role is NOT "admin"
// ALSO returns users where role field is missing`,
    examples: [
      {
        title: 'Find non-admin users',
        code: `db.users.find({ role: { $ne: "admin" } })`,
        result: `// Returns Bob (user), Dave (user), Eve (moderator),
// Frank (user), Grace (user)`
      },
      {
        title: 'Performance comparison at scale',
        description: '10M docs, 100 admins, 9.99M non-admins',
        code: `// SLOW: $ne scans 9.99M index entries
db.users.find({ role: { $ne: "admin" } })

// FAST: $eq scans only 100 index entries
db.users.find({ role: "admin" })`,
        result: `// When possible, query for what you WANT, not what you DON'T want`
      }
    ],
    gotchas: [
      '$ne includes documents where the field DOES NOT EXIST. A document without a "role" field matches { role: { $ne: "admin" } }.',
      '$ne almost always causes a full index scan or COLLSCAN. Prefer positive matches ($eq, $in) when possible.',
      '$ne: null matches documents where the field EXISTS and is NOT null. This is one way to find "field present and non-null".',
      'On a sharded collection, $ne on the shard key causes scatter-gather queries across ALL shards.',
    ],
    challenges: [
      { prompt: 'Find users who are NOT admins', hint: 'db.users.find({ role: { $ne: "admin" } })' },
      { prompt: 'Find products not in electronics', hint: 'db.products.find({ category: { $ne: "electronics" } })' },
    ],
    starterCode: `// $ne operator\ndb.users.find({ role: { $ne: "admin" } })`,
  },

  // --- Module: Aggregation Core Stages ---

  'query-language.agg-core-stages.pipeline-mental-model': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">The Aggregation Pipeline Mental Model</h2>
      <p class="text-sm text-ink-secondary mb-4">The aggregation pipeline is MongoDB's most powerful feature. Think of it as an <strong>assembly line</strong>: documents enter one end, pass through stages, and emerge transformed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Concepts</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><strong>Pipeline = Array of stages</strong>: <code>[{stage1}, {stage2}, {stage3}]</code></li>
        <li><strong>Documents flow</strong>: Output of one stage becomes input of the next</li>
        <li><strong>Stage order matters</strong>: $match early = fewer docs processed later = faster</li>
        <li><strong>Each stage can add, remove, or reshape fields</strong></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Rule: Filter Early</h3>
      <p class="text-sm text-ink-secondary mb-3">Place <code>$match</code> as the FIRST stage whenever possible. It can use indexes and reduces the number of documents flowing through subsequent stages.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory Limit</h3>
      <p class="text-sm text-ink-secondary">Each stage has a <strong>100MB RAM limit</strong> by default. Exceeding it throws an error. Use <code>{ allowDiskUse: true }</code> for large sorts/groups, but it is significantly slower.</p>
    `,
    syntax: `db.collection.aggregate([
  { $match: { status: "active" } },     // Stage 1: filter
  { $group: {                            // Stage 2: group
      _id: "$category",
      total: { $sum: "$amount" }
  }},
  { $sort: { total: -1 } },             // Stage 3: sort
  { $limit: 10 }                         // Stage 4: limit
])`,
    examples: [
      {
        title: 'Simple pipeline: orders by status',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    totalRevenue: { $sum: "$total" }
  }},
  { $sort: { totalRevenue: -1 } }
])`,
        result: `[
  { _id: "delivered", count: 3, totalRevenue: 446.92 },
  { _id: "shipped", count: 1, totalRevenue: 699.97 },
  { _id: "processing", count: 1, totalRevenue: 349.99 },
  { _id: "cancelled", count: 1, totalRevenue: 29.99 }
]`
      }
    ],
    gotchas: [
      '$match at the START of the pipeline can use indexes. $match in the middle CANNOT.',
      '100MB per-stage memory limit. $sort and $group are the most common stages to hit this.',
      'allowDiskUse: true lets stages spill to disk, but is 10-100x slower than in-memory.',
      'Pipeline stages are NOT automatically optimized. MongoDB does some stage coalescing ($match + $match -> single $match), but order largely stays as written.',
      '$out and $merge must be the LAST stage. $out replaces the entire target collection!',
    ],
    sampleDoc: { _id: 'ord001', userId: '507f1f77bcf86cd799439011', items: [{ productId: 'p001', name: 'Wireless Mouse', qty: 1, price: 29.99 }], total: 179.98, status: 'delivered', createdAt: new Date('2024-01-15') },
    challenges: [],
    starterCode: `// Aggregation pipeline\n// Try querying orders:\ndb.orders.find({})`,
  },

  // --- Module: CRUD Foundations (continued) ---

  'query-language.crud.replace-one': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">replaceOne -- Full Document Replacement</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>replaceOne()</code> replaces an <strong>entire document</strong> with a new one. Unlike <code>updateOne()</code>, you pass a complete replacement document instead of update operators like <code>$set</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">replaceOne vs updateOne</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>updateOne</code> -- uses operators (<code>$set</code>, <code>$inc</code>) to modify specific fields. Other fields are untouched.</li>
        <li><code>replaceOne</code> -- swaps the entire document body. Any fields not in the replacement are <strong>deleted</strong>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Is Immutable</h3>
      <p class="text-sm text-ink-secondary mb-3">You <strong>cannot change</strong> the <code>_id</code> field. If your replacement document includes <code>_id</code>, it must match the original. Including a different <code>_id</code> throws an error.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use replaceOne</h3>
      <p class="text-sm text-ink-secondary">Use it when you have fetched a document, modified it in application code, and want to write the whole thing back. This is the "read-modify-write" pattern. For surgical field updates, prefer <code>updateOne</code>.</p>
    `,
    syntax: `// replaceOne(filter, replacementDoc, options)
db.collection.replaceOne(
  { _id: "507f1f77bcf86cd799439011" },
  {
    name: "Alice Chen-Martinez",
    email: "alice.cm@example.com",
    age: 29,
    role: "superadmin"
    // fields NOT listed here are REMOVED
  },
  { upsert: false }   // optional
)`,
    examples: [
      {
        title: 'Replace a user document',
        description: 'Replaces everything except _id',
        code: `db.users.replaceOne(
  { name: "Grace Patel" },
  {
    name: "Grace Patel-Singh",
    email: "grace.ps@example.com",
    age: 27,
    role: "editor",
    tags: ["writer"],
    active: true
  }
)`,
        result: `{
  acknowledged: true,
  matchedCount: 1,
  modifiedCount: 1,
  upsertedId: null
}
// Grace's old fields (address, scores, loginCount, etc.) are GONE`
      },
      {
        title: 'replaceOne with upsert',
        code: `db.users.replaceOne(
  { email: "new@example.com" },
  { name: "New User", email: "new@example.com", role: "user" },
  { upsert: true }
)`,
        result: `// If no match: inserts the replacement doc with a new _id
// If match: replaces the matched document`
      },
      {
        title: 'Error: cannot change _id',
        code: `db.users.replaceOne(
  { _id: "507f1f77bcf86cd799439011" },
  { _id: "DIFFERENT_ID", name: "Alice" }
)`,
        result: `// Error: After applying the update, the (immutable) field
// '_id' was found to have been altered`
      }
    ],
    gotchas: [
      'replaceOne REMOVES all fields not in the replacement document. If you had 20 fields and your replacement has 3, you now have 3 fields.',
      'You CANNOT include update operators ($set, $inc) in a replaceOne document. That throws an error -- use updateOne instead.',
      'The _id field is immutable. Including a different _id in the replacement throws an error.',
      'replaceOne only replaces the FIRST matching document, even if multiple documents match the filter.',
      'In a replica set, replaceOne generates an oplog entry for the entire new document, not a delta. This means more replication traffic than updateOne for large documents.',
    ],
    challenges: [
      { prompt: 'Find all users to see the current data', hint: 'db.users.find({})' },
      { prompt: 'Find the user named Grace Patel', hint: 'db.users.findOne({ name: "Grace Patel" })' },
    ],
    starterCode: `// replaceOne vs updateOne\n// Explore the data first:\ndb.users.find({})`,
  },

  'query-language.crud.delete-one-many': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">deleteOne & deleteMany</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>deleteOne()</code> removes a single document matching the filter. <code>deleteMany()</code> removes all matching documents. Both return a <code>deletedCount</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Write Concern</h3>
      <p class="text-sm text-ink-secondary mb-3">Like inserts and updates, deletes accept a <code>writeConcern</code> option. For critical data, use <code>w: "majority"</code> to ensure the delete is acknowledged by a majority of replica set members before returning.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">TTL Indexes -- Automatic Deletion</h3>
      <p class="text-sm text-ink-secondary mb-3">Instead of manually deleting old data, create a <strong>TTL (Time-To-Live) index</strong> on a date field. MongoDB automatically deletes documents after the specified number of seconds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Nuclear Option: drop()</h3>
      <p class="text-sm text-ink-secondary">To delete ALL documents, <code>db.collection.drop()</code> is far faster than <code>deleteMany({})</code>. <code>drop()</code> removes the collection entirely (including indexes). <code>deleteMany({})</code> deletes documents one by one.</p>
    `,
    syntax: `// deleteOne -- removes first matching document
db.collection.deleteOne({ status: "cancelled" })

// deleteMany -- removes ALL matching documents
db.collection.deleteMany({ active: false })

// With write concern
db.collection.deleteMany(
  { status: "cancelled" },
  { writeConcern: { w: "majority" } }
)

// TTL index -- auto-delete after 30 days
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 2592000 }  // 30 * 24 * 60 * 60
)`,
    examples: [
      {
        title: 'Delete a single cancelled order',
        code: `db.orders.deleteOne({ status: "cancelled" })`,
        result: `{ acknowledged: true, deletedCount: 1 }`
      },
      {
        title: 'Delete all inactive users',
        code: `db.users.deleteMany({ active: false })`,
        result: `{ acknowledged: true, deletedCount: 2 }
// Carol (active: false) and Grace (active: false) removed`
      },
      {
        title: 'Delete with empty filter -- DANGER',
        description: 'An empty filter matches ALL documents',
        code: `// DO NOT RUN without understanding consequences:
db.users.deleteMany({})`,
        result: `// Deletes EVERY document in the users collection
// The collection and indexes still exist, but it's empty`
      },
      {
        title: 'TTL index for log expiry',
        code: `// Create TTL index: auto-delete logs older than 7 days
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 604800 }
)`,
        result: `// MongoDB's background thread checks every 60 seconds
// and removes expired documents automatically`
      }
    ],
    gotchas: [
      'deleteOne without a filter ({}) deletes an ARBITRARY single document. Always provide a specific filter.',
      'deleteMany({}) deletes ALL documents but keeps the collection and indexes. Use drop() if you want to remove everything.',
      'Deletes are NOT transactional by default. If deleteMany is removing 10,000 docs and the server crashes at 5,000, the first 5,000 stay deleted.',
      'TTL indexes only work on fields containing Date values. If the field is missing or not a Date, the document is never expired.',
      'The TTL background thread runs every 60 seconds, so deletion is not immediate -- documents may live up to 60 seconds past expiry.',
      'There is no deleteAll() method. Use deleteMany({}) or drop().',
    ],
    challenges: [
      { prompt: 'Find all cancelled orders', hint: 'db.orders.find({ status: "cancelled" })' },
      { prompt: 'Find inactive users', hint: 'db.users.find({ active: false })' },
      { prompt: 'Count all log entries', hint: 'db.logs.countDocuments({})' },
    ],
    starterCode: `// deleteOne & deleteMany\n// Find candidates for deletion:\ndb.orders.find({ status: "cancelled" })`,
  },

  'query-language.crud.bulk-write': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">bulkWrite -- Batched Operations</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>bulkWrite()</code> executes multiple write operations (insert, update, replace, delete) in a single command. This drastically reduces network round-trips compared to individual calls.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ordered vs Unordered</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>ordered: true</strong> (default) -- operations execute sequentially. If one fails, all subsequent operations are skipped.</li>
        <li><strong>ordered: false</strong> -- operations execute in parallel. Failures don't stop other operations. Faster at scale.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Supported Operations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>insertOne</code> -- insert a document</li>
        <li><code>updateOne</code> / <code>updateMany</code> -- update documents</li>
        <li><code>replaceOne</code> -- replace a document</li>
        <li><code>deleteOne</code> / <code>deleteMany</code> -- remove documents</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance at Scale</h3>
      <p class="text-sm text-ink-secondary">1,000 individual <code>insertOne</code> calls = 1,000 network round-trips. One <code>bulkWrite</code> with 1,000 inserts = 1 round-trip. The driver auto-batches into 100,000-operation chunks.</p>
    `,
    syntax: `db.collection.bulkWrite([
  { insertOne: { document: { name: "New", status: "active" } } },
  { updateOne: {
      filter: { name: "Alice" },
      update: { $set: { role: "lead" } }
  }},
  { updateMany: {
      filter: { active: false },
      update: { $set: { archived: true } }
  }},
  { replaceOne: {
      filter: { _id: "old" },
      replacement: { name: "Replaced", status: "new" }
  }},
  { deleteOne: { filter: { status: "cancelled" } } },
  { deleteMany: { filter: { expired: true } } }
], { ordered: false })`,
    examples: [
      {
        title: 'Mixed bulk operations',
        code: `db.products.bulkWrite([
  { updateOne: {
    filter: { _id: "p001" },
    update: { $inc: { stock: -1 } }
  }},
  { updateOne: {
    filter: { _id: "p003" },
    update: { $set: { stock: 50 } }
  }},
  { deleteOne: {
    filter: { stock: 0, category: "clearance" }
  }}
], { ordered: false })`,
        result: `{
  acknowledged: true,
  insertedCount: 0,
  matchedCount: 2,
  modifiedCount: 2,
  deletedCount: 0,
  upsertedCount: 0
}`
      },
      {
        title: 'Ordered vs unordered failure behavior',
        code: `// Ordered (default): op3 fails -> op4, op5 skipped
db.users.bulkWrite([
  { insertOne: { document: { _id: "a" } } },  // OK
  { insertOne: { document: { _id: "b" } } },  // OK
  { insertOne: { document: { _id: "a" } } },  // FAIL (dup)
  { insertOne: { document: { _id: "c" } } },  // SKIPPED
  { insertOne: { document: { _id: "d" } } },  // SKIPPED
])

// Unordered: op3 fails, but op4 and op5 still run
db.users.bulkWrite([...same...], { ordered: false })`,
        result: `// Ordered: 2 inserted, 3 skipped
// Unordered: 4 inserted, 1 failed`
      }
    ],
    gotchas: [
      'bulkWrite is NOT a transaction. Even ordered: true doesn\'t guarantee atomicity -- if op3 fails, ops 1 and 2 are already committed.',
      'The driver splits bulkWrite into batches of 100,000 operations. A 250K-op bulkWrite sends 3 batches.',
      'ordered: false is significantly faster at scale because operations can be parallelized on the server.',
      'Each operation in bulkWrite has the same structure as the standalone method, but wrapped in an extra object: { insertOne: { document: {...} } }.',
      'Write concern applies to the entire bulkWrite, not individual operations.',
      'bulkWrite returns a detailed result object with counts for each operation type, even if some are zero.',
    ],
    challenges: [
      { prompt: 'Find all products with stock 0', hint: 'db.products.find({ stock: 0 })' },
      { prompt: 'Find all products to see current state', hint: 'db.products.find({})' },
    ],
    starterCode: `// bulkWrite -- batched operations\n// Explore current data:\ndb.products.find({})`,
  },

  'query-language.crud.count-documents': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">countDocuments vs estimatedDocumentCount</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides two counting methods with very different performance characteristics. Choosing the right one matters at scale.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">countDocuments(filter)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Performs an <strong>aggregation</strong> under the hood: <code>[{$match: filter}, {$group: {_id: null, n: {$sum: 1}}}]</code></li>
        <li><strong>Accurate</strong> -- reflects the true count at query time</li>
        <li><strong>Slower</strong> -- must scan matching documents (uses indexes if available)</li>
        <li>Accepts a filter: <code>countDocuments({ status: "active" })</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">estimatedDocumentCount()</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Reads the collection's <strong>metadata</strong> (stored count)</li>
        <li><strong>Instant</strong> -- O(1), regardless of collection size</li>
        <li><strong>Approximate</strong> -- may be slightly off after unclean shutdown</li>
        <li><strong>No filter</strong> -- always counts the entire collection</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Deprecated count()</h3>
      <p class="text-sm text-ink-secondary">The old <code>count()</code> method is deprecated. It could return inaccurate results on sharded clusters. Use <code>countDocuments()</code> or <code>estimatedDocumentCount()</code> instead.</p>
    `,
    syntax: `// Accurate count with filter
db.collection.countDocuments({ status: "active" })

// Fast estimated total count (no filter allowed)
db.collection.estimatedDocumentCount()

// countDocuments with options
db.collection.countDocuments(
  { age: { $gt: 25 } },
  { limit: 1000, skip: 0, maxTimeMS: 5000 }
)`,
    examples: [
      {
        title: 'Count active users',
        code: `db.users.countDocuments({ active: true })`,
        result: `6
// Scans index on 'active' if one exists`
      },
      {
        title: 'Estimated total count',
        code: `db.users.estimatedDocumentCount()`,
        result: `8
// Instant -- reads from collection metadata
// Does NOT accept a filter parameter`
      },
      {
        title: 'Count with limit (existence check pattern)',
        description: 'Check if at least 1 document matches, without counting all',
        code: `// "Do any cancelled orders exist?"
const exists = db.orders.countDocuments(
  { status: "cancelled" },
  { limit: 1 }
) > 0`,
        result: `true
// Stops counting after 1 match -- much faster than full count`
      }
    ],
    gotchas: [
      'countDocuments({}) on a 100M collection is SLOW -- it aggregates the full collection. Use estimatedDocumentCount() for total counts.',
      'estimatedDocumentCount() does NOT accept a filter. Passing one throws an error or is silently ignored depending on the driver.',
      'After an unclean shutdown (crash, kill -9), estimatedDocumentCount may be inaccurate until a repair or full count.',
      'countDocuments with { limit: 1 } is the fastest way to check if ANY document matches a filter.',
      'The deprecated count() can return wrong results on sharded clusters during chunk migration. Always use countDocuments().',
      'On sharded clusters, countDocuments() queries all shards. This is slower than on a single replica set.',
    ],
    challenges: [
      { prompt: 'Count all users', hint: 'db.users.countDocuments({})' },
      { prompt: 'Count users older than 30', hint: 'db.users.countDocuments({ age: { $gt: 30 } })' },
      { prompt: 'Count delivered orders', hint: 'db.orders.countDocuments({ status: "delivered" })' },
    ],
    starterCode: `// countDocuments vs estimatedDocumentCount\ndb.users.countDocuments({ active: true })`,
  },

  'query-language.crud.distinct': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">distinct() -- Unique Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>distinct()</code> returns an array of unique values for a given field across a collection. It is the MongoDB equivalent of SQL's <code>SELECT DISTINCT</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>db.collection.distinct(field, filter)</code> -- the filter is optional and limits which documents are considered.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory Limit</h3>
      <p class="text-sm text-ink-secondary mb-3">The result of <code>distinct()</code> is returned as a <strong>single BSON document</strong>, which means it is subject to the <strong>16 MB document size limit</strong>. If distinct values exceed 16 MB, the command fails.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary">If an index exists on the distinct field, MongoDB uses a <strong>DISTINCT_SCAN</strong> plan -- it skips to each unique value in the index without scanning every document. This is extremely fast.</p>
    `,
    syntax: `// Basic distinct
db.collection.distinct("fieldName")

// Distinct with filter
db.collection.distinct("fieldName", { filterField: value })

// Examples
db.users.distinct("role")                    // all unique roles
db.users.distinct("role", { active: true })  // roles of active users
db.products.distinct("category")             // all categories`,
    examples: [
      {
        title: 'Distinct roles',
        code: `db.users.distinct("role")`,
        result: `["admin", "moderator", "user"]`
      },
      {
        title: 'Distinct with filter',
        description: 'Only roles of users in California',
        code: `db.users.distinct("role", { "address.state": "CA" })`,
        result: `["admin", "user"]
// Alice (admin) and Frank (user) are in CA`
      },
      {
        title: 'Distinct on nested field',
        code: `db.products.distinct("vendor")`,
        result: `["AudioPrime", "ErgoDesk", "FitGear", "HydroLife",
 "KeyBoard Inc", "SportMax", "TechCo"]`
      },
      {
        title: 'Distinct on array field',
        description: 'Returns each unique element across all arrays',
        code: `db.users.distinct("tags")`,
        result: `["developer", "director", "intern", "lead",
 "manager", "reviewer", "writer"]
// Each tag from every user's tags array, deduplicated`
      }
    ],
    gotchas: [
      'Results must fit in 16 MB (single BSON doc). If a field has millions of unique long strings, distinct() fails.',
      'For high-cardinality fields (millions of unique values), use the aggregation $group stage instead.',
      'distinct() on an array field returns each unique ELEMENT, not unique arrays. ["a","b"] and ["b","c"] yields ["a","b","c"].',
      'The result is an unsorted array. MongoDB does not guarantee ordering of distinct results.',
      'distinct() on a sharded collection queries all shards and merges results on mongos.',
      'DISTINCT_SCAN is only used when an index covers the distinct field. Without an index, it performs a full COLLSCAN.',
    ],
    challenges: [
      { prompt: 'Find all unique roles in the users collection', hint: 'db.users.distinct("role")' },
      { prompt: 'Find all unique categories in products', hint: 'db.products.distinct("category")' },
      { prompt: 'Find unique order statuses', hint: 'db.orders.distinct("status")' },
    ],
    starterCode: `// distinct() -- unique values\ndb.users.distinct("role")`,
  },

  // --- Module: Comparison Operators (continued) ---

  'query-language.comparison-ops.gt-gte': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$gt and $gte -- Greater Than</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$gt</code> selects documents where the field is <strong>greater than</strong> the specified value. <code>$gte</code> includes the boundary value (greater than or equal).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Numeric Comparisons</h3>
      <p class="text-sm text-ink-secondary mb-3">Works naturally with numbers: <code>{ age: { $gt: 30 } }</code> finds users older than 30. MongoDB compares across numeric types (Int32, Int64, Double, Decimal128) correctly.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date Comparisons</h3>
      <p class="text-sm text-ink-secondary mb-3">Dates compare chronologically. <code>{ createdAt: { $gte: ISODate("2024-01-01") } }</code> finds documents created on or after January 1, 2024.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">String Comparisons & BSON Ordering</h3>
      <p class="text-sm text-ink-secondary mb-3">Strings compare lexicographically by UTF-8 bytes. <code>"banana" > "apple"</code> but <code>"apple" > "Banana"</code> (uppercase < lowercase in UTF-8). Cross-type comparison follows BSON ordering:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>MinKey &lt; Null &lt; Numbers &lt; Symbol &lt; String &lt; Object &lt; Array &lt; BinData &lt; ObjectId &lt; Boolean &lt; Date &lt; Timestamp &lt; RegExp &lt; MaxKey</li>
      </ul>
    `,
    syntax: `// Greater than
db.collection.find({ field: { $gt: value } })

// Greater than or equal
db.collection.find({ field: { $gte: value } })

// Date comparison
db.orders.find({ createdAt: { $gte: new Date("2024-02-01") } })

// Combine for range (often paired with $lt/$lte)
db.users.find({ age: { $gte: 25, $lte: 35 } })`,
    examples: [
      {
        title: 'Users older than 30',
        code: `db.users.find({ age: { $gt: 30 } })`,
        result: `// Bob (35), Carol (42), Eve (31), Hank (55)
// Grace (age: null) is NOT included`
      },
      {
        title: 'Products priced $100 or more',
        code: `db.products.find(
  { price: { $gte: 100 } },
  { name: 1, price: 1, _id: 0 }
)`,
        result: `[
  { name: "Mechanical Keyboard", price: 149.99 },
  { name: "Running Shoes", price: 119.99 },
  { name: "Standing Desk", price: 599.99 },
  { name: "Noise-Cancelling Headphones", price: 349.99 }
]`
      },
      {
        title: 'Orders created after Feb 1, 2024',
        code: `db.orders.find({
  createdAt: { $gt: new Date("2024-02-01") }
})`,
        result: `// ord003 (Feb 1 NOT included -- $gt is strict),
// ord004 (Feb 10), ord005 (Feb 14), ord006 (Feb 20)`
      }
    ],
    gotchas: [
      '$gt/$gte on a field with null values: null is NOT greater than any number. Documents with null or missing fields are excluded.',
      'String comparison is byte-wise, NOT locale-aware. Use collation for locale-sensitive ordering: .find({...}).collation({ locale: "en" }).',
      '$gt across BSON types follows BSON ordering. A number is never "greater than" a string -- they are different types.',
      'Date objects in JavaScript: new Date("2024-01-01") creates midnight UTC. Be careful with timezone offsets.',
      '$gte on an array field: returns the document if ANY element in the array satisfies the condition.',
    ],
    challenges: [
      { prompt: 'Find users older than 30', hint: 'db.users.find({ age: { $gt: 30 } })' },
      { prompt: 'Find products priced at $50 or more', hint: 'db.products.find({ price: { $gte: 50 } })' },
      { prompt: 'Find products with rating above 4.5', hint: 'db.products.find({ rating: { $gt: 4.5 } })' },
    ],
    starterCode: `// $gt and $gte operators\ndb.users.find({ age: { $gt: 30 } })`,
  },

  'query-language.comparison-ops.lt-lte': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$lt and $lte -- Less Than</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$lt</code> selects documents where the field is <strong>less than</strong> the specified value. <code>$lte</code> includes the boundary. These are most powerful when combined with <code>$gt</code>/<code>$gte</code> for range queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range Queries</h3>
      <p class="text-sm text-ink-secondary mb-3">Combine <code>$gte</code> and <code>$lt</code> on the same field to create ranges. The pattern <code>{ field: { $gte: low, $lt: high } }</code> is inclusive-start, exclusive-end -- ideal for date ranges and pagination.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Efficiency for Ranges</h3>
      <p class="text-sm text-ink-secondary mb-3">Range queries on an indexed field use a <strong>bounded index scan</strong>. MongoDB seeks to the start of the range and scans forward. A range on a compound index is efficient only if the range field is the <strong>last field</strong> in the index (the Equality-Sort-Range rule).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date Ranges</h3>
      <p class="text-sm text-ink-secondary">For querying a full day, use <code>{ $gte: startOfDay, $lt: startOfNextDay }</code>. This avoids issues with time precision.</p>
    `,
    syntax: `// Less than
db.collection.find({ field: { $lt: value } })

// Less than or equal
db.collection.find({ field: { $lte: value } })

// Range query: age between 25 and 35 (inclusive)
db.users.find({ age: { $gte: 25, $lte: 35 } })

// Date range: all of January 2024
db.orders.find({
  createdAt: {
    $gte: new Date("2024-01-01"),
    $lt: new Date("2024-02-01")
  }
})`,
    examples: [
      {
        title: 'Users younger than 30',
        code: `db.users.find({ age: { $lt: 30 } })`,
        result: `// Alice (28), Dave (24), Frank (29)
// Grace (age: null) is NOT included`
      },
      {
        title: 'Range query: users aged 25-35',
        code: `db.users.find({ age: { $gte: 25, $lte: 35 } })`,
        result: `// Alice (28), Bob (35), Eve (31), Frank (29)`
      },
      {
        title: 'Products under $50',
        code: `db.products.find(
  { price: { $lt: 50 } },
  { name: 1, price: 1, _id: 0 }
)`,
        result: `[
  { name: "Wireless Mouse", price: 29.99 },
  { name: "USB-C Hub", price: 49.99 },
  { name: "Yoga Mat", price: 35.99 },
  { name: "Water Bottle", price: 24.99 }
]`
      },
      {
        title: 'Date range: January 2024 orders',
        code: `db.orders.find({
  createdAt: {
    $gte: new Date("2024-01-01"),
    $lt: new Date("2024-02-01")
  }
})`,
        result: `// ord001 (Jan 15) and ord002 (Jan 18)`
      }
    ],
    gotchas: [
      '$lt/$lte do NOT match null or missing fields. Documents where the field is null or absent are excluded.',
      'For date ranges, always use $gte + $lt (exclusive end) to avoid double-counting at boundaries.',
      'In compound indexes, the Equality-Sort-Range (ESR) rule: put range conditions ($gt/$lt) LAST in the index for optimal performance.',
      'Range queries on arrays: { scores: { $lt: 70 } } matches if ANY element < 70, not if all elements < 70.',
      'Floating point: { price: { $lte: 29.99 } } may not match exactly due to IEEE 754. Use Decimal128 for monetary values.',
    ],
    challenges: [
      { prompt: 'Find users younger than 30', hint: 'db.users.find({ age: { $lt: 30 } })' },
      { prompt: 'Find products under $40', hint: 'db.products.find({ price: { $lt: 40 } })' },
      { prompt: 'Find users aged 25 to 35', hint: 'db.users.find({ age: { $gte: 25, $lte: 35 } })' },
    ],
    starterCode: `// $lt and $lte operators\ndb.users.find({ age: { $lt: 30 } })`,
  },

  'query-language.comparison-ops.in': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$in -- Match Any Value in Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$in</code> selects documents where the field equals <strong>any</strong> value in a specified array. It is the MongoDB equivalent of SQL's <code>IN</code> clause.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ role: { $in: ["admin", "moderator"] } }</code> matches documents where role is "admin" OR "moderator". This is cleaner than writing an explicit <code>$or</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Regex in $in</h3>
      <p class="text-sm text-ink-secondary mb-3">You can include regular expressions in the <code>$in</code> array: <code>{ name: { $in: [/^A/, /^B/] } }</code> matches names starting with A or B.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance at Scale</h3>
      <p class="text-sm text-ink-secondary">With an index, <code>$in</code> performs one index lookup per value. 10 values = 10 lookups (fast). But <code>$in</code> with 1,000+ values degrades -- each value requires a separate seek in the B-tree. At 10,000+ values, consider restructuring your query or data model.</p>
    `,
    syntax: `// Match any value in array
db.collection.find({ field: { $in: [val1, val2, val3] } })

// With regex
db.users.find({ name: { $in: [/^Alice/, /^Bob/] } })

// On array fields: match if ANY element is in the $in list
db.users.find({ tags: { $in: ["developer", "manager"] } })`,
    examples: [
      {
        title: 'Find admins and moderators',
        code: `db.users.find({ role: { $in: ["admin", "moderator"] } })`,
        result: `// Alice (admin), Carol (admin), Eve (moderator), Hank (admin)`
      },
      {
        title: '$in on array fields',
        description: 'Match if ANY array element is in the $in list',
        code: `db.users.find({ tags: { $in: ["lead", "director"] } })`,
        result: `// Alice (has "lead" in tags), Hank (has "director" in tags)`
      },
      {
        title: 'Find specific products by ID',
        code: `db.products.find({
  _id: { $in: ["p001", "p004", "p007"] }
})`,
        result: `// Wireless Mouse, Running Shoes, Noise-Cancelling Headphones
// Very common pattern: batch lookup by IDs`
      },
      {
        title: '$in with regex',
        code: `db.users.find({
  name: { $in: [/^A/, /^B/] }
})`,
        result: `// Alice Chen, Bob Kumar
// Matches names starting with A or B`
      }
    ],
    gotchas: [
      '$in with an empty array [] matches NOTHING. It is a valid query but always returns zero results.',
      'Performance degrades with large $in arrays. At 1,000+ values, each requires a separate index seek.',
      '$in with regex values cannot use the index efficiently unless each regex is anchored (starts with ^).',
      'On array fields, $in checks if ANY element matches ANY value in the list. It is an "OR of ORs".',
      '$in: [null] matches both null values AND missing fields -- same gotcha as { field: null }.',
      'For 2 values, { $in: ["a", "b"] } and { $or: [{ field: "a" }, { field: "b" }] } are equivalent, but $in is cleaner and often faster.',
    ],
    challenges: [
      { prompt: 'Find admins and moderators', hint: 'db.users.find({ role: { $in: ["admin", "moderator"] } })' },
      { prompt: 'Find electronics and sports products', hint: 'db.products.find({ category: { $in: ["electronics", "sports"] } })' },
      { prompt: 'Find orders that are shipped or delivered', hint: 'db.orders.find({ status: { $in: ["shipped", "delivered"] } })' },
    ],
    starterCode: `// $in operator\ndb.users.find({ role: { $in: ["admin", "moderator"] } })`,
  },

  'query-language.comparison-ops.nin': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$nin -- Not In</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$nin</code> selects documents where the field is <strong>not equal to any</strong> value in the specified array. It also matches documents where the field <strong>does not exist</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Negation Performance</h3>
      <p class="text-sm text-ink-secondary mb-3">Like <code>$ne</code>, <code>$nin</code> is a <strong>negation operator</strong>. It cannot efficiently use an index to skip values -- it must scan everything EXCEPT the specified values. On large collections, this often results in a <strong>COLLSCAN</strong> (full collection scan).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">COLLSCAN Risk</h3>
      <p class="text-sm text-ink-secondary mb-3">Even with an index on the field, MongoDB's query planner may choose a COLLSCAN over an index scan for <code>$nin</code> if the excluded values are a small fraction of the total. Scanning 95% of an index is slower than scanning the whole collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Alternative Patterns</h3>
      <p class="text-sm text-ink-secondary">Whenever possible, use <code>$in</code> to query for what you WANT instead of <code>$nin</code> to exclude what you don't. If you must use negation, consider adding a dedicated boolean field (e.g., <code>isAdmin: true</code>) and query positively.</p>
    `,
    syntax: `// $nin -- not in
db.collection.find({ field: { $nin: [val1, val2, val3] } })

// Equivalent to:
// NOT (field == val1 OR field == val2 OR field == val3)
// ALSO matches where field does not exist`,
    examples: [
      {
        title: 'Users who are NOT admin or moderator',
        code: `db.users.find({ role: { $nin: ["admin", "moderator"] } })`,
        result: `// Bob (user), Dave (user), Frank (user), Grace (user)
// Also matches any doc where role field is missing`
      },
      {
        title: 'Products not in electronics or furniture',
        code: `db.products.find({
  category: { $nin: ["electronics", "furniture"] }
})`,
        result: `// Running Shoes, Yoga Mat, Water Bottle (all "sports")`
      },
      {
        title: 'Performance comparison',
        description: 'Why $in is preferred over $nin',
        code: `// SLOW: scans everything EXCEPT admin/moderator
db.users.find({ role: { $nin: ["admin", "moderator"] } })

// FAST: directly looks up "user" in the index
db.users.find({ role: "user" })

// FAST: $in with specific values
db.users.find({ role: { $in: ["user", "viewer"] } })`,
        result: `// Always prefer positive queries when possible`
      }
    ],
    gotchas: [
      '$nin includes documents where the field does NOT EXIST. A document without a "role" field matches { role: { $nin: ["admin"] } }.',
      '$nin almost always causes a COLLSCAN or full index scan. Avoid on large collections.',
      '$nin on an array field: excludes documents where ANY array element is in the $nin list.',
      'On sharded clusters, $nin on the shard key causes scatter-gather queries to ALL shards.',
      '$nin: [] (empty array) matches EVERYTHING -- it is a no-op filter.',
      'Prefer restructuring your data model over using $nin. Add a positive-match field instead of negating.',
    ],
    challenges: [
      { prompt: 'Find users who are NOT admins', hint: 'db.users.find({ role: { $nin: ["admin"] } })' },
      { prompt: 'Find non-electronics products', hint: 'db.products.find({ category: { $nin: ["electronics"] } })' },
    ],
    starterCode: `// $nin operator\n// Compare with $in:\ndb.users.find({ role: { $nin: ["admin", "moderator"] } })`,
  },

  // --- Module: Logical Operators ---

  'query-language.logical-ops.and': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$and -- Logical AND</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$and</code> performs a logical AND on an array of expressions. A document must match <strong>ALL</strong> conditions. Most of the time you use <strong>implicit AND</strong> by listing multiple fields in the filter.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Implicit AND</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ role: "admin", active: true }</code> is an implicit AND -- both conditions must be true. This is the standard way to write multi-field queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When You NEED Explicit $and</h3>
      <p class="text-sm text-ink-secondary mb-3">You must use explicit <code>$and</code> when applying <strong>multiple conditions on the same field</strong>. JSON keys must be unique, so <code>{ age: { $gt: 25 }, age: { $lt: 40 } }</code> silently drops the first <code>age</code> key. Use <code>$and</code> to fix this.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Actually, Combine Operators Instead</h3>
      <p class="text-sm text-ink-secondary">For range queries, you can combine operators in one object: <code>{ age: { $gt: 25, $lt: 40 } }</code>. Explicit <code>$and</code> is truly needed when combining <code>$or</code> expressions, or using the same operator twice on one field.</p>
    `,
    syntax: `// Implicit AND (preferred for different fields)
db.users.find({ role: "admin", active: true })

// Explicit $and
db.users.find({
  $and: [
    { role: "admin" },
    { active: true }
  ]
})

// REQUIRED: multiple conditions on same field with same operator
db.users.find({
  $and: [
    { tags: "developer" },
    { tags: "lead" }
  ]
})`,
    examples: [
      {
        title: 'Implicit AND -- multiple fields',
        code: `db.users.find({ role: "admin", active: true })`,
        result: `// Alice (admin, active), Hank (admin, active)
// Carol is admin but active: false`
      },
      {
        title: 'Explicit $and -- same field, different values',
        description: 'Find users who have BOTH "developer" AND "lead" tags',
        code: `db.users.find({
  $and: [
    { tags: "developer" },
    { tags: "lead" }
  ]
})`,
        result: `// Alice Chen -- tags: ["developer", "lead"]
// Without $and, { tags: "developer", tags: "lead" }
// silently becomes { tags: "lead" } (JSON key dedup)`
      },
      {
        title: 'Combining $or with $and',
        code: `db.users.find({
  $and: [
    { $or: [{ role: "admin" }, { role: "moderator" }] },
    { $or: [{ active: true }, { loginCount: { $gt: 100 } }] }
  ]
})`,
        result: `// Users who are (admin OR moderator) AND (active OR loginCount > 100)
// Alice, Eve, Hank, Carol`
      }
    ],
    gotchas: [
      'JavaScript/JSON objects cannot have duplicate keys. { age: { $gt: 25 }, age: { $lt: 40 } } keeps only the LAST age key.',
      'For ranges on the same field, combine operators: { age: { $gt: 25, $lt: 40 } }. No $and needed.',
      'Explicit $and is mainly needed when: (1) same field with different equality checks on array, (2) combining $or clauses, (3) same operator applied twice.',
      '$and with an empty array [] matches everything. It is vacuously true.',
      'The query planner can intersect indexes for implicit AND: one index on role, another on active. But a compound index { role: 1, active: 1 } is always better.',
    ],
    challenges: [
      { prompt: 'Find active admin users', hint: 'db.users.find({ role: "admin", active: true })' },
      { prompt: 'Find products in electronics under $100', hint: 'db.products.find({ category: "electronics", price: { $lt: 100 } })' },
      { prompt: 'Find users with both developer and reviewer tags', hint: 'db.users.find({ $and: [{ tags: "developer" }, { tags: "reviewer" }] })' },
    ],
    starterCode: `// $and -- implicit and explicit\ndb.users.find({ role: "admin", active: true })`,
  },

  'query-language.logical-ops.or': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$or -- Logical OR</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$or</code> performs a logical OR on an array of expressions. A document must match <strong>at least one</strong> condition.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage per Clause</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB can use a <strong>different index for each $or clause</strong>. If you have an index on <code>role</code> and another on <code>age</code>, the query <code>{ $or: [{ role: "admin" }, { age: { $gt: 50 } }] }</code> can use both. Results are merged and deduplicated.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sort Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3">When <code>$or</code> uses multiple indexes, it cannot use any of them for sorting. The sort must happen in memory after merging. This can hit the 100 MB memory limit for sorts.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$or vs $in</h3>
      <p class="text-sm text-ink-secondary">When all <code>$or</code> clauses query the SAME field with equality, use <code>$in</code> instead. <code>{ $or: [{ role: "admin" }, { role: "mod" }] }</code> is cleaner as <code>{ role: { $in: ["admin", "mod"] } }</code> and can use a single index scan.</p>
    `,
    syntax: `// $or -- match any condition
db.collection.find({
  $or: [
    { condition1 },
    { condition2 },
    { condition3 }
  ]
})

// $or can be combined with other filters (implicit AND)
db.users.find({
  active: true,
  $or: [{ role: "admin" }, { age: { $gt: 50 } }]
})`,
    examples: [
      {
        title: 'Admins or users over 50',
        code: `db.users.find({
  $or: [
    { role: "admin" },
    { age: { $gt: 50 } }
  ]
})`,
        result: `// Alice (admin), Carol (admin), Hank (admin, 55)
// Hank matches BOTH clauses but appears only once`
      },
      {
        title: '$or combined with AND',
        description: 'Active users who are admin OR have 100+ logins',
        code: `db.users.find({
  active: true,
  $or: [
    { role: "admin" },
    { loginCount: { $gte: 100 } }
  ]
})`,
        result: `// Alice (admin, active), Eve (203 logins, active),
// Frank (145 logins, active), Hank (admin, active)`
      },
      {
        title: 'Prefer $in over $or for same field',
        code: `// Instead of:
db.users.find({
  $or: [{ role: "admin" }, { role: "moderator" }]
})

// Use:
db.users.find({ role: { $in: ["admin", "moderator"] } })`,
        result: `// Same result, but $in uses one index scan instead of two`
      }
    ],
    gotchas: [
      '$or with an empty array [] matches NOTHING. It is vacuously false.',
      'Each $or clause can use a different index, but the sort stage cannot leverage any of them -- the sort is in-memory.',
      'For same-field equality, $in outperforms $or. Use $in: ["a", "b"] not $or: [{f: "a"}, {f: "b"}].',
      'Nested $or is allowed but hard to read. Flatten when possible.',
      '$or at the top level combined with other fields is an implicit AND: { active: true, $or: [...] } means active AND (clause1 OR clause2).',
      'On sharded collections, $or may cause scatter-gather if clauses target different shard key ranges.',
    ],
    challenges: [
      { prompt: 'Find users who are admin or moderator', hint: 'db.users.find({ $or: [{ role: "admin" }, { role: "moderator" }] })' },
      { prompt: 'Find products that are electronics or under $30', hint: 'db.products.find({ $or: [{ category: "electronics" }, { price: { $lt: 30 } }] })' },
    ],
    starterCode: `// $or operator\ndb.users.find({ $or: [{ role: "admin" }, { age: { $gt: 50 } }] })`,
  },

  'query-language.logical-ops.not': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$not -- Logical NOT</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$not</code> inverts the effect of a query expression. It selects documents that do <strong>NOT match</strong> the given operator expression. It is applied to a single field, not at the top level.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$not vs $ne</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$ne</code> -- shorthand for "not equal to a specific value": <code>{ role: { $ne: "admin" } }</code></li>
        <li><code>$not</code> -- inverts any operator expression: <code>{ age: { $not: { $gt: 30 } } }</code> (age <= 30 OR age is null/missing)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Regex Negation</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$not</code> with a regex: <code>{ name: { $not: /^A/ } }</code> matches documents where name does NOT start with "A". This also includes documents where the name field is missing.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">null and Missing Fields</h3>
      <p class="text-sm text-ink-secondary"><code>$not</code> includes documents where the field is <strong>missing</strong> or <strong>null</strong>, because those documents do not satisfy the inner condition. This is often unexpected.</p>
    `,
    syntax: `// $not inverts an operator expression
db.collection.find({ field: { $not: { operator: value } } })

// Negate greater than (equivalent to "less than or equal, or null/missing")
db.users.find({ age: { $not: { $gt: 30 } } })

// Negate regex
db.users.find({ name: { $not: /^A/ } })

// $not with $eq is equivalent to $ne
db.users.find({ role: { $not: { $eq: "admin" } } })`,
    examples: [
      {
        title: '$not with $gt',
        description: 'Users whose age is NOT greater than 30',
        code: `db.users.find({ age: { $not: { $gt: 30 } } })`,
        result: `// Alice (28), Dave (24), Frank (29), Grace (null)
// Grace is included! null does NOT satisfy $gt: 30,
// so $not includes it`
      },
      {
        title: 'Regex negation',
        code: `db.users.find({ name: { $not: /^[A-C]/ } })`,
        result: `// Dave, Eve, Frank, Grace, Hank
// Excludes Alice, Bob, Carol (names starting with A, B, or C)`
      },
      {
        title: '$not vs $ne',
        code: `// These are equivalent:
db.users.find({ role: { $ne: "admin" } })
db.users.find({ role: { $not: { $eq: "admin" } } })

// But $not is more general:
db.users.find({ age: { $not: { $gte: 25, $lte: 35 } } })
// Users NOT in 25-35 range (including null/missing)`,
        result: `// $ne works only for simple inequality
// $not can negate ANY operator expression`
      }
    ],
    gotchas: [
      '$not includes documents where the field does NOT EXIST. { age: { $not: { $gt: 30 } } } includes docs without an age field.',
      '$not is a field-level operator, not a top-level one. { $not: { role: "admin" } } is INVALID. Use $nor or $not at field level.',
      '$not: { $regex: "..." } works. $not: /regex/ also works. But the syntax is slightly different from $regex.',
      'You cannot use $not with $text queries. Use $text with a negation term instead (prefix term with -).',
      '$not can invert $in, $gt, $lt, $regex, $exists, and other operators -- but NOT $and/$or/$nor (those are top-level).',
    ],
    challenges: [
      { prompt: 'Find users whose age is NOT greater than 30', hint: 'db.users.find({ age: { $not: { $gt: 30 } } })' },
      { prompt: 'Find users whose name does NOT start with A', hint: 'db.users.find({ name: { $not: /^A/ } })' },
    ],
    starterCode: `// $not operator\ndb.users.find({ age: { $not: { $gt: 30 } } })`,
  },

  'query-language.logical-ops.nor': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$nor -- Logical NOR</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$nor</code> performs a logical NOR: it selects documents that fail <strong>ALL</strong> of the given conditions. A document matches <code>$nor</code> only if it matches <strong>none</strong> of the clauses.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How $nor Works</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$nor: [A, B, C]</code> is equivalent to <code>NOT(A) AND NOT(B) AND NOT(C)</code>. The document must fail every single condition.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Missing Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">Like <code>$not</code> and <code>$ne</code>, <code>$nor</code> includes documents where the queried fields do <strong>not exist</strong>. A document without a <code>role</code> field matches <code>{ $nor: [{ role: "admin" }] }</code> because it does not have role = "admin".</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance</h3>
      <p class="text-sm text-ink-secondary">As a negation operator, <code>$nor</code> generally cannot use indexes efficiently. It typically results in a COLLSCAN. Prefer positive queries when possible.</p>
    `,
    syntax: `// $nor -- none of the conditions match
db.collection.find({
  $nor: [
    { condition1 },
    { condition2 }
  ]
})

// Equivalent to:
// NOT condition1 AND NOT condition2`,
    examples: [
      {
        title: 'Neither admin nor inactive',
        code: `db.users.find({
  $nor: [
    { role: "admin" },
    { active: false }
  ]
})`,
        result: `// Bob (user, active), Dave (user, active),
// Eve (moderator, active), Frank (user, active)
// Excludes: Alice (admin), Carol (admin), Grace (inactive), Hank (admin)`
      },
      {
        title: 'Multiple negations',
        description: 'Products NOT in electronics, NOT over $100, NOT out of stock',
        code: `db.products.find({
  $nor: [
    { category: "electronics" },
    { price: { $gt: 100 } },
    { stock: 0 }
  ]
})`,
        result: `// Yoga Mat ($35.99, sports, stock: 200)
// Water Bottle ($24.99, sports, stock: 500)`
      },
      {
        title: '$nor vs $not vs $ne',
        code: `// $ne: single field, single value negation
db.users.find({ role: { $ne: "admin" } })

// $not: single field, operator negation
db.users.find({ age: { $not: { $gt: 30 } } })

// $nor: top-level, multiple condition negation
db.users.find({ $nor: [{ role: "admin" }, { age: { $gt: 50 } }] })`,
        result: `// Each has its place:
// $ne for simple inequality, $not for operator inversion,
// $nor for "none of these conditions"`
      }
    ],
    gotchas: [
      '$nor includes documents where the queried fields are MISSING. This is consistent with MongoDB negation semantics.',
      '$nor cannot use indexes efficiently. On large collections, expect COLLSCAN.',
      '$nor: [] (empty array) matches EVERYTHING -- no conditions to fail.',
      '$nor with one clause is equivalent to $not (on a top-level expression): { $nor: [{ role: "admin" }] }.',
      'Be careful with $nor and null: { $nor: [{ age: null }] } excludes docs where age IS null AND docs where age is missing.',
    ],
    challenges: [
      { prompt: 'Find users who are neither admin nor moderator', hint: 'db.users.find({ $nor: [{ role: "admin" }, { role: "moderator" }] })' },
      { prompt: 'Find products not in electronics and not over $100', hint: 'db.products.find({ $nor: [{ category: "electronics" }, { price: { $gt: 100 } }] })' },
    ],
    starterCode: `// $nor operator\ndb.users.find({ $nor: [{ role: "admin" }, { active: false }] })`,
  },

  // --- Module: Element Operators ---

  'query-language.element-ops.exists': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$exists -- Field Presence</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$exists</code> checks whether a field is present in a document, regardless of its value. <code>{ $exists: true }</code> matches documents that HAVE the field. <code>{ $exists: false }</code> matches documents that do NOT have it.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$exists: true Still Matches null</h3>
      <p class="text-sm text-ink-secondary mb-3">This is the most important gotcha: <code>{ age: { $exists: true } }</code> matches documents where age is <code>null</code>. The field EXISTS -- its value just happens to be null. To find "field exists AND is not null", combine: <code>{ age: { $exists: true, $ne: null } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Schema Flexibility</h3>
      <p class="text-sm text-ink-secondary mb-3">Because MongoDB is schemaless, different documents in the same collection can have different fields. <code>$exists</code> is essential for handling this heterogeneity.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary"><code>$exists: true</code> can use a <strong>sparse index</strong>. Sparse indexes only contain entries for documents that have the indexed field. <code>$exists: false</code> CANNOT use any index efficiently.</p>
    `,
    syntax: `// Field exists (including null values)
db.collection.find({ field: { $exists: true } })

// Field does NOT exist
db.collection.find({ field: { $exists: false } })

// Field exists AND is not null
db.collection.find({ field: { $exists: true, $ne: null } })`,
    examples: [
      {
        title: '$exists: true includes null values',
        code: `db.users.find({ age: { $exists: true } })`,
        result: `// ALL 8 users returned, INCLUDING Grace (age: null)
// Grace's age field EXISTS -- it is explicitly set to null`
      },
      {
        title: 'Field exists and is not null',
        code: `db.users.find({ age: { $exists: true, $ne: null } })`,
        result: `// 7 users returned. Grace (age: null) is excluded.
// This is the "field is present and has a real value" pattern`
      },
      {
        title: 'Find documents missing a field',
        code: `db.users.find({ middleName: { $exists: false } })`,
        result: `// All 8 users -- none of them have a middleName field`
      },
      {
        title: 'Check for nested field existence',
        code: `db.products.find({ "specs.motor": { $exists: true } })`,
        result: `// Only Standing Desk has specs.motor: "dual"`
      }
    ],
    gotchas: [
      '$exists: true matches null values! The field is PRESENT, its value is just null. Use $ne: null additionally to exclude nulls.',
      '$exists: false cannot use indexes. It must scan every document to confirm the field is absent.',
      '$exists: true can use a sparse index efficiently. Sparse indexes skip documents without the field.',
      'On array elements, $exists with dot notation works: { "tags.0": { $exists: true } } checks if the first array element exists.',
      '$exists does not distinguish between a field set to undefined and a missing field. Both are treated as non-existent.',
    ],
    challenges: [
      { prompt: 'Find all users that have an age field', hint: 'db.users.find({ age: { $exists: true } })' },
      { prompt: 'Find products with a motor spec', hint: 'db.products.find({ "specs.motor": { $exists: true } })' },
      { prompt: 'Find users with age that is not null', hint: 'db.users.find({ age: { $exists: true, $ne: null } })' },
    ],
    starterCode: `// $exists operator\ndb.users.find({ age: { $exists: true } })`,
  },

  'query-language.element-ops.type': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$type -- BSON Type Check</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$type</code> selects documents where the field is of a specified <strong>BSON type</strong>. You can use the type number or string alias. This is useful for finding data quality issues in schemaless collections.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common BSON Types</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>1 / "double"</code> -- Floating point number</li>
        <li><code>2 / "string"</code> -- String</li>
        <li><code>3 / "object"</code> -- Embedded document</li>
        <li><code>4 / "array"</code> -- Array</li>
        <li><code>7 / "objectId"</code> -- ObjectId</li>
        <li><code>8 / "bool"</code> -- Boolean</li>
        <li><code>9 / "date"</code> -- Date</li>
        <li><code>10 / "null"</code> -- Null</li>
        <li><code>16 / "int"</code> -- 32-bit integer</li>
        <li><code>18 / "long"</code> -- 64-bit integer</li>
        <li><code>"number"</code> -- Alias for int, long, double, or decimal</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Checking Multiple Types</h3>
      <p class="text-sm text-ink-secondary">Pass an array to <code>$type</code> to match any of several types: <code>{ field: { $type: ["string", "int"] } }</code>.</p>
    `,
    syntax: `// Check by type alias
db.collection.find({ field: { $type: "string" } })

// Check by BSON type number
db.collection.find({ field: { $type: 2 } })  // same as "string"

// Check multiple types
db.collection.find({ field: { $type: ["string", "int"] } })

// Special "number" alias: matches int, long, double, decimal
db.collection.find({ age: { $type: "number" } })`,
    examples: [
      {
        title: 'Find documents where age is a number',
        code: `db.users.find({ age: { $type: "number" } })`,
        result: `// Alice (28), Bob (35), Carol (42), Dave (24),
// Eve (31), Frank (29), Hank (55)
// Grace excluded -- age is null, not a number`
      },
      {
        title: 'Find null-typed fields',
        code: `db.users.find({ age: { $type: "null" } })`,
        result: `// Grace Patel -- age is explicitly null
// $type: "null" matches ONLY null values, NOT missing fields`
      },
      {
        title: 'Find fields that are arrays',
        code: `db.users.find({ tags: { $type: "array" } })`,
        result: `// All 8 users -- tags is always an array
// Even Grace (tags: []) -- empty array is still an array`
      },
      {
        title: 'Data quality check: mixed types',
        description: 'Find documents where a field has unexpected type',
        code: `// Imagine some age values were stored as strings:
// { age: "28" } vs { age: 28 }
db.users.find({ age: { $type: "string" } })`,
        result: `// Returns docs where age is a string instead of number
// Useful for finding and fixing schema inconsistencies`
      }
    ],
    gotchas: [
      '$type: "null" (type 10) matches ONLY null values. Missing fields are NOT type null -- they have no type.',
      '$type: "number" is an alias that matches int (16), long (18), double (1), and decimal (19). Useful for polymorphic numeric checks.',
      'In JavaScript, all numbers are doubles. But MongoDB drivers can store Int32 or Int64. $type can distinguish them.',
      '$type on an array field checks the type of the FIELD, not elements. { tags: { $type: "array" } } matches because tags IS an array. To check element types, use dot notation: { "tags.0": { $type: "string" } }.',
      'There is no "undefined" type in modern MongoDB. Type 6 (undefined) is deprecated.',
      '$type with an array of types uses OR logic: { field: { $type: ["string", "null"] } } matches string OR null.',
    ],
    challenges: [
      { prompt: 'Find users where age is a number type', hint: 'db.users.find({ age: { $type: "number" } })' },
      { prompt: 'Find users where age is null type', hint: 'db.users.find({ age: { $type: "null" } })' },
      { prompt: 'Find users where tags is an array', hint: 'db.users.find({ tags: { $type: "array" } })' },
    ],
    starterCode: `// $type operator\ndb.users.find({ age: { $type: "number" } })`,
  },

  // --- Module: Evaluation Operators ---

  'query-language.evaluation-ops.regex': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$regex -- Regular Expressions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$regex</code> selects documents where a string field matches a regular expression pattern. MongoDB uses Perl-compatible regular expressions (PCRE).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>i</code> -- Case insensitive: <code>/alice/i</code> matches "Alice", "ALICE", "alice"</li>
        <li><code>m</code> -- Multiline: <code>^</code> and <code>$</code> match line boundaries, not just string start/end</li>
        <li><code>x</code> -- Extended: ignore whitespace in pattern (for readability)</li>
        <li><code>s</code> -- Dotall: <code>.</code> matches newline characters</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance: Anchored Prefix</h3>
      <p class="text-sm text-ink-secondary mb-3">A regex anchored to the start with <code>^</code> (e.g., <code>/^Ali/</code>) can use an index efficiently -- MongoDB seeks directly to "Ali" in the B-tree. An unanchored regex like <code>/chen/i</code> requires scanning every string value in the index or collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Case-Insensitive with Index</h3>
      <p class="text-sm text-ink-secondary">The <code>i</code> flag disables index prefix optimization, even with <code>^</code>. For case-insensitive searches at scale, use a <strong>case-insensitive collation</strong> or store a lowercase copy of the field.</p>
    `,
    syntax: `// Using $regex operator
db.collection.find({ field: { $regex: "pattern", $options: "i" } })

// Using JavaScript regex literal
db.collection.find({ field: /pattern/i })

// Anchored prefix (index-friendly)
db.users.find({ name: /^Ali/ })

// Case-insensitive
db.users.find({ email: { $regex: "alice", $options: "i" } })`,
    examples: [
      {
        title: 'Anchored prefix search (fast)',
        code: `db.users.find({ name: /^Ali/ })`,
        result: `// Alice Chen
// Anchored with ^, can use index on "name"`
      },
      {
        title: 'Case-insensitive search',
        code: `db.users.find({ email: { $regex: "ALICE", $options: "i" } })`,
        result: `// alice@example.com matches
// "i" flag makes it case-insensitive`
      },
      {
        title: 'Contains substring (slow on large collections)',
        code: `db.products.find({ name: /Mouse|Keyboard/ })`,
        result: `// Wireless Mouse, Mechanical Keyboard
// No anchor = full scan. OK for small collections.`
      },
      {
        title: 'Regex on array elements',
        code: `db.users.find({ tags: { $regex: "^dev" } })`,
        result: `// Users with a tag starting with "dev"
// Alice, Bob, Eve, Frank (all have "developer")`
      }
    ],
    gotchas: [
      'Unanchored regex (/chen/) causes a full index scan or COLLSCAN. Always anchor with ^ when possible.',
      'The "i" flag (case-insensitive) prevents index prefix optimization even with ^. Use collation instead for indexed case-insensitive search.',
      '$regex only works on string fields. Using it on a number or other type returns no results (no error).',
      'Avoid .* at the start of patterns. /.*chen/ is equivalent to /chen/ but looks like it should be anchored.',
      'For full-text search, use $text instead of $regex. $text supports stemming, stop words, and text indexes.',
      'Regex in $in arrays: [/^A/, /^B/] works, but each regex is evaluated separately and cannot share index seeks.',
    ],
    challenges: [
      { prompt: 'Find users whose name starts with "A"', hint: 'db.users.find({ name: /^A/ })' },
      { prompt: 'Find products with "Wireless" in the name', hint: 'db.products.find({ name: /Wireless/ })' },
      { prompt: 'Find users with email containing "example"', hint: 'db.users.find({ email: /example/ })' },
    ],
    starterCode: `// $regex operator\ndb.users.find({ name: /^A/ })`,
  },

  'query-language.evaluation-ops.expr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$expr -- Aggregation Expressions in find()</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$expr</code> allows you to use <strong>aggregation expressions</strong> inside a <code>find()</code> query. Its killer feature: <strong>comparing two fields</strong> within the same document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Comparing Two Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">Normal find queries compare a field to a literal value. But what if you need "find orders where quantity > stock"? You need to compare two fields in the same document. That requires <code>$expr</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Aggregation Operators in $expr</h3>
      <p class="text-sm text-ink-secondary mb-3">Inside <code>$expr</code>, you use aggregation syntax: <code>$fieldName</code> to reference field values, and operators like <code>$gt</code>, <code>$lt</code>, <code>$eq</code>, <code>$and</code>, <code>$or</code>, <code>$multiply</code>, <code>$add</code>, etc.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary">When <code>$expr</code> uses a top-level <code>$eq</code> comparison against a constant, it can use an index. For field-to-field comparisons, indexes cannot be used -- every document must be evaluated.</p>
    `,
    syntax: `// Compare two fields
db.collection.find({
  $expr: { $gt: ["$field1", "$field2"] }
})

// With arithmetic
db.collection.find({
  $expr: { $gt: [{ $multiply: ["$price", "$qty"] }, 1000] }
})

// Combine $expr with regular filters
db.collection.find({
  status: "active",
  $expr: { $gte: ["$revenue", "$cost"] }
})`,
    examples: [
      {
        title: 'Find users where loginCount > average score',
        code: `db.users.find({
  $expr: {
    $gt: ["$loginCount", { $avg: "$scores" }]
  }
})`,
        result: `// Users where loginCount exceeds their average score
// Alice (342 > 85.3), Carol (567 > 91.3), Hank (1205 > 97.7)`
      },
      {
        title: 'Compare a field to a computed value',
        code: `db.products.find({
  $expr: {
    $gt: ["$reviews", { $multiply: ["$rating", 50] }]
  }
})`,
        result: `// Products where reviews > (rating * 50)
// Keyboard (234 > 235? no), Headphones (521 > 245? yes),
// Shoes (312 > 225? yes)`
      },
      {
        title: '$expr with $and for multiple conditions',
        code: `db.users.find({
  $expr: {
    $and: [
      { $gt: ["$loginCount", 100] },
      { $eq: ["$active", true] }
    ]
  }
})`,
        result: `// Same as { loginCount: { $gt: 100 }, active: true }
// but demonstrates $expr's logical operators`
      }
    ],
    gotchas: [
      '$expr uses aggregation syntax, not query syntax. Field references use $ prefix: "$fieldName".',
      'Field-to-field comparisons cannot use indexes. Every document is evaluated, which is slow at scale.',
      '$expr with a simple { $eq: ["$field", constant] } CAN use an index on that field.',
      'You can use $expr inside $match in aggregation pipelines for the same field-comparison feature.',
      '$expr does not support $regex or $text. Use those operators outside $expr.',
      '$expr conditions on arrays use the whole array value, not individual elements. Use $filter or $map for element-level logic.',
    ],
    challenges: [
      { prompt: 'Find all users to see the data', hint: 'db.users.find({})' },
      { prompt: 'Find products where stock is greater than reviews', hint: 'db.products.find({ $expr: { $gt: ["$stock", "$reviews"] } })' },
    ],
    starterCode: `// $expr operator\n// Explore data first:\ndb.products.find({})`,
  },

  'query-language.evaluation-ops.json-schema': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$jsonSchema -- Schema Validation</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$jsonSchema</code> validates documents against a JSON Schema definition. It is used in two ways: as a <strong>query operator</strong> to find matching documents, and as a <strong>collection validator</strong> to enforce schema on writes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">As a Query Operator</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>db.collection.find({ $jsonSchema: { ... } })</code> returns documents that match the schema. Useful for data quality audits.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">As a Collection Validator</h3>
      <p class="text-sm text-ink-secondary mb-3">Apply schema validation when creating or modifying a collection. Two validation levels:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>strict</code> -- validates ALL inserts and updates (default)</li>
        <li><code>moderate</code> -- validates inserts and updates to documents that already match the schema. Existing non-conforming docs can still be updated.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Validation Actions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>error</code> -- reject the write (default)</li>
        <li><code>warn</code> -- allow the write but log a warning</li>
      </ul>
    `,
    syntax: `// As a query operator
db.users.find({
  $jsonSchema: {
    required: ["name", "email", "age"],
    properties: {
      age: { bsonType: "int", minimum: 0 },
      email: { bsonType: "string", pattern: "^.+@.+$" }
    }
  }
})

// As a collection validator
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "email"],
      properties: {
        name: { bsonType: "string", description: "must be a string" },
        email: { bsonType: "string", pattern: "^.+@.+\\\\..+$" },
        age: { bsonType: ["int", "null"], minimum: 0, maximum: 150 }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
})`,
    examples: [
      {
        title: 'Find documents matching a schema',
        code: `db.users.find({
  $jsonSchema: {
    required: ["name", "email", "role"],
    properties: {
      role: { enum: ["admin", "user", "moderator"] },
      age: { bsonType: "number", minimum: 18 }
    }
  }
})`,
        result: `// Returns users with all required fields and valid values`
      },
      {
        title: 'Find documents that VIOLATE a schema',
        description: 'Use $nor to invert the schema match',
        code: `db.users.find({
  $nor: [{
    $jsonSchema: {
      required: ["name", "email", "age"],
      properties: {
        age: { bsonType: "number" }
      }
    }
  }]
})`,
        result: `// Documents that do NOT match the schema
// Grace (age: null, not a number) would be flagged`
      },
      {
        title: 'Add validation to existing collection',
        code: `db.runCommand({
  collMod: "users",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "email"],
      properties: {
        name: { bsonType: "string" },
        email: { bsonType: "string" }
      }
    }
  },
  validationLevel: "moderate"
})`,
        result: `// "moderate" won't reject updates to docs that
// already violate the schema`
      }
    ],
    gotchas: [
      '$jsonSchema uses "bsonType" (not "type" like standard JSON Schema). "int" and "long" are separate from "double".',
      'Schema validation does NOT apply to writes from the admin or internal operations like replication.',
      '"strict" validation can break existing data. Use "moderate" when adding validation to a collection with legacy data.',
      '$jsonSchema does not support all JSON Schema keywords. $ref, definitions, and some formats are not available.',
      'Schema validation adds overhead to every write. Keep schemas simple for write-heavy collections.',
      'You can use { $not: { $jsonSchema: {...} } } or $nor to find documents that VIOLATE the schema.',
    ],
    challenges: [
      { prompt: 'Find all users to inspect their structure', hint: 'db.users.find({})' },
      { prompt: 'Find users where age is not null', hint: 'db.users.find({ age: { $ne: null } })' },
    ],
    starterCode: `// $jsonSchema -- schema validation\n// Explore the data structure:\ndb.users.find({})`,
  },

  'query-language.evaluation-ops.mod': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mod -- Modulo</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mod</code> selects documents where a field's value divided by a divisor has a specified remainder. Syntax: <code>{ field: { $mod: [divisor, remainder] } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ age: { $mod: [2, 0] } }</code> finds documents where age is even (age % 2 == 0). <code>{ age: { $mod: [5, 0] } }</code> finds ages divisible by 5.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Negative Numbers</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB's <code>$mod</code> handles negative dividends using truncated division. The sign of the remainder follows the sign of the dividend: <code>-7 % 3 = -1</code> (not 2, as in Python's floor division).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Floating Point</h3>
      <p class="text-sm text-ink-secondary">Both the field value and the divisor are truncated to integers before the modulo operation. <code>{ price: { $mod: [10, 0] } }</code> on price 29.99 computes <code>29 % 10 = 9</code>, not 0.</p>
    `,
    syntax: `// $mod: [divisor, remainder]
db.collection.find({ field: { $mod: [divisor, remainder] } })

// Find even ages
db.users.find({ age: { $mod: [2, 0] } })

// Find ages divisible by 5
db.users.find({ age: { $mod: [5, 0] } })

// Find odd login counts
db.users.find({ loginCount: { $mod: [2, 1] } })`,
    examples: [
      {
        title: 'Find users with even age',
        code: `db.users.find({ age: { $mod: [2, 0] } })`,
        result: `// Alice (28), Carol (42), Dave (24)
// Grace (null) excluded -- $mod only works on numbers`
      },
      {
        title: 'Ages divisible by 5',
        code: `db.users.find({ age: { $mod: [5, 0] } })`,
        result: `// Bob (35), Hank (55)`
      },
      {
        title: 'Shard-like distribution (bucket by mod)',
        description: 'Useful for splitting work across workers',
        code: `// Worker 0 gets IDs where mod = 0
db.orders.find({ total: { $mod: [3, 0] } })

// Worker 1 gets IDs where mod = 1
db.orders.find({ total: { $mod: [3, 1] } })

// Worker 2 gets IDs where mod = 2
db.orders.find({ total: { $mod: [3, 2] } })`,
        result: `// Distributes documents evenly (approximately)
// across 3 workers using modulo arithmetic`
      }
    ],
    gotchas: [
      'Both the field value and divisor are truncated to integers. 29.99 becomes 29. This trips up price-based modulo queries.',
      '$mod with a divisor of 0 throws a "divisor cannot be 0" error.',
      'Negative number handling: MongoDB uses truncated division, so -7 mod 3 = -1 (not 2 like in Python).',
      '$mod does NOT work on null or missing fields -- those documents are excluded from results.',
      '$mod cannot use indexes efficiently. It evaluates the modulo for every scanned document.',
      'The array must have exactly 2 elements: [divisor, remainder]. Providing 1 or 3 elements throws an error.',
    ],
    challenges: [
      { prompt: 'Find users with even-numbered age', hint: 'db.users.find({ age: { $mod: [2, 0] } })' },
      { prompt: 'Find users with age divisible by 5', hint: 'db.users.find({ age: { $mod: [5, 0] } })' },
    ],
    starterCode: `// $mod operator\ndb.users.find({ age: { $mod: [2, 0] } })`,
  },

  'query-language.evaluation-ops.text': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$text -- Full-Text Search</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$text</code> performs full-text search on fields covered by a <strong>text index</strong>. It supports stemming (matching "running" with "run"), stop word removal, and relevance scoring.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Prerequisites: Text Index</h3>
      <p class="text-sm text-ink-secondary mb-3">You must create a text index first: <code>db.collection.createIndex({ field: "text" })</code>. A collection can have at most <strong>one text index</strong>, but it can cover multiple fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Search Features</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Terms</strong>: <code>{ $text: { $search: "mouse keyboard" } }</code> -- matches documents containing "mouse" OR "keyboard"</li>
        <li><strong>Phrases</strong>: <code>{ $search: '"wireless mouse"' }</code> -- matches the exact phrase</li>
        <li><strong>Negation</strong>: <code>{ $search: "mouse -wireless" }</code> -- must contain "mouse", must NOT contain "wireless"</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$meta: "textScore"</h3>
      <p class="text-sm text-ink-secondary">Each result has a relevance score. Project it with <code>{ score: { $meta: "textScore" } }</code> and sort by it to get the most relevant results first.</p>
    `,
    syntax: `// Create text index (prerequisite)
db.collection.createIndex({ name: "text", description: "text" })

// Basic text search
db.collection.find({ $text: { $search: "search terms" } })

// With relevance score
db.collection.find(
  { $text: { $search: "wireless mouse" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })

// Exact phrase
db.collection.find({ $text: { $search: '"exact phrase"' } })

// Negation
db.collection.find({ $text: { $search: "mouse -wireless" } })

// Language and case sensitivity
db.collection.find({
  $text: { $search: "souris", $language: "fr", $caseSensitive: false }
})`,
    examples: [
      {
        title: 'Search products by text',
        code: `// Assuming text index on name:
db.products.find({ $text: { $search: "wireless mouse" } })`,
        result: `// Matches products containing "wireless" OR "mouse"
// "Wireless Mouse" matches both terms (higher score)`
      },
      {
        title: 'Sort by relevance score',
        code: `db.products.find(
  { $text: { $search: "wireless keyboard mouse" } },
  { score: { $meta: "textScore" }, name: 1 }
).sort({ score: { $meta: "textScore" } })`,
        result: `// Wireless Mouse: score ~2.0 (2 term matches)
// Mechanical Keyboard: score ~1.0 (1 match)
// Higher score = more relevant`
      },
      {
        title: 'Exact phrase search',
        code: `db.products.find({
  $text: { $search: '"Noise-Cancelling Headphones"' }
})`,
        result: `// Only matches the exact phrase, not individual words`
      },
      {
        title: 'Stemming example',
        code: `db.logs.find({ $text: { $search: "connected" } })`,
        result: `// Also matches "connection", "connecting", "connections"
// English stemmer reduces to root form "connect"`
      }
    ],
    gotchas: [
      'A collection can have only ONE text index. But it can span multiple fields: createIndex({ title: "text", body: "text" }).',
      '$text must be used at the TOP level of the query. It cannot be inside $elemMatch, $all, or nested expressions.',
      'Text search uses OR by default. "mouse keyboard" matches documents with "mouse" OR "keyboard" (or both).',
      'Stop words (the, a, an, is, etc.) are ignored by the text index. Searching for "the" returns nothing.',
      '$text cannot be used with $regex on the same field. They are separate search mechanisms.',
      'Text indexes can be large. They store stems of every word in indexed fields. Monitor index size.',
      'For production full-text search, consider Atlas Search (Lucene-based) over $text for better relevance and features.',
    ],
    challenges: [
      { prompt: 'Explore the products collection', hint: 'db.products.find({})' },
      { prompt: 'Explore the logs collection', hint: 'db.logs.find({})' },
    ],
    starterCode: `// $text -- full-text search\n// Note: requires a text index to work\ndb.products.find({})`,
  },

  'query-language.evaluation-ops.where': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$where -- JavaScript Expressions (DANGER)</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$where</code> allows you to pass a JavaScript function or expression to evaluate each document. It is extremely powerful -- and extremely <strong>dangerous and slow</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why NEVER Use in Production</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>No index usage</strong> -- $where evaluates JavaScript for EVERY document. Always a full COLLSCAN.</li>
        <li><strong>Security risk</strong> -- JavaScript injection. If user input reaches $where, it is a code execution vulnerability.</li>
        <li><strong>Performance</strong> -- 10-100x slower than equivalent native query operators. JS engine overhead per document.</li>
        <li><strong>No sharding support</strong> -- $where cannot be used as a shard key filter.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Alternatives</h3>
      <p class="text-sm text-ink-secondary mb-3">Everything <code>$where</code> can do, <code>$expr</code> with aggregation expressions can do faster, safer, and with potential index usage. Use <code>$expr</code> instead.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When It Existed</h3>
      <p class="text-sm text-ink-secondary"><code>$where</code> predates <code>$expr</code> (added in MongoDB 3.6). Legacy codebases may still use it. If you see $where in code, refactor it to $expr.</p>
    `,
    syntax: `// JavaScript expression (DO NOT use in production)
db.collection.find({
  $where: "this.field1 > this.field2"
})

// JavaScript function
db.collection.find({
  $where: function() {
    return this.scores.length > 2 && this.age > 25;
  }
})

// BETTER: use $expr instead
db.collection.find({
  $expr: { $gt: ["$field1", "$field2"] }
})`,
    examples: [
      {
        title: '$where -- comparing fields (SLOW)',
        code: `db.users.find({
  $where: "this.loginCount > this.age * 10"
})`,
        result: `// Alice (342 > 280), Carol (567 > 420), Hank (1205 > 550)
// SLOW: JS executed per document, no index used`
      },
      {
        title: 'Equivalent $expr (FAST)',
        description: 'Always prefer this over $where',
        code: `db.users.find({
  $expr: {
    $gt: ["$loginCount", { $multiply: ["$age", 10] }]
  }
})`,
        result: `// Same result, but:
// - No JS engine overhead
// - Can potentially use indexes
// - No injection risk`
      },
      {
        title: 'Security vulnerability example',
        code: `// NEVER do this:
const userInput = req.query.filter;
db.users.find({ $where: userInput })

// If userInput is:
// "this.role == 'admin'; while(true){}"
// -> Infinite loop, server denial of service

// If userInput is:
// "(function(){ /* malicious code */ })()"
// -> Arbitrary code execution`,
        result: `// $where with user input = remote code execution
// This is NOT theoretical. It is a real attack vector.`
      }
    ],
    gotchas: [
      'NEVER use $where in production. It is a security vulnerability (JS injection) and performance disaster (full COLLSCAN).',
      '$where cannot use ANY index. Every document is deserialized and evaluated in the JS engine.',
      '$where is 10-100x slower than equivalent $expr queries due to BSON-to-JS conversion overhead.',
      'In $where, "this" refers to the current document. "this.name" accesses the name field.',
      '$where has been effectively replaced by $expr (MongoDB 3.6+). Use $expr for field-to-field comparisons.',
      'Some MongoDB-as-a-service providers disable $where entirely for security reasons.',
    ],
    challenges: [
      { prompt: 'Find all users to see the data', hint: 'db.users.find({})' },
      { prompt: 'Try using $expr to compare loginCount and age', hint: 'db.users.find({ $expr: { $gt: ["$loginCount", "$age"] } })' },
    ],
    starterCode: `// $where -- DO NOT use in production\n// Use $expr instead:\ndb.users.find({})`,
  },

  // --- Module: Array Query Operators ---

  'query-language.array-query-ops.all': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$all -- Match All Elements</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$all</code> selects documents where an array field contains <strong>ALL</strong> of the specified elements, regardless of order or other elements in the array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$all vs Exact Array Match</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>{ tags: ["a", "b"] }</code> -- exact match: array must be exactly ["a", "b"], in that order</li>
        <li><code>{ tags: { $all: ["a", "b"] } }</code> -- subset match: array must contain both "a" AND "b" (can have more, any order)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$all with $elemMatch</h3>
      <p class="text-sm text-ink-secondary mb-3">For arrays of documents, combine <code>$all</code> with <code>$elemMatch</code> to require that each condition is satisfied by <strong>some element</strong>: <code>{ items: { $all: [{ $elemMatch: { qty: 1 } }, { $elemMatch: { price: { $gt: 100 } } }] } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary"><code>$all</code> can use a multikey index on the array field. MongoDB uses the first element in the <code>$all</code> array for the initial index lookup, then filters the rest.</p>
    `,
    syntax: `// Match documents where array contains ALL specified values
db.collection.find({ arrayField: { $all: [val1, val2] } })

// $all with $elemMatch (for arrays of objects)
db.collection.find({
  items: {
    $all: [
      { $elemMatch: { name: "Mouse", qty: { $gte: 1 } } },
      { $elemMatch: { price: { $gt: 100 } } }
    ]
  }
})`,
    examples: [
      {
        title: 'Users with both "developer" AND "reviewer" tags',
        code: `db.users.find({ tags: { $all: ["developer", "reviewer"] } })`,
        result: `// Eve Johnson -- tags: ["developer", "reviewer"]
// Must have BOTH, but can have others too`
      },
      {
        title: '$all vs exact match',
        code: `// $all: contains both, any order, can have more
db.users.find({ tags: { $all: ["developer", "lead"] } })
// Alice: ["developer", "lead"] -- MATCH

// Exact match: must be exactly this array
db.users.find({ tags: ["developer", "lead"] })
// Alice: ["developer", "lead"] -- MATCH
// But if Alice had ["lead", "developer"], exact match FAILS`,
        result: `// $all ignores order and extra elements
// Exact match requires same order and same elements`
      },
      {
        title: 'Products with specific tags',
        code: `db.products.find({
  tags: { $all: ["wireless", "mouse"] }
})`,
        result: `// Wireless Mouse -- tags: ["wireless", "mouse", "computer"]
// Has both "wireless" AND "mouse"`
      },
      {
        title: 'Orders with specific item conditions',
        code: `db.orders.find({
  items: {
    $all: [
      { $elemMatch: { price: { $gt: 100 } } },
      { $elemMatch: { qty: { $gte: 2 } } }
    ]
  }
})`,
        result: `// Must have at least one item > $100 AND at least one item with qty >= 2
// These can be different items in the array`
      }
    ],
    gotchas: [
      '$all: ["a"] is equivalent to { field: "a" } for a single value. Use the simpler form.',
      '$all: [] matches NOTHING. An empty $all array is vacuously false.',
      'Order does not matter for $all. ["a", "b"] and ["b", "a"] both match { $all: ["a", "b"] }.',
      '$all checks that ALL specified values exist in the array. It is AND logic, not OR (use $in for OR).',
      'On arrays of objects, $all with plain values checks for exact subdocument match. Use $elemMatch for partial matching.',
      '$all uses the multikey index for the first element, then filters. Performance depends on selectivity of the first value.',
    ],
    challenges: [
      { prompt: 'Find users with both developer and reviewer tags', hint: 'db.users.find({ tags: { $all: ["developer", "reviewer"] } })' },
      { prompt: 'Find users with both developer and lead tags', hint: 'db.users.find({ tags: { $all: ["developer", "lead"] } })' },
      { prompt: 'Find products tagged wireless and computer', hint: 'db.products.find({ tags: { $all: ["wireless", "computer"] } })' },
    ],
    starterCode: `// $all operator\ndb.users.find({ tags: { $all: ["developer", "reviewer"] } })`,
  },

  'query-language.array-query-ops.elem-match-query': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$elemMatch -- Multiple Conditions on Same Element</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$elemMatch</code> matches documents where an array contains at least one element that satisfies <strong>ALL</strong> of the specified conditions simultaneously. Without <code>$elemMatch</code>, MongoDB can match conditions across <strong>different</strong> array elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Critical Difference</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>{ scores: { $gt: 85, $lt: 70 } }</code> -- can match if ONE element > 85 and a DIFFERENT element < 70</li>
        <li><code>{ scores: { $elemMatch: { $gt: 85, $lt: 90 } } }</code> -- a SINGLE element must be both > 85 AND < 90</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Arrays of Documents</h3>
      <p class="text-sm text-ink-secondary mb-3">Most common with arrays of embedded documents. For example, matching orders where a single item has BOTH a specific name AND a price above a threshold.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Single Condition</h3>
      <p class="text-sm text-ink-secondary">If you only have one condition, <code>$elemMatch</code> is unnecessary. <code>{ scores: { $elemMatch: { $gt: 90 } } }</code> is the same as <code>{ scores: { $gt: 90 } }</code>.</p>
    `,
    syntax: `// $elemMatch on array of primitives
db.collection.find({
  scores: { $elemMatch: { $gte: 80, $lte: 90 } }
})

// $elemMatch on array of documents
db.collection.find({
  items: {
    $elemMatch: {
      name: "Wireless Mouse",
      qty: { $gte: 2 },
      price: { $lt: 50 }
    }
  }
})`,
    examples: [
      {
        title: 'Without $elemMatch -- cross-element matching',
        description: 'Conditions can be satisfied by different elements',
        code: `db.users.find({ scores: { $gt: 90, $lt: 70 } })`,
        result: `// Matches if ANY score > 90 and ANY score < 70
// Alice: [88, 92, 76] -- 92 > 90 and 76... wait, 76 < 70? No.
// Dave: [72, 68, 85] -- no score > 90
// Grace: [55, 62, 70] -- 55 < 70, but no score > 90
// Actually checks: some element > 90 AND some element < 70`
      },
      {
        title: 'With $elemMatch -- same-element matching',
        code: `db.users.find({
  scores: { $elemMatch: { $gte: 80, $lte: 90 } }
})`,
        result: `// A SINGLE score must be >= 80 AND <= 90
// Alice: 88 qualifies (80 <= 88 <= 90)
// Bob: 90 qualifies (80 <= 90 <= 90)
// Carol: 88 qualifies
// Eve: 88, 90 both qualify
// Frank: 80, 82 both qualify`
      },
      {
        title: '$elemMatch on order items',
        code: `db.orders.find({
  items: {
    $elemMatch: {
      price: { $gt: 100 },
      qty: { $gte: 1 }
    }
  }
})`,
        result: `// Orders with at least one item where price > 100 AND qty >= 1
// ord001 (Keyboard: $149.99, qty: 1)
// ord003 (Standing Desk: $599.99, qty: 1)
// ord004 (Headphones: $349.99, qty: 1)`
      },
      {
        title: 'Why $elemMatch matters for correctness',
        code: `// WITHOUT $elemMatch:
db.orders.find({
  "items.price": { $gt: 500 },
  "items.qty": { $gte: 2 }
})
// Matches if ANY item > $500 AND ANY item qty >= 2
// ord003: Desk ($599.99) AND Hub (qty: 2) -- MATCH (different items!)

// WITH $elemMatch:
db.orders.find({
  items: { $elemMatch: { price: { $gt: 500 }, qty: { $gte: 2 } } }
})
// A SINGLE item must have price > $500 AND qty >= 2
// No order matches -- Desk has qty: 1`,
        result: `// Cross-element matching can give FALSE positives
// $elemMatch ensures correctness`
      }
    ],
    gotchas: [
      'Without $elemMatch, multiple conditions on an array can be satisfied by DIFFERENT elements. This is the #1 array query bug.',
      '$elemMatch is only needed for MULTIPLE conditions. A single condition works the same with or without it.',
      '$elemMatch with a single field like { $elemMatch: { name: "X" } } is equivalent to { "items.name": "X" }.',
      '$elemMatch returns the DOCUMENT if any element matches. It does NOT filter the array (use $elemMatch projection or $filter for that).',
      'Dot notation without $elemMatch: { "items.0.price": 29.99 } checks only the FIRST element. $elemMatch checks ALL elements.',
      '$elemMatch can use a multikey index, but only the first condition contributes to the index bound.',
    ],
    challenges: [
      { prompt: 'Find users with a score between 80 and 90', hint: 'db.users.find({ scores: { $elemMatch: { $gte: 80, $lte: 90 } } })' },
      { prompt: 'Find orders with an item priced over $100', hint: 'db.orders.find({ items: { $elemMatch: { price: { $gt: 100 } } } })' },
    ],
    starterCode: `// $elemMatch -- same-element matching\ndb.users.find({ scores: { $elemMatch: { $gte: 80, $lte: 90 } } })`,
  },

  'query-language.array-query-ops.size': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$size -- Exact Array Length</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$size</code> matches documents where an array field has <strong>exactly</strong> the specified number of elements. It does NOT support range queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Exact Match Only</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ tags: { $size: 2 } }</code> matches documents where tags has exactly 2 elements. You <strong>cannot</strong> use <code>$size</code> with operators like <code>$gt</code>: <code>{ tags: { $size: { $gt: 2 } } }</code> does NOT work.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range Workarounds</h3>
      <p class="text-sm text-ink-secondary mb-3">To query by array length with ranges, you have two options:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Dot notation</strong>: <code>{ "tags.2": { $exists: true } }</code> checks if index 2 exists (array has 3+ elements)</li>
        <li><strong>Maintained count field</strong>: store a <code>tagCount</code> field alongside the array, update it on every push/pull. Query that field with $gt/$lt.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary"><code>$size</code> cannot use standard indexes efficiently. It requires checking the length of every array. The maintained count field approach is indexable.</p>
    `,
    syntax: `// Exact array length
db.collection.find({ arrayField: { $size: N } })

// This does NOT work:
// db.collection.find({ tags: { $size: { $gt: 2 } } })  // ERROR

// Workaround: check if index N exists (array has N+1 elements)
db.collection.find({ "arrayField.2": { $exists: true } })
// Matches arrays with 3 or more elements (index 2 = 3rd element)`,
    examples: [
      {
        title: 'Users with exactly 2 tags',
        code: `db.users.find({ tags: { $size: 2 } })`,
        result: `// Alice (["developer", "lead"]),
// Carol (["manager", "reviewer"]),
// Eve (["developer", "reviewer"]),
// Hank (["director", "reviewer"])`
      },
      {
        title: 'Users with exactly 1 tag',
        code: `db.users.find({ tags: { $size: 1 } })`,
        result: `// Bob (["developer"]),
// Dave (["intern"]),
// Frank (["developer"])`
      },
      {
        title: 'Users with empty tags array',
        code: `db.users.find({ tags: { $size: 0 } })`,
        result: `// Grace Patel -- tags: []`
      },
      {
        title: 'Workaround: arrays with 2+ elements',
        description: 'Use dot notation with $exists since $size has no range support',
        code: `// "tags.1" is the 2nd element (0-indexed)
// If it exists, the array has at least 2 elements
db.users.find({ "tags.1": { $exists: true } })`,
        result: `// Alice (2 tags), Carol (2), Eve (2), Hank (2)
// Excludes Bob (1), Dave (1), Frank (1), Grace (0)`
      },
      {
        title: 'Orders with 2+ items',
        code: `db.orders.find({ "items.1": { $exists: true } })`,
        result: `// ord001 (2 items: Mouse + Keyboard)
// ord003 (2 items: Desk + Hub)
// ord005 (2 items: Yoga Mat + Water Bottle)`
      }
    ],
    gotchas: [
      '$size does NOT support operators. { $size: { $gt: 2 } } throws an error or matches nothing. It is exact-match only.',
      '$size does not use indexes. For frequent length queries, maintain a separate count field.',
      '$size: 0 matches empty arrays ([]). It does NOT match missing fields or null.',
      'The dot notation workaround ("arr.N": { $exists: true }) is "has at least N+1 elements", not "has exactly N+1".',
      'For aggregation, use $size expression instead: { $expr: { $gt: [{ $size: "$tags" }, 2] } }. But $size in $expr is different from $size query operator.',
      '$size only works on arrays. Using it on non-array fields returns no results.',
    ],
    challenges: [
      { prompt: 'Find users with exactly 2 tags', hint: 'db.users.find({ tags: { $size: 2 } })' },
      { prompt: 'Find users with empty tags array', hint: 'db.users.find({ tags: { $size: 0 } })' },
      { prompt: 'Find orders with 2 or more items', hint: 'db.orders.find({ "items.1": { $exists: true } })' },
    ],
    starterCode: `// $size operator\ndb.users.find({ tags: { $size: 2 } })`,
  },

  // --- Default fallback for lessons without custom content ---
  'default': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Lesson Content</h2>
      <p class="text-sm text-ink-secondary mb-4">This lesson's detailed content is being built. Use the practice tab to explore with the interactive shell.</p>
      <p class="text-sm text-ink-secondary">Check the sidebar for lessons with full content, or explore the sample datasets.</p>
    `,
    syntax: null,
    examples: [],
    gotchas: [],
    challenges: [
      { prompt: 'Explore the users collection', hint: 'db.users.find({})' },
      { prompt: 'Explore the products collection', hint: 'db.products.find({})' },
      { prompt: 'Try counting documents', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Explore the data\ndb.users.find({})`,
  },
}

export default { ...lessonContent, ...batch2a, ...batch2b, ...batch3a, ...batch3b, ...batch4 }
