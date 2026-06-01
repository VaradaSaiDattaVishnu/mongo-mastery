// Lesson content for CRUD (remaining), Comparison (remaining), Logical, and Element operators
// Keys: "courseId.moduleId.lessonId"
// SKIPPED (already written): document-model, insert-one-many, find-basics, find-one-vs-find, update-one-many, eq, ne

const lessonContent = {

  // ============================================================
  // ALREADY WRITTEN -- empty stubs
  // ============================================================
  'query-language.crud.document-model': {},
  'query-language.crud.insert-one-many': {},
  'query-language.crud.find-basics': {},
  'query-language.crud.find-one-vs-find': {},
  'query-language.crud.update-one-many': {},
  'query-language.comparison-ops.eq': {},
  'query-language.comparison-ops.ne': {},

  // ============================================================
  // CRUD REMAINING
  // ============================================================

  'query-language.crud.replace-one': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">replaceOne -- Full Document Replacement</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>replaceOne()</code> replaces an <strong>entire document</strong> with a new one. Unlike <code>updateOne()</code>, which uses operators like <code>$set</code> to modify specific fields, <code>replaceOne()</code> swaps out the whole document body while preserving the <code>_id</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">replaceOne vs updateOne</h3>
      <p class="text-sm text-ink-secondary mb-3">This is the most important distinction in MongoDB writes. <code>updateOne()</code> requires update operators (<code>$set</code>, <code>$inc</code>, etc.) and will <strong>error</strong> if you pass a plain document. <code>replaceOne()</code> requires a plain document and will <strong>error</strong> if you pass update operators. They are mutually exclusive in purpose: partial modification vs full replacement.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Rule</h3>
      <p class="text-sm text-ink-secondary mb-3">The replacement document <strong>cannot specify a different <code>_id</code></strong> from the original. If you include <code>_id</code> in the replacement, it must match the existing document's <code>_id</code>. If you omit <code>_id</code>, MongoDB preserves the original. Attempting to change <code>_id</code> throws an immutable field error.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use replaceOne</h3>
      <p class="text-sm text-ink-secondary mb-3">Use <code>replaceOne()</code> when you have a complete document object from your application layer and want to write it back wholesale. This is common in the "read-modify-write" pattern: fetch a document, transform it in your application code, then replace it. It is also useful for schema migrations where the document shape changes entirely.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Upsert with replaceOne</h3>
      <p class="text-sm text-ink-secondary">Like <code>updateOne()</code>, you can pass <code>{ upsert: true }</code>. If no document matches the filter, the replacement document is inserted as a new document (with the filter's <code>_id</code> if the filter was on <code>_id</code>, or a new <code>ObjectId</code>).</p>
    `,
    syntax: `// replaceOne syntax
db.collection.replaceOne(
  { filter },                    // which doc to replace
  { replacementDocument },       // the NEW document (no $ operators!)
  { upsert: false }              // optional
)

// Example -- replace entire user
db.users.replaceOne(
  { _id: "507f1f77bcf86cd799439011" },
  {
    name: "Alice Chen",
    email: "alice-new@example.com",
    age: 29,
    role: "superadmin",
    tags: ["developer", "lead", "architect"],
    address: { city: "San Francisco", state: "CA", zip: "94102" },
    scores: [88, 92, 76, 95],
    joinedAt: ISODate("2023-01-15"),
    active: true,
    loginCount: 350
  }
)

// INVALID -- $ operators in replaceOne
db.users.replaceOne(
  { name: "Alice Chen" },
  { $set: { age: 29 } }        // ERROR!
)`,
    examples: [
      {
        title: 'Basic replaceOne',
        description: 'Replace a user document entirely',
        code: `db.users.replaceOne(
  { name: "Grace Patel" },
  {
    name: "Grace Patel",
    email: "grace-updated@example.com",
    age: 27,
    role: "developer",
    tags: ["developer"],
    address: { city: "Denver", state: "CO", zip: "80201" },
    scores: [80, 85, 78],
    joinedAt: ISODate("2024-02-28"),
    active: true,
    loginCount: 50
  }
)`,
        result: `{
  acknowledged: true,
  matchedCount: 1,
  modifiedCount: 1,
  upsertedId: null
}`
      },
      {
        title: 'replaceOne with upsert',
        description: 'Insert a new document if no match is found',
        code: `db.users.replaceOne(
  { email: "newuser@example.com" },
  {
    name: "New User",
    email: "newuser@example.com",
    age: 22,
    role: "user",
    tags: [],
    active: true,
    loginCount: 0
  },
  { upsert: true }
)`,
        result: `{
  acknowledged: true,
  matchedCount: 0,
  modifiedCount: 0,
  upsertedId: ObjectId("65e2f3a1b2c3d4e5f6a7b8d1")
}`
      },
      {
        title: 'ERROR: Trying to change _id',
        description: 'The _id field is immutable -- you cannot change it',
        code: `db.users.replaceOne(
  { _id: "507f1f77bcf86cd799439011" },
  {
    _id: "DIFFERENT-ID",    // ERROR!
    name: "Alice Chen"
  }
)`,
        result: `// MongoServerError: the (immutable) field '_id' was found
// to have been altered to _id: "DIFFERENT-ID"`
      },
      {
        title: 'ERROR: Using $ operators in replaceOne',
        description: 'replaceOne does NOT accept update operators',
        code: `db.users.replaceOne(
  { name: "Alice Chen" },
  { $set: { age: 29 } }
)`,
        result: `// MongoInvalidArgumentError: the update operation
// document must not contain atomic operators`
      }
    ],
    gotchas: [
      'replaceOne with $ operators throws an error. updateOne without $ operators throws an error. They are exact opposites.',
      'Fields NOT in the replacement document are DELETED. If the original has 10 fields and your replacement has 3, you end up with 3 fields (plus _id).',
      'The _id field is immutable. Including a different _id in the replacement throws an error. Omitting _id is safest.',
      'replaceOne only replaces the FIRST matching document, even if multiple match. There is no replaceMany.',
      'In a replica set, replaceOne generates a larger oplog entry than updateOne with $set, because the entire document is written. This matters at scale.',
      'With upsert: true, the inserted document gets a new ObjectId for _id unless the filter specified an exact _id match.'
    ],
    challenges: [
      { prompt: 'Find the user Grace Patel to see her current document', hint: 'db.users.find({ name: "Grace Patel" })' },
      { prompt: 'Find all users who have the role "user"', hint: 'db.users.find({ role: "user" })' },
      { prompt: 'Find products with stock of 0 (candidates for full replacement after restock)', hint: 'db.products.find({ stock: 0 })' },
      { prompt: 'Count users with loginCount less than 20', hint: 'db.users.countDocuments({ loginCount: { $lt: 20 } })' }
    ],
    starterCode: `// replaceOne -- full document replacement\n// Explore the current data:\ndb.users.find({ name: "Grace Patel" })`,
  },

  'query-language.crud.bulk-write': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">bulkWrite -- Mixed Operations in One Call</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>bulkWrite()</code> lets you send an array of mixed write operations -- <code>insertOne</code>, <code>updateOne</code>, <code>updateMany</code>, <code>deleteOne</code>, <code>deleteMany</code>, and <code>replaceOne</code> -- in a single request. The driver batches them into fewer network round-trips, which is critical at scale.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ordered vs Unordered</h3>
      <p class="text-sm text-ink-secondary mb-3">By default, <code>bulkWrite</code> is <strong>ordered: true</strong>. Operations execute sequentially; if one fails, all subsequent operations are skipped. With <code>ordered: false</code>, all operations execute in parallel (MongoDB may reorder them), and failures do not stop the remaining operations. Unordered is <strong>significantly faster</strong> because the server can process operations in any order and batch them optimally.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance at 1M Operations</h3>
      <p class="text-sm text-ink-secondary mb-3">For 1M operations, <code>bulkWrite</code> is orders of magnitude faster than individual calls. Individual <code>insertOne</code> calls at 1M documents might take 15-30 minutes; <code>bulkWrite</code> with <code>ordered: false</code> can complete in under 1 minute. The driver automatically splits into batches of 100,000 operations. Each batch is a single wire protocol message.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Error Handling</h3>
      <p class="text-sm text-ink-secondary mb-3">On error, <code>bulkWrite</code> throws a <code>BulkWriteError</code> that contains a <code>writeErrors</code> array with the index, code, and message for each failed operation. Crucially, with <code>ordered: false</code>, the error object also includes the <strong>results of successful operations</strong>. You must inspect the error to know what succeeded.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Return Value</h3>
      <p class="text-sm text-ink-secondary">The result object includes <code>insertedCount</code>, <code>matchedCount</code>, <code>modifiedCount</code>, <code>deletedCount</code>, <code>upsertedCount</code>, and <code>upsertedIds</code>. These let you audit exactly what happened across all operations.</p>
    `,
    syntax: `db.collection.bulkWrite([
  { insertOne: { document: { name: "New Item", price: 9.99 } } },
  { updateOne: {
      filter: { name: "Old Item" },
      update: { $set: { price: 19.99 } },
      upsert: false
  }},
  { updateMany: {
      filter: { stock: 0 },
      update: { $set: { discontinued: true } }
  }},
  { replaceOne: {
      filter: { _id: "p003" },
      replacement: { name: "USB-C Hub v2", price: 59.99, stock: 100 }
  }},
  { deleteOne: { filter: { status: "cancelled" } } },
  { deleteMany: { filter: { expired: true } } }
], { ordered: false })   // unordered for max performance`,
    examples: [
      {
        title: 'Mixed operations in one bulkWrite',
        description: 'Insert, update, and delete in a single call',
        code: `db.products.bulkWrite([
  { insertOne: {
      document: { name: "Webcam HD", category: "electronics",
                  price: 79.99, stock: 60 }
  }},
  { updateOne: {
      filter: { _id: "p001" },
      update: { $inc: { stock: -5 } }
  }},
  { updateMany: {
      filter: { category: "sports" },
      update: { $set: { onSale: true } }
  }},
  { deleteOne: {
      filter: { stock: 0 }
  }}
])`,
        result: `{
  acknowledged: true,
  insertedCount: 1,
  matchedCount: 4,    // 1 from updateOne + 3 from updateMany
  modifiedCount: 4,
  deletedCount: 1,
  upsertedCount: 0,
  upsertedIds: {},
  insertedIds: { 0: ObjectId("...") }
}`
      },
      {
        title: 'Unordered bulkWrite with errors',
        description: 'With ordered: false, successful operations still complete',
        code: `db.products.bulkWrite([
  { insertOne: { document: { _id: "p001", name: "Dup" } } },  // dup key!
  { updateOne: {
      filter: { _id: "p002" },
      update: { $set: { price: 139.99 } }
  }},
  { insertOne: { document: { _id: "p001", name: "Dup2" } } }, // dup key!
  { deleteOne: { filter: { _id: "p003" } } }
], { ordered: false })`,
        result: `// BulkWriteError thrown, BUT:
// - Operations at index 1 (update) and 3 (delete) SUCCEEDED
// - Operations at index 0 and 2 FAILED (duplicate key)
// error.writeErrors = [
//   { index: 0, code: 11000, errmsg: "duplicate key..." },
//   { index: 2, code: 11000, errmsg: "duplicate key..." }
// ]`
      },
      {
        title: 'Ordered bulkWrite stops on first error',
        description: 'Default ordered: true means early failure halts everything',
        code: `db.products.bulkWrite([
  { insertOne: { document: { _id: "p001", name: "Dup" } } },  // FAILS
  { updateOne: {                                                 // NEVER RUNS
      filter: { _id: "p002" },
      update: { $set: { price: 139.99 } }
  }},
  { deleteOne: { filter: { _id: "p003" } } }                   // NEVER RUNS
])  // ordered: true is default`,
        result: `// BulkWriteError: duplicate key error on first operation
// Operations at index 1 and 2 were NEVER attempted`
      },
      {
        title: 'Performance: individual vs bulkWrite',
        description: 'At 100K documents, the difference is dramatic',
        code: `// SLOW: 100,000 individual inserts
for (let i = 0; i < 100000; i++) {
  db.logs.insertOne({ msg: "event " + i, ts: new Date() })
}
// Time: ~45 seconds (100K round-trips)

// FAST: bulkWrite with ordered: false
const ops = Array.from({ length: 100000 }, (_, i) => ({
  insertOne: { document: { msg: "event " + i, ts: new Date() } }
}))
db.logs.bulkWrite(ops, { ordered: false })
// Time: ~2 seconds (1 round-trip, auto-batched)`,
        result: `// bulkWrite is ~20x faster at 100K ops
// At 1M ops, the gap widens further`
      }
    ],
    gotchas: [
      'The driver auto-splits into batches of 100,000 operations. A bulkWrite with 250K ops becomes 3 batches behind the scenes.',
      'With ordered: true, if operation 5 of 1000 fails, operations 6-999 are skipped. Successful operations 1-4 are NOT rolled back.',
      'With ordered: false, MongoDB may execute operations in ANY order. Do not rely on operation order for correctness.',
      'Each operation in bulkWrite can have its own filter. You can update one doc, delete another, and insert a third in the same call.',
      'bulkWrite does NOT support findAndModify semantics. You cannot get back the modified documents.',
      'The BulkWriteError object with ordered: false contains BOTH the errors AND the successful operation counts. Always inspect both.'
    ],
    challenges: [
      { prompt: 'Find all products to see the current state of the collection', hint: 'db.products.find({})' },
      { prompt: 'Find products with stock equal to 0', hint: 'db.products.find({ stock: 0 })' },
      { prompt: 'Count all orders in the system', hint: 'db.orders.countDocuments({})' },
      { prompt: 'Find all cancelled orders (candidates for bulk deletion)', hint: 'db.orders.find({ status: "cancelled" })' }
    ],
    starterCode: `// bulkWrite -- mixed operations in one call\n// Explore the data first:\ndb.products.find({})`,
  },

  'query-language.crud.count-documents': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">countDocuments vs estimatedDocumentCount</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB offers two fundamentally different counting strategies. Choosing the wrong one can mean the difference between a 1ms response and a 30-second table scan on a large collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">countDocuments() -- Accurate Count</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>countDocuments(filter)</code> performs an <strong>actual aggregation</strong> under the hood. It is equivalent to <code>aggregate([{ $match: filter }, { $group: { _id: null, n: { $sum: 1 } } }])</code>. This means it scans documents (or uses an index) to count precisely. With a filter, it counts only matching documents. Without a filter (<code>{}</code>), it counts ALL documents by scanning the collection or using an index. On 100M documents with no useful index, this can take 30+ seconds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">estimatedDocumentCount() -- Instant Metadata</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>estimatedDocumentCount()</code> reads the collection's metadata count, which is maintained by the storage engine. It takes <strong>no filter</strong> and returns in under 1ms regardless of collection size. However, the count can be <strong>slightly inaccurate</strong> after unclean shutdowns or on sharded clusters during chunk migrations. For most applications, the approximation is close enough.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Deprecated count()</h3>
      <p class="text-sm text-ink-secondary mb-3">The legacy <code>count()</code> method is deprecated since MongoDB 4.0. It had unreliable behavior on sharded clusters. Always use <code>countDocuments()</code> or <code>estimatedDocumentCount()</code> instead.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$count in Aggregation</h3>
      <p class="text-sm text-ink-secondary">In an aggregation pipeline, the <code>$count</code> stage counts documents flowing through the pipeline at that point. It is equivalent to <code>{ $group: { _id: null, count: { $sum: 1 } } }</code> followed by a <code>$project</code>. Place it after <code>$match</code> stages to count filtered results efficiently.</p>
    `,
    syntax: `// countDocuments -- accurate, takes a filter
