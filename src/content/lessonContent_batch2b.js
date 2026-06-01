// Batch 2b: Aggregation Core Stages (12 lessons)
// Each lesson keyed by "courseId.moduleId.lessonId"

const batch2b = {

  // ============================================================
  // AGGREGATION CORE STAGES (12 lessons)
  // ============================================================

  'query-language.agg-core-stages.match': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$match -- Filter Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$match</code> filters documents in the pipeline, passing only those that meet the specified condition to the next stage. Its filter syntax is <strong>identical to <code>find()</code></strong> query syntax -- all the same operators (<code>$gt</code>, <code>$in</code>, <code>$regex</code>, etc.) work here.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why $match First?</h3>
      <p class="text-sm text-ink-secondary mb-4">When <code>$match</code> is the <strong>first stage</strong> of a pipeline, it can use indexes -- just like a regular <code>find()</code>. This drastically reduces the number of documents flowing through later stages. A <code>$match</code> placed after a <code>$group</code> or <code>$project</code> cannot use indexes because the documents have been reshaped.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple $match Stages</h3>
      <p class="text-sm text-ink-secondary mb-4">You can have multiple <code>$match</code> stages. MongoDB may coalesce consecutive <code>$match</code> stages into one for optimization, but placing your most selective filter first is still best practice.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$match vs find()</h3>
      <p class="text-sm text-ink-secondary">Use <code>find()</code> when you just need to filter and project. Use <code>$match</code> inside a pipeline when you need to combine filtering with grouping, joining, reshaping, or other aggregation stages.</p>
    `,
    syntax: `db.collection.aggregate([
  { $match: { <query> } }
])

// Same syntax as find() filter:
{ $match: { status: "active" } }
{ $match: { age: { $gte: 25 } } }
{ $match: { $or: [{ role: "admin" }, { role: "moderator" }] } }`,
    examples: [
      {
        title: 'Filter orders by status',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } }
])`,
        result: `[
  { _id: "ord001", userId: "507f..011", total: 179.98, status: "delivered", ... },
  { _id: "ord002", userId: "507f..012", total: 119.99, status: "delivered", ... },
  { _id: "ord005", userId: "507f..015", total: 146.95, status: "delivered", ... }
]`
      },
      {
        title: '$match then $group -- filter early',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $group: {
    _id: "$status",
    totalRevenue: { $sum: "$total" }
  }}
])`,
        result: `[
  { _id: "delivered", totalRevenue: 446.92 },
  { _id: "shipped", totalRevenue: 699.97 },
  { _id: "processing", totalRevenue: 349.99 }
]`
      },
      {
        title: '$match with $and / comparison operators',
        code: `db.users.aggregate([
  { $match: {
    active: true,
    age: { $gte: 25, $lte: 35 }
  }}
])`,
        result: `[
  { _id: "507f..011", name: "Alice Chen", age: 28, ... },
  { _id: "507f..012", name: "Bob Kumar", age: 35, ... },
  { _id: "507f..015", name: "Eve Johnson", age: 31, ... },
  { _id: "507f..016", name: "Frank Li", age: 29, ... }
]`
      }
    ],
    gotchas: [
      '$match as the FIRST stage can use indexes. $match after $project, $group, or $unwind CANNOT use indexes -- the documents have been transformed.',
      '$match uses the same query syntax as find(). If you know find() filters, you already know $match.',
      'You CANNOT use $where or aggregation expressions ($expr) inside $match prior to MongoDB 3.6. From 3.6+, $expr is allowed for comparing fields within the same document.',
      'Multiple consecutive $match stages are automatically coalesced by MongoDB into a single $match, but this only works for adjacent stages.',
    ],
    challenges: [
      { prompt: 'Write a pipeline that finds all products in the "electronics" category', hint: 'db.products.aggregate([{ $match: { category: "electronics" } }])' },
      { prompt: 'Write a pipeline that finds active users over age 30, then counts them with $group', hint: 'db.users.aggregate([{ $match: { active: true, age: { $gt: 30 } } }, { $group: { _id: null, count: { $sum: 1 } } }])' },
    ],
    starterCode: `// $match filters documents in the pipeline\n// Try filtering orders by status:\ndb.orders.aggregate([\n  { $match: { status: "delivered" } }\n])`,
  },

  'query-language.agg-core-stages.project': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$project -- Shape Output Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$project</code> controls which fields appear in the output. You can <strong>include</strong> fields (1), <strong>exclude</strong> fields (0), <strong>rename</strong> fields, and <strong>compute</strong> new fields using expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Include / Exclude Rules</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Include mode</strong>: list fields with <code>1</code>. Only those fields (plus <code>_id</code>) appear.</li>
        <li><strong>Exclude mode</strong>: list fields with <code>0</code>. All fields EXCEPT those appear.</li>
        <li><strong>Cannot mix</strong> include and exclude in the same <code>$project</code>, with one exception: you can always explicitly exclude <code>_id: 0</code> alongside includes.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Computed Fields</h3>
      <p class="text-sm text-ink-secondary mb-4">You can create new fields using expressions: <code>{ fullName: { $concat: ["$first", " ", "$last"] } }</code>. Use <code>"$fieldName"</code> to reference existing field values. This is powerful for reshaping documents before further stages.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$project vs $addFields</h3>
      <p class="text-sm text-ink-secondary"><code>$project</code> outputs ONLY the fields you specify. <code>$addFields</code> keeps all existing fields and adds/overwrites the ones you name. Use <code>$addFields</code> when you want to add a computed field without listing every existing field.</p>
    `,
    syntax: `// Include specific fields
{ $project: { name: 1, email: 1 } }
// Output: { _id, name, email }

// Exclude specific fields
{ $project: { scores: 0, tags: 0 } }
// Output: everything EXCEPT scores and tags

// Suppress _id (the only mix allowed)
{ $project: { _id: 0, name: 1, email: 1 } }

