// Aggregation Core Stages lesson content
// Keys: "courseId.moduleId.lessonId"
// SKIPPED: pipeline-mental-model (already done)

const aggCoreStages = {

  // ============================================================
  // ALREADY WRITTEN -- empty stub
  // ============================================================
  'query-language.agg-core-stages.pipeline-mental-model': {},

  // ============================================================
  // $match
  // ============================================================

  'query-language.agg-core-stages.match': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$match -- Filter Documents in the Pipeline</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$match</code> filters documents in an aggregation pipeline using the exact same query syntax you already know from <code>find()</code>. It accepts a standard query document with comparison operators (<code>$eq</code>, <code>$gt</code>, <code>$in</code>, etc.), logical operators (<code>$and</code>, <code>$or</code>), element operators, and regex. If you can write a <code>find()</code> filter, you already know how to write a <code>$match</code> stage.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage -- First-Stage Advantage</h3>
      <p class="text-sm text-ink-secondary mb-3">When <code>$match</code> is the <strong>first stage</strong> of a pipeline (or follows only <code>$sort</code>), MongoDB can use indexes to satisfy the filter, just as it does with <code>find()</code>. This is the single most important optimization in aggregation: place <code>$match</code> as early as possible. Once documents pass through a transforming stage like <code>$group</code> or <code>$project</code>, indexes are gone and every subsequent <code>$match</code> must scan all remaining documents in memory.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$match vs find()</h3>
      <p class="text-sm text-ink-secondary mb-3">There are only two minor restrictions: (1) you cannot use the <code>$where</code> operator inside <code>$match</code>, and (2) if <code>$match</code> uses <code>$text</code>, it <strong>must</strong> be the first stage in the pipeline. Everything else -- <code>$regex</code>, dot-notation for nested fields, <code>$elemMatch</code> on arrays -- works identically.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple $match Stages</h3>
      <p class="text-sm text-ink-secondary mb-3">You can and should use multiple <code>$match</code> stages throughout a pipeline. A <code>$match</code> early on reduces the working set for expensive stages like <code>$group</code> or <code>$lookup</code>, and a <code>$match</code> later on can filter the aggregated results. MongoDB's query planner will coalesce adjacent <code>$match</code> stages into a single filter automatically.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Pipeline Optimizer</h3>
      <p class="text-sm text-ink-secondary">The aggregation framework's optimizer can move <code>$match</code> stages earlier in the pipeline when it is safe to do so. For example, if a <code>$match</code> follows a <code>$project</code> and only references fields that were not computed, the optimizer may reorder them. However, you should not rely on this -- explicitly placing <code>$match</code> early is a better habit.</p>
    `,
    syntax: `// $match syntax -- identical to find() filter
db.collection.aggregate([
  { $match: { <query> } }
])

// First stage -- can use indexes
db.orders.aggregate([
  { $match: { status: "shipped", total: { $gte: 100 } } },
  { $group: { _id: "$customerId", spent: { $sum: "$total" } } }
])

// $match with logical operators
db.users.aggregate([
  { $match: {
    $or: [
      { role: "admin" },
      { age: { $gte: 30 }, active: true }
    ]
  }}
])`,
    examples: [
      {
        title: 'Filter active users over 25',
        description: 'Use $match as the first stage to leverage indexes and reduce the working set',
        code: `db.users.aggregate([
  { $match: { active: true, age: { $gt: 25 } } },
  { $project: { name: 1, email: 1, age: 1 } }
])`,
        result: `[
  { _id: ObjectId("...a1"), name: "Alice Chen", email: "alice@example.com", age: 28 },
  { _id: ObjectId("...a3"), name: "Charlie Davis", email: "charlie@example.com", age: 35 },
  { _id: ObjectId("...a5"), name: "Eve Park", email: "eve@example.com", age: 42 }
]`
      },
      {
        title: 'Match with $in on orders',
        description: 'Filter orders by multiple statuses using $in',
        code: `db.orders.aggregate([
  { $match: {
    status: { $in: ["shipped", "delivered"] },
    total: { $gte: 50 }
  }},
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    avgTotal: { $avg: "$total" }
  }}
])`,
        result: `[
  { _id: "shipped", count: 12, avgTotal: 189.50 },
  { _id: "delivered", count: 23, avgTotal: 142.75 }
]`
      },
      {
        title: 'Multiple $match stages in one pipeline',
        description: 'Filter early to reduce docs, then filter aggregated results',
        code: `db.logs.aggregate([
  { $match: { level: "error", timestamp: { $gte: ISODate("2024-01-01") } } },
  { $group: {
    _id: "$service",
    errorCount: { $sum: 1 }
  }},
  { $match: { errorCount: { $gte: 10 } } },
  { $sort: { errorCount: -1 } }
])`,
        result: `[
  { _id: "payment-service", errorCount: 47 },
  { _id: "auth-service", errorCount: 23 },
  { _id: "inventory-service", errorCount: 11 }
]`
      }
    ],
    gotchas: [
      '$match can only use indexes when it is the first stage (or immediately after $sort). After any transforming stage ($group, $project, $unwind), the index advantage is lost.',
      '$text queries MUST appear in the first $match stage of the pipeline. Placing $text in any later $match throws an error.',
      'You cannot use $where inside $match. Use $expr with aggregation expressions instead if you need to compare fields within a document.',
      'An empty $match ({}) passes all documents through unchanged -- it is a no-op. MongoDB will optimize it away but it wastes readability.',
      'When $match follows $unwind, it filters the unwound (flattened) documents, not the originals. The field names and shapes may be different from what you expect.'
    ],
    challenges: [
      { prompt: 'Write a pipeline that finds all orders placed in 2024 with status "pending" and total greater than 200.', hint: 'Use $match with $gte/$lt on the date field and combine with status and total conditions: { $match: { orderDate: { $gte: ISODate("2024-01-01"), $lt: ISODate("2025-01-01") }, status: "pending", total: { $gt: 200 } } }' },
      { prompt: 'Create a pipeline that counts error logs per service, but only for services that have at least 5 errors in the last 30 days.', hint: 'First $match on level:"error" and timestamp range, then $group by $service with $sum:1, then a second $match on count: { $gte: 5 }' },
      { prompt: 'Find users who are either admins or have more than 100 logins, and project only their name and role.', hint: 'Use $or inside $match: { $match: { $or: [ { role: "admin" }, { loginCount: { $gt: 100 } } ] } }' }
    ],
    starterCode: `// $match: Filter documents early in the pipeline\ndb.orders.aggregate([\n  { $match: { status: "shipped", total: { $gte: 100 } } },\n  { $group: {\n    _id: "$customerId",\n    totalSpent: { $sum: "$total" },\n    orderCount: { $sum: 1 }\n  }}\n])`
  },

  // ============================================================
  // $project
  // ============================================================

  'query-language.agg-core-stages.project': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$project -- Shape Your Output Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$project</code> reshapes every document in the pipeline by specifying which fields to include, exclude, or compute. It is the aggregation equivalent of the projection parameter in <code>find()</code>, but far more powerful because you can use any aggregation expression to create computed fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Include / Exclude Rules</h3>
      <p class="text-sm text-ink-secondary mb-3">Set a field to <code>1</code> to include it, or <code>0</code> to exclude it. The critical rule: <strong>you cannot mix includes (1) and excludes (0) in the same $project</strong>, with one exception -- <code>_id</code>. You can always suppress <code>_id: 0</code> alongside includes. If you include any field, all other fields are implicitly excluded (except <code>_id</code>). If you exclude a field, all other fields are implicitly included.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Computed Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">The real power of <code>$project</code> is creating new fields with expressions. You can reference existing fields with <code>"$fieldName"</code>, use arithmetic (<code>$add</code>, <code>$multiply</code>), string operations (<code>$concat</code>, <code>$toUpper</code>), conditionals (<code>$cond</code>, <code>$ifNull</code>), date extraction (<code>$year</code>, <code>$month</code>), and array operations (<code>$size</code>, <code>$arrayElemAt</code>). Each computed field can be as simple or complex as needed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Fields and Renaming</h3>
      <p class="text-sm text-ink-secondary mb-3">You can promote nested fields to top-level: <code>city: "$address.city"</code> creates a top-level <code>city</code> field from the nested value. You can also create nested structures: <code>fullAddress: { $concat: ["$address.city", ", ", "$address.state"] }</code>. This makes <code>$project</code> invaluable for transforming document shapes between stages.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Implications</h3>
      <p class="text-sm text-ink-secondary">A <code>$project</code> that drops large fields (such as embedded arrays or text blobs) early in the pipeline reduces the memory footprint for subsequent stages. However, if you are only including fields, consider whether <code>$addFields</code> or <code>$set</code> is a better fit -- those add fields without removing others, which avoids accidentally dropping fields you need later.</p>
    `,
    syntax: `// Include specific fields (all others excluded except _id)
{ $project: { name: 1, email: 1, age: 1 } }

// Exclude _id alongside includes
{ $project: { _id: 0, name: 1, email: 1 } }

// Exclude specific fields (all others included)
{ $project: { password: 0, internalNotes: 0 } }

// Computed fields
{ $project: {
  name: 1,
  ageGroup: { $cond: {
    if: { $gte: ["$age", 30] },
    then: "senior",
    else: "junior"
  }},
  itemCount: { $size: "$items" },
  fullName: { $concat: ["$firstName", " ", "$lastName"] }
}}