db.collection.countDocuments({})                   // count ALL
db.collection.countDocuments({ status: "active" }) // count matching

// estimatedDocumentCount -- instant, no filter
db.collection.estimatedDocumentCount()

// $count in aggregation pipeline
db.collection.aggregate([
  { $match: { status: "active" } },
  { $count: "activeCount" }
])
// Result: [{ activeCount: 42 }]`,
    examples: [
      {
        title: 'countDocuments with filter',
        description: 'Count active users accurately',
        code: `db.users.countDocuments({ active: true })`,
        result: `6
// Scans the collection (or index) to count matching docs
// Accurate but slower on large collections`
      },
      {
        title: 'estimatedDocumentCount for dashboard',
        description: 'Get approximate total count instantly',
        code: `db.users.estimatedDocumentCount()`,
        result: `8
// Returns in <1ms even on 100M collections
// Reads from collection metadata, not actual docs`
      },
      {
        title: '$count stage in aggregation',
        description: 'Count documents flowing through a pipeline',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $count: "deliveredOrders" }
])`,
        result: `[{ deliveredOrders: 3 }]`
      },
      {
        title: 'Performance comparison at scale',
        description: 'On a 100M document collection',
        code: `// FAST: ~1ms regardless of collection size
db.bigCollection.estimatedDocumentCount()

// SLOW without index: ~30s on 100M docs
db.bigCollection.countDocuments({})

// FAST with index: ~2s on 100M docs
// countDocuments({}) uses the _id index
db.bigCollection.countDocuments({ status: "active" })
// Needs { status: 1 } index to be fast`,
        result: `// Rule of thumb:
// Need total count for UI? -> estimatedDocumentCount
// Need exact filtered count? -> countDocuments + index
// In a pipeline? -> $count stage`
      }
    ],
    gotchas: [
      'countDocuments({}) with no filter is NOT instant. It runs an aggregation that scans the full collection. Use estimatedDocumentCount() for total counts.',
      'estimatedDocumentCount() takes NO arguments. You cannot pass a filter. It always returns the total collection count.',
      'After an unclean shutdown, estimatedDocumentCount() may be inaccurate until a repair or the count self-corrects.',
      'On sharded clusters, estimatedDocumentCount() can be off during chunk migrations. The error is typically small (<1%) but exists.',
      'The deprecated count() with a filter on a sharded cluster could return incorrect results. This is why countDocuments() was introduced.',
      'countDocuments() can use an index for the filter. If { status: "active" } has an index, the count is fast. Without an index, it does a COLLSCAN.'
    ],
    challenges: [
      { prompt: 'Count all users in the collection', hint: 'db.users.countDocuments({})' },
      { prompt: 'Count only active users', hint: 'db.users.countDocuments({ active: true })' },
      { prompt: 'Count orders with status "delivered"', hint: 'db.orders.countDocuments({ status: "delivered" })' },
      { prompt: 'Count products in the "electronics" category', hint: 'db.products.countDocuments({ category: "electronics" })' }
    ],
    starterCode: `// countDocuments vs estimatedDocumentCount\n// Count all users:\ndb.users.countDocuments({})`,
  },

  'query-language.crud.distinct': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">distinct() -- Unique Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>distinct()</code> returns an <strong>array of unique values</strong> for a specified field across a collection. It is the equivalent of SQL's <code>SELECT DISTINCT column FROM table</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax and Filtering</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>db.collection.distinct(field, query)</code> takes a field name and an optional filter. The filter narrows which documents are considered before extracting distinct values. For example, <code>db.users.distinct("role", { active: true })</code> returns unique roles only among active users.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The 16MB Result Limit</h3>
      <p class="text-sm text-ink-secondary mb-3">The result of <code>distinct()</code> is a single BSON document (an array). BSON documents are limited to 16MB. If the distinct values exceed 16MB total, the command fails. For high-cardinality fields (like email addresses on a 50M user collection), you must use the aggregation <code>$group</code> stage instead, which streams results and is not subject to this limit.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>distinct()</code> can use an index on the specified field. When indexed, MongoDB can perform a <strong>DISTINCT_SCAN</strong> which is very fast -- it jumps between unique values in the B-tree without scanning every document. Without an index, it performs a COLLSCAN.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Array Fields</h3>
      <p class="text-sm text-ink-secondary">When <code>distinct()</code> targets an array field, it unwinds the array and returns unique values across ALL arrays in all matching documents. For example, <code>db.users.distinct("tags")</code> returns every unique tag string across all users.</p>
    `,
    syntax: `// distinct syntax