// Computed field
{ $project: {
  name: 1,
  totalScore: { $sum: "$scores" },
  city: "$address.city"
} }`,
    examples: [
      {
        title: 'Include only name and email',
        code: `db.users.aggregate([
  { $project: { name: 1, email: 1 } }
])`,
        result: `[
  { _id: "507f..011", name: "Alice Chen", email: "alice@example.com" },
  { _id: "507f..012", name: "Bob Kumar", email: "bob@example.com" },
  ...
]`
      },
      {
        title: 'Computed fields with expressions',
        code: `db.products.aggregate([
  { $project: {
    _id: 0,
    name: 1,
    price: 1,
    discountPrice: { $multiply: ["$price", 0.9] }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, discountPrice: 26.991 },
  { name: "Mechanical Keyboard", price: 149.99, discountPrice: 134.991 },
  ...
]`
      },
      {
        title: 'Flatten nested field into top-level',
        code: `db.users.aggregate([
  { $project: {
    _id: 0,
    name: 1,
    city: "$address.city",
    state: "$address.state"
  }}
])`,
        result: `[
  { name: "Alice Chen", city: "San Francisco", state: "CA" },
  { name: "Bob Kumar", city: "New York", state: "NY" },
  ...
]`
      }
    ],
    gotchas: [
      'You CANNOT mix include (1) and exclude (0) in the same $project. The one exception: _id can always be explicitly set to 0 alongside includes.',
      '$project outputs ONLY the fields you list (in include mode). If you forget a field, it disappears from downstream stages.',
      'Referencing a non-existent field in a computed expression produces null, not an error. Watch for typos in "$fieldName" references.',
      '_id is included by default in include mode. You must explicitly write _id: 0 to suppress it.',
    ],
    challenges: [
      { prompt: 'Project only name, category, and price from products (suppress _id)', hint: 'db.products.aggregate([{ $project: { _id: 0, name: 1, category: 1, price: 1 } }])' },
      { prompt: 'Create a computed field "pricePerReview" (price / reviews) for products', hint: 'db.products.aggregate([{ $project: { name: 1, pricePerReview: { $divide: ["$price", "$reviews"] } } }])' },
    ],
    starterCode: `// $project controls output fields\n// Include only name and price:\ndb.products.aggregate([\n  { $project: { _id: 0, name: 1, price: 1 } }\n])`,
  },

  'query-language.agg-core-stages.group': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$group -- Aggregate by Key</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$group</code> groups documents by a specified <code>_id</code> expression and applies <strong>accumulator</strong> operators to compute values across each group. It is the MongoDB equivalent of SQL's <code>GROUP BY</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Expression</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Single field</strong>: <code>_id: "$category"</code> -- group by category</li>
        <li><strong>null</strong>: <code>_id: null</code> -- all documents in one group (whole-collection aggregate)</li>
        <li><strong>Compound</strong>: <code>_id: { cat: "$category", vendor: "$vendor" }</code> -- group by combination</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Accumulator Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$sum</code> -- sum values or count (<code>$sum: 1</code> counts docs)</li>
        <li><code>$avg</code> -- arithmetic mean</li>
        <li><code>$min</code> / <code>$max</code> -- minimum / maximum value</li>
        <li><code>$first</code> / <code>$last</code> -- first / last value (order depends on prior $sort)</li>
        <li><code>$push</code> -- collect all values into an array</li>
        <li><code>$addToSet</code> -- collect unique values into an array</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$group Destroys the Original Shape</h3>
      <p class="text-sm text-ink-secondary">After <code>$group</code>, the output documents contain ONLY the <code>_id</code> and the accumulator fields you defined. All original fields are gone unless you explicitly accumulate them.</p>
    `,
    syntax: `{ $group: {
  _id: <expression>,          // grouping key
  <field1>: { <accum1>: <expr1> },
  <field2>: { <accum2>: <expr2> },
  ...
} }

// Examples of _id:
_id: "$status"                              // single field
_id: null                                   // everything in one group
_id: { category: "$category", v: "$vendor" } // compound key`,
    examples: [
      {
        title: 'Count and sum orders by status',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    totalRevenue: { $sum: "$total" },
    avgOrder: { $avg: "$total" }
  }}
])`,
        result: `[
  { _id: "delivered", count: 3, totalRevenue: 446.92, avgOrder: 148.97 },
  { _id: "shipped", count: 1, totalRevenue: 699.97, avgOrder: 699.97 },
  { _id: "processing", count: 1, totalRevenue: 349.99, avgOrder: 349.99 },
  { _id: "cancelled", count: 1, totalRevenue: 29.99, avgOrder: 29.99 }
]`
      },
      {
        title: 'Whole-collection aggregate (_id: null)',
        code: `db.products.aggregate([
  { $group: {
    _id: null,
    totalProducts: { $sum: 1 },
    avgPrice: { $avg: "$price" },
    maxPrice: { $max: "$price" },
    allCategories: { $addToSet: "$category" }
  }}
])`,
        result: `[{
  _id: null,
  totalProducts: 8,
  avgPrice: 170.115,
  maxPrice: 599.99,
  allCategories: ["electronics", "sports", "furniture"]
}]`
      },
      {
        title: 'Compound grouping key',
        code: `db.products.aggregate([
  { $group: {
    _id: { category: "$category", vendor: "$vendor" },
    count: { $sum: 1 },
    names: { $push: "$name" }
  }}
])`,
        result: `[
  { _id: { category: "electronics", vendor: "TechCo" }, count: 2,
    names: ["Wireless Mouse", "USB-C Hub"] },
  { _id: { category: "electronics", vendor: "KeyBoard Inc" }, count: 1,
    names: ["Mechanical Keyboard"] },
  ...
]`
      }
    ],
    gotchas: [
      '$group output contains ONLY _id and your accumulator fields. All original document fields are gone. Use $first or $push if you need to preserve them.',
      '$group has a 100MB memory limit by default. Large datasets need { allowDiskUse: true } passed to aggregate(), but this is much slower.',
      '$first and $last depend on document order. Without a preceding $sort, the order is undefined and results are non-deterministic.',
      '$push collects ALL values (including duplicates). Use $addToSet if you want unique values only.',
    ],
    challenges: [
      { prompt: 'Group products by category and find the average price per category', hint: 'db.products.aggregate([{ $group: { _id: "$category", avgPrice: { $avg: "$price" } } }])' },
      { prompt: 'Find the total number of orders and the overall revenue (_id: null)', hint: 'db.orders.aggregate([{ $group: { _id: null, totalOrders: { $sum: 1 }, totalRevenue: { $sum: "$total" } } }])' },
    ],
    starterCode: `// $group aggregates documents by key\n// Count orders by status:\ndb.orders.aggregate([\n  { $group: { _id: "$status", count: { $sum: 1 } } }\n])`,
  },

  'query-language.agg-core-stages.sort': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sort -- Order Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sort</code> orders documents by one or more fields. Use <code>1</code> for ascending and <code>-1</code> for descending. It works the same way as <code>.sort()</code> on a cursor but is used inside a pipeline.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Compound Sort</h3>
      <p class="text-sm text-ink-secondary mb-4">When you specify multiple fields, MongoDB sorts by the first field, then breaks ties with the second, and so on: <code>{ category: 1, price: -1 }</code> sorts by category ascending, then by price descending within each category.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory Limit</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$sort</code> has a <strong>100MB memory limit</strong> by default. If the documents being sorted exceed 100MB in memory, the operation fails. Pass <code>{ allowDiskUse: true }</code> to <code>aggregate()</code> to spill to disk, but expect a significant performance penalty.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$sort and Indexes</h3>
      <p class="text-sm text-ink-secondary">When <code>$sort</code> is at the <strong>beginning</strong> of a pipeline (or immediately after a <code>$match</code>), it can use an index to avoid an in-memory sort. This is called a "non-blocking" sort and has no memory limit. Later in the pipeline, <code>$sort</code> must sort in memory.</p>
    `,
    syntax: `// Ascending
{ $sort: { price: 1 } }