// INVALID -- mixing includes and excludes
{ $project: { name: 1, password: 0 } }  // ERROR!`,
    examples: [
      {
        title: 'Include specific fields and suppress _id',
        description: 'Return only name, email, and role without _id',
        code: `db.users.aggregate([
  { $project: {
    _id: 0,
    name: 1,
    email: 1,
    role: 1
  }}
])`,
        result: `[
  { name: "Alice Chen", email: "alice@example.com", role: "admin" },
  { name: "Bob Smith", email: "bob@example.com", role: "user" },
  { name: "Charlie Davis", email: "charlie@example.com", role: "editor" }
]`
      },
      {
        title: 'Computed fields -- order summary',
        description: 'Create new fields using expressions on existing data',
        code: `db.orders.aggregate([
  { $project: {
    _id: 0,
    orderId: "$_id",
    customer: "$customerId",
    itemCount: { $size: "$items" },
    orderYear: { $year: "$orderDate" },
    isHighValue: { $gte: ["$total", 500] },
    discountedTotal: { $multiply: ["$total", 0.9] }
  }}
])`,
        result: `[
  { orderId: ObjectId("...o1"), customer: "u101", itemCount: 3,
    orderYear: 2024, isHighValue: false, discountedTotal: 134.91 },
  { orderId: ObjectId("...o2"), customer: "u102", itemCount: 5,
    orderYear: 2024, isHighValue: true, discountedTotal: 719.91 }
]`
      },
      {
        title: 'Promote nested fields and rename',
        description: 'Pull nested address fields to top-level',
        code: `db.users.aggregate([
  { $project: {
    _id: 0,
    name: 1,
    city: "$address.city",
    state: "$address.state",
    location: {
      $concat: ["$address.city", ", ", "$address.state"]
    }
  }}
])`,
        result: `[
  { name: "Alice Chen", city: "San Francisco", state: "CA",
    location: "San Francisco, CA" },
  { name: "Bob Smith", city: "Austin", state: "TX",
    location: "Austin, TX" }
]`
      }
    ],
    gotchas: [
      'You CANNOT mix include (1) and exclude (0) in the same $project except for _id. { name: 1, password: 0 } is an error.',
      'If you include specific fields, ALL other fields (except _id) are implicitly excluded. Forgetting to include a field you need later in the pipeline is a common source of "field not found" bugs.',
      'A computed field assigned the value "$fieldName" (a string starting with $) references that field. If you want a literal dollar-sign string, use { $literal: "$price" }.',
      '$project creates a new document shape -- downstream stages see ONLY the projected fields. If a later $group references a field you dropped in $project, it evaluates to null.',
      'Projecting { field: "$nested.deep.path" } on a missing path produces a field with no value (the field is omitted from output), not null. Use $ifNull to provide a default.'
    ],
    challenges: [
      { prompt: 'Project user documents to show only name, age, and a new boolean field "isAdult" that is true if age >= 18.', hint: 'Use $project with a $gte expression: isAdult: { $gte: ["$age", 18] }' },
      { prompt: 'Create a product summary projection that shows name, price, a "priceCategory" field ("cheap" if price < 50, "moderate" if < 200, "expensive" otherwise), and suppress _id.', hint: 'Use nested $cond: priceCategory: { $cond: { if: { $lt: ["$price", 50] }, then: "cheap", else: { $cond: { if: { $lt: ["$price", 200] }, then: "moderate", else: "expensive" } } } }' },
      { prompt: 'Write a pipeline that projects each order with the original total, a 15% tax field, and a grandTotal field that adds them together.', hint: 'Compute tax: { $multiply: ["$total", 0.15] } and grandTotal: { $add: ["$total", { $multiply: ["$total", 0.15] }] }' }
    ],
    starterCode: `// $project: Reshape documents and compute fields\ndb.orders.aggregate([\n  { $project: {\n    _id: 0,\n    customer: "$customerId",\n    total: 1,\n    itemCount: { $size: "$items" },\n    orderYear: { $year: "$orderDate" }\n  }}\n])`
  },

  // ============================================================
  // $group
  // ============================================================

  'query-language.agg-core-stages.group': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$group -- Aggregate Documents by Key</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$group</code> is the heart of the aggregation framework. It groups input documents by a specified <code>_id</code> expression (the group key) and applies <strong>accumulator expressions</strong> to compute values across all documents in each group. It is the equivalent of SQL's <code>GROUP BY</code> clause with aggregate functions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Field (Group Key)</h3>
      <p class="text-sm text-ink-secondary mb-3">The <code>_id</code> field is <strong>required</strong> and defines what you are grouping by. It can be a single field (<code>_id: "$status"</code>), a compound key (<code>_id: { status: "$status", year: { $year: "$orderDate" } }</code>), or <code>null</code> to group all documents into a single result. The output documents use this <code>_id</code> as their identifier.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Accumulators</h3>
      <p class="text-sm text-ink-secondary mb-3">Each output field (other than <code>_id</code>) must use an accumulator operator:
      <code>$sum</code> (total or count), <code>$avg</code> (average), <code>$min</code> / <code>$max</code> (extremes), <code>$first</code> / <code>$last</code> (first/last value in group, order depends on prior <code>$sort</code>), <code>$push</code> (collect into array), and <code>$addToSet</code> (collect unique values). Using a non-accumulator expression in a <code>$group</code> field is an error.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">_id: null -- Aggregate Everything</h3>
      <p class="text-sm text-ink-secondary mb-3">Setting <code>_id: null</code> treats the entire collection (or filtered subset) as a single group. This is how you compute grand totals, overall averages, or collection-wide counts. The output is a single document with <code>_id: null</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory and Performance</h3>
      <p class="text-sm text-ink-secondary"><code>$group</code> must hold state for every distinct group key in memory. By default, this is capped at 100MB. For pipelines that produce millions of unique groups, you must pass <code>{ allowDiskUse: true }</code> to the <code>aggregate()</code> call. Always <code>$match</code> before <code>$group</code> to reduce the number of documents (and therefore groups) processed.</p>
    `,
    syntax: `// Basic $group structure
{ $group: {
  _id: <expression>,            // group key (required)
  <field1>: { <accumulator1>: <expr1> },
  <field2>: { <accumulator2>: <expr2> }
}}

// Common accumulators
{ $group: {
  _id: "$status",
  count:     { $sum: 1 },              // count docs
  totalRev:  { $sum: "$total" },        // sum a field
  avgTotal:  { $avg: "$total" },        // average
  minTotal:  { $min: "$total" },        // minimum
  maxTotal:  { $max: "$total" },        // maximum
  firstDate: { $first: "$orderDate" },  // first value
  lastDate:  { $last: "$orderDate" },   // last value
  customers: { $addToSet: "$customerId" }, // unique values
  allTotals: { $push: "$total" }        // all values
}}

// Grand total -- _id: null
{ $group: { _id: null, totalRevenue: { $sum: "$total" } } }`,
    examples: [
      {
        title: 'Group orders by status',
        description: 'Count orders and sum revenue per status',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$status",
    orderCount: { $sum: 1 },
    totalRevenue: { $sum: "$total" },
    avgOrderValue: { $avg: "$total" }
  }}
])`,
        result: `[
  { _id: "shipped", orderCount: 12, totalRevenue: 2274.00, avgOrderValue: 189.50 },
  { _id: "delivered", orderCount: 23, totalRevenue: 3283.25, avgOrderValue: 142.75 },
  { _id: "pending", orderCount: 8, totalRevenue: 964.00, avgOrderValue: 120.50 },
  { _id: "cancelled", orderCount: 3, totalRevenue: 0, avgOrderValue: 0 }
]`
      },
      {
        title: 'Compound group key -- sales by year and category',
        description: 'Group by multiple fields using a subdocument _id',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  { $group: {
    _id: {
      year: { $year: "$orderDate" },
      category: "$items.category"
    },
    totalSold: { $sum: "$items.quantity" },
    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
  }},
  { $sort: { "_id.year": 1, revenue: -1 } }
])`,
        result: `[
  { _id: { year: 2023, category: "electronics" }, totalSold: 142, revenue: 48250.00 },
  { _id: { year: 2023, category: "clothing" }, totalSold: 305, revenue: 12750.00 },
  { _id: { year: 2024, category: "electronics" }, totalSold: 89, revenue: 31400.00 },
  { _id: { year: 2024, category: "clothing" }, totalSold: 214, revenue: 9850.00 }
]`
      },
      {
        title: 'Grand total with _id: null',
        description: 'Aggregate all documents into a single summary',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $group: {
    _id: null,
    totalOrders: { $sum: 1 },
    totalRevenue: { $sum: "$total" },
    avgOrderValue: { $avg: "$total" },
    uniqueCustomers: { $addToSet: "$customerId" }
  }},
  { $project: {
    _id: 0,
    totalOrders: 1,
    totalRevenue: 1,
    avgOrderValue: { $round: ["$avgOrderValue", 2] },
    customerCount: { $size: "$uniqueCustomers" }
  }}
])`,
        result: `[
  { totalOrders: 43, totalRevenue: 6521.25,
    avgOrderValue: 151.66, customerCount: 28 }
]`
      }
    ],
    gotchas: [
      'Every output field other than _id MUST use an accumulator operator ($sum, $avg, etc.). Writing count: "$total" without an accumulator is an error.',
      '$first and $last depend on document order. Without a preceding $sort, the "first" and "last" values are unpredictable. Always $sort before $group if you rely on $first/$last.',
      '$push collects ALL values including duplicates; $addToSet collects only unique values. Pushing millions of values into an array per group can blow memory limits.',
      'If _id references a field that does not exist on some documents, those documents form a group with _id: null alongside any explicit _id: null group. This can produce unexpected results.',
      'The 100MB memory limit applies per stage. With many distinct group keys and large accumulations ($push of big objects), you may need { allowDiskUse: true } or a $match to reduce input.'
    ],
    challenges: [
      { prompt: 'Group users by role and compute the count, average age, and oldest user (max age) for each role.', hint: 'Use _id: "$role" with accumulators: count: { $sum: 1 }, avgAge: { $avg: "$age" }, maxAge: { $max: "$age" }' },
      { prompt: 'Calculate the grand total revenue, total number of orders, and average order value across all non-cancelled orders.', hint: 'Use $match to exclude cancelled, then $group with _id: null and $sum / $avg accumulators' },
      { prompt: 'Group products by vendor and collect an array of unique categories each vendor sells, plus the total stock.', hint: 'Use _id: "$vendor", categories: { $addToSet: "$category" }, totalStock: { $sum: "$stock" }' }
    ],
    starterCode: `// $group: Aggregate documents by key\ndb.orders.aggregate([\n  { $group: {\n    _id: "$status",\n    count: { $sum: 1 },\n    totalRevenue: { $sum: "$total" },\n    avgValue: { $avg: "$total" }\n  }}\n])`
  },

  // ============================================================
  // $sort
  // ============================================================

  'query-language.agg-core-stages.sort': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sort -- Order Documents in the Pipeline</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sort</code> reorders all documents in the pipeline based on one or more fields. Specify <code>1</code> for ascending order and <code>-1</code> for descending order. When sorting on multiple fields, documents are sorted by the first field, then ties are broken by the second field, and so on -- exactly like SQL's <code>ORDER BY</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary mb-3">When <code>$sort</code> is at the <strong>beginning</strong> of a pipeline (or immediately after <code>$match</code>), MongoDB can use an index to satisfy the sort without loading all documents into memory. If <code>$sort</code> immediately precedes <code>$limit</code>, the optimizer combines them into a "top-k" sort that only keeps the top N documents in memory, dramatically reducing memory usage.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The 100MB Memory Limit</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$sort</code> must hold all documents in memory (or on disk) while sorting. By default, if a sort stage requires more than <strong>100MB of RAM</strong>, the aggregation aborts with an error. To handle larger sorts, pass <code>{ allowDiskUse: true }</code> as an option to the <code>aggregate()</code> method. Disk-based sorting is slower but removes the memory limit.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Stable Sort</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB uses a stable sort only when sorting on an indexed field. For non-indexed fields, the sort may not be stable -- documents with equal sort keys can appear in any order. If you need a deterministic order for documents with equal keys, add a tiebreaker field (like <code>_id</code>) to the sort.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sort Placement Strategy</h3>
      <p class="text-sm text-ink-secondary">Place <code>$sort</code> early when you need index support. Place it <strong>after $group</strong> when you want to order aggregated results (e.g., "top 5 customers by revenue"). Place it <strong>before $group</strong> when you use <code>$first</code> or <code>$last</code> accumulators and need a guaranteed order.</p>
    `,
    syntax: `// $sort syntax
{ $sort: { <field1>: <1 or -1>, <field2>: <1 or -1> } }