db.collection.distinct(field)               // all unique values
db.collection.distinct(field, query)        // unique values from filtered docs

// Examples
db.users.distinct("role")                   // all unique roles
db.users.distinct("role", { active: true }) // roles of active users
db.users.distinct("tags")                   // unique tags (unwound from arrays)
db.users.distinct("address.state")          // dot notation for nested fields`,
    examples: [
      {
        title: 'Get unique roles',
        description: 'All distinct role values across the users collection',
        code: `db.users.distinct("role")`,
        result: `["admin", "moderator", "user"]
// Sorted alphabetically (distinct results are sorted)`
      },
      {
        title: 'Distinct with filter',
        description: 'Unique roles among active users only',
        code: `db.users.distinct("role", { active: true })`,
        result: `["admin", "moderator", "user"]
// Only considers users where active === true`
      },
      {
        title: 'Distinct on array field',
        description: 'distinct() unwinds arrays automatically',
        code: `db.users.distinct("tags")`,
        result: `["developer", "director", "intern", "lead",
 "manager", "reviewer"]
// Every unique tag string across ALL users' tags arrays`
      },
      {
        title: 'Distinct on nested field',
        description: 'Use dot notation for embedded documents',
        code: `db.users.distinct("address.state")`,
        result: `["CA", "CO", "IL", "MA", "NY", "TX", "WA"]
// Every unique state across all user addresses`
      }
    ],
    gotchas: [
      'distinct() returns a plain array, NOT a cursor. The entire result must fit in 16MB. For high-cardinality fields, use $group in aggregation instead.',
      'On array fields, distinct() unwinds the array first. db.users.distinct("tags") returns individual tag values, not arrays.',
      'distinct() results are sorted. This is an implicit behavior -- you do not need to sort manually.',
      'If the field does not exist on some documents, distinct() does NOT include undefined or missing. It only returns values that actually exist.',
      'null IS included as a distinct value if any document has the field set to null.',
      'The memory limit for distinct() is 100MB for the working set during processing. For very large collections, the aggregation $group alternative handles memory better with allowDiskUse.'
    ],
    challenges: [
      { prompt: 'Get all distinct user roles', hint: 'db.users.distinct("role")' },
      { prompt: 'Get all distinct product categories', hint: 'db.products.distinct("category")' },
      { prompt: 'Get unique order statuses', hint: 'db.orders.distinct("status")' },
      { prompt: 'Get unique log levels', hint: 'db.logs.distinct("level")' }
    ],
    starterCode: `// distinct() -- unique values\n// Try: all distinct roles\ndb.users.distinct("role")`,
  },

  // ============================================================
  // COMPARISON OPERATORS -- REMAINING
  // ============================================================

  'query-language.comparison-ops.gt-gte': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$gt / $gte -- Greater Than</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$gt</code> selects documents where the field is <strong>strictly greater than</strong> the specified value. <code>$gte</code> selects documents where the field is <strong>greater than or equal to</strong> the value. These are the workhorses of range queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Numeric Comparison</h3>
      <p class="text-sm text-ink-secondary mb-3">Numeric comparison is straightforward: <code>{ age: { $gt: 30 } }</code> matches 31, 42, 55 but not 30. <code>$gte</code> would also match 30. MongoDB correctly compares across numeric types -- an Int32(30) equals a Double(30.0) equals a Long(30).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date Comparison</h3>
      <p class="text-sm text-ink-secondary mb-3">Dates are compared as timestamps. <code>{ joinedAt: { $gt: ISODate("2023-06-01") } }</code> finds all users who joined after June 1, 2023. Dates are stored as milliseconds since epoch internally, so comparison is exact down to the millisecond.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">String Comparison -- DANGER</h3>
      <p class="text-sm text-ink-secondary mb-3">String comparison is <strong>lexicographic</strong> (dictionary order by byte value). <code>{ name: { $gt: "C" } }</code> matches "Carol", "Dave", "Eve" but also "carol" (lowercase 'c' has a higher byte value than uppercase 'Z'). This is NOT case-insensitive alphabetical order. Collation settings can change this behavior.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Cross-Type BSON Comparison Order</h3>
      <p class="text-sm text-ink-secondary">When comparing values of different BSON types, MongoDB uses a fixed comparison order: MinKey < Null < Numbers < Symbol < String < Object < Array < BinData < ObjectId < Boolean < Date < Timestamp < RegExp < MaxKey. A number is always "less than" a string, regardless of values.</p>
    `,
    syntax: `// $gt -- strictly greater than
db.collection.find({ field: { $gt: value } })

// $gte -- greater than or equal
db.collection.find({ field: { $gte: value } })

// Combining $gt and $lt for range queries
db.collection.find({
  age: { $gt: 25, $lt: 40 }   // 25 < age < 40
})

// Date range
db.collection.find({
  createdAt: { $gte: ISODate("2024-01-01") }
})`,
    examples: [
      {
        title: 'Numeric: users older than 30',
        description: '$gt with numeric field',
        code: `db.users.find({ age: { $gt: 30 } })`,
        result: `// Returns:
// Bob Kumar (age: 35)
// Carol Wright (age: 42)
// Hank Wilson (age: 55)
// Does NOT return anyone with age: 30`
      },
      {
        title: 'Range query: age between 25 and 40',
        description: 'Combining $gt and $lt in one condition',
        code: `db.users.find({ age: { $gt: 25, $lt: 40 } })`,
        result: `// Returns:
// Alice Chen (age: 28)
// Frank Li (age: 29)
// Bob Kumar (age: 35)
// Eve Johnson (age: 31)
// Excludes age 25 and age 40 (strictly between)`
      },
      {
        title: 'Date comparison: recent users',
        description: 'Users who joined in 2024 or later',
        code: `db.users.find({
  joinedAt: { $gte: new Date("2024-01-01") }
})`,
        result: `// Returns:
// Dave Park (joinedAt: 2024-01-10)
// Grace Patel (joinedAt: 2024-02-28)`
      },
      {
        title: 'String comparison: lexicographic order',
        description: 'WARNING: string comparison uses byte order, not alphabetical',
        code: `// Products with name > "U" (lexicographic)
db.products.find({ name: { $gt: "U" } })`,
        result: `// Returns:
// "USB-C Hub" (U > U... yes, starts with U)
// "Water Bottle" (W > U)
// "Wireless Mouse" (W > U)
// "Yoga Mat" (Y > U)
// Note: lowercase letters have HIGHER byte values
// "a" > "Z" in byte comparison!`
      }
    ],
    gotchas: [
      'String comparison is lexicographic (byte order), NOT alphabetical. "apple" > "Zebra" because lowercase a (97) > uppercase Z (90) in ASCII.',
      'Cross-type comparison: { age: { $gt: "25" } } compares a number field against a string. Numbers < Strings in BSON order, so this matches NOTHING for numeric age values.',
      '$gt: null does NOT return documents with missing fields. Missing fields are typed as "missing" which is different from null in comparison.',
      'Combining $gt and $lt on the same field creates a range. MongoDB optimizes this into a single index scan (bounded range) if an index exists.',
      'Date comparison is millisecond-precise. $gte: ISODate("2024-01-01") includes midnight Jan 1, 2024 but $gt: ISODate("2024-01-01") does not.',
      'On an array field, $gt matches if ANY element in the array satisfies the condition. { scores: { $gt: 90 } } matches if at least one score > 90.'
    ],
    challenges: [
      { prompt: 'Find users older than 30', hint: 'db.users.find({ age: { $gt: 30 } })' },
      { prompt: 'Find products priced at $50 or more', hint: 'db.products.find({ price: { $gte: 50 } })' },
      { prompt: 'Find users who joined after June 2023', hint: 'db.users.find({ joinedAt: { $gt: new Date("2023-06-01") } })' },
      { prompt: 'Find users with loginCount greater than or equal to 200', hint: 'db.users.find({ loginCount: { $gte: 200 } })' }
    ],
    starterCode: `// $gt and $gte operators\n// Find users older than 30:\ndb.users.find({ age: { $gt: 30 } })`,
  },

  'query-language.comparison-ops.lt-lte': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$lt / $lte -- Less Than</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$lt</code> selects documents where the field is <strong>strictly less than</strong> the specified value. <code>$lte</code> selects documents where the field is <strong>less than or equal to</strong> the value. Combined with <code>$gt</code>/<code>$gte</code>, they form the foundation of all range queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range Queries (Between)</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB has no <code>$between</code> operator. Instead, combine <code>$gte</code> and <code>$lte</code> on the same field: <code>{ price: { $gte: 25, $lte: 100 } }</code>. This is inclusive on both ends. For exclusive boundaries, use <code>$gt</code> and <code>$lt</code>. You can mix: <code>{ $gte: 25, $lt: 100 }</code> for "25 to 99.99...".</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date Ranges</h3>
      <p class="text-sm text-ink-secondary mb-3">Date ranges are the most common use of <code>$lt</code>/<code>$lte</code>. To query "all orders in January 2024": <code>{ createdAt: { $gte: ISODate("2024-01-01"), $lt: ISODate("2024-02-01") } }</code>. Note the pattern: inclusive start, exclusive end. This avoids the midnight boundary problem where <code>$lte: ISODate("2024-01-31")</code> misses anything after midnight on Jan 31.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Inclusive vs Exclusive Boundaries</h3>
      <p class="text-sm text-ink-secondary mb-3">Choosing between <code>$lt</code> vs <code>$lte</code> matters most for dates and integers. For prices (continuous), the difference between <code>$lt: 100</code> and <code>$lte: 99.99</code> is negligible. For dates, always use the inclusive-start-exclusive-end pattern: <code>$gte</code> for the start, <code>$lt</code> for the end.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary">Range queries with <code>$lt</code>/<code>$lte</code> use indexes efficiently via bounded index scans. The query planner sets a lower bound (from <code>$gt</code>/<code>$gte</code>) and upper bound (from <code>$lt</code>/<code>$lte</code>) on the B-tree, scanning only the range in between.</p>
    `,
    syntax: `// $lt -- strictly less than