// Descending
{ $sort: { total: -1 } }

// Compound sort
{ $sort: { category: 1, price: -1 } }

// With allowDiskUse for large sorts
db.collection.aggregate([
  { $sort: { createdAt: -1 } }
], { allowDiskUse: true })`,
    examples: [
      {
        title: 'Sort products by price descending',
        code: `db.products.aggregate([
  { $project: { _id: 0, name: 1, price: 1 } },
  { $sort: { price: -1 } }
])`,
        result: `[
  { name: "Standing Desk", price: 599.99 },
  { name: "Noise-Cancelling Headphones", price: 349.99 },
  { name: "Mechanical Keyboard", price: 149.99 },
  { name: "Running Shoes", price: 119.99 },
  ...
]`
      },
      {
        title: 'Compound sort: category asc, then price desc',
        code: `db.products.aggregate([
  { $project: { _id: 0, name: 1, category: 1, price: 1 } },
  { $sort: { category: 1, price: -1 } }
])`,
        result: `[
  { name: "Noise-Cancelling Headphones", category: "electronics", price: 349.99 },
  { name: "Mechanical Keyboard", category: "electronics", price: 149.99 },
  { name: "USB-C Hub", category: "electronics", price: 49.99 },
  { name: "Wireless Mouse", category: "electronics", price: 29.99 },
  { name: "Standing Desk", category: "furniture", price: 599.99 },
  { name: "Running Shoes", category: "sports", price: 119.99 },
  ...
]`
      },
      {
        title: '$group then $sort -- top categories by revenue',
        code: `db.products.aggregate([
  { $group: {
    _id: "$category",
    totalValue: { $sum: "$price" },
    count: { $sum: 1 }
  }},
  { $sort: { totalValue: -1 } }
])`,
        result: `[
  { _id: "electronics", totalValue: 579.96, count: 4 },
  { _id: "furniture", totalValue: 599.99, count: 1 },
  { _id: "sports", totalValue: 180.97, count: 3 }
]`
      }
    ],
    gotchas: [
      '$sort has a 100MB memory limit. Sorting millions of large documents without an index will fail unless you use { allowDiskUse: true }.',
      '$sort at the beginning of a pipeline (or after $match) can use indexes. $sort after $group or $project always sorts in memory.',
      'Compound sort field order matters. { a: 1, b: -1 } is a different sort than { b: -1, a: 1 }.',
      'allowDiskUse: true is passed as an option to aggregate(), NOT inside the $sort stage. Syntax: db.col.aggregate([...], { allowDiskUse: true }).',
    ],
    challenges: [
      { prompt: 'Sort users by loginCount descending to find the most active user', hint: 'db.users.aggregate([{ $project: { _id: 0, name: 1, loginCount: 1 } }, { $sort: { loginCount: -1 } }])' },
      { prompt: 'Group orders by status, sum the totals, then sort by totalRevenue ascending', hint: 'db.orders.aggregate([{ $group: { _id: "$status", totalRevenue: { $sum: "$total" } } }, { $sort: { totalRevenue: 1 } }])' },
    ],
    starterCode: `// $sort orders documents\n// Sort products by price descending:\ndb.products.aggregate([\n  { $sort: { price: -1 } }\n])`,
  },

  'query-language.agg-core-stages.limit-skip': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$limit and $skip -- Pagination</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$limit</code> restricts the number of documents passed to the next stage. <code>$skip</code> skips over a specified number of documents. Together they enable offset-based pagination.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Pagination Pattern</h3>
      <p class="text-sm text-ink-secondary mb-4">Page N with page size S: <code>{ $skip: (N-1) * S }</code> then <code>{ $limit: S }</code>. Always place <code>$sort</code> before <code>$skip/$limit</code> for deterministic results.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The $skip Performance Problem</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$skip</code> does NOT jump ahead -- it <strong>scans and discards</strong> documents. Skipping 100,000 documents means MongoDB reads 100,000 documents and throws them away. At large offsets, this becomes very slow.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range-Based Pagination</h3>
      <p class="text-sm text-ink-secondary">For large datasets, use <strong>range-based pagination</strong> instead: remember the last seen value and use <code>$match: { _id: { $gt: lastSeenId } }</code> with <code>$limit</code>. This uses the index and is O(1) regardless of page number.</p>
    `,
    syntax: `// $limit: pass at most N documents
{ $limit: 5 }

// $skip: skip first N documents
{ $skip: 10 }

// Offset-based pagination (page 3, 10 per page)
db.collection.aggregate([
  { $sort: { createdAt: -1 } },
  { $skip: 20 },     // skip pages 1 & 2
  { $limit: 10 }     // take page 3
])

// Range-based pagination (much faster)
db.collection.aggregate([
  { $match: { _id: { $gt: lastSeenId } } },
  { $sort: { _id: 1 } },
  { $limit: 10 }
])`,
    examples: [
      {
        title: 'Top 3 most expensive products',
        code: `db.products.aggregate([
  { $sort: { price: -1 } },
  { $limit: 3 },
  { $project: { _id: 0, name: 1, price: 1 } }
])`,
        result: `[
  { name: "Standing Desk", price: 599.99 },
  { name: "Noise-Cancelling Headphones", price: 349.99 },
  { name: "Mechanical Keyboard", price: 149.99 }
]`
      },
      {
        title: 'Offset pagination: page 2 (3 per page)',
        code: `db.products.aggregate([
  { $sort: { price: -1 } },
  { $skip: 3 },
  { $limit: 3 },
  { $project: { _id: 0, name: 1, price: 1 } }
])`,
        result: `[
  { name: "Running Shoes", price: 119.99 },
  { name: "USB-C Hub", price: 49.99 },
  { name: "Yoga Mat", price: 35.99 }
]`
      },
      {
        title: 'Range-based: next page after a known _id',
        code: `// After seeing ord003, get next 2 orders