// Ascending by age
{ $sort: { age: 1 } }

// Descending by total, then ascending by name
{ $sort: { total: -1, name: 1 } }

// Combined with allowDiskUse for large sorts
db.orders.aggregate(
  [
    { $sort: { total: -1 } },
    { $limit: 100 }
  ],
  { allowDiskUse: true }
)`,
    examples: [
      {
        title: 'Sort users by age descending',
        description: 'Order all users from oldest to youngest',
        code: `db.users.aggregate([
  { $match: { active: true } },
  { $sort: { age: -1 } },
  { $project: { _id: 0, name: 1, age: 1 } }
])`,
        result: `[
  { name: "Frank Miller", age: 52 },
  { name: "Eve Park", age: 42 },
  { name: "Charlie Davis", age: 35 },
  { name: "Alice Chen", age: 28 },
  { name: "Bob Smith", age: 24 }
]`
      },
      {
        title: 'Sort after $group -- top spenders',
        description: 'Group by customer, then sort by total spent descending',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $group: {
    _id: "$customerId",
    totalSpent: { $sum: "$total" },
    orderCount: { $sum: 1 }
  }},
  { $sort: { totalSpent: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "u105", totalSpent: 1842.50, orderCount: 7 },
  { _id: "u101", totalSpent: 1356.00, orderCount: 5 },
  { _id: "u112", totalSpent: 980.75, orderCount: 4 },
  { _id: "u108", totalSpent: 745.25, orderCount: 3 },
  { _id: "u103", totalSpent: 621.00, orderCount: 6 }
]`
      },
      {
        title: 'Multi-field sort with tiebreaker',
        description: 'Sort products by category ascending, then price descending within each category',
        code: `db.products.aggregate([
  { $sort: { category: 1, price: -1, _id: 1 } },
  { $project: { _id: 0, name: 1, category: 1, price: 1 } }
])`,
        result: `[
  { name: "Laptop Pro", category: "electronics", price: 1299.99 },
  { name: "Wireless Mouse", category: "electronics", price: 29.99 },
  { name: "Winter Jacket", category: "clothing", price: 149.99 },
  { name: "Cotton T-Shirt", category: "clothing", price: 19.99 }
]`
      }
    ],
    gotchas: [
      '$sort has a 100MB memory limit by default. If your sort exceeds this, the aggregation fails. Pass { allowDiskUse: true } to the aggregate() method -- not inside the $sort stage.',
      '$sort only uses indexes when it is at the beginning of the pipeline (possibly after $match). After $group, $project, or $unwind, $sort always happens in memory.',
      'The $sort + $limit optimization (top-k sort) only activates when $limit immediately follows $sort with no intervening stages. Inserting a $project between them breaks the optimization.',
      'Sorting on a field that does not exist on all documents places those documents first in ascending order (BSON sort: MinKey < null < numbers). This can produce surprising "empty" results at the top.',
      'MongoDB does not guarantee a stable sort on non-indexed fields. If two documents have the same sort key value, they may appear in different orders across executions. Add _id as a tiebreaker for deterministic results.'
    ],
    challenges: [
      { prompt: 'Find the 10 most expensive products across all categories, sorted by price descending.', hint: 'Pipeline: $sort: { price: -1 } followed by $limit: 10' },
      { prompt: 'Group orders by month, calculate total revenue per month, and sort the results chronologically (oldest month first).', hint: 'Use $group with _id: { $month: "$orderDate" } then $sort: { "_id": 1 }' },
      { prompt: 'Sort logs by level (error first, then warn, then info) and within each level by timestamp descending. Note: custom sort order requires a computed field.', hint: 'Use $addFields with $switch to assign a numeric priority to each level, then $sort by that priority ascending and timestamp descending' }
    ],
    starterCode: `// $sort: Order documents in the pipeline\ndb.orders.aggregate([\n  { $match: { status: "delivered" } },\n  { $group: {\n    _id: "$customerId",\n    totalSpent: { $sum: "$total" }\n  }},\n  { $sort: { totalSpent: -1 } },\n  { $limit: 5 }\n])`
  },

  // ============================================================
  // $limit / $skip
  // ============================================================

  'query-language.agg-core-stages.limit-skip': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$limit and $skip -- Pagination Stages</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$limit</code> restricts the number of documents passed to the next stage, and <code>$skip</code> discards a specified number of documents before passing the rest. Together they form the classic pagination pattern: <code>$sort</code> &#8594; <code>$skip</code> &#8594; <code>$limit</code>. This gives you "page N of results" with a fixed page size.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$limit</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$limit</code> takes a single positive integer and passes that many documents to the next stage, discarding the rest. When placed immediately after <code>$sort</code>, MongoDB optimizes this into a "top-k" sort that only tracks the top N documents in memory instead of sorting the entire dataset. This optimization is critical for performance.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$skip -- The O(n) Problem</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$skip</code> takes a single non-negative integer and discards that many documents. The fundamental problem: <strong>$skip is O(n)</strong>. To skip 10,000 documents, MongoDB must still process and discard all 10,000. Page 1000 of your results requires scanning 999 pages worth of documents. For deep pagination (skip values in the thousands or millions), this becomes unacceptably slow.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range-Based Pagination (The Alternative)</h3>
      <p class="text-sm text-ink-secondary mb-3">Instead of <code>$skip</code>, use <strong>range-based pagination</strong> (also called cursor-based or keyset pagination). Store the last seen sort value, and on the next request use <code>$match</code> to filter documents beyond that point. For example: <code>{ $match: { _id: { $gt: lastSeenId } } }</code> followed by <code>{ $limit: pageSize }</code>. This is O(1) regardless of page depth because the <code>$match</code> uses an index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Combining $skip and $limit</h3>
      <p class="text-sm text-ink-secondary">When used together, always place <code>$skip</code> before <code>$limit</code>. The sequence <code>$sort</code> &#8594; <code>$skip: 20</code> &#8594; <code>$limit: 10</code> means "sort all docs, skip the first 20, take the next 10" -- this gives you page 3 with 10 items per page. Reversing the order (<code>$limit</code> before <code>$skip</code>) would first truncate to 10 docs, then skip some of those 10, which is rarely what you want.</p>
    `,
    syntax: `// $limit: Pass only N documents
{ $limit: <positive integer> }

// $skip: Discard N documents
{ $skip: <non-negative integer> }

// Classic offset pagination (page 3, 10 per page)
db.products.aggregate([
  { $sort: { price: -1 } },
  { $skip: 20 },          // skip pages 1-2 (items 0-19)
  { $limit: 10 }          // take page 3 (items 20-29)
])