db.collection.find({ field: { $lt: value } })

// $lte -- less than or equal
db.collection.find({ field: { $lte: value } })

// Range: between 25 and 100 (inclusive)
db.products.find({ price: { $gte: 25, $lte: 100 } })

// Date range: all of January 2024
db.orders.find({
  createdAt: {
    $gte: ISODate("2024-01-01"),
    $lt: ISODate("2024-02-01")     // exclusive end!
  }
})`,
    examples: [
      {
        title: 'Users younger than 30',
        description: '$lt with numeric field',
        code: `db.users.find({ age: { $lt: 30 } })`,
        result: `// Returns:
// Alice Chen (age: 28)
// Dave Park (age: 24)
// Frank Li (age: 29)
// Does NOT return age: 30`
      },
      {
        title: 'Price range: $25 to $150 inclusive',
        description: 'Combining $gte and $lte for between',
        code: `db.products.find({
  price: { $gte: 25, $lte: 150 }
})`,
        result: `// Returns:
// Wireless Mouse ($29.99)
// Mechanical Keyboard ($149.99)
// USB-C Hub ($49.99)
// Running Shoes ($119.99)
// Yoga Mat ($35.99)
// Water Bottle ($24.99) -- $24.99 < $25? No! $gte 25
// Actually Water Bottle excluded: 24.99 < 25`
      },
      {
        title: 'Date range: orders in January 2024',
        description: 'Inclusive start, exclusive end pattern',
        code: `db.orders.find({
  createdAt: {
    $gte: new Date("2024-01-01"),
    $lt: new Date("2024-02-01")
  }
})`,
        result: `// Returns:
// ord001 (createdAt: 2024-01-15)
// ord002 (createdAt: 2024-01-18)
// Does NOT return February orders`
      },
      {
        title: 'Low-stock products',
        description: 'Find products running low on inventory',
        code: `db.products.find({
  stock: { $lte: 30 }
})`,
        result: `// Returns:
// USB-C Hub (stock: 0)
// Standing Desk (stock: 15)
// Noise-Cancelling Headphones (stock: 28)
// Includes stock: 0 because 0 <= 30`
      }
    ],
    gotchas: [
      'There is no $between operator. Use { field: { $gte: min, $lte: max } } for inclusive ranges.',
      'For date ranges, use inclusive start ($gte) and exclusive end ($lt). $lte: ISODate("2024-01-31") misses events at 00:00:01 on Jan 31 through 23:59:59.',
      '$lt on a field with null values: null is typed as BSON Null. In BSON order, Null < Number, so { age: { $lt: 0 } } does NOT match null.',
      'On array fields, $lt matches if ANY element is less than the value. { scores: { $lt: 70 } } matches a doc with scores [95, 65, 88] because 65 < 70.',
      'Combining $lt and $gt on different fields (e.g., { age: { $gt: 25 }, price: { $lt: 100 } }) creates implicit $and, not a single range.',
      'String comparison with $lt is lexicographic. { name: { $lt: "D" } } matches "Alice", "Bob", "Carol" but also any lowercase string like "abc" is NOT less than "D" (lowercase > uppercase in ASCII).'
    ],
    challenges: [
      { prompt: 'Find users younger than 30', hint: 'db.users.find({ age: { $lt: 30 } })' },
      { prompt: 'Find products priced under $50', hint: 'db.products.find({ price: { $lt: 50 } })' },
      { prompt: 'Find orders created before February 2024', hint: 'db.orders.find({ createdAt: { $lt: new Date("2024-02-01") } })' },
      { prompt: 'Find products with price between $30 and $150 inclusive', hint: 'db.products.find({ price: { $gte: 30, $lte: 150 } })' }
    ],
    starterCode: `// $lt and $lte operators\n// Find users younger than 30:\ndb.users.find({ age: { $lt: 30 } })`,
  },

  'query-language.comparison-ops.in': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$in -- Match Any Value in Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$in</code> selects documents where the field's value equals <strong>any value in the specified array</strong>. It is the MongoDB equivalent of SQL's <code>WHERE column IN (val1, val2, val3)</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ role: { $in: ["admin", "moderator"] } }</code> matches documents where role is "admin" OR role is "moderator". It is equivalent to <code>{ $or: [{ role: "admin" }, { role: "moderator" }] }</code> but more concise and often faster because MongoDB optimizes $in into a single index scan with multiple point lookups.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Regex Inside $in</h3>
      <p class="text-sm text-ink-secondary mb-3">Uniquely, <code>$in</code> can include regular expressions in its array: <code>{ name: { $in: [/^A/, /^B/] } }</code> matches names starting with A or B. This is one of the few places regex objects can appear inside an operator. However, regex in $in prevents the use of a tight index bound -- MongoDB must scan more of the index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance at Scale</h3>
      <p class="text-sm text-ink-secondary mb-3">With a small array (under 100 values) and an index, <code>$in</code> is very fast -- the query planner performs multiple point lookups on the B-tree. As the array grows past 1,000 values, performance degrades because each value is a separate index seek. At 10,000+ values, consider restructuring your query or using a join pattern with <code>$lookup</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$in on Array Fields</h3>
      <p class="text-sm text-ink-secondary">When the document field is an array, <code>$in</code> matches if <strong>any element</strong> of the document's array matches <strong>any value</strong> in the $in array. <code>{ tags: { $in: ["developer", "manager"] } }</code> matches any user who has either "developer" or "manager" in their tags.</p>
    `,
    syntax: `// $in -- match any value in the array
db.collection.find({ field: { $in: [value1, value2, value3] } })

// Examples
db.users.find({ role: { $in: ["admin", "moderator"] } })

// With regex
db.users.find({ name: { $in: [/^A/, /^B/, /^C/] } })

// On array fields
db.users.find({ tags: { $in: ["developer", "manager"] } })

// Equivalent $or form (longer, same result)
db.users.find({ $or: [
  { role: "admin" },
  { role: "moderator" }
]})`,
    examples: [
      {
        title: 'Match multiple roles',
        description: 'Find admins and moderators',
        code: `db.users.find({ role: { $in: ["admin", "moderator"] } })`,
        result: `// Returns:
// Alice Chen (role: "admin")
// Carol Wright (role: "admin")
// Eve Johnson (role: "moderator")
// Hank Wilson (role: "admin")`
      },
      {
        title: '$in on array field',
        description: 'Match users with any of these tags',
        code: `db.users.find({
  tags: { $in: ["lead", "director"] }
})`,
        result: `// Returns:
// Alice Chen (tags: ["developer", "lead"])
// Hank Wilson (tags: ["director", "reviewer"])
// Matches if ANY tag in the user's array is in the $in array`
      },
      {
        title: '$in with regex values',
        description: 'Match product names starting with W or N',
        code: `db.products.find({
  name: { $in: [/^W/, /^N/] }
})`,
        result: `// Returns:
// Wireless Mouse (starts with W)
// Water Bottle (starts with W)
// Noise-Cancelling Headphones (starts with N)`
      },
      {
        title: '$in for specific IDs (common pattern)',
        description: 'Fetch multiple documents by _id',
        code: `db.orders.find({
  _id: { $in: ["ord001", "ord003", "ord005"] }
})`,
        result: `// Returns exactly those 3 orders
// This is the standard "fetch by list of IDs" pattern
// Very fast with the _id index`
      }
    ],
    gotchas: [
      '$in with a large array (1000+ values) degrades performance. Each value is a separate index seek. Restructure if the list is dynamic and growing.',
      'Regex in $in prevents tight index bounds. { name: { $in: [/^A/] } } cannot use a prefix-based index scan as efficiently as { name: /^A/ } alone.',
      '$in: [null] matches documents where the field is null OR where the field does not exist. Same gotcha as { field: null }.',
      'On array fields, $in is an OR across both arrays: document array elements OR $in values. It matches if the intersection is non-empty.',
      '$in: [] (empty array) matches NOTHING. No documents can have a value that equals something in an empty set.',
      'Order of values in $in does not matter. $in: ["a", "b"] and $in: ["b", "a"] produce identical results.'
    ],
    challenges: [
      { prompt: 'Find users who are either admin or moderator', hint: 'db.users.find({ role: { $in: ["admin", "moderator"] } })' },
      { prompt: 'Find products in electronics or sports categories', hint: 'db.products.find({ category: { $in: ["electronics", "sports"] } })' },
      { prompt: 'Find orders that are either shipped or delivered', hint: 'db.orders.find({ status: { $in: ["shipped", "delivered"] } })' },
      { prompt: 'Find users tagged as either "developer" or "reviewer"', hint: 'db.users.find({ tags: { $in: ["developer", "reviewer"] } })' }
    ],
    starterCode: `// $in operator\n// Find admins and moderators:\ndb.users.find({ role: { $in: ["admin", "moderator"] } })`,
  },

  'query-language.comparison-ops.nin': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$nin -- Not In</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$nin</code> selects documents where the field's value is <strong>not in the specified array</strong> AND where the field <strong>does not exist</strong>. It is the negation of <code>$in</code>, and like all negation operators in MongoDB, it has significant performance implications.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance: COLLSCAN or Full Index Scan</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$nin</code> almost always forces a full collection scan (COLLSCAN) or a full index scan. MongoDB cannot efficiently jump to "all values NOT in this set" in a B-tree. With an index on the field, the query planner may perform a <strong>full index scan</strong>, which reads every index entry and excludes the $nin values. On a 10M document collection, this means scanning 10M index entries to exclude a handful of values. This is often slower than no index at all.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Missing Fields Included</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$nin</code> returns documents where the field <strong>does not exist</strong>. A document without a "role" field matches <code>{ role: { $nin: ["admin"] } }</code>. This is consistent with <code>$ne</code> behavior and catches many developers off guard.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why to Avoid at Scale</h3>
      <p class="text-sm text-ink-secondary mb-3">In production systems, <code>$nin</code> should be avoided whenever possible. The query <code>{ status: { $nin: ["cancelled", "refunded"] } }</code> is better rewritten as <code>{ status: { $in: ["active", "shipped", "delivered"] } }</code> if you know the complete set of valid statuses. The positive form uses the index efficiently.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$nin on Array Fields</h3>
      <p class="text-sm text-ink-secondary">On array fields, <code>$nin</code> matches only if <strong>no element</strong> of the document's array matches any value in the $nin array. <code>{ tags: { $nin: ["developer"] } }</code> returns users who do NOT have "developer" in their tags at all.</p>
    `,
    syntax: `// $nin -- match if value is NOT in the array