db.orders.aggregate([
  { $match: { _id: { $gt: "ord003" } } },
  { $sort: { _id: 1 } },
  { $limit: 2 }
])`,
        result: `[
  { _id: "ord004", status: "processing", total: 349.99, ... },
  { _id: "ord005", status: "delivered", total: 146.95, ... }
]`
      }
    ],
    gotchas: [
      '$skip scans and discards documents. Skipping 1M docs is just as expensive as reading 1M docs. Avoid large skip values.',
      'Always $sort BEFORE $skip/$limit. Without a sort, document order is undefined and pagination results will be inconsistent.',
      '$limit placed early in a pipeline can dramatically improve performance by reducing documents flowing through later stages.',
      'Range-based pagination (using $match with $gt on an indexed field + $limit) is O(1) and does not degrade with page number, unlike $skip which is O(N).',
    ],
    challenges: [
      { prompt: 'Get the 2 cheapest products using $sort and $limit', hint: 'db.products.aggregate([{ $sort: { price: 1 } }, { $limit: 2 }, { $project: { _id: 0, name: 1, price: 1 } }])' },
      { prompt: 'Write a pipeline for page 2 of users sorted by name (2 per page)', hint: 'db.users.aggregate([{ $sort: { name: 1 } }, { $skip: 2 }, { $limit: 2 }, { $project: { _id: 0, name: 1 } }])' },
    ],
    starterCode: `// $limit and $skip for pagination\n// Get the top 3 products by price:\ndb.products.aggregate([\n  { $sort: { price: -1 } },\n  { $limit: 3 }\n])`,
  },

  'query-language.agg-core-stages.unwind': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unwind -- Flatten Arrays</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unwind</code> deconstructs an array field, outputting <strong>one document per array element</strong>. A document with an array of 5 items becomes 5 separate documents, each with one element from the array in place of the original array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Document Multiplication</h3>
      <p class="text-sm text-ink-secondary mb-4">If you have 100 orders, each with 3 items, unwinding the items array produces 300 documents. This is intentional -- it lets you group, sort, or filter on individual array elements. But be aware of the size explosion.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>preserveNullAndEmptyArrays: true</code> -- keeps documents where the array is null, missing, or empty (outputs them with the field missing). Without this, those documents are silently dropped.</li>
        <li><code>includeArrayIndex: "idx"</code> -- adds a field containing the array index (0-based) of the element.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Pattern: $unwind + $group</h3>
      <p class="text-sm text-ink-secondary">Unwind an array to work with individual elements, then group to aggregate them. Example: unwind order items, then group by product to count how many times each product was ordered.</p>
    `,
    syntax: `// Simple form
{ $unwind: "$arrayField" }

// Full form with options
{ $unwind: {
  path: "$arrayField",
  preserveNullAndEmptyArrays: true,
  includeArrayIndex: "arrayIdx"
} }`,
    examples: [
      {
        title: 'Unwind order items',
        code: `db.orders.aggregate([
  { $match: { _id: "ord001" } },
  { $unwind: "$items" },
  { $project: { _id: 1, item: "$items.name", qty: "$items.qty", price: "$items.price" } }
])`,
        result: `[
  { _id: "ord001", item: "Wireless Mouse", qty: 1, price: 29.99 },
  { _id: "ord001", item: "Mechanical Keyboard", qty: 1, price: 149.99 }
]
// 1 order with 2 items -> 2 documents`
      },
      {
        title: 'Unwind + group: most ordered products',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  { $group: {
    _id: "$items.name",
    timesOrdered: { $sum: "$items.qty" },
    revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } }
  }},
  { $sort: { timesOrdered: -1 } }
])`,
        result: `[
  { _id: "Water Bottle", timesOrdered: 3, revenue: 74.97 },
  { _id: "Yoga Mat", timesOrdered: 2, revenue: 71.98 },
  { _id: "USB-C Hub", timesOrdered: 2, revenue: 99.98 },
  { _id: "Wireless Mouse", timesOrdered: 2, revenue: 59.98 },
  ...
]`
      },
      {
        title: 'preserveNullAndEmptyArrays',
        code: `db.users.aggregate([
  { $project: { name: 1, tags: 1 } },
  { $unwind: {
    path: "$tags",
    preserveNullAndEmptyArrays: true
  }}
])`,
        result: `[
  { _id: "507f..011", name: "Alice Chen", tags: "developer" },
  { _id: "507f..011", name: "Alice Chen", tags: "lead" },
  { _id: "507f..012", name: "Bob Kumar", tags: "developer" },
  ...
  { _id: "507f..017", name: "Grace Patel" },   // tags was [], kept with field missing
  ...
]`
      }
    ],
    gotchas: [
      '$unwind on an empty array ([]) drops the document entirely by default. Use preserveNullAndEmptyArrays: true to keep it.',
      'Document multiplication can be extreme. Unwinding a 1000-element array on 10,000 documents produces 10,000,000 documents. Watch for memory pressure.',
      'If the field does not exist or is null, the document is dropped (like an empty array). preserveNullAndEmptyArrays: true fixes this too.',
      'After $unwind, the array field becomes a scalar. You cannot $unwind the same field twice -- it is no longer an array.',
    ],
    challenges: [
      { prompt: 'Unwind user tags and count how many users have each tag', hint: 'db.users.aggregate([{ $unwind: "$tags" }, { $group: { _id: "$tags", count: { $sum: 1 } } }, { $sort: { count: -1 } }])' },
      { prompt: 'Unwind order items and find the single most expensive line item', hint: 'db.orders.aggregate([{ $unwind: "$items" }, { $sort: { "items.price": -1 } }, { $limit: 1 }, { $project: { _id: 0, orderId: "$_id", item: "$items.name", price: "$items.price" } }])' },
    ],
    starterCode: `// $unwind flattens arrays\n// Unwind order items:\ndb.orders.aggregate([\n  { $unwind: "$items" },\n  { $project: { _id: 0, item: "$items.name", price: "$items.price" } }\n])`,
  },

  'query-language.agg-core-stages.lookup': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$lookup -- Left Outer Join</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$lookup</code> performs a left outer join with another collection in the same database. For each document in the input, it finds all matching documents in the "from" collection and adds them as an array in a new field.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Syntax</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>from</code> -- the collection to join with</li>
        <li><code>localField</code> -- field from the input documents</li>
        <li><code>foreignField</code> -- field from the "from" collection</li>
        <li><code>as</code> -- name of the new array field for the joined documents</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Left Outer Join Semantics</h3>
      <p class="text-sm text-ink-secondary mb-4">If no match is found, the <code>as</code> field is an <strong>empty array</strong> -- the document is still included (not dropped). This is a left outer join, not an inner join.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance</h3>
      <p class="text-sm text-ink-secondary">For each input document, MongoDB runs a query against the "from" collection. An index on the <code>foreignField</code> is critical. Without it, every $lookup triggers a full collection scan on the foreign collection -- once per input document.</p>
    `,
    syntax: `{ $lookup: {
  from: "foreignCollection",
  localField: "fieldInCurrentDoc",
  foreignField: "fieldInForeignDoc",
  as: "outputArrayField"
} }