// Range-based pagination (preferred)
db.products.aggregate([
  { $match: { price: { $lt: lastSeenPrice } } },
  { $sort: { price: -1 } },
  { $limit: 10 }
])`,
    examples: [
      {
        title: 'Top 5 highest-revenue customers',
        description: '$sort + $limit optimization returns results without sorting all docs',
        code: `db.orders.aggregate([
  { $group: {
    _id: "$customerId",
    totalSpent: { $sum: "$total" }
  }},
  { $sort: { totalSpent: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "u105", totalSpent: 1842.50 },
  { _id: "u101", totalSpent: 1356.00 },
  { _id: "u112", totalSpent: 980.75 },
  { _id: "u108", totalSpent: 745.25 },
  { _id: "u103", totalSpent: 621.00 }
]`
      },
      {
        title: 'Offset pagination -- page 3 of products',
        description: 'Skip 20 items (pages 1-2) and return the next 10',
        code: `db.products.aggregate([
  { $sort: { name: 1 } },
  { $skip: 20 },
  { $limit: 10 },
  { $project: { _id: 0, name: 1, price: 1, category: 1 } }
])`,
        result: `[
  { name: "Mechanical Keyboard", price: 89.99, category: "electronics" },
  { name: "Memory Foam Pillow", price: 34.99, category: "home" },
  { name: "Notebook Set", price: 12.99, category: "stationery" },
  ...7 more items
]`
      },
      {
        title: 'Range-based pagination with cursor',
        description: 'Use the last seen _id to fetch the next page -- O(1) performance',
        code: `// Page 1: no cursor
db.logs.aggregate([
  { $match: { level: "error" } },
  { $sort: { timestamp: -1, _id: -1 } },
  { $limit: 20 }
])
// Client stores last doc's timestamp and _id

// Page 2+: use cursor values
db.logs.aggregate([
  { $match: {
    level: "error",
    $or: [
      { timestamp: { $lt: ISODate("2024-06-15T10:30:00Z") } },
      { timestamp: ISODate("2024-06-15T10:30:00Z"),
        _id: { $lt: ObjectId("665e...last") } }
    ]
  }},
  { $sort: { timestamp: -1, _id: -1 } },
  { $limit: 20 }
])`,
        result: `// Each page returns 20 documents, O(1) regardless of page depth
[
  { _id: ObjectId("665e...21"), level: "error",
    timestamp: ISODate("2024-06-15T10:29:58Z"), ... },
  { _id: ObjectId("665e...22"), level: "error",
    timestamp: ISODate("2024-06-15T10:29:55Z"), ... },
  ...18 more
]`
      }
    ],
    gotchas: [
      '$skip is O(n) -- skipping 1,000,000 documents requires MongoDB to process and discard all 1,000,000. Deep pagination with $skip gets progressively slower as the page number increases.',
      'The $sort + $limit optimization only works when $limit immediately follows $sort. If you place $skip between them ($sort -> $skip -> $limit), the optimizer still coalesces them, but adding a $project in between breaks it.',
      '$limit: 0 is valid and passes zero documents to the next stage (effectively aborting the pipeline). $skip: 0 is also valid and is a no-op.',
      'Without a preceding $sort, $limit and $skip operate on documents in natural order, which is undefined and can change between executions. Always sort before paginating.',
      'For range-based pagination on a compound sort (e.g., price desc then _id asc), the cursor condition is more complex -- you need an $or that handles the tie-breaking correctly.'
    ],
    challenges: [
      { prompt: 'Implement offset pagination that returns page 5 of users (10 per page), sorted by name ascending.', hint: '$sort: { name: 1 } then $skip: 40 then $limit: 10 -- page N means skip (N-1)*pageSize' },
      { prompt: 'Find the 3 most recent error logs and return only the timestamp, service, and message fields.', hint: '$match: { level: "error" }, $sort: { timestamp: -1 }, $limit: 3, $project: { _id: 0, timestamp: 1, service: 1, message: 1 }' },
      { prompt: 'Rewrite the offset pagination query for page 100 (25 per page) of products sorted by price descending using range-based pagination instead. Assume you have lastSeenPrice and lastSeenId.', hint: 'Use $match: { $or: [ { price: { $lt: lastSeenPrice } }, { price: lastSeenPrice, _id: { $lt: lastSeenId } } ] } then $sort then $limit: 25' }
    ],
    starterCode: `// $limit / $skip: Pagination\n// Offset-based (simple but slow at scale)\ndb.products.aggregate([\n  { $sort: { price: -1 } },\n  { $skip: 20 },\n  { $limit: 10 }\n])\n\n// Range-based (fast at any depth)\ndb.products.aggregate([\n  { $match: { price: { $lt: 49.99 } } },  // cursor\n  { $sort: { price: -1 } },\n  { $limit: 10 }\n])`
  },

  // ============================================================
  // $unwind
  // ============================================================

  'query-language.agg-core-stages.unwind': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unwind -- Flatten Arrays into Individual Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unwind</code> deconstructs an array field from each input document, outputting <strong>one document per array element</strong>. If a document has an <code>items</code> array with 3 elements, <code>$unwind</code> produces 3 separate documents, each identical to the original but with the <code>items</code> field holding a single element instead of the full array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Unwind?</h3>
      <p class="text-sm text-ink-secondary mb-3">Arrays are a natural fit for MongoDB's document model, but many aggregation operations (like grouping by array elements or joining on array values) need flat, one-row-per-value data. <code>$unwind</code> is the bridge: it converts nested arrays into a flat stream that other stages can process. A common pattern is <code>$unwind</code> &#8594; <code>$group</code> to compute per-element aggregations (e.g., revenue per line item).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">preserveNullAndEmptyArrays</h3>
      <p class="text-sm text-ink-secondary mb-3">By default, <code>$unwind</code> <strong>drops</strong> documents where the array field is missing, null, or empty (<code>[]</code>). This means your document count can silently decrease. To keep those documents in the output (with the array field set to a missing value), use the option <code>{ preserveNullAndEmptyArrays: true }</code>. This is essential when unwinding optional arrays -- without it, you lose data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">includeArrayIndex</h3>
      <p class="text-sm text-ink-secondary mb-3">The <code>includeArrayIndex</code> option adds a field to each output document that contains the zero-based index of the element within the original array. This is useful when the position in the array carries meaning (e.g., the first item in an order, or a ranking).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Document Explosion</h3>
      <p class="text-sm text-ink-secondary">Be aware that <code>$unwind</code> can dramatically increase the number of documents in the pipeline. If 1,000 documents each have arrays of 50 elements, <code>$unwind</code> produces 50,000 documents. Always <code>$match</code> before <code>$unwind</code> to reduce the input, and consider whether <code>$filter</code> inside <code>$project</code> could achieve the same result without the document explosion.</p>
    `,
    syntax: `// Short form -- just the field path (prefixed with $)
{ $unwind: "$arrayField" }

// Long form -- with options
{ $unwind: {
  path: "$arrayField",
  preserveNullAndEmptyArrays: true,   // keep docs with missing/empty arrays
  includeArrayIndex: "idx"            // adds "idx" field with position
}}`,
    examples: [
      {
        title: 'Unwind order items for per-item analysis',
        description: 'Flatten the items array to compute revenue per product',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  { $group: {
    _id: "$items.productId",
    totalQuantity: { $sum: "$items.quantity" },
    totalRevenue: { $sum: {
      $multiply: ["$items.price", "$items.quantity"]
    }}
  }},
  { $sort: { totalRevenue: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "prod_laptop", totalQuantity: 42, totalRevenue: 54558.00 },
  { _id: "prod_phone", totalQuantity: 78, totalRevenue: 46722.00 },
  { _id: "prod_tablet", totalQuantity: 35, totalRevenue: 17465.00 },
  { _id: "prod_headphones", totalQuantity: 120, totalRevenue: 9576.00 },
  { _id: "prod_keyboard", totalQuantity: 95, totalRevenue: 8455.00 }
]`
      },
      {
        title: 'preserveNullAndEmptyArrays',
        description: 'Keep users who have no tags instead of dropping them',
        code: `// Without preserveNull: users with no tags are DROPPED
db.users.aggregate([
  { $unwind: {
    path: "$tags",
    preserveNullAndEmptyArrays: true
  }},
  { $project: { _id: 0, name: 1, tags: 1 } }
])`,
        result: `[
  { name: "Alice Chen", tags: "developer" },
  { name: "Alice Chen", tags: "lead" },
  { name: "Bob Smith", tags: "user" },
  { name: "Charlie Davis" },            // no tags -- preserved, field absent
  { name: "Diana Lopez", tags: null }   // null tags -- preserved
]`
      },
      {
        title: 'includeArrayIndex to track position',
        description: 'Add the array index as a field to each unwound document',
        code: `db.orders.aggregate([
  { $match: { _id: ObjectId("65e2f3a1b2c3d4e5f6a7b8c1") } },
  { $unwind: {
    path: "$items",
    includeArrayIndex: "itemPosition"
  }},
  { $project: {
    _id: 0,
    itemPosition: 1,
    product: "$items.productId",
    quantity: "$items.quantity",
    price: "$items.price"
  }}
])`,
        result: `[
  { itemPosition: 0, product: "prod_laptop", quantity: 1, price: 1299.00 },
  { itemPosition: 1, product: "prod_mouse", quantity: 2, price: 29.99 },
  { itemPosition: 2, product: "prod_keyboard", quantity: 1, price: 89.99 }
]`
      }
    ],
    gotchas: [
      'By default, $unwind DROPS documents where the array is missing, null, or empty ([]). This is a silent data loss issue -- always consider whether you need preserveNullAndEmptyArrays: true.',
      '$unwind can cause a document explosion. 1,000 docs with 100-element arrays become 100,000 docs. Always $match before $unwind to minimize the blast radius.',
      '$unwind on a non-array field (e.g., a string or number) treats it as a single-element array and passes the document through unchanged. It does NOT throw an error, which can mask bugs.',
      'After $unwind, the unwound field is a scalar value, not an array. If you later $group and want to reassemble the array, use $push to collect values back.',
      'Unwinding a nested array (e.g., "$items.variants") does NOT unwind the parent. You need two $unwind stages: first "$items", then "$items.variants".'
    ],
    challenges: [
      { prompt: 'Unwind the tags array on users and count how many users have each tag. Sort by count descending.', hint: '$unwind: "$tags", then $group: { _id: "$tags", count: { $sum: 1 } }, then $sort: { count: -1 }' },
      { prompt: 'Find the average price per item across all orders. Unwind items, then compute the global average price.', hint: '$unwind: "$items", $group: { _id: null, avgPrice: { $avg: "$items.price" } }' },
      { prompt: 'Unwind order items and include the array index. Find all items that were the first item (index 0) in their order and count them by productId.', hint: '$unwind with includeArrayIndex: "pos", then $match: { pos: 0 }, then $group by "$items.productId"' }
    ],
    starterCode: `// $unwind: Flatten arrays into documents\ndb.orders.aggregate([\n  { $unwind: {\n    path: "$items",\n    preserveNullAndEmptyArrays: false\n  }},\n  { $group: {\n    _id: "$items.productId",\n    totalQuantity: { $sum: "$items.quantity" },\n    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }\n  }},\n  { $sort: { revenue: -1 } }\n])`
  },

  // ============================================================
  // $lookup (basic)
  // ============================================================

  'query-language.agg-core-stages.lookup': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$lookup -- Left Outer Join</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$lookup</code> performs a <strong>left outer join</strong> between the current collection and another collection in the same database. For each input document, it finds all matching documents in the "from" collection and adds them as an array field. This is the closest thing MongoDB has to a SQL <code>LEFT JOIN</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Basic Equality Match</h3>
      <p class="text-sm text-ink-secondary mb-3">The basic form matches a local field against a foreign field: <code>{ from: "foreignCollection", localField: "myField", foreignField: "theirField", as: "resultArray" }</code>. For each input document, MongoDB searches the "from" collection for documents where <code>foreignField</code> equals <code>localField</code>. All matches are placed into the <code>as</code> array. If no matches are found, the array is empty (<code>[]</code>) -- this is the "left outer" behavior.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Result is Always an Array</h3>
      <p class="text-sm text-ink-secondary mb-3">Even when you expect exactly one match (like looking up a user by their <code>_id</code>), the result is an array. You will typically follow <code>$lookup</code> with <code>$unwind</code> on the <code>as</code> field to flatten it into a single embedded document, or use <code>{ $arrayElemAt: ["$resultArray", 0] }</code> in a <code>$project</code> to extract the first element.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Considerations</h3>
      <p class="text-sm text-ink-secondary mb-3">For each input document, <code>$lookup</code> executes a query against the "from" collection. An <strong>index on the foreignField</strong> of the target collection is critical -- without it, every lookup is a collection scan. Also, <code>$match</code> before <code>$lookup</code> to reduce the number of lookups. 10,000 input documents = 10,000 queries against the foreign collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sharding Restriction</h3>
      <p class="text-sm text-ink-secondary">The "from" collection (the one you are joining to) <strong>cannot be sharded</strong> in the basic equality form of <code>$lookup</code>. The primary (local) collection can be sharded. If you need to join to a sharded collection, use the correlated subquery form with a pipeline.</p>
    `,
    syntax: `// Basic $lookup (equality match)
{ $lookup: {
  from: "foreignCollection",     // collection to join
  localField: "myField",         // field in input documents
  foreignField: "theirField",    // field in "from" collection
  as: "resultArrayName"          // output array field name
}}