db.collection.find({ field: { $nin: [value1, value2] } })

// Examples
db.users.find({ role: { $nin: ["admin", "moderator"] } })

// On array fields -- NONE of the array elements can match
db.users.find({ tags: { $nin: ["developer"] } })

// Better alternative: use $in for the positive case
db.users.find({ status: { $in: ["active", "shipped"] } })
// is faster than:
db.users.find({ status: { $nin: ["cancelled", "refunded"] } })`,
    examples: [
      {
        title: 'Exclude specific roles',
        description: 'Find users who are NOT admin or moderator',
        code: `db.users.find({ role: { $nin: ["admin", "moderator"] } })`,
        result: `// Returns:
// Bob Kumar (role: "user")
// Dave Park (role: "user")
// Frank Li (role: "user")
// Grace Patel (role: "user")
// Note: if any user had NO role field, they would also match`
      },
      {
        title: '$nin on array field',
        description: 'Users who do NOT have "developer" tag',
        code: `db.users.find({
  tags: { $nin: ["developer"] }
})`,
        result: `// Returns:
// Carol Wright (tags: ["manager", "reviewer"])
// Dave Park (tags: ["intern"])
// Grace Patel (tags: [])
// Hank Wilson (tags: ["director", "reviewer"])
// None of these have "developer" in their tags array`
      },
      {
        title: 'Performance trap: $nin at scale',
        description: 'Why $nin causes full scans',
        code: `// On a 10M document collection:

// SLOW: $nin forces full index scan or COLLSCAN
db.users.find({ role: { $nin: ["admin", "moderator"] } })
// Explain: IXSCAN scanning ALL 10M index entries

// FAST: Rewrite as $in with the values you want
db.users.find({ role: { $in: ["user", "guest", "viewer"] } })
// Explain: IXSCAN with 3 point lookups`,
        result: `// Performance difference at 10M docs:
// $nin: ~8 seconds (full scan)
// $in:  ~50ms (3 point lookups)
// Always prefer the positive form when possible`
      },
      {
        title: '$nin includes missing fields',
        description: 'Documents without the field also match',
        code: `// If some users have no "department" field:
db.users.find({ department: { $nin: ["engineering"] } })`,
        result: `// Returns ALL users because none have a "department" field
// Missing field != "engineering", so $nin matches
// This surprises many developers`
      }
    ],
    gotchas: [
      '$nin forces a COLLSCAN or full index scan. It cannot efficiently use B-tree indexes. Avoid in hot query paths.',
      '$nin includes documents where the field DOES NOT EXIST. { role: { $nin: ["admin"] } } matches docs without a role field.',
      '$nin: [] matches EVERYTHING. The negation of "nothing" is "everything".',
      'On array fields, $nin matches only if NONE of the array elements appear in the $nin list. One overlap disqualifies the document.',
      'Prefer $in with the positive set of values. If you know all valid statuses, query for the ones you want, not the ones you do not want.',
      'On sharded clusters, $nin on the shard key causes scatter-gather across ALL shards. This is one of the most expensive query patterns possible.'
    ],
    challenges: [
      { prompt: 'Find users who are not admin or moderator', hint: 'db.users.find({ role: { $nin: ["admin", "moderator"] } })' },
      { prompt: 'Find products NOT in electronics or furniture', hint: 'db.products.find({ category: { $nin: ["electronics", "furniture"] } })' },
      { prompt: 'Find users who do NOT have the "reviewer" tag', hint: 'db.users.find({ tags: { $nin: ["reviewer"] } })' },
      { prompt: 'Find orders that are not cancelled or processing', hint: 'db.orders.find({ status: { $nin: ["cancelled", "processing"] } })' }
    ],
    starterCode: `// $nin operator -- use with caution!\n// Find non-admin, non-moderator users:\ndb.users.find({ role: { $nin: ["admin", "moderator"] } })`,
  },

  // ============================================================
  // LOGICAL OPERATORS
  // ============================================================

  'query-language.logical-ops.and': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$and -- Logical AND</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$and</code> performs a logical AND on an array of expressions. A document must match <strong>all</strong> expressions to be included. Most of the time you use implicit AND, but there are specific cases where explicit <code>$and</code> is required.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Implicit AND (Default Behavior)</h3>
      <p class="text-sm text-ink-secondary mb-3">When you pass multiple fields in a filter, MongoDB implicitly ANDs them. <code>{ role: "admin", active: true }</code> means "role is admin AND active is true." This is the most common form and should be your default choice. Even multiple conditions on the same field work implicitly: <code>{ age: { $gt: 25, $lt: 40 } }</code> means "age > 25 AND age < 40."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When Explicit $and is REQUIRED</h3>
      <p class="text-sm text-ink-secondary mb-3">You MUST use explicit <code>$and</code> when you need <strong>multiple conditions on the same field with the same operator</strong> or <strong>the same top-level key</strong>. In JSON, you cannot have duplicate keys. <code>{ name: /^A/, name: /Chen$/ }</code> is invalid -- the second <code>name</code> overwrites the first. Instead: <code>{ $and: [{ name: /^A/ }, { name: /Chen$/ }] }</code>. This also applies to multiple <code>$or</code> clauses, or any scenario with duplicate top-level keys.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance</h3>
      <p class="text-sm text-ink-secondary mb-3">The query planner handles implicit and explicit <code>$and</code> identically. Both can use indexes. In a compound <code>$and</code>, if one condition can use an index, MongoDB uses it first to narrow results, then applies remaining conditions as post-filters on the matched documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Short-Circuit Evaluation</h3>
      <p class="text-sm text-ink-secondary">MongoDB does NOT guarantee short-circuit evaluation order for <code>$and</code>. The query planner may reorder conditions for optimal index usage. However, placing the most selective condition first generally helps the planner make better choices.</p>
    `,
    syntax: `// Implicit AND (preferred for different fields)
db.collection.find({ field1: value1, field2: value2 })

// Implicit AND (same field, different operators)
db.collection.find({ age: { $gt: 25, $lt: 40 } })

// Explicit $and (required for same field, same operator)
db.collection.find({
  $and: [
    { expression1 },
    { expression2 }
  ]
})

// Explicit $and (required for duplicate keys)
db.collection.find({
  $and: [
    { name: { $regex: /^A/ } },
    { name: { $regex: /Chen$/ } }
  ]
})`,
    examples: [
      {
        title: 'Implicit AND: multiple fields',
        description: 'Active admins -- the default way',
        code: `db.users.find({ role: "admin", active: true })`,
        result: `// Returns:
// Alice Chen (role: "admin", active: true)
// Hank Wilson (role: "admin", active: true)
// Carol Wright is admin but active: false -- excluded`
      },
      {
        title: 'Explicit $and: same field twice',
        description: 'Two regex conditions on the same field',
        code: `db.users.find({
  $and: [
    { name: { $regex: /^[A-D]/ } },
    { name: { $regex: /Chen|Kumar|Wright|Park/ } }
  ]
})`,
        result: `// Returns:
// Alice Chen (starts with A-D AND matches name pattern)
// Bob Kumar (starts with A-D AND matches name pattern)
// Carol Wright (starts with A-D AND matches name pattern)
// Dave Park (starts with A-D AND matches name pattern)`
      },
      {
        title: 'Explicit $and with multiple $or',
        description: 'Combining two $or clauses requires $and',
        code: `db.users.find({
  $and: [
    { $or: [{ role: "admin" }, { role: "moderator" }] },
    { $or: [{ active: true }, { loginCount: { $gt: 500 } }] }
  ]
})`,
        result: `// (admin OR moderator) AND (active OR loginCount > 500)
// Returns:
// Alice Chen (admin AND active)
// Eve Johnson (moderator AND active)
// Hank Wilson (admin AND active + loginCount > 500)
// Carol Wright (admin AND loginCount: 567 > 500)`
      },
      {
        title: 'Why duplicate keys fail without $and',
        description: 'JSON objects cannot have duplicate keys',
        code: `// WRONG: second key overwrites the first
db.users.find({
  age: { $gt: 25 },
  age: { $lt: 40 }
})
// JavaScript parses this as: { age: { $lt: 40 } }
// The $gt: 25 condition is SILENTLY DROPPED

// CORRECT: explicit $and
db.users.find({
  $and: [
    { age: { $gt: 25 } },
    { age: { $lt: 40 } }
  ]
})`,
        result: `// Note: { age: { $gt: 25, $lt: 40 } } also works for
// this specific case because the operators differ.
// Explicit $and is needed when the FULL key-value
// would be a duplicate.`
      }
    ],
    gotchas: [
      'Implicit AND is the default. { a: 1, b: 2 } already means a=1 AND b=2. Do not wrap it in $and unnecessarily.',
      'You MUST use explicit $and when the same field appears multiple times at the same nesting level. JSON keys must be unique.',
      '{ age: { $gt: 25 }, age: { $lt: 40 } } silently drops the first condition in JavaScript. This is a JSON parsing issue, not a MongoDB issue.',
      '{ age: { $gt: 25, $lt: 40 } } works without $and because both operators are inside the same object. Different operators on the same field can share one object.',
      '$and with an empty array $and: [] matches ALL documents (vacuous truth).',
      'Explicit $and does NOT improve performance over implicit AND. The query planner treats them identically.'
    ],
    challenges: [
      { prompt: 'Find active users with role "admin"', hint: 'db.users.find({ role: "admin", active: true })' },
      { prompt: 'Find products priced between $30 and $200', hint: 'db.products.find({ price: { $gte: 30, $lte: 200 } })' },
      { prompt: 'Find users in California who are active', hint: 'db.users.find({ "address.state": "CA", active: true })' },
      { prompt: 'Find active users who have the "developer" tag', hint: 'db.users.find({ active: true, tags: "developer" })' }
    ],
    starterCode: `// $and operator -- implicit vs explicit\n// Active admins (implicit AND):\ndb.users.find({ role: "admin", active: true })`,
  },

  'query-language.logical-ops.or': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$or -- Logical OR</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$or</code> performs a logical OR on an array of expressions. A document matches if it satisfies <strong>at least one</strong> of the expressions. Unlike <code>$and</code>, there is no implicit form -- you must always write <code>$or</code> explicitly.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage with $or</h3>
      <p class="text-sm text-ink-secondary mb-3">One of <code>$or</code>'s unique properties: each clause in an <code>$or</code> can use a <strong>different index</strong>. MongoDB evaluates each clause independently, gets the results from each, and merges them (deduplicating by <code>_id</code>). This means <code>{ $or: [{ role: "admin" }, { age: { $gt: 50 } }] }</code> can use an index on <code>role</code> for the first clause and an index on <code>age</code> for the second. However, if even ONE clause cannot use an index, MongoDB falls back to a COLLSCAN for the entire query.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$or and Sort -- The Index Trap</h3>
      <p class="text-sm text-ink-secondary mb-3">When <code>$or</code> is present, MongoDB <strong>cannot use an index for sorting</strong>. The results from different $or clauses come from different indexes (or different parts of the B-tree), so they arrive in no particular order. MongoDB must collect all results and then perform an in-memory sort. This hits the 100MB sort memory limit on large result sets. This is one of the most common performance traps in production queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$or vs $in</h3>
      <p class="text-sm text-ink-secondary mb-3">For the same field, <code>$in</code> is preferred over <code>$or</code>. <code>{ role: { $in: ["admin", "mod"] } }</code> is more efficient than <code>{ $or: [{ role: "admin" }, { role: "mod" }] }</code> because <code>$in</code> compiles to a single index scan with multiple seek points, while <code>$or</code> may run two separate scans.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Combining $or with $and</h3>
      <p class="text-sm text-ink-secondary">You can nest <code>$or</code> inside <code>$and</code> and vice versa. This gives you full boolean expression power: <code>(A OR B) AND (C OR D)</code> requires <code>{ $and: [{ $or: [A, B] }, { $or: [C, D] }] }</code>.</p>
    `,
    syntax: `// $or -- match at least one condition
db.collection.find({
  $or: [
    { expression1 },
    { expression2 },
    { expression3 }
  ]
})

// $or with $and (implicit)
db.collection.find({
  status: "active",                      // AND
  $or: [                                  // OR
    { role: "admin" },
    { loginCount: { $gt: 1000 } }
  ]
})`,
    examples: [
      {
        title: 'Basic $or: admins or moderators',
        description: 'Users with either role',
        code: `db.users.find({
  $or: [
    { role: "admin" },
    { role: "moderator" }
  ]
})`,
        result: `// Returns:
// Alice Chen (admin)
// Carol Wright (admin)
// Eve Johnson (moderator)
// Hank Wilson (admin)
// Note: for same-field OR, prefer $in instead`
      },
      {
        title: '$or across different fields',
        description: 'Each clause can target a different field and use a different index',
        code: `db.users.find({
  $or: [
    { role: "admin" },
    { age: { $gt: 50 } },
    { "address.state": "WA" }
  ]
})`,
        result: `// Returns:
// Alice Chen (admin)
// Carol Wright (admin)
// Eve Johnson (state: WA)
// Hank Wilson (admin AND age: 55)
// Hank appears once despite matching 2 clauses (deduped)`
      },
      {
        title: '$or combined with AND',
        description: 'Active users who are either admin or have high login count',
        code: `db.users.find({
  active: true,
  $or: [
    { role: "admin" },
    { loginCount: { $gt: 200 } }
  ]
})`,
        result: `// Reads as: active AND (admin OR loginCount > 200)
// Returns:
// Alice Chen (active, admin, loginCount: 342)
// Eve Johnson (active, loginCount: 203)
// Hank Wilson (active, admin, loginCount: 1205)`
      },
      {
        title: 'The sort performance trap',
        description: '$or prevents index-based sorting',
        code: `// This query CANNOT use an index for the sort
db.users.find({
  $or: [
    { role: "admin" },
    { age: { $gt: 50 } }
  ]
}).sort({ name: 1 })`,
        result: `// Even with an index on "name", MongoDB must:
// 1. Get results from $or (potentially 2 index scans)
// 2. Merge and deduplicate
// 3. In-memory sort (hits 100MB limit on large results)
// Consider alternatives if sorting large $or result sets`
      }
    ],
    gotchas: [
      'There is no implicit $or. You must always write $or explicitly.',
      'Each $or clause can use a different index. But if ANY clause lacks an index, the entire query may COLLSCAN.',
      '$or prevents index-based sorting. All sort operations on $or queries are in-memory, subject to the 100MB limit.',
      'For same-field $or, use $in instead. It is more concise and often more efficient.',
      '$or: [] (empty array) is an error in MongoDB. You must have at least one clause.',
      'Nested $or inside $and: { $and: [{ $or: [A, B] }, { $or: [C, D] }] } is valid and expresses (A OR B) AND (C OR D).'
    ],
    challenges: [
      { prompt: 'Find users who are admin or moderator', hint: 'db.users.find({ $or: [{ role: "admin" }, { role: "moderator" }] })' },
      { prompt: 'Find products that are either cheap (under $30) or highly rated (rating >= 4.5)', hint: 'db.products.find({ $or: [{ price: { $lt: 30 } }, { rating: { $gte: 4.5 } }] })' },
      { prompt: 'Find active users in CA or NY', hint: 'db.users.find({ active: true, $or: [{ "address.state": "CA" }, { "address.state": "NY" }] })' },
      { prompt: 'Find orders that are either delivered or have total > 500', hint: 'db.orders.find({ $or: [{ status: "delivered" }, { total: { $gt: 500 } }] })' }
    ],
    starterCode: `// $or operator\n// Find admins or moderators:\ndb.users.find({ $or: [{ role: "admin" }, { role: "moderator" }] })`,
  },

  'query-language.logical-ops.not': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$not -- Logical Negation</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$not</code> is a negation wrapper that inverts the result of another operator or regex. It selects documents that do <strong>not match</strong> the wrapped expression. It also matches documents where the field <strong>does not exist</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax: $not Wraps an Operator</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$not</code> is applied at the field level, wrapping another operator: <code>{ age: { $not: { $gt: 30 } } }</code> means "NOT (age > 30)", which includes age <= 30 AND documents where age is missing or null. This is NOT the same as <code>{ age: { $lte: 30 } }</code>, which excludes null and missing.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$not vs $ne</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$ne</code> is a simple "not equal to a value." <code>$not</code> is a meta-operator that negates any expression. <code>{ age: { $ne: 30 } }</code> means "age is not 30." <code>{ age: { $not: { $eq: 30 } } }</code> also means "age is not 30" -- same result. But <code>$not</code> can negate complex expressions that <code>$ne</code> cannot: <code>{ age: { $not: { $gt: 25, $lt: 40 } } }</code> means "NOT (25 < age < 40)".</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$not with Regex</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$not</code> can negate regular expressions: <code>{ name: { $not: /^A/ } }</code> matches all names NOT starting with "A." However, there is a syntactic trap: you <strong>cannot</strong> use <code>$not</code> with the <code>$regex</code> operator string form. <code>{ name: { $not: { $regex: "^A" } } }</code> is INVALID. You must use the regex literal form: <code>{ name: { $not: /^A/ } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Missing Fields</h3>
      <p class="text-sm text-ink-secondary">Like <code>$ne</code> and <code>$nin</code>, <code>$not</code> includes documents where the field does not exist. If a document has no "score" field, <code>{ score: { $not: { $gt: 90 } } }</code> matches it because the negation of any condition is true when the field is absent.</p>
    `,
    syntax: `// $not wraps another operator
db.collection.find({ field: { $not: { operator: value } } })

// Negate $gt
db.users.find({ age: { $not: { $gt: 30 } } })
// NOT (age > 30) --> age <= 30, null, or missing

// Negate regex (must use regex literal, not $regex)
db.users.find({ name: { $not: /^A/ } })

// INVALID: $not with $regex string form
// db.users.find({ name: { $not: { $regex: "^A" } } })  // ERROR!`,
    examples: [
      {
        title: '$not with $gt: invert a range',
        description: 'NOT (age > 30) includes <= 30, null, and missing',
        code: `db.users.find({ age: { $not: { $gt: 30 } } })`,
        result: `// Returns:
// Alice Chen (age: 28 -- 28 <= 30)
// Dave Park (age: 24 -- 24 <= 30)
// Frank Li (age: 29 -- 29 <= 30)
// Grace Patel (age: null -- null is NOT > 30)
// Note: Grace matches because $not includes null/missing`
      },
      {
        title: '$not vs $lte: the null difference',
        description: '$not includes null and missing; $lte does not',
        code: `// $not includes null and missing
db.users.find({ age: { $not: { $gt: 30 } } })
// Returns 4 users (including Grace with age: null)

// $lte excludes null and missing
db.users.find({ age: { $lte: 30 } })
// Returns 3 users (Alice, Dave, Frank -- NOT Grace)`,
        result: `// KEY INSIGHT:
// { $not: { $gt: X } } !== { $lte: X }
// $not includes null and missing fields
// $lte excludes them`
      },
      {
        title: '$not with regex: names NOT starting with A-D',
        description: 'Must use regex literal, not $regex operator',
        code: `db.users.find({ name: { $not: /^[A-D]/ } })`,
        result: `// Returns:
// Eve Johnson (starts with E)
// Frank Li (starts with F)
// Grace Patel (starts with G)
// Hank Wilson (starts with H)`
      },
      {
        title: '$not vs $ne: when they differ',
        description: '$not can negate complex expressions',
        code: `// These are equivalent:
db.users.find({ role: { $ne: "admin" } })
db.users.find({ role: { $not: { $eq: "admin" } } })

// But $not can do things $ne cannot:
db.users.find({
  age: { $not: { $gt: 25, $lt: 40 } }
})
// NOT (25 < age < 40)
// Matches: age <= 25, age >= 40, null, missing`,
        result: `// $ne: simple value negation
// $not: negates any operator expression`
      }
    ],
    gotchas: [
      '$not includes documents where the field does NOT EXIST. { age: { $not: { $gt: 30 } } } matches docs without age.',
      '{ $not: { $gt: X } } is NOT the same as { $lte: X }. The $not version includes null and missing; $lte excludes them.',
      'You CANNOT use $not with the $regex operator string form. { name: { $not: { $regex: "^A" } } } throws an error. Use regex literal: { name: { $not: /^A/ } }.',
      '$not can force a COLLSCAN. Negating an indexed expression often prevents efficient index use.',
      '$not is a field-level operator. You cannot use it at the top level: { $not: { role: "admin" } } is INVALID. Use $nor for top-level negation.',
      'Double negation: { field: { $not: { $ne: value } } } is equivalent to { field: value } but slower. Do not negate negations.'
    ],
    challenges: [
      { prompt: 'Find users whose age is NOT greater than 30 (includes null)', hint: 'db.users.find({ age: { $not: { $gt: 30 } } })' },
      { prompt: 'Find products with rating NOT greater than or equal to 4.5', hint: 'db.products.find({ rating: { $not: { $gte: 4.5 } } })' },
      { prompt: 'Find users whose name does NOT start with "A" or "B"', hint: 'db.users.find({ name: { $not: /^[AB]/ } })' },
      { prompt: 'Find orders with total NOT less than 100', hint: 'db.orders.find({ total: { $not: { $lt: 100 } } })' }
    ],
    starterCode: `// $not operator -- negation wrapper\n// Users NOT older than 30:\ndb.users.find({ age: { $not: { $gt: 30 } } })`,
  },

  'query-language.logical-ops.nor': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$nor -- NONE of the Conditions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$nor</code> selects documents that fail <strong>all</strong> of the specified expressions. It is the logical complement of <code>$or</code>: where <code>$or</code> returns docs matching at least one condition, <code>$nor</code> returns docs matching <strong>none</strong> of them.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Logical Equivalence</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$nor</code> is logically equivalent to <code>$and</code> with <code>$not</code> on each clause. <code>{ $nor: [{ A }, { B }] }</code> is the same as <code>{ $and: [{ $not: { A } }, { $not: { B } }] }</code>. By De Morgan's law, "NOT (A OR B)" equals "(NOT A) AND (NOT B)."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Missing Fields Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3">Like all negation operators, <code>$nor</code> matches documents where fields referenced in the conditions <strong>do not exist</strong>. If one clause checks <code>{ department: "sales" }</code> and a document has no <code>department</code> field, that clause evaluates to "not matched," which counts toward the $nor succeeding. This can return unexpected documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Impact</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$nor</code> is a negation operator and inherits all the performance problems of negation queries. It generally forces a COLLSCAN because MongoDB cannot efficiently find "everything except these" in an index. Each clause in the <code>$nor</code> must be checked against every document. At scale, this is very expensive.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Rarely Used in Practice</h3>
      <p class="text-sm text-ink-secondary"><code>$nor</code> is the least commonly used logical operator. In most cases, you can rewrite a <code>$nor</code> query as a positive query with <code>$in</code> or explicit conditions that are more performant and more readable. It exists for completeness but should be a last resort.</p>
    `,
    syntax: `// $nor -- match NONE of the conditions