// The output field is ALWAYS an array, even if
// there is 0 or 1 match.`,
    examples: [
      {
        title: 'Join orders with user data',
        code: `db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "userId",
    foreignField: "_id",
    as: "customer"
  }},
  { $project: {
    _id: 1,
    total: 1,
    status: 1,
    customerName: { $arrayElemAt: ["$customer.name", 0] }
  }}
])`,
        result: `[
  { _id: "ord001", total: 179.98, status: "delivered", customerName: "Alice Chen" },
  { _id: "ord002", total: 119.99, status: "delivered", customerName: "Bob Kumar" },
  { _id: "ord003", total: 699.97, status: "shipped", customerName: "Alice Chen" },
  ...
]`
      },
      {
        title: 'No match produces empty array',
        code: `// If an order has a userId that matches no user:
db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "userId",
    foreignField: "_id",
    as: "customer"
  }},
  { $project: { _id: 1, customer: 1 } }
])`,
        result: `// Matched:  { _id: "ord001", customer: [{ name: "Alice Chen", ... }] }
// No match: { _id: "ordXXX", customer: [] }  // empty array, doc not dropped`
      },
      {
        title: '$lookup + $unwind to flatten the join',
        code: `db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "userId",
    foreignField: "_id",
    as: "customer"
  }},
  { $unwind: "$customer" },
  { $project: {
    _id: 1,
    total: 1,
    customerName: "$customer.name",
    customerCity: "$customer.address.city"
  }}
])`,
        result: `[
  { _id: "ord001", total: 179.98, customerName: "Alice Chen", customerCity: "San Francisco" },
  { _id: "ord002", total: 119.99, customerName: "Bob Kumar", customerCity: "New York" },
  ...
]`
      }
    ],
    gotchas: [
      'The "as" field is ALWAYS an array, even with 0 or 1 match. Use $unwind or $arrayElemAt to extract a single document.',
      'An index on the foreignField is critical for performance. Without it, MongoDB does a COLLSCAN on the foreign collection for every input document.',
      '$lookup can only join collections in the SAME database. Cross-database joins are not supported.',
      'The joined documents are embedded in the output. If each lookup returns many documents, the output can hit the 16MB document size limit.',
    ],
    challenges: [
      { prompt: 'Join orders with users to show each order with the customer name', hint: 'db.orders.aggregate([{ $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "customer" } }, { $project: { _id: 1, total: 1, customerName: { $arrayElemAt: ["$customer.name", 0] } } }])' },
      { prompt: 'Find how many orders each user has by joining then grouping', hint: 'db.users.aggregate([{ $lookup: { from: "orders", localField: "_id", foreignField: "userId", as: "orders" } }, { $project: { _id: 0, name: 1, orderCount: { $size: "$orders" } } }])' },
    ],
    starterCode: `// $lookup joins collections\n// Join orders with users:\ndb.orders.aggregate([\n  { $lookup: {\n    from: "users",\n    localField: "userId",\n    foreignField: "_id",\n    as: "customer"\n  }}\n])`,
  },

  'query-language.agg-core-stages.lookup-correlated': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Correlated $lookup -- Subquery Per Document</h2>
      <p class="text-sm text-ink-secondary mb-4">The correlated form of <code>$lookup</code> uses <code>let</code> to define variables from the input document and <code>pipeline</code> to run a full sub-aggregation on the foreign collection. This is far more flexible than the basic equality-match form.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>let</code> -- declare variables from the input document's fields (prefix with <code>$</code>). These become <code>$$variable</code> inside the pipeline.</li>
        <li><code>pipeline</code> -- an aggregation pipeline run against the "from" collection. Use <code>$expr</code> to reference the <code>$$variables</code>.</li>
        <li>This runs the sub-pipeline <strong>once per input document</strong>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use Correlated $lookup</h3>
      <p class="text-sm text-ink-secondary mb-4">Use it when you need to: filter the joined docs beyond a simple field match, join on a computed expression, run aggregation stages on the joined docs, or limit/sort the joined results.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Implications</h3>
      <p class="text-sm text-ink-secondary">The sub-pipeline executes for <strong>every</strong> input document. With 10,000 input docs and a sub-pipeline doing a $match + $sort, that is 10,000 queries against the foreign collection. Index the fields used in the sub-pipeline's $match. Consider whether denormalization or embedding would be better for read-heavy workloads.</p>
    `,
    syntax: `{ $lookup: {
  from: "foreignCollection",
  let: { localVar: "$localField" },
  pipeline: [
    { $match: {
      $expr: { $eq: ["$foreignField", "$$localVar"] }
    }},
    // additional stages: $project, $sort, $limit, etc.
  ],
  as: "outputArrayField"
} }