// Typical pattern: $lookup + $unwind (1:1 join)
db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "customerId",
    foreignField: "_id",
    as: "customer"
  }},
  { $unwind: "$customer" }   // flatten array to single doc
])`,
    examples: [
      {
        title: 'Join orders with user details',
        description: 'Look up the customer document for each order',
        code: `db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "customerId",
    foreignField: "_id",
    as: "customer"
  }},
  { $unwind: "$customer" },
  { $project: {
    _id: 0,
    orderId: "$_id",
    total: 1,
    status: 1,
    customerName: "$customer.name",
    customerEmail: "$customer.email"
  }}
])`,
        result: `[
  { orderId: ObjectId("...o1"), total: 149.90, status: "shipped",
    customerName: "Alice Chen", customerEmail: "alice@example.com" },
  { orderId: ObjectId("...o2"), total: 799.90, status: "delivered",
    customerName: "Bob Smith", customerEmail: "bob@example.com" }
]`
      },
      {
        title: 'Join products with their orders',
        description: 'Find all orders containing each product',
        code: `db.products.aggregate([
  { $lookup: {
    from: "orders",
    localField: "_id",
    foreignField: "items.productId",
    as: "orderHistory"
  }},
  { $project: {
    _id: 0,
    name: 1,
    price: 1,
    timesOrdered: { $size: "$orderHistory" }
  }},
  { $sort: { timesOrdered: -1 } }
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, timesOrdered: 34 },
  { name: "USB-C Cable", price: 12.99, timesOrdered: 28 },
  { name: "Laptop Pro", price: 1299.99, timesOrdered: 15 },
  { name: "Mechanical Keyboard", price: 89.99, timesOrdered: 12 }
]`
      },
      {
        title: 'Left outer join -- orders with no matching user',
        description: 'Empty array when no match is found (orphan orders)',
        code: `db.orders.aggregate([
  { $lookup: {
    from: "users",
    localField: "customerId",
    foreignField: "_id",
    as: "customer"
  }},
  { $match: { customer: { $size: 0 } } },
  { $project: {
    _id: 1,
    customerId: 1,
    total: 1,
    customer: 1
  }}
])`,
        result: `// Orders whose customerId has no match in users