db.collection.find({
  $nor: [
    { expression1 },
    { expression2 },
    { expression3 }
  ]
})

// Equivalent to:
db.collection.find({
  $and: [
    { field1: { $not: { expression1 } } },
    { field2: { $not: { expression2 } } }
  ]
})`,
    examples: [
      {
        title: 'Neither admin nor moderator',
        description: 'Users who are NOT admin AND NOT moderator',
        code: `db.users.find({
  $nor: [
    { role: "admin" },
    { role: "moderator" }
  ]
})`,
        result: `// Returns:
// Bob Kumar (role: "user")
// Dave Park (role: "user")
// Frank Li (role: "user")
// Grace Patel (role: "user")
// Equivalent to: { role: { $nin: ["admin", "moderator"] } }`
      },
      {
        title: '$nor across multiple fields',
        description: 'Neither old nor inactive',
        code: `db.users.find({
  $nor: [
    { age: { $gt: 40 } },
    { active: false }
  ]
})`,
        result: `// Returns users who are NOT (age > 40) AND NOT (inactive):
// Alice Chen (age: 28, active: true)
// Bob Kumar (age: 35, active: true)
// Dave Park (age: 24, active: true)
// Eve Johnson (age: 31, active: true)
// Frank Li (age: 29, active: true)
// Excluded: Carol (age 42), Hank (age 55), Grace (inactive)`
      },
      {
        title: 'De Morgan equivalence',
        description: '$nor is the same as $and with $not on each clause',
        code: `// These two queries return IDENTICAL results:

// Using $nor:
db.users.find({
  $nor: [
    { role: "admin" },
    { age: { $lt: 25 } }
  ]
})

// Using $and + NOT (De Morgan's law):
// NOT(A OR B) = (NOT A) AND (NOT B)
db.users.find({
  role: { $ne: "admin" },
  age: { $not: { $lt: 25 } }
})`,
        result: `// Both return users who are NOT admin AND NOT under 25:
// Bob Kumar (user, age 35)
// Eve Johnson (moderator, age 31)
// Frank Li (user, age 29)
// Grace Patel (user, age null -- null NOT < 25)`
      },
      {
        title: '$nor with missing fields gotcha',
        description: 'Documents without the field also pass through',
        code: `// If some docs don't have "department":
db.users.find({
  $nor: [
    { department: "engineering" },
    { department: "sales" }
  ]
})`,
        result: `// Returns ALL users because none have a "department" field
// Missing field !== "engineering" and !== "sales"
// so both $nor conditions succeed for every document`
      }
    ],
    gotchas: [
      '$nor matches documents where fields DO NOT EXIST. If the fields in $nor clauses are missing from a document, all clauses fail, and $nor succeeds.',
      '$nor generally forces a COLLSCAN. There is no efficient index strategy for "match none of these."',
      '$nor: [{ A }] with a single clause is equivalent to { $not: { A } } at the document level.',
      'Prefer positive queries. { $nor: [{ status: "cancelled" }, { status: "refunded" }] } is better written as { status: { $in: ["active", "shipped", "delivered"] } }.',
      '$nor: [] (empty array) is an error. You must have at least one expression.',
      '$nor is rarely the best choice. It exists for logical completeness but almost always has a faster positive equivalent.'
    ],
    challenges: [
      { prompt: 'Find users who are neither admin nor moderator', hint: 'db.users.find({ $nor: [{ role: "admin" }, { role: "moderator" }] })' },
      { prompt: 'Find products that are neither electronics nor sports', hint: 'db.products.find({ $nor: [{ category: "electronics" }, { category: "sports" }] })' },
      { prompt: 'Find users who are NOT inactive AND NOT under age 25', hint: 'db.users.find({ $nor: [{ active: false }, { age: { $lt: 25 } }] })' },
      { prompt: 'Find orders that are neither cancelled nor processing', hint: 'db.orders.find({ $nor: [{ status: "cancelled" }, { status: "processing" }] })' }
    ],
    starterCode: `// $nor operator -- match NONE of the conditions\n// Users who are neither admin nor moderator:\ndb.users.find({ $nor: [{ role: "admin" }, { role: "moderator" }] })`,
  },

  // ============================================================
  // ELEMENT OPERATORS
  // ============================================================

  'query-language.element-ops.exists': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$exists -- Field Presence</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$exists</code> tests whether a field is present in a document. <code>{ $exists: true }</code> matches documents where the field exists (including when its value is <code>null</code>). <code>{ $exists: false }</code> matches documents where the field is entirely absent.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The null Trap: $exists: true INCLUDES null</h3>
      <p class="text-sm text-ink-secondary mb-3">This is the single most confusing behavior in MongoDB. <code>{ age: { $exists: true } }</code> matches a document with <code>{ age: null }</code> because the field EXISTS -- it just happens to have a null value. To find documents where a field exists AND is not null, you need: <code>{ age: { $exists: true, $ne: null } }</code> or equivalently <code>{ age: { $ne: null } }</code> (which implicitly excludes missing fields).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$exists: false</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ field: { $exists: false } }</code> matches documents where the field is <strong>completely absent</strong> from the document. It does NOT match <code>{ field: null }</code>. A document with <code>{ field: null }</code> has the field present (with a null value), so <code>$exists: false</code> excludes it.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$exists: true</code> can use a sparse index on the field. Sparse indexes only contain entries for documents where the field exists, making <code>$exists: true</code> an efficient index-bounded scan. Without a sparse index, <code>$exists</code> queries may require a COLLSCAN.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Practical Use: Data Cleaning</h3>
      <p class="text-sm text-ink-secondary">In real-world applications, <code>$exists</code> is essential for data migration and cleaning. After adding a new field to your schema, you can find documents missing the field with <code>{ newField: { $exists: false } }</code> and backfill them.</p>
    `,
    syntax: `// $exists: true -- field is present (INCLUDING null values)