// $$variable references the let binding
// $field references the foreign collection's field`,
    examples: [
      {
        title: 'Correlated lookup: user with their recent orders',
        code: `db.users.aggregate([
  { $lookup: {
    from: "orders",
    let: { uid: "$_id" },
    pipeline: [
      { $match: { $expr: { $eq: ["$userId", "$$uid"] } } },
      { $sort: { createdAt: -1 } },
      { $limit: 2 },
      { $project: { _id: 1, total: 1, status: 1 } }
    ],
    as: "recentOrders"
  }},
  { $project: { name: 1, recentOrders: 1 } }
])`,
        result: `[
  { _id: "507f..011", name: "Alice Chen", recentOrders: [
    { _id: "ord003", total: 699.97, status: "shipped" },
    { _id: "ord001", total: 179.98, status: "delivered" }
  ]},
  { _id: "507f..012", name: "Bob Kumar", recentOrders: [
    { _id: "ord002", total: 119.99, status: "delivered" }
  ]},
  ...
]`
      },
      {
        title: 'Filtered lookup: only delivered orders above $100',
        code: `db.users.aggregate([
  { $lookup: {
    from: "orders",
    let: { uid: "$_id" },
    pipeline: [
      { $match: {
        $expr: { $eq: ["$userId", "$$uid"] },
        status: "delivered",
        total: { $gt: 100 }
      }},
      { $project: { _id: 0, total: 1, createdAt: 1 } }
    ],
    as: "bigDeliveredOrders"
  }},
  { $match: { "bigDeliveredOrders.0": { $exists: true } } },
  { $project: { _id: 0, name: 1, bigDeliveredOrders: 1 } }
])`,
        result: `[
  { name: "Alice Chen", bigDeliveredOrders: [
    { total: 179.98, createdAt: "2024-01-15T..." }
  ]},
  { name: "Bob Kumar", bigDeliveredOrders: [
    { total: 119.99, createdAt: "2024-01-18T..." }
  ]},
  { name: "Eve Johnson", bigDeliveredOrders: [
    { total: 146.95, createdAt: "2024-02-14T..." }
  ]}
]`
      }
    ],
    gotchas: [
      'The sub-pipeline runs ONCE PER input document. 10,000 input docs = 10,000 sub-pipeline executions. Always $match to reduce input docs first.',
      'Inside the pipeline, use $$variable (double dollar) to reference let bindings. Single $field references the foreign collection fields.',
      '$expr is required inside $match to compare foreign fields against $$variables. Without $expr, $$variables are not accessible.',
      'Correlated $lookup cannot use indexes on the let variables themselves. The index must be on the foreign collection fields used in the $match inside the sub-pipeline.',
    ],
    challenges: [
      { prompt: 'Use correlated $lookup to find each user with a count of their orders (hint: $group inside the sub-pipeline)', hint: 'db.users.aggregate([{ $lookup: { from: "orders", let: { uid: "$_id" }, pipeline: [{ $match: { $expr: { $eq: ["$userId", "$$uid"] } } }, { $count: "total" }], as: "orderCount" } }, { $project: { name: 1, orders: { $arrayElemAt: ["$orderCount.total", 0] } } }])' },
      { prompt: 'Lookup each user with only their most expensive order', hint: 'db.users.aggregate([{ $lookup: { from: "orders", let: { uid: "$_id" }, pipeline: [{ $match: { $expr: { $eq: ["$userId", "$$uid"] } } }, { $sort: { total: -1 } }, { $limit: 1 }], as: "topOrder" } }, { $project: { name: 1, topOrder: 1 } }])' },
    ],
    starterCode: `// Correlated $lookup: sub-pipeline per document\n// Find each user with their orders:\ndb.users.aggregate([\n  { $lookup: {\n    from: "orders",\n    let: { uid: "$_id" },\n    pipeline: [\n      { $match: { $expr: { $eq: ["$userId", "$$uid"] } } }\n    ],\n    as: "orders"\n  }}\n])`,
  },

  'query-language.agg-core-stages.add-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$addFields / $set -- Add Without Removing</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$addFields</code> adds new fields to documents or overwrites existing ones, <strong>without removing</strong> any existing fields. <code>$set</code> is an exact alias -- they are identical stages with different names (MongoDB 4.2+).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$addFields vs $project</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$project</code> outputs ONLY the fields you specify. Unlisted fields disappear.</li>
        <li><code>$addFields</code> keeps ALL existing fields and adds/overwrites only the ones you name.</li>
        <li>Use <code>$addFields</code> when you want to add a computed field without listing every existing field in a $project.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Overwriting Fields</h3>
      <p class="text-sm text-ink-secondary mb-4">If you name a field that already exists, <code>$addFields</code> replaces its value. This is useful for transforming a field in place: <code>{ $addFields: { price: { $multiply: ["$price", 1.1] } } }</code> increases price by 10%.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Fields</h3>
      <p class="text-sm text-ink-secondary">You can add nested fields using dot notation: <code>{ $addFields: { "address.country": "US" } }</code>.</p>
    `,
    syntax: `// Add a new computed field
{ $addFields: { totalScore: { $sum: "$scores" } } }

// $set is an alias (identical behavior)
{ $set: { totalScore: { $sum: "$scores" } } }

// Overwrite an existing field
{ $addFields: { price: { $multiply: ["$price", 1.1] } } }