[
  { _id: ObjectId("...o9"), customerId: "u_deleted_42",
    total: 67.50, customer: [] },
  { _id: ObjectId("...o14"), customerId: "u_legacy_07",
    total: 230.00, customer: [] }
]`
      }
    ],
    gotchas: [
      'The "as" field is ALWAYS an array, even for 1:1 relationships. Use $unwind or $arrayElemAt to flatten it to a single document.',
      'An index on the foreignField in the "from" collection is critical for performance. Without it, each input document triggers a full collection scan on the foreign collection.',
      'If localField is missing on an input document, $lookup matches documents in the "from" collection where foreignField is also missing or null. This can produce unexpected matches.',
      'The "from" collection cannot be sharded in the basic equality form of $lookup. The input (local) collection can be sharded.',
      '$lookup adds the ENTIRE matched foreign document(s) to each input document. If foreign documents are large, the 16MB document size limit can be exceeded. Use a subsequent $project to trim the joined data.'
    ],
    challenges: [
      { prompt: 'Join each order with its customer data from the users collection. Return orderId, total, customerName, and customerEmail.', hint: '$lookup: { from: "users", localField: "customerId", foreignField: "_id", as: "customer" }, then $unwind and $project' },
      { prompt: 'Find all users who have never placed an order (no matching document in orders). Return their name and email.', hint: '$lookup orders by user _id, then $match where the joined array $size is 0' },
      { prompt: 'For each product, look up all log entries that mention its productId and count how many log entries reference it.', hint: '$lookup: { from: "logs", localField: "_id", foreignField: "metadata.productId", as: "logEntries" }, then $project with $size' }
    ],
    starterCode: `// $lookup: Left outer join to another collection\ndb.orders.aggregate([\n  { $lookup: {\n    from: "users",\n    localField: "customerId",\n    foreignField: "_id",\n    as: "customer"\n  }},\n  { $unwind: "$customer" },\n  { $project: {\n    _id: 0,\n    total: 1,\n    status: 1,\n    customerName: "$customer.name"\n  }}\n])`
  },

  // ============================================================
  // $lookup (correlated / pipeline form)
  // ============================================================

  'query-language.agg-core-stages.lookup-correlated': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Correlated $lookup -- Pipeline Form with let/pipeline</h2>
      <p class="text-sm text-ink-secondary mb-4">The correlated (pipeline) form of <code>$lookup</code> replaces the simple <code>localField</code>/<code>foreignField</code> equality match with a <strong>full aggregation pipeline</strong> that runs against the "from" collection for each input document. This unlocks complex join conditions, filtering, projecting, and even nested lookups within the join.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The let / pipeline Pattern</h3>
      <p class="text-sm text-ink-secondary mb-3">Use <code>let</code> to declare variables from the input document that the sub-pipeline can reference. Inside the pipeline, reference these variables with double-dollar syntax: <code>$$variableName</code>. You must use <code>$expr</code> to compare a pipeline field against a <code>$$variable</code> -- regular query operators cannot reference variables. The pattern is: <code>$expr: { $eq: ["$foreignField", "$$localVar"] }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">More Flexible, More Powerful</h3>
      <p class="text-sm text-ink-secondary mb-3">With a sub-pipeline you can: (1) filter the foreign collection with conditions beyond simple equality, (2) project only the fields you need from the foreign collection (reducing document size), (3) sort and limit the joined results, (4) perform additional lookups or computations within the join. This is far more expressive than the basic form.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Trade-offs</h3>
      <p class="text-sm text-ink-secondary mb-3">The correlated form runs the sub-pipeline <strong>once per input document</strong>. For 10,000 input documents, the sub-pipeline executes 10,000 times. Index the fields used in the sub-pipeline's <code>$match</code> stage. Also, because of this per-document execution, correlated lookups are inherently slower than the basic equality form when a simple field match would suffice. Use the basic form when you can.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sharded Collection Support</h3>
      <p class="text-sm text-ink-secondary">Unlike the basic equality <code>$lookup</code>, the pipeline form <strong>can</strong> join to sharded collections (starting in MongoDB 5.1). This makes it the required form when you need to look up data from a sharded collection.</p>
    `,
    syntax: `// Correlated $lookup with let/pipeline
{ $lookup: {
  from: "foreignCollection",
  let: {
    localVar1: "$localField1",
    localVar2: "$localField2"
  },
  pipeline: [
    { $match: {
      $expr: {
        $and: [
          { $eq: ["$foreignField", "$$localVar1"] },
          { $gte: ["$someDate", "$$localVar2"] }
        ]
      }
    }},
    { $project: { _id: 0, fieldA: 1, fieldB: 1 } },
    { $sort: { fieldA: -1 } },
    { $limit: 5 }
  ],
  as: "resultArray"
}}`,
    examples: [
      {
        title: 'Lookup recent orders for each user',
        description: 'Join only orders from the last 90 days, sorted by date',
        code: `db.users.aggregate([
  { $lookup: {
    from: "orders",
    let: { userId: "$_id" },
    pipeline: [
      { $match: {
        $expr: { $eq: ["$customerId", "$$userId"] },
        orderDate: { $gte: ISODate("2024-04-01") }
      }},
      { $sort: { orderDate: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, total: 1, status: 1, orderDate: 1 } }
    ],
    as: "recentOrders"
  }},
  { $project: { name: 1, email: 1, recentOrders: 1 } }
])`,
        result: `[
  { _id: ObjectId("...u1"), name: "Alice Chen", email: "alice@example.com",
    recentOrders: [
      { total: 299.90, status: "delivered", orderDate: ISODate("2024-06-10") },
      { total: 89.99, status: "shipped", orderDate: ISODate("2024-05-22") }
    ]
  },
  { _id: ObjectId("...u2"), name: "Bob Smith", email: "bob@example.com",
    recentOrders: [] }
]`
      },
      {
        title: 'Complex join condition -- range match',
        description: 'Find logs generated within 1 hour of each order placement',
        code: `db.orders.aggregate([
  { $lookup: {
    from: "logs",
    let: {
      orderTime: "$orderDate",
      orderEnd: { $add: ["$orderDate", 3600000] }  // +1 hour
    },
    pipeline: [
      { $match: {
        $expr: {
          $and: [
            { $gte: ["$timestamp", "$$orderTime"] },
            { $lte: ["$timestamp", "$$orderEnd"] }
          ]
        },
        service: "order-service"
      }},
      { $project: { _id: 0, level: 1, message: 1, timestamp: 1 } }
    ],
    as: "relatedLogs"
  }},
  { $project: {
    _id: 0,
    orderId: "$_id",
    orderDate: 1,
    logCount: { $size: "$relatedLogs" }
  }}
])`,
        result: `[
  { orderId: ObjectId("...o1"), orderDate: ISODate("2024-06-10T14:30:00Z"),
    logCount: 5 },
  { orderId: ObjectId("...o2"), orderDate: ISODate("2024-06-10T15:45:00Z"),
    logCount: 3 }
]`
      },
      {
        title: 'Nested lookup with aggregation in sub-pipeline',
        description: 'For each user, find their orders and compute total spent in the sub-pipeline',
        code: `db.users.aggregate([
  { $lookup: {
    from: "orders",
    let: { userId: "$_id" },
    pipeline: [
      { $match: {
        $expr: { $eq: ["$customerId", "$$userId"] },
        status: { $ne: "cancelled" }
      }},
      { $group: {
        _id: null,
        totalSpent: { $sum: "$total" },
        orderCount: { $sum: 1 },
        avgOrder: { $avg: "$total" }
      }},
      { $project: { _id: 0 } }
    ],
    as: "orderStats"
  }},
  { $unwind: { path: "$orderStats", preserveNullAndEmptyArrays: true } },
  { $project: {
    _id: 0,
    name: 1,
    totalSpent: { $ifNull: ["$orderStats.totalSpent", 0] },
    orderCount: { $ifNull: ["$orderStats.orderCount", 0] }
  }}
])`,
        result: `[
  { name: "Alice Chen", totalSpent: 1356.00, orderCount: 5 },
  { name: "Bob Smith", totalSpent: 449.75, orderCount: 3 },
  { name: "Charlie Davis", totalSpent: 0, orderCount: 0 }
]`
      }
    ],
    gotchas: [
      'Variables declared in "let" are referenced with $$ (double dollar) inside the sub-pipeline: $$userId, not $userId. Using single $ references a field in the foreign collection.',
      'You MUST use $expr inside $match to compare foreign fields against $$variables. A regular match like { customerId: "$$userId" } does NOT resolve the variable -- it matches the literal string "$$userId".',
      'The sub-pipeline runs once per input document. 10,000 input documents = 10,000 sub-pipeline executions. This is inherently slower than the basic equality form -- use the basic form when a simple field match suffices.',
      'If the sub-pipeline returns zero documents, the "as" array is empty ([]). Use preserveNullAndEmptyArrays in a subsequent $unwind, or $ifNull in $project, to handle the empty case.',
      'Variables in "let" are evaluated once per input document. You cannot reference fields added by earlier stages in the sub-pipeline from let -- let captures the input document as-is.'
    ],
    challenges: [
      { prompt: 'For each user, look up their 3 most recent orders (sorted by orderDate descending) and include only the total and status fields.', hint: 'Use let: { uid: "$_id" }, then in the pipeline: $match with $expr for customerId, $sort by orderDate: -1, $limit: 3, $project for total and status' },
      { prompt: 'For each product, find orders placed in 2024 that contain that product in their items array, and count them.', hint: 'Use let: { pid: "$_id" } and in the pipeline: $match with $expr: { $in: ["$$pid", "$items.productId"] } and the date range, then $count' },
      { prompt: 'Join users with their error logs from the last 7 days. For each user, compute the total number of errors in the sub-pipeline itself.', hint: 'Use let: { uid: "$_id" }, pipeline with $match on userId and timestamp range, then $group: { _id: null, errorCount: { $sum: 1 } }' }
    ],
    starterCode: `// Correlated $lookup: Sub-pipeline with let/$$variables\ndb.users.aggregate([\n  { $lookup: {\n    from: "orders",\n    let: { userId: "$_id" },\n    pipeline: [\n      { $match: {\n        $expr: { $eq: ["$customerId", "$$userId"] }\n      }},\n      { $sort: { orderDate: -1 } },\n      { $limit: 3 },\n      { $project: { _id: 0, total: 1, status: 1, orderDate: 1 } }\n    ],\n    as: "recentOrders"\n  }}\n])`
  },

  // ============================================================
  // $addFields / $set
  // ============================================================

  'query-language.agg-core-stages.add-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$addFields / $set -- Add or Overwrite Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$addFields</code> adds new fields to documents or overwrites existing ones. Unlike <code>$project</code>, it does <strong>not remove</strong> any other fields -- all existing fields pass through unchanged. <code>$set</code> is an exact alias for <code>$addFields</code>, introduced in MongoDB 4.2 to align with <code>$unset</code>. They are completely interchangeable; <code>$set</code> is the preferred name in modern code.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$set vs $project</h3>
      <p class="text-sm text-ink-secondary mb-3">This is a critical distinction. <code>$project</code> outputs <em>only</em> the fields you specify (plus <code>_id</code>). <code>$set</code>/<code>$addFields</code> outputs <em>all existing fields</em> plus whatever you add. Use <code>$set</code> when you want to enrich documents with computed values without worrying about losing fields. Use <code>$project</code> when you want to reshape the document and control exactly which fields appear.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Overwriting Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">If you <code>$set</code> a field that already exists, the new value replaces the old one. This is how you transform fields in-place: <code>{ $set: { price: { $multiply: ["$price", 1.1] } } }</code> increases the price by 10%. The original <code>price</code> is overwritten with the computed value for downstream stages.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">You can set nested fields using dot notation: <code>{ $set: { "address.zip": "94102" } }</code>. If the parent object does not exist, MongoDB creates it. You can also set multiple fields in a single <code>$set</code> stage: <code>{ $set: { fieldA: exprA, fieldB: exprB, fieldC: exprC } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Common patterns include: adding a computed <code>totalWithTax</code> field, normalizing a field (lowercasing emails), adding a boolean flag based on a condition, or enriching documents with derived data before a <code>$group</code> or <code>$match</code> that depends on the new field.</p>
    `,
    syntax: `// $addFields (original name)
{ $addFields: {
  <newField1>: <expression1>,
  <newField2>: <expression2>
}}

// $set (preferred alias since 4.2, identical behavior)
{ $set: {
  <newField1>: <expression1>,
  <newField2>: <expression2>
}}

// Examples
{ $set: {
  totalWithTax: { $multiply: ["$total", 1.08] },
  itemCount: { $size: "$items" },
  isHighValue: { $gte: ["$total", 500] },
  "address.country": "US"
}}`,
    examples: [
      {
        title: 'Add computed fields to orders',
        description: '$set adds fields while keeping ALL existing fields intact',
        code: `db.orders.aggregate([
  { $set: {
    totalWithTax: { $round: [{ $multiply: ["$total", 1.08] }, 2] },
    itemCount: { $size: "$items" },
    isHighValue: { $gte: ["$total", 500] }
  }},
  { $project: {
    _id: 0, total: 1, totalWithTax: 1,
    itemCount: 1, isHighValue: 1
  }}
])`,
        result: `[
  { total: 149.90, totalWithTax: 161.89, itemCount: 3, isHighValue: false },
  { total: 799.90, totalWithTax: 863.89, itemCount: 5, isHighValue: true },
  { total: 34.99, totalWithTax: 37.79, itemCount: 1, isHighValue: false }
]`
      },
      {
        title: 'Overwrite an existing field',
        description: 'Transform the email field to lowercase in-place',
        code: `db.users.aggregate([
  { $set: {
    email: { $toLower: "$email" },
    name: { $trim: { input: "$name" } },
    ageGroup: { $cond: {
      if: { $gte: ["$age", 30] },
      then: "senior",
      else: "junior"
    }}
  }},
  { $project: { _id: 0, name: 1, email: 1, age: 1, ageGroup: 1 } }
])`,
        result: `[
  { name: "Alice Chen", email: "alice@example.com", age: 28, ageGroup: "junior" },
  { name: "Bob Smith", email: "bob@example.com", age: 35, ageGroup: "senior" },
  { name: "Charlie Davis", email: "charlie@example.com", age: 42, ageGroup: "senior" }
]`
      },
      {
        title: 'Set nested fields and provide defaults',
        description: 'Add nested fields and handle missing values with $ifNull',
        code: `db.products.aggregate([
  { $set: {
    "metrics.pricePerUnit": {
      $round: [{ $divide: ["$price", { $ifNull: ["$unitsPerPack", 1] }] }, 2]
    },
    "metrics.inStock": { $gt: ["$stock", 0] },
    displayName: {
      $concat: ["$name", " (", { $ifNull: ["$vendor", "Unknown"] }, ")"]
    }
  }},
  { $project: {
    _id: 0, displayName: 1, price: 1, metrics: 1
  }}
])`,
        result: `[
  { displayName: "Laptop Pro (TechPro)", price: 1299.99,
    metrics: { pricePerUnit: 1299.99, inStock: true } },
  { displayName: "Pack of Pens (Unknown)", price: 9.99,
    metrics: { pricePerUnit: 1.00, inStock: true } }
]`
      }
    ],
    gotchas: [
      '$set/$addFields does NOT remove existing fields -- all original fields pass through. If you want to remove fields, use $unset or $project with exclusions.',
      '$set is an alias for $addFields, not for $project. Using $set to "include" fields does not exclude others. Confusing $set with $project is a common beginner mistake.',
      'Setting a field to a missing path (e.g., $set: { x: "$nonexistent" }) results in the field being absent from the output, not set to null. Use $ifNull for defaults.',
      'You can $set multiple fields in a single stage. There is no need for multiple $set stages in a row unless a later field depends on an earlier computed field from the same stage (which does work -- fields are computed in order).',
      'Overwriting _id with $set is allowed in the pipeline but the new _id only affects downstream stages. The original _id is still used for the source document. Overwriting _id can cause confusion in $out or $merge.'
    ],
    challenges: [
      { prompt: 'Add a "daysSinceJoined" field to each user document, computed from joinedAt to the current date.', hint: 'Use $set: { daysSinceJoined: { $dateDiff: { startDate: "$joinedAt", endDate: "$$NOW", unit: "day" } } }' },
      { prompt: 'Add an "orderSummary" string field to each order in the format "N items, $X.XX total".', hint: 'Use $set with $concat: [ { $toString: { $size: "$items" } }, " items, $", { $toString: "$total" }, " total" ]' },
      { prompt: 'For products, add a "stockStatus" field: "out" if stock is 0, "low" if stock < 10, "ok" otherwise. Use $switch.', hint: '$set: { stockStatus: { $switch: { branches: [ { case: { $eq: ["$stock", 0] }, then: "out" }, { case: { $lt: ["$stock", 10] }, then: "low" } ], default: "ok" } } }' }
    ],
    starterCode: `// $set / $addFields: Add or overwrite fields\ndb.orders.aggregate([\n  { $set: {\n    totalWithTax: { $multiply: ["$total", 1.08] },\n    itemCount: { $size: "$items" },\n    isHighValue: { $gte: ["$total", 500] }\n  }}\n])`
  },

  // ============================================================
  // $count
  // ============================================================

  'query-language.agg-core-stages.count-stage': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$count -- Count Documents in the Pipeline</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$count</code> returns a single document containing one field: the count of documents that reached that stage. You specify the name of the output field as a string argument. It is syntactic sugar for <code>{ $group: { _id: null, count: { $sum: 1 } } }</code> followed by <code>{ $project: { _id: 0 } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax</h3>
      <p class="text-sm text-ink-secondary mb-3">The syntax is minimal: <code>{ $count: "fieldName" }</code>. The output is a single document <code>{ fieldName: N }</code>. If zero documents reach the <code>$count</code> stage, the pipeline returns <strong>no documents at all</strong> (not a document with count 0). This is a subtle but important behavior to handle in your application code.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$count vs countDocuments()</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>countDocuments()</code> is a collection-level method that counts documents matching a filter. <code>$count</code> is a pipeline stage that counts whatever documents have survived all preceding stages (filters, groups, unwinds, etc.). Use <code>$count</code> when you need to count the results of a multi-stage pipeline. Use <code>countDocuments()</code> for simple filter-and-count.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use $count</h3>
      <p class="text-sm text-ink-secondary mb-3">Use <code>$count</code> at the end of a pipeline to answer questions like "how many distinct customers ordered in June?", "how many products have zero stock?", or "how many groups from my $group have more than 10 members?". It is especially useful after <code>$group</code> to count the number of unique groups.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Equivalent Long Form</h3>
      <p class="text-sm text-ink-secondary"><code>{ $count: "total" }</code> is equivalent to <code>{ $group: { _id: null, total: { $sum: 1 } } }, { $project: { _id: 0 } }</code>. The long form is useful when you need additional accumulators (sum, avg) alongside the count.</p>
    `,
    syntax: `// $count syntax -- single string argument
{ $count: "<outputFieldName>" }

// The output is ONE document
// { outputFieldName: <number> }

// Equivalent long form
{ $group: { _id: null, total: { $sum: 1 } } },
{ $project: { _id: 0 } }

// Full pipeline example
db.orders.aggregate([
  { $match: { status: "pending" } },
  { $count: "pendingOrders" }
])
// => { pendingOrders: 8 }`,
    examples: [
      {
        title: 'Count active users',
        description: 'Count how many users have active: true',
        code: `db.users.aggregate([
  { $match: { active: true } },
  { $count: "activeUserCount" }
])`,
        result: `[
  { activeUserCount: 42 }
]`
      },
      {
        title: 'Count distinct customers who ordered in 2024',
        description: 'Group by customerId first, then count the groups',
        code: `db.orders.aggregate([
  { $match: {
    orderDate: {
      $gte: ISODate("2024-01-01"),
      $lt: ISODate("2025-01-01")
    }
  }},
  { $group: { _id: "$customerId" } },
  { $count: "uniqueCustomers2024" }
])`,
        result: `[
  { uniqueCustomers2024: 28 }
]`
      },
      {
        title: 'Count products with low stock',
        description: 'Count products where stock is less than 10',
        code: `db.products.aggregate([
  { $match: { stock: { $lt: 10, $gt: 0 } } },
  { $count: "lowStockProducts" }
])`,
        result: `[
  { lowStockProducts: 7 }
]`
      }
    ],
    gotchas: [
      'If ZERO documents reach the $count stage, the pipeline returns an empty result set -- not a document with count 0. Your application code must handle the empty array case.',
      'The argument to $count must be a non-empty string and cannot start with $ or contain a dot (.). These are reserved characters.',
      '$count consumes all input documents and outputs exactly one document. Any stages after $count only see that single document. You cannot "continue" the pipeline with the original documents after $count.',
      '$count does not use indexes directly. Its performance depends on how efficiently preceding stages ($match, $group) filter and process documents. Always $match before $count.',
      'For simple "count documents matching a filter" queries, countDocuments() is more efficient than a pipeline with $match + $count because it can use count-specific optimizations.'
    ],
    challenges: [
      { prompt: 'Count how many orders have a total greater than 500.', hint: '$match: { total: { $gt: 500 } } followed by $count: "highValueOrders"' },
      { prompt: 'Find how many distinct product categories exist in the products collection.', hint: '$group: { _id: "$category" } followed by $count: "categoryCount"' },
      { prompt: 'Count the number of error-level logs generated by each service, then count how many services have more than 50 errors.', hint: 'First $match level:"error", then $group by service with $sum, then $match count > 50, then $count' }
    ],
    starterCode: `// $count: Count documents at this point in the pipeline\ndb.orders.aggregate([\n  { $match: { status: "pending" } },\n  { $count: "pendingOrders" }\n])\n// => [{ pendingOrders: 8 }]`
  },

  // ============================================================
  // $out
  // ============================================================

  'query-language.agg-core-stages.out': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$out -- Write Pipeline Results to a Collection</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$out</code> writes the output of an aggregation pipeline to a specified collection, <strong>completely replacing</strong> its contents. It is the aggregation equivalent of "SELECT INTO" -- it takes whatever documents emerge from the pipeline and writes them as the sole contents of the target collection. Any existing data in that collection is destroyed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Atomic Replacement</h3>
      <p class="text-sm text-ink-secondary mb-3">The replacement is atomic. MongoDB writes pipeline results to a temporary collection first, then renames it to the target collection in a single operation. If the pipeline fails midway, the original collection is untouched. This prevents partial writes, but it also means the target collection is <strong>completely unavailable during the rename</strong> (a brief moment).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Must Be the Last Stage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$out</code> <strong>must be the last stage</strong> in the pipeline. You cannot place any stages after it. The pipeline returns no cursor to the client -- all documents go to the target collection. If you also need the results in your application, you must read from the target collection after the pipeline completes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Restrictions</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$out</code> cannot write to a <strong>sharded collection</strong>. The input (source) collection can be sharded, but the output must be unsharded. Also, <code>$out</code> cannot write to a capped collection. The target collection inherits the default collation and does not inherit indexes from the original -- indexes must be recreated separately.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Common uses include: materializing a summary/report collection (e.g., nightly sales rollups), creating denormalized views for fast reads, building search-optimized collections, or migrating data with transformations. For incremental updates instead of full replacement, use <code>$merge</code> instead.</p>
    `,
    syntax: `// $out -- write to collection in same database
{ $out: "targetCollectionName" }