db.collection.find({ field: { $exists: true } })

// $exists: false -- field is absent
db.collection.find({ field: { $exists: false } })

// Exists AND not null
db.collection.find({ field: { $exists: true, $ne: null } })
// Shorthand (same result):
db.collection.find({ field: { $ne: null } })

// Find docs missing a field (for backfill)
db.collection.find({ newField: { $exists: false } })`,
    examples: [
      {
        title: '$exists: true includes null values',
        description: 'The most important gotcha in MongoDB',
        code: `// Grace Patel has age: null
db.users.find({ age: { $exists: true } })`,
        result: `// Returns ALL 8 users, INCLUDING Grace Patel
// Grace's document has { age: null }
// The field EXISTS -- it just has a null value
// $exists: true does NOT mean "has a non-null value"`
      },
      {
        title: 'Exists AND not null pattern',
        description: 'The correct way to find "field present with a real value"',
        code: `// Method 1: explicit $exists + $ne
db.users.find({ age: { $exists: true, $ne: null } })

// Method 2: shorthand (same result)
db.users.find({ age: { $ne: null } })`,
        result: `// Returns 7 users -- everyone EXCEPT Grace Patel
// Alice (28), Bob (35), Carol (42), Dave (24),
// Eve (31), Frank (29), Hank (55)
// Grace excluded: age is null`
      },
      {
        title: '$exists: false -- find missing fields',
        description: 'Find documents where a field is completely absent',
        code: `// No user has a "department" field
db.users.find({ department: { $exists: false } })`,
        result: `// Returns ALL 8 users
// None of them have a "department" field at all
// Useful for finding docs that need field backfill`
      },
      {
        title: 'Data cleaning: find documents needing migration',
        description: 'After adding a new "verified" field to the schema',
        code: `// Find users missing the new "verified" field
db.users.find({ verified: { $exists: false } })

// Backfill them
db.users.updateMany(
  { verified: { $exists: false } },
  { $set: { verified: false } }
)`,
        result: `// Step 1: Identify docs missing the field
// Step 2: Set a default value
// This is a standard schema migration pattern`
      }
    ],
    gotchas: [
      '$exists: true matches documents where the field is null! { age: null } has the "age" field present. Use { $ne: null } to exclude nulls.',
      '$exists: false does NOT match { field: null }. A null value means the field exists. $exists: false only matches when the key is entirely absent.',
      '{ field: null } matches BOTH null values AND missing fields. But { field: { $exists: true } } only matches present fields. These are different.',
      'A sparse index only indexes documents where the field exists. $exists: true on a sparse-indexed field is very efficient.',
      '$exists on nested fields uses dot notation: { "address.zip": { $exists: true } } checks if the nested path exists.',
      'In arrays, $exists with numeric index checks array length: { "scores.5": { $exists: true } } matches arrays with 6+ elements.'
    ],
    challenges: [
      { prompt: 'Find all users where age field exists (watch for null!)', hint: 'db.users.find({ age: { $exists: true } })' },
      { prompt: 'Find users where age exists AND is not null', hint: 'db.users.find({ age: { $ne: null } })' },
      { prompt: 'Find orders where shippedAt does not exist or is null', hint: 'db.orders.find({ shippedAt: null })' },
      { prompt: 'Find logs that have a meta.userId field', hint: 'db.logs.find({ "meta.userId": { $exists: true } })' }
    ],
    starterCode: `// $exists operator -- field presence\n// Does $exists: true include null? Let's check:\ndb.users.find({ age: { $exists: true } })`,
  },

  'query-language.element-ops.type': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$type -- BSON Type Checking</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$type</code> selects documents where the value of a field is an instance of the specified BSON type. You can use either the numeric type code or the string alias. This is essential for data validation, cleaning, and handling schema inconsistencies in schemaless collections.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">BSON Type Numbers and Aliases</h3>
      <p class="text-sm text-ink-secondary mb-3">Every value in MongoDB has a BSON type. Common types: <code>"double" (1)</code>, <code>"string" (2)</code>, <code>"object" (3)</code>, <code>"array" (4)</code>, <code>"binData" (5)</code>, <code>"objectId" (7)</code>, <code>"bool" (8)</code>, <code>"date" (9)</code>, <code>"null" (10)</code>, <code>"regex" (11)</code>, <code>"int" (16)</code>, <code>"long" (18)</code>, <code>"decimal" (19)</code>. You can use either the number or the alias string.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The "number" Alias</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB provides a special alias <code>"number"</code> that matches <strong>all numeric types</strong>: int (16), long (18), double (1), and decimal (19). This is extremely useful because MongoDB can store numbers as different types. An age field might be int32 in one document and double in another. <code>{ age: { $type: "number" } }</code> matches all of them.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Checking Multiple Types</h3>
      <p class="text-sm text-ink-secondary mb-3">Since MongoDB 3.6, you can pass an array to <code>$type</code>: <code>{ field: { $type: ["string", "null"] } }</code> matches documents where the field is either a string or null. This is useful for finding type inconsistencies.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Practical Use: Data Cleaning</h3>
      <p class="text-sm text-ink-secondary"><code>$type</code> is your primary tool for finding type inconsistencies in production data. When a field that should be a number contains some string values (from a bad import), <code>{ price: { $type: "string" } }</code> finds the offending documents so you can fix them.</p>
    `,
    syntax: `// $type with string alias
db.collection.find({ field: { $type: "string" } })

// $type with numeric code
db.collection.find({ field: { $type: 2 } })  // 2 = string

// "number" alias matches all numeric types
db.collection.find({ field: { $type: "number" } })

// Multiple types (array form)
db.collection.find({ field: { $type: ["string", "int"] } })

// Common BSON type aliases:
// "double" (1), "string" (2), "object" (3), "array" (4),
// "binData" (5), "objectId" (7), "bool" (8), "date" (9),
// "null" (10), "regex" (11), "int" (16), "long" (18),
// "decimal" (19), "number" (matches 1,16,18,19)`,
    examples: [
      {
        title: 'Find documents where age is a number',
        description: 'The "number" alias matches int, long, double, decimal',
        code: `db.users.find({ age: { $type: "number" } })`,
        result: `// Returns 7 users (all except Grace Patel)
// Grace has age: null, which is type "null" not "number"
// Alice (28), Bob (35), Carol (42), Dave (24),
// Eve (31), Frank (29), Hank (55)`
      },
      {
        title: 'Find null-typed fields',
        description: 'Documents where a field is explicitly null',
        code: `db.users.find({ age: { $type: "null" } })`,
        result: `// Returns:
// Grace Patel (age: null)
// This is different from $exists: false!
// Grace's age field EXISTS but is null-typed`
      },
      {
        title: 'Find array fields',
        description: 'Documents where scores is actually an array',
        code: `db.users.find({ scores: { $type: "array" } })`,
        result: `// Returns all 8 users
// All users have scores as an array
// Useful for finding docs where an array field
// was accidentally stored as a scalar`
      },
      {
        title: 'Multiple types: data cleaning',
        description: 'Find products where price is string or null (bad data)',
        code: `// Find price values that are NOT numbers
db.products.find({
  price: { $not: { $type: "number" } }
})

// Or explicitly find strings and nulls
db.products.find({
  price: { $type: ["string", "null"] }
})`,
        result: `// Returns 0 products (all prices are numbers)
// In a real dataset with dirty data, this finds:
// { price: "29.99" }   -- string instead of number
// { price: null }       -- missing price
// Essential for data quality audits`
      }
    ],
    gotchas: [
      'The "number" alias matches int, long, double, AND decimal. Use it instead of checking each numeric type individually.',
      '$type: "null" matches ONLY documents where the field is explicitly null. It does NOT match missing fields. Use $exists: false for missing.',
      'JavaScript numbers sent through the mongo shell are typically stored as doubles (type 1), not ints (type 16). NumberInt() forces int32.',
      'Checking $type on an array field tests the TYPE of the field itself (array), not the types of its elements. Use dot notation for element types: "scores.0" to check the first element.',
      '$type: "object" matches embedded documents. It does NOT match arrays (type 4) even though arrays are technically objects in JavaScript.',
      'The type number 6 (undefined) is deprecated. Documents should not contain undefined values, but legacy data might.'
    ],
    challenges: [
      { prompt: 'Find users where age is a number type', hint: 'db.users.find({ age: { $type: "number" } })' },
      { prompt: 'Find users where age is null type', hint: 'db.users.find({ age: { $type: "null" } })' },
      { prompt: 'Find users where tags is an array type', hint: 'db.users.find({ tags: { $type: "array" } })' },
      { prompt: 'Find logs where timestamp is a date type', hint: 'db.logs.find({ timestamp: { $type: "date" } })' }
    ],
    starterCode: `// $type operator -- BSON type checking\n// Find users with numeric age:\ndb.users.find({ age: { $type: "number" } })`,
  },

}

export default lessonContent