// Add multiple fields at once
{ $addFields: {
  fullName: { $concat: ["$first", " ", "$last"] },
  isExpensive: { $gt: ["$price", 100] },
  discountPrice: { $multiply: ["$price", 0.85] }
} }`,
    examples: [
      {
        title: 'Add a computed totalScore field to users',
        code: `db.users.aggregate([
  { $addFields: {
    totalScore: { $sum: "$scores" },
    avgScore: { $avg: "$scores" }
  }},
  { $project: { _id: 0, name: 1, scores: 1, totalScore: 1, avgScore: 1 } }
])`,
        result: `[
  { name: "Alice Chen", scores: [88, 92, 76], totalScore: 256, avgScore: 85.33 },
  { name: "Bob Kumar", scores: [65, 78, 90], totalScore: 233, avgScore: 77.67 },
  { name: "Hank Wilson", scores: [98, 96, 99], totalScore: 293, avgScore: 97.67 },
  ...
]`
      },
      {
        title: 'Add boolean flags for classification',
        code: `db.products.aggregate([
  { $addFields: {
    isExpensive: { $gte: ["$price", 100] },
    inStock: { $gt: ["$stock", 0] }
  }},
  { $project: { _id: 0, name: 1, price: 1, stock: 1, isExpensive: 1, inStock: 1 } }
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, stock: 150, isExpensive: false, inStock: true },
  { name: "USB-C Hub", price: 49.99, stock: 0, isExpensive: false, inStock: false },
  { name: "Standing Desk", price: 599.99, stock: 15, isExpensive: true, inStock: true },
  ...
]`
      },
      {
        title: '$set as an alias for $addFields',
        code: `db.orders.aggregate([
  { $set: {
    itemCount: { $size: "$items" },
    year: { $year: "$createdAt" }
  }},
  { $project: { _id: 1, total: 1, itemCount: 1, year: 1 } }
])`,
        result: `[
  { _id: "ord001", total: 179.98, itemCount: 2, year: 2024 },
  { _id: "ord002", total: 119.99, itemCount: 1, year: 2024 },
  { _id: "ord003", total: 699.97, itemCount: 2, year: 2024 },
  ...
]`
      }
    ],
    gotchas: [
      '$addFields and $set are 100% identical. $set was added in MongoDB 4.2 as a more intuitive name. Use whichever reads better.',
      '$addFields keeps ALL existing fields. $project drops unlisted fields. If you only want to add fields, $addFields is less error-prone.',
      'If you name a field that already exists, $addFields REPLACES it. This is useful but can be a source of bugs if the field name collides unintentionally.',
      '$addFields expressions can reference other fields via "$fieldName", but you CANNOT reference a field you are adding in the same $addFields stage. Chain multiple $addFields stages if one computed field depends on another.',
    ],
    challenges: [
      { prompt: 'Add a "priceCategory" field to products: "budget" if price < 50, "premium" otherwise', hint: 'db.products.aggregate([{ $addFields: { priceCategory: { $cond: { if: { $lt: ["$price", 50] }, then: "budget", else: "premium" } } } }, { $project: { _id: 0, name: 1, price: 1, priceCategory: 1 } }])' },
      { prompt: 'Add an "itemCount" field to each order showing how many items it has', hint: 'db.orders.aggregate([{ $addFields: { itemCount: { $size: "$items" } } }, { $project: { _id: 1, itemCount: 1, total: 1 } }])' },
    ],
    starterCode: `// $addFields adds computed fields\n// Add totalScore to users:\ndb.users.aggregate([\n  { $addFields: { totalScore: { $sum: "$scores" } } },\n  { $project: { _id: 0, name: 1, totalScore: 1 } }\n])`,
  },

  'query-language.agg-core-stages.count-stage': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$count -- Count Pipeline Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$count</code> counts the number of documents at that point in the pipeline and outputs a single document with that count. It is equivalent to <code>{ $group: { _id: null, count: { $sum: 1 } } }</code> followed by <code>{ $project: { _id: 0, count: 1 } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Output</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$count</code> produces exactly <strong>one document</strong> with a single field whose name you specify. If no documents reach the <code>$count</code> stage, it outputs nothing (empty result set).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$count vs countDocuments()</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>countDocuments()</code> is simpler for basic counts. Use <code>$count</code> in a pipeline when you need to count documents after other stages like <code>$match</code>, <code>$unwind</code>, or <code>$group</code> have transformed the data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Position in Pipeline</h3>
      <p class="text-sm text-ink-secondary"><code>$count</code> can appear anywhere in the pipeline. It consumes all input documents and outputs one. Stages after <code>$count</code> receive only that single count document.</p>
    `,
    syntax: `// $count takes a string: the name of the output field
{ $count: "totalDocs" }

// Output: { totalDocs: N }

// Equivalent longhand:
{ $group: { _id: null, totalDocs: { $sum: 1 } } },
{ $project: { _id: 0 } }`,
    examples: [
      {
        title: 'Count active users',
        code: `db.users.aggregate([
  { $match: { active: true } },
  { $count: "activeUsers" }
])`,
        result: `[{ activeUsers: 6 }]`
      },
      {
        title: 'Count products by category, then count categories',
        code: `db.products.aggregate([
  { $group: { _id: "$category" } },
  { $count: "numberOfCategories" }
])`,
        result: `[{ numberOfCategories: 3 }]`
      },
      {
        title: 'Count unique tags across all users',
        code: `db.users.aggregate([
  { $unwind: "$tags" },
  { $group: { _id: "$tags" } },
  { $count: "uniqueTags" }
])`,
        result: `[{ uniqueTags: 6 }]
// developer, lead, manager, reviewer, intern, director`
      }
    ],
    gotchas: [
      '$count outputs ONE document with one field. All original document fields are gone. Any stage after $count only sees that single count document.',
      'If zero documents reach the $count stage, the output is empty (no documents at all), NOT { count: 0 }. Handle this in application code.',
      'The string passed to $count becomes the field name. It cannot be empty, start with $, or contain a dot.',
      '$count is syntactic sugar for $group + $project. If you need both a count and other aggregations (sum, avg), use $group instead.',
    ],
    challenges: [
      { prompt: 'Count how many orders have status "delivered"', hint: 'db.orders.aggregate([{ $match: { status: "delivered" } }, { $count: "deliveredOrders" }])' },
      { prompt: 'Count the number of products priced above $100', hint: 'db.products.aggregate([{ $match: { price: { $gt: 100 } } }, { $count: "expensiveProducts" }])' },
    ],
    starterCode: `// $count counts pipeline documents\n// Count active users:\ndb.users.aggregate([\n  { $match: { active: true } },\n  { $count: "activeUsers" }\n])`,
  },

  'query-language.agg-core-stages.out': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$out -- Write Results to a Collection</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$out</code> writes the aggregation pipeline's output to a specified collection. It <strong>completely replaces</strong> the target collection's contents. If the target collection exists, all its documents are deleted first, then the pipeline results are inserted.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Must Be Last Stage</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$out</code> must be the <strong>last stage</strong> in the pipeline. No stages can follow it. The pipeline returns no documents to the client -- results go to the target collection instead.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Atomic Replacement</h3>
      <p class="text-sm text-ink-secondary mb-4">The replacement is atomic. MongoDB writes to a temporary collection first, then renames it to the target. If the pipeline fails partway, the original collection is untouched. However, once $out succeeds, the old data is gone.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Limitations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Target must be in the <strong>same database</strong> (pre-MongoDB 4.4) or can specify a different database (4.4+).</li>
        <li>Target collection's indexes are preserved, but all documents are replaced.</li>
        <li>Cannot write to a capped collection or a sharded collection.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$out vs $merge</h3>
      <p class="text-sm text-ink-secondary"><code>$out</code> is all-or-nothing: it replaces the entire collection. <code>$merge</code> (MongoDB 4.2+) can insert, update, or replace individual documents. Prefer <code>$merge</code> when you need incremental updates.</p>
    `,
    syntax: `// Simple form: same database
{ $out: "targetCollectionName" }

// Full form (MongoDB 4.4+): different database
{ $out: { db: "otherDb", coll: "targetCollection" } }

// Example pipeline
db.orders.aggregate([
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    total: { $sum: "$total" }
  }},
  { $out: "order_summary" }
])
// Results are in the "order_summary" collection`,
    examples: [
      {
        title: 'Materialize a summary view',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    totalRevenue: { $sum: "$total" }
  }},
  { $sort: { totalRevenue: -1 } },
  { $out: "order_stats" }
])

// Then query the materialized view:
db.order_stats.find({})`,
        result: `// order_stats now contains:
[
  { _id: "shipped", count: 1, totalRevenue: 699.97 },
  { _id: "delivered", count: 3, totalRevenue: 446.92 },
  { _id: "processing", count: 1, totalRevenue: 349.99 },
  { _id: "cancelled", count: 1, totalRevenue: 29.99 }
]`
      },
      {
        title: 'Build a denormalized product report',
        code: `db.products.aggregate([
  { $match: { stock: { $gt: 0 } } },
  { $project: {
    _id: 0,
    name: 1,
    category: 1,
    price: 1,
    stock: 1,
    inventoryValue: { $multiply: ["$price", "$stock"] }
  }},
  { $out: "product_report" }
])`,
        result: `// product_report collection now has all in-stock products
// with a computed inventoryValue field.
// The old product_report contents are GONE.`
      }
    ],
    gotchas: [
      '$out REPLACES the entire target collection. Any existing documents in that collection are deleted. There is no undo.',
      '$out must be the LAST stage in the pipeline. Placing it anywhere else causes an error.',
      'If the pipeline fails (e.g., invalid expression), the original target collection is untouched -- $out writes to a temp collection first, then renames.',
      '$out cannot write to a sharded collection. Use $merge for sharded targets.',
    ],
    challenges: [
      { prompt: 'Create an "electronics_summary" collection with product name, price, and stock for electronics only', hint: 'db.products.aggregate([{ $match: { category: "electronics" } }, { $project: { _id: 0, name: 1, price: 1, stock: 1 } }, { $out: "electronics_summary" }])' },
      { prompt: 'After running $out, query the new collection to see results', hint: 'db.electronics_summary.find({})' },
    ],
    starterCode: `// $out writes pipeline results to a collection\n// WARNING: it REPLACES the target collection!\n// Try a group + out:\ndb.orders.aggregate([\n  { $group: { _id: "$status", count: { $sum: 1 } } },\n  { $out: "status_counts" }\n])`,
  },

  'query-language.agg-core-stages.merge': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$merge -- Flexible Output to a Collection</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$merge</code> (MongoDB 4.2+) writes pipeline results to a collection with fine-grained control over what happens when documents <strong>match</strong> or <strong>don't match</strong> existing documents. Unlike <code>$out</code>, it does NOT replace the entire collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>into</code> -- target collection (string or { db, coll })</li>
        <li><code>on</code> -- field(s) to match output docs against target docs (default: _id)</li>
        <li><code>whenMatched</code> -- what to do when a match exists: "replace", "merge", "keepExisting", "fail", or a pipeline</li>
        <li><code>whenNotMatched</code> -- what to do when no match: "insert", "discard", "fail"</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">whenMatched Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>"replace"</strong> -- replace the entire target document with the pipeline output</li>
        <li><strong>"merge"</strong> -- merge fields from the pipeline output into the target (like $set)</li>
        <li><strong>"keepExisting"</strong> -- keep the target document unchanged</li>
        <li><strong>"fail"</strong> -- throw an error if a match exists</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Incremental Materialized Views</h3>
      <p class="text-sm text-ink-secondary"><code>$merge</code> is ideal for incrementally updating a materialized view. Run the pipeline periodically with <code>whenMatched: "replace"</code> and <code>whenNotMatched: "insert"</code> -- existing summaries are updated, new ones are added, and old ones are preserved.</p>
    `,
    syntax: `{ $merge: {
  into: "targetCollection",        // or { db: "otherDb", coll: "target" }
  on: "_id",                       // match field(s), default: _id
  whenMatched: "replace",          // "replace" | "merge" | "keepExisting" | "fail" | [pipeline]
  whenNotMatched: "insert"         // "insert" | "discard" | "fail"
} }

// Short form (uses defaults: on _id, replace, insert)
{ $merge: { into: "targetCollection" } }`,
    examples: [
      {
        title: 'Upsert order stats (incremental update)',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    totalRevenue: { $sum: "$total" },
    lastUpdated: { $max: "$createdAt" }
  }},
  { $merge: {
    into: "order_stats",
    on: "_id",
    whenMatched: "replace",
    whenNotMatched: "insert"
  }}
])`,
        result: `// order_stats is updated:
// - existing status docs are replaced with fresh counts
// - new statuses are inserted
// - statuses not in this run are LEFT ALONE (not deleted)`
      },
      {
        title: 'Merge with "merge" strategy (partial update)',
        code: `db.products.aggregate([
  { $group: {
    _id: "$category",
    latestPrice: { $max: "$price" },
    updatedAt: { $literal: new Date() }
  }},
  { $merge: {
    into: "category_stats",
    on: "_id",
    whenMatched: "merge",
    whenNotMatched: "insert"
  }}
])`,
        result: `// "merge" strategy:
// - matched docs get latestPrice and updatedAt updated
// - other fields on the target doc are PRESERVED
// - new categories are inserted as new docs`
      },
      {
        title: '$merge to a different database',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $project: { _id: 1, total: 1, userId: 1 } },
  { $merge: {
    into: { db: "analytics", coll: "delivered_orders" },
    on: "_id",
    whenMatched: "replace",
    whenNotMatched: "insert"
  }}
])`,
        result: `// Results written to analytics.delivered_orders
// Can target a different database (MongoDB 4.2+)`
      }
    ],
    gotchas: [
      '$merge does NOT delete documents from the target that are absent from the pipeline output. It only inserts or updates. To remove stale data, handle that separately.',
      'The "on" field must have a unique index in the target collection. If matching on a field other than _id, create a unique index first or $merge will error.',
      'whenMatched: "fail" aborts the entire operation if ANY document matches. Use it to enforce insert-only behavior.',
      '$merge can write to sharded collections (unlike $out). It can also write to a different database. This makes it strictly more flexible than $out.',
    ],
    challenges: [
      { prompt: 'Use $merge to upsert product category stats (count and avg price) into a "category_report" collection', hint: 'db.products.aggregate([{ $group: { _id: "$category", count: { $sum: 1 }, avgPrice: { $avg: "$price" } } }, { $merge: { into: "category_report", on: "_id", whenMatched: "replace", whenNotMatched: "insert" } }])' },
      { prompt: 'Explain the difference: what happens to a doc in category_report that is NOT in the pipeline output? (Answer: nothing -- $merge leaves it alone)', hint: '$merge only touches documents that match or are new. Existing unmatched docs stay. $out would delete everything.' },
    ],
    starterCode: `// $merge writes to a collection with fine control\n// Upsert order stats:\ndb.orders.aggregate([\n  { $group: { _id: "$status", count: { $sum: 1 } } },\n  { $merge: {\n    into: "order_stats",\n    on: "_id",\n    whenMatched: "replace",\n    whenNotMatched: "insert"\n  }}\n])`,
  },

};

export default batch2b;