// $out -- write to different database (MongoDB 4.4+)
{ $out: { db: "otherDb", coll: "targetCollection" } }

// Full pipeline example
db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $group: {
    _id: "$customerId",
    totalSpent: { $sum: "$total" },
    orderCount: { $sum: 1 }
  }},
  { $out: "customer_summaries" }   // REPLACES entire collection
])`,
    examples: [
      {
        title: 'Materialize a sales summary collection',
        description: 'Group orders by customer and write the summary to a new collection',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $group: {
    _id: "$customerId",
    totalSpent: { $sum: "$total" },
    orderCount: { $sum: 1 },
    avgOrder: { $avg: "$total" },
    lastOrderDate: { $max: "$orderDate" }
  }},
  { $out: "customer_spending" }
])

// Verify the output
db.customer_spending.find().limit(2)`,
        result: `// customer_spending collection now contains:
[
  { _id: "u101", totalSpent: 1356.00, orderCount: 5,
    avgOrder: 271.20, lastOrderDate: ISODate("2024-06-10") },
  { _id: "u105", totalSpent: 1842.50, orderCount: 7,
    avgOrder: 263.21, lastOrderDate: ISODate("2024-06-14") }
]`
      },
      {
        title: 'Build a denormalized product report',
        description: 'Combine product data with order stats into a report collection',
        code: `db.products.aggregate([
  { $lookup: {
    from: "orders",
    localField: "_id",
    foreignField: "items.productId",
    as: "orders"
  }},
  { $project: {
    name: 1,
    price: 1,
    category: 1,
    stock: 1,
    totalOrders: { $size: "$orders" },
    lastOrdered: { $max: "$orders.orderDate" }
  }},
  { $out: "product_reports" }
])

db.product_reports.find().sort({ totalOrders: -1 }).limit(2)`,
        result: `[
  { _id: ObjectId("...p1"), name: "Wireless Mouse", price: 29.99,
    category: "electronics", stock: 150, totalOrders: 34,
    lastOrdered: ISODate("2024-06-14") },
  { _id: ObjectId("...p2"), name: "USB-C Cable", price: 12.99,
    category: "electronics", stock: 300, totalOrders: 28,
    lastOrdered: ISODate("2024-06-13") }
]`
      },
      {
        title: '$out to a different database',
        description: 'Write aggregation results to a reporting database',
        code: `db.logs.aggregate([
  { $match: {
    level: "error",
    timestamp: { $gte: ISODate("2024-06-01") }
  }},
  { $group: {
    _id: { service: "$service", day: {
      $dateToString: { format: "%Y-%m-%d", date: "$timestamp" }
    }},
    errorCount: { $sum: 1 },
    samples: { $push: { msg: "$message", ts: "$timestamp" } }
  }},
  { $out: { db: "reporting", coll: "daily_error_summary" } }
])`,
        result: `// reporting.daily_error_summary now contains:
[
  { _id: { service: "auth-service", day: "2024-06-10" },
    errorCount: 12, samples: [...] },
  { _id: { service: "payment-service", day: "2024-06-10" },
    errorCount: 7, samples: [...] }
]`
      }
    ],
    gotchas: [
      '$out REPLACES the entire target collection. All existing documents, indexes (except _id), and collection options are destroyed. If you need incremental updates, use $merge instead.',
      '$out must be the LAST stage in the pipeline. Placing any stage after $out is a syntax error.',
      '$out cannot write to a sharded collection. The source collection can be sharded, but the target must be unsharded.',
      'The pipeline returns no cursor when $out is used -- no documents are returned to the client. You must query the target collection separately to see results.',
      'If the pipeline fails (e.g., a stage throws an error), the original target collection is left untouched. The write is atomic via a temporary collection + rename.'
    ],
    compassSteps: [],
    challenges: [
      { prompt: 'Create a "monthly_revenue" collection by grouping orders by year-month and summing the totals.', hint: 'Use $group with _id: { $dateToString: { format: "%Y-%m", date: "$orderDate" } } and $sum: "$total", then $out: "monthly_revenue"' },
      { prompt: 'Build a "user_profiles" collection that joins users with their order count from the orders collection.', hint: 'Start from users, $lookup orders, $project with name, email, and orderCount: { $size: "$orders" }, then $out: "user_profiles"' },
      { prompt: 'Materialize a "low_stock_alerts" collection containing only products where stock < 10, with name, stock, vendor, and a "severity" field.', hint: '$match stock < 10, $addFields severity based on stock level, then $out: "low_stock_alerts"' }
    ],
    starterCode: `// $out: Write pipeline results to a collection\n// WARNING: This REPLACES the entire target collection!\ndb.orders.aggregate([\n  { $match: { status: { $ne: "cancelled" } } },\n  { $group: {\n    _id: "$customerId",\n    totalSpent: { $sum: "$total" },\n    orderCount: { $sum: 1 }\n  }},\n  { $out: "customer_summaries" }\n])`
  },

  // ============================================================
  // $merge
  // ============================================================

  'query-language.agg-core-stages.merge': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$merge -- Upsert Pipeline Results into a Collection</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$merge</code> writes aggregation results into a target collection with fine-grained control over what happens when documents match or do not match. Unlike <code>$out</code>, which replaces the entire collection, <code>$merge</code> can <strong>insert new documents, update existing ones, or apply custom logic</strong> -- making it the tool for incremental updates, materialized views, and ETL pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">whenMatched / whenNotMatched</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$merge</code> compares each pipeline output document against the target collection using an "on" field (defaults to <code>_id</code>). For each document:
      <strong>whenMatched</strong> (document exists in target): <code>"merge"</code> (default -- shallow merge fields), <code>"replace"</code> (replace entire doc), <code>"keepExisting"</code> (skip), <code>"fail"</code> (abort), or a custom pipeline.
      <strong>whenNotMatched</strong> (no match in target): <code>"insert"</code> (default), <code>"discard"</code> (skip), or <code>"fail"</code> (abort).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The "on" Field</h3>
      <p class="text-sm text-ink-secondary mb-3">The <code>on</code> field specifies which field(s) to use for matching pipeline output against the target collection. It defaults to <code>_id</code>. You can use a single field or an array of fields for compound matching. The target collection <strong>must have a unique index</strong> on the <code>on</code> field(s); otherwise, <code>$merge</code> throws an error.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sharded Collection Support</h3>
      <p class="text-sm text-ink-secondary mb-3">Unlike <code>$out</code>, <code>$merge</code> <strong>can</strong> write to sharded collections. This makes it the only option for writing aggregation results to sharded targets. The <code>on</code> field must include the shard key when writing to a sharded collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Incremental Materialized Views</h3>
      <p class="text-sm text-ink-secondary">The killer use case for <code>$merge</code> is incremental materialized views. Instead of recomputing an entire summary from scratch (as <code>$out</code> requires), you can <code>$match</code> only the documents that changed since the last run, aggregate them, and <code>$merge</code> the results into the existing summary collection. Only affected rows are updated.</p>
    `,
    syntax: `// $merge -- full syntax
{ $merge: {
  into: "targetCollection",           // or { db: "otherDb", coll: "name" }
  on: "_id",                          // match field(s), default: _id
  whenMatched: "merge",               // "merge"|"replace"|"keepExisting"|"fail"|[pipeline]
  whenNotMatched: "insert"            // "insert"|"discard"|"fail"
}}

// Shorthand (defaults: on: "_id", whenMatched: "merge", whenNotMatched: "insert")
{ $merge: { into: "targetCollection" } }

// Custom pipeline for whenMatched
{ $merge: {
  into: "daily_stats",
  on: "_id",
  whenMatched: [
    { $set: {
      count: { $add: ["$$new.count", "$count"] },
      lastUpdated: "$$NOW"
    }}
  ],
  whenNotMatched: "insert"
}}`,
    examples: [
      {
        title: 'Basic upsert -- merge customer spending',
        description: 'Insert new customer summaries or merge updates into existing ones',
        code: `db.orders.aggregate([
  { $match: {
    orderDate: { $gte: ISODate("2024-06-01") },
    status: { $ne: "cancelled" }
  }},
  { $group: {
    _id: "$customerId",
    juneSpent: { $sum: "$total" },
    juneOrders: { $sum: 1 }
  }},
  { $merge: {
    into: "customer_summaries",
    on: "_id",
    whenMatched: "merge",
    whenNotMatched: "insert"
  }}
])`,
        result: `// customer_summaries is updated:
// - Existing customers get juneSpent and juneOrders fields added/updated
// - New customers are inserted as new documents
// - Other existing fields are preserved (not deleted)
{ _id: "u101", totalSpent: 1356.00, juneSpent: 420.00, juneOrders: 2 }`
      },
      {
        title: 'Replace on match -- full document refresh',
        description: 'Completely replace matched documents instead of merging fields',
        code: `db.products.aggregate([
  { $lookup: {
    from: "orders",
    localField: "_id",
    foreignField: "items.productId",
    as: "orderHistory"
  }},
  { $project: {
    name: 1,
    price: 1,
    stock: 1,
    totalOrders: { $size: "$orderHistory" },
    lastUpdated: "$$NOW"
  }},
  { $merge: {
    into: "product_catalog",
    on: "_id",
    whenMatched: "replace",
    whenNotMatched: "insert"
  }}
])`,
        result: `// product_catalog docs are fully replaced:
{ _id: ObjectId("...p1"), name: "Wireless Mouse", price: 29.99,
  stock: 150, totalOrders: 34, lastUpdated: ISODate("2024-06-15...") }`
      },
      {
        title: 'Custom whenMatched pipeline -- increment counters',
        description: 'Use a pipeline to combine old and new values',
        code: `db.logs.aggregate([
  { $match: {
    level: "error",
    timestamp: { $gte: ISODate("2024-06-15") }
  }},
  { $group: {
    _id: "$service",
    newErrors: { $sum: 1 }
  }},
  { $merge: {
    into: "service_error_counts",
    on: "_id",
    whenMatched: [
      { $set: {
        totalErrors: { $add: ["$totalErrors", "$$new.newErrors"] },
        lastBatchErrors: "$$new.newErrors",
        lastUpdated: "$$NOW"
      }}
    ],
    whenNotMatched: "insert"
  }}
])`,
        result: `// service_error_counts -- existing docs updated incrementally:
{ _id: "auth-service", totalErrors: 156,
  lastBatchErrors: 8, lastUpdated: ISODate("2024-06-15...") }
// New services are inserted as-is:
{ _id: "new-service", newErrors: 3 }`
      }
    ],
    gotchas: [
      'The target collection MUST have a unique index on the "on" field(s). Without it, $merge throws an error. The default "on" field is _id, which always has a unique index.',
      '"whenMatched: merge" does a shallow merge -- it adds/overwrites top-level fields from the pipeline output but does NOT recursively merge nested objects. Nested objects are replaced entirely.',
      '$$new in a custom whenMatched pipeline references the incoming document from the pipeline. $ (no prefix) references the existing document in the target collection. Confusing these two is a common bug.',
      'Unlike $out, $merge does NOT atomically replace the collection. Each document is upserted individually. If the pipeline fails midway, some documents may have been written while others were not.',
      'When using "on" with a field other than _id, both the pipeline output and the target collection must have values for that field. null values in the "on" field can cause unexpected matches.'
    ],
    compassSteps: [],
    challenges: [
      { prompt: 'Create an incremental "daily_revenue" materialized view. Group today\'s orders by date, sum the totals, and merge into the daily_revenue collection.', hint: 'Use $match for today, $group by date string, $merge with into: "daily_revenue" and whenMatched: "replace"' },
      { prompt: 'Build a pipeline that updates a "user_activity" collection. For existing users, increment their orderCount; for new users, insert them.', hint: 'Use whenMatched with a custom pipeline: [{ $set: { orderCount: { $add: ["$orderCount", "$$new.orderCount"] } } }]' },
      { prompt: 'Merge product stock updates into a "product_inventory" collection. If a product already exists, keep the existing document unchanged (skip the update). If it is new, insert it.', hint: 'Use whenMatched: "keepExisting" and whenNotMatched: "insert"' }
    ],
    starterCode: `// $merge: Upsert results into a target collection\ndb.orders.aggregate([\n  { $group: {\n    _id: "$customerId",\n    totalSpent: { $sum: "$total" },\n    orderCount: { $sum: 1 }\n  }},\n  { $merge: {\n    into: "customer_summaries",\n    on: "_id",\n    whenMatched: "merge",\n    whenNotMatched: "insert"\n  }}\n])`
  }

};

export default aggCoreStages;