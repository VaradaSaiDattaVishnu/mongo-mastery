// Aggregation Conditional & Accumulator Operators + Object & Literal Expressions
// Keyed by courseId.moduleId.lessonId

const aggConditionalObject = {

  // ============================================================
  // MODULE: AGG-CONDITIONAL
  // ============================================================

  'query-language.agg-conditional.branching': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$cond, $ifNull, and $switch - Branching in Aggregation</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB's aggregation framework provides three conditional operators that let you embed <strong>if/then/else</strong> logic directly inside pipeline stages. <code>$cond</code> is the workhorse -- it evaluates a boolean expression and returns one of two values depending on the result. You can write it in the verbose <code>{ if, then, else }</code> form for readability, or use the compact ternary array form <code>[ condition, trueValue, falseValue ]</code> when nesting multiple conditions. This makes <code>$cond</code> the aggregation equivalent of a ternary operator in JavaScript.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$ifNull -- Handling Missing and Null Values</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$ifNull</code> evaluates an expression and returns it if it is not null or missing; otherwise it returns a fallback value. Starting in MongoDB 5.0, <code>$ifNull</code> accepts an array of expressions and returns the first non-null one, working like a <strong>COALESCE</strong> in SQL. This is ideal for providing defaults: <code>{ $ifNull: ["$nickname", "$name", "Anonymous"] }</code> tries nickname first, then name, and finally falls back to the literal string.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$switch -- Multi-Branch Conditionals</h3>
      <p class="text-sm text-ink-secondary">When you have more than two possible outcomes, <code>$switch</code> replaces deeply nested <code>$cond</code> chains. It takes a <code>branches</code> array of <code>{ case, then }</code> objects and evaluates them in order, returning the <code>then</code> value of the first <code>case</code> that is true. The optional <code>default</code> catches anything that does not match any branch. If no branch matches and there is no default, <code>$switch</code> throws an error at runtime.</p>
    `,
    syntax: `// $cond - verbose form
{ $cond: { if: <boolean-expr>, then: <true-expr>, else: <false-expr> } }

// $cond - ternary array form
{ $cond: [ <boolean-expr>, <true-expr>, <false-expr> ] }

// $ifNull - single or coalesce form (5.0+)
{ $ifNull: [ <expr>, <fallback> ] }
{ $ifNull: [ <expr1>, <expr2>, ..., <fallback> ] }

// $switch
{
  $switch: {
    branches: [
      { case: <boolean-expr>, then: <value-expr> },
      { case: <boolean-expr>, then: <value-expr> }
    ],
    default: <value-expr>   // optional but recommended
  }
}`,
    examples: [
      {
        title: 'Label users as active or inactive with $cond',
        description: 'Use $cond to tag users based on their lastLogin date',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      email: 1,
      status: {
        $cond: {
          if: { $gte: ["$lastLogin", ISODate("2025-01-01")] },
          then: "active",
          else: "inactive"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Alice Chen", email: "alice@example.com", status: "active" },
  { _id: ObjectId("..."), name: "Bob Smith", email: "bob@example.com", status: "inactive" },
  { _id: ObjectId("..."), name: "Charlie Davis", email: "charlie@example.com", status: "active" }
]`
      },
      {
        title: 'Provide default shipping address with $ifNull',
        description: 'Fall back through multiple address fields using coalesce behavior',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      shippingAddress: {
        $ifNull: [
          "$shippingAddress",
          "$customer.address",
          "No address on file"
        ]
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), orderId: "ORD-1001", shippingAddress: "123 Main St, Springfield" },
  { _id: ObjectId("..."), orderId: "ORD-1002", shippingAddress: "456 Oak Ave, Shelbyville" },
  { _id: ObjectId("..."), orderId: "ORD-1003", shippingAddress: "No address on file" }
]`
      },
      {
        title: 'Classify orders by total with $switch',
        description: 'Assign a tier label to each order based on its total amount',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      total: 1,
      tier: {
        $switch: {
          branches: [
            { case: { $gte: ["$total", 1000] }, then: "platinum" },
            { case: { $gte: ["$total", 500] },  then: "gold" },
            { case: { $gte: ["$total", 100] },  then: "silver" }
          ],
          default: "bronze"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), orderId: "ORD-1001", total: 1249.99, tier: "platinum" },
  { _id: ObjectId("..."), orderId: "ORD-1002", total: 649.50,  tier: "gold" },
  { _id: ObjectId("..."), orderId: "ORD-1003", total: 42.00,   tier: "bronze" }
]`
      }
    ],
    gotchas: [
      '$cond always requires exactly three parts (if/then/else or a 3-element array). You cannot omit the else branch -- use null or "$$REMOVE" if you do not need it.',
      '$switch evaluates branches IN ORDER and returns the FIRST match. Place more specific conditions before general ones, or you will always hit the broader case.',
      'If no branch matches in $switch and there is no default, the entire aggregation fails with an error. Always include a default unless you are certain every document matches a branch.',
      '$ifNull treats both null and missing fields the same way. If you need to distinguish between a field that exists with value null and a field that is absent, use $type instead.',
      'Nesting $cond more than 2-3 levels deep becomes unreadable. Switch to $switch for clarity -- it was added (MongoDB 3.4) specifically to solve this problem.'
    ],
    challenges: [
      { prompt: 'Write an aggregation that labels each product as "in-stock", "low-stock" (stock < 10), or "out-of-stock" (stock === 0) using $switch.', hint: 'Order branches from most specific to least: check $eq: ["$stock", 0] first, then $lt: ["$stock", 10], then default to "in-stock"' },
      { prompt: 'Use $ifNull to create a displayName field that uses nickname if available, otherwise falls back to the name field, and finally to "Unknown User".', hint: 'Use the coalesce form: { $ifNull: ["$nickname", "$name", "Unknown User"] }' },
      { prompt: 'Create a pipeline that calculates a discount amount: 20% off if the order total exceeds 500, 10% off if over 200, and no discount otherwise. Output originalTotal and discountedTotal.', hint: 'Use $cond or $switch to pick the multiplier (0.8, 0.9, or 1.0), then $multiply: ["$total", multiplier]' }
    ],
    starterCode: `// Branching: $cond, $ifNull, $switch\ndb.orders.aggregate([\n  {\n    $project: {\n      orderId: 1,\n      total: 1,\n      tier: {\n        $switch: {\n          branches: [\n            { case: { $gte: ["$total", 1000] }, then: "platinum" },\n            { case: { $gte: ["$total", 500] },  then: "gold" },\n            { case: { $gte: ["$total", 100] },  then: "silver" }\n          ],\n          default: "bronze"\n        }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-conditional.basic-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sum, $avg, $min, $max - Basic Accumulators in $group</h2>
      <p class="text-sm text-ink-secondary mb-4">Accumulators are special operators that maintain state across multiple documents within a <code>$group</code> stage. The four foundational accumulators -- <code>$sum</code>, <code>$avg</code>, <code>$min</code>, and <code>$max</code> -- cover the vast majority of aggregation needs. <code>$sum</code> adds up numeric values or, when given the expression <code>1</code>, simply counts the number of documents in each group. This <code>{ $sum: 1 }</code> idiom is the standard way to count documents in aggregation, equivalent to SQL's <code>COUNT(*)</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Numeric Behavior and Non-Numeric Values</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$avg</code> computes the arithmetic mean of numeric values in a group. Critically, <code>$avg</code> <strong>ignores</strong> documents where the specified field is missing, null, or non-numeric -- it does not treat them as zero. This means an average over 3 documents with values <code>[10, null, 20]</code> produces <code>15</code>, not <code>10</code>. Similarly, <code>$min</code> and <code>$max</code> compare values using MongoDB's BSON comparison order, so they work on dates, strings, and numbers alike. When a field is missing, these accumulators simply skip that document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Using Accumulators Outside $group (5.0+)</h3>
      <p class="text-sm text-ink-secondary">Starting in MongoDB 5.0, you can use accumulators like <code>$sum</code> and <code>$avg</code> inside <code>$project</code>, <code>$addFields</code>, and <code>$set</code> stages -- but only when operating on <strong>arrays within a single document</strong>. For example, <code>{ $avg: "$scores" }</code> in a <code>$project</code> stage computes the average of the scores array for each document individually. This is different from <code>$group</code>, which aggregates across multiple documents.</p>
    `,
    syntax: `// In $group stage
{
  $group: {
    _id: <group-key>,
    totalAmount: { $sum: "$fieldName" },   // sum a field
    docCount:    { $sum: 1 },              // count documents
    average:     { $avg: "$fieldName" },   // arithmetic mean
    smallest:    { $min: "$fieldName" },   // minimum value
    largest:     { $max: "$fieldName" }    // maximum value
  }
}

// In $project (5.0+) -- operates on arrays within a document
{
  $project: {
    avgScore: { $avg: "$scores" },
    totalScore: { $sum: "$scores" }
  }
}`,
    examples: [
      {
        title: 'Order statistics by customer',
        description: 'Compute total spent, average order value, and order count per customer',
        code: `db.orders.aggregate([
  {
    $group: {
      _id: "$customerId",
      totalSpent: { $sum: "$total" },
      avgOrderValue: { $avg: "$total" },
      orderCount: { $sum: 1 },
      firstOrder: { $min: "$createdAt" },
      lastOrder: { $max: "$createdAt" }
    }
  },
  { $sort: { totalSpent: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "cust_042", totalSpent: 4829.97, avgOrderValue: 402.50, orderCount: 12, firstOrder: ISODate("2024-03-15"), lastOrder: ISODate("2025-05-10") },
  { _id: "cust_017", totalSpent: 3210.00, avgOrderValue: 321.00, orderCount: 10, firstOrder: ISODate("2024-06-01"), lastOrder: ISODate("2025-04-28") },
  { _id: "cust_091", totalSpent: 2875.50, avgOrderValue: 575.10, orderCount: 5,  firstOrder: ISODate("2024-09-20"), lastOrder: ISODate("2025-05-01") }
]`
      },
      {
        title: 'Product category stats',
        description: 'Get price range and average price per product category',
        code: `db.products.aggregate([
  {
    $group: {
      _id: "$category",
      productCount: { $sum: 1 },
      avgPrice: { $avg: "$price" },
      cheapest: { $min: "$price" },
      mostExpensive: { $max: "$price" }
    }
  },
  { $sort: { productCount: -1 } }
])`,
        result: `[
  { _id: "electronics", productCount: 42, avgPrice: 349.99, cheapest: 9.99, mostExpensive: 2499.99 },
  { _id: "clothing",    productCount: 38, avgPrice: 54.50,  cheapest: 12.99, mostExpensive: 299.00 },
  { _id: "books",       productCount: 25, avgPrice: 22.75,  cheapest: 4.99,  mostExpensive: 89.99 }
]`
      },
      {
        title: 'Log severity counting',
        description: 'Count log entries by severity level per day',
        code: `db.logs.aggregate([
  {
    $group: {
      _id: {
        date: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
        level: "$level"
      },
      count: { $sum: 1 }
    }
  },
  { $sort: { "_id.date": -1, count: -1 } }
])`,
        result: `[
  { _id: { date: "2025-05-21", level: "info" },  count: 1247 },
  { _id: { date: "2025-05-21", level: "warn" },  count: 89 },
  { _id: { date: "2025-05-21", level: "error" }, count: 23 },
  { _id: { date: "2025-05-20", level: "info" },  count: 1102 },
  { _id: { date: "2025-05-20", level: "warn" },  count: 76 }
]`
      }
    ],
    gotchas: [
      '$sum on a non-numeric field returns 0, not an error. This silent failure makes debugging tricky -- always verify your field paths are correct.',
      '$avg ignores null and missing values entirely. If 3 of 5 documents have the field, $avg divides by 3, not 5. This is different from treating missing as 0.',
      '$sum: 1 counts documents, but $sum: "$quantity" sums that field. Forgetting the "$" prefix gives you $sum of the literal string "quantity", which returns 0.',
      '$min and $max follow BSON comparison order (null < number < string < object < array < binary < ObjectId < boolean < date). Comparing mixed types gives unexpected results.',
      'In $project (5.0+), { $avg: "$scores" } averages an ARRAY within one document. In $group, { $avg: "$score" } averages a SCALAR field across many documents. Do not confuse the two contexts.'
    ],
    challenges: [
      { prompt: 'Write an aggregation that counts the number of orders per status (pending, shipped, delivered, cancelled) and also computes the average total for each status.', hint: 'Group by "$status" with $sum: 1 for count and $avg: "$total" for the average' },
      { prompt: 'Find the user who placed the most expensive single order. Return their customerId and the maximum order total.', hint: 'Use $group with _id: "$customerId" and $max: "$total", then $sort and $limit: 1' },
      { prompt: 'For each product, compute the total quantity sold across all orders. Orders have an items array with { productId, quantity } subdocuments.', hint: 'First $unwind "$items", then $group by "$items.productId" with $sum: "$items.quantity"' }
    ],
    starterCode: `// Basic accumulators: $sum, $avg, $min, $max\ndb.orders.aggregate([\n  {\n    $group: {\n      _id: "$customerId",\n      totalSpent: { $sum: "$total" },\n      avgOrder: { $avg: "$total" },\n      orderCount: { $sum: 1 },\n      minOrder: { $min: "$total" },\n      maxOrder: { $max: "$total" }\n    }\n  },\n  { $sort: { totalSpent: -1 } }\n])`
  },

  'query-language.agg-conditional.group-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$first, $last, $push, $addToSet - Group Collection Accumulators</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$first</code> and <code>$last</code> capture the first or last value seen within each group. These are <strong>order-dependent</strong>: their results are only meaningful when the documents entering the <code>$group</code> stage have been pre-sorted. Without a preceding <code>$sort</code>, the document order is undefined, and <code>$first</code>/<code>$last</code> return arbitrary values. A common pattern is <code>$sort</code> followed by <code>$group</code> with <code>$first</code> to get the "top" document per category -- for example, the most recent order per customer.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$push and $addToSet - Building Arrays</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$push</code> appends a value to an array for each document in the group, preserving duplicates and order. <code>$addToSet</code> does the same but <strong>deduplicates</strong> values, only adding a value if it is not already present. Both can accept expressions, so you can push computed values or subdocuments. The powerful idiom <code>$push: "$$ROOT"</code> captures the entire original document into the group's array, letting you "reconstruct" grouped documents downstream.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Memory Considerations</h3>
      <p class="text-sm text-ink-secondary">Unlike <code>$sum</code> or <code>$avg</code>, which maintain a single running value, <code>$push</code> and <code>$addToSet</code> build arrays that grow with the group size. If a group contains thousands of documents, the resulting array can be very large. Each stage in the aggregation pipeline has a default 100MB memory limit. For large groups, consider using <code>$push</code> with a subsequent <code>$slice</code> or restructuring your pipeline to avoid collecting all documents into a single array.</p>
    `,
    syntax: `// $first / $last -- order-dependent
{
  $group: {
    _id: <group-key>,
    firstValue: { $first: "$fieldName" },
    lastValue:  { $last: "$fieldName" }
  }
}

// $push -- collect all values (with duplicates)
{
  $group: {
    _id: <group-key>,
    allValues: { $push: "$fieldName" },
    allDocs:   { $push: "$$ROOT" }           // capture entire documents
  }
}

// $addToSet -- collect unique values only
{
  $group: {
    _id: <group-key>,
    uniqueValues: { $addToSet: "$fieldName" }
  }
}`,
    examples: [
      {
        title: 'Most recent order per customer using $first',
        description: 'Sort by date descending, then grab the first (newest) order per customer',
        code: `db.orders.aggregate([
  { $sort: { createdAt: -1 } },
  {
    $group: {
      _id: "$customerId",
      latestOrderId: { $first: "$_id" },
      latestTotal: { $first: "$total" },
      latestDate: { $first: "$createdAt" },
      orderCount: { $sum: 1 }
    }
  },
  { $sort: { latestDate: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "cust_042", latestOrderId: ObjectId("..."), latestTotal: 249.99, latestDate: ISODate("2025-05-21"), orderCount: 12 },
  { _id: "cust_017", latestOrderId: ObjectId("..."), latestTotal: 89.50,  latestDate: ISODate("2025-05-20"), orderCount: 10 },
  { _id: "cust_091", latestOrderId: ObjectId("..."), latestTotal: 1450.00, latestDate: ISODate("2025-05-19"), orderCount: 5 }
]`
      },
      {
        title: 'Collect all product tags with $push and $addToSet',
        description: 'Compare $push (allows duplicates) vs $addToSet (unique only)',
        code: `db.products.aggregate([
  {
    $group: {
      _id: "$category",
      allTags: { $push: "$tags" },
      uniqueVendors: { $addToSet: "$vendor" },
      productCount: { $sum: 1 }
    }
  }
])`,
        result: `[
  {
    _id: "electronics",
    allTags: [["gadget", "tech"], ["tech", "mobile"], ["gadget", "audio"]],
    uniqueVendors: ["Acme", "TechPro", "Widget Co"],
    productCount: 3
  },
  {
    _id: "clothing",
    allTags: [["casual", "summer"], ["casual", "winter"]],
    uniqueVendors: ["FashionHub", "StyleCo"],
    productCount: 2
  }
]`
      },
      {
        title: 'Group entire documents with $push: "$$ROOT"',
        description: 'Collect full order documents grouped by status',
        code: `db.orders.aggregate([
  { $match: { status: "pending" } },
  {
    $group: {
      _id: "$customerId",
      pendingOrders: { $push: "$$ROOT" },
      totalPending: { $sum: "$total" }
    }
  },
  { $match: { totalPending: { $gt: 500 } } }
])`,
        result: `[
  {
    _id: "cust_042",
    pendingOrders: [
      { _id: ObjectId("..."), customerId: "cust_042", total: 349.99, status: "pending", createdAt: ISODate("2025-05-20") },
      { _id: ObjectId("..."), customerId: "cust_042", total: 210.00, status: "pending", createdAt: ISODate("2025-05-18") }
    ],
    totalPending: 559.99
  }
]`
      }
    ],
    gotchas: [
      '$first and $last are ONLY meaningful after a $sort stage. Without sorting, the document order is undefined, and you get arbitrary results that may differ between query executions.',
      '$push preserves insertion order and duplicates; $addToSet deduplicates but does NOT guarantee any particular order in the resulting array.',
      '$push: "$$ROOT" captures the entire document BEFORE the $group stage. If you used $project earlier to trim fields, $$ROOT reflects the trimmed document, not the original.',
      '$addToSet uses deep equality for objects. Two subdocuments { a: 1, b: 2 } and { b: 2, a: 1 } are considered DIFFERENT because BSON compares field order.',
      'Large arrays from $push or $addToSet can blow past the 16MB BSON document limit. If each group could contain thousands of items, consider $limit before $group or use $slice afterward.'
    ],
    challenges: [
      { prompt: 'Find the cheapest product in each category. Sort products by price ascending, then use $first to capture the cheapest product name and price per category.', hint: 'Pipeline: $sort: { price: 1 }, then $group with _id: "$category" and $first on both "$name" and "$price"' },
      { prompt: 'For each user, collect all unique order statuses they have ever had using $addToSet.', hint: 'Group by "$customerId" and use uniqueStatuses: { $addToSet: "$status" }' },
      { prompt: 'Get the top 3 most recent log entries per log level. Use $sort, $group with $push: "$$ROOT", then $project with $slice to keep only 3.', hint: 'Sort by timestamp desc, group by "$level" with $push: "$$ROOT", then $project: { entries: { $slice: ["$entries", 3] } }' }
    ],
    starterCode: `// Group accumulators: $first, $last, $push, $addToSet\ndb.orders.aggregate([\n  { $sort: { createdAt: -1 } },\n  {\n    $group: {\n      _id: "$customerId",\n      latestOrder: { $first: "$$ROOT" },\n      allStatuses: { $addToSet: "$status" },\n      orderCount: { $sum: 1 }\n    }\n  }\n])`
  },

  'query-language.agg-conditional.statistical': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$stdDevPop and $stdDevSamp - Statistical Standard Deviation</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides two standard deviation accumulators for measuring how spread out values are within a group. <code>$stdDevPop</code> computes the <strong>population standard deviation</strong>, which is appropriate when your group contains the <em>entire</em> population of interest -- for example, computing the standard deviation of all order totals for a specific customer where you have every order in the database. <code>$stdDevSamp</code> computes the <strong>sample standard deviation</strong>, which applies Bessel's correction (dividing by N-1 instead of N) and is appropriate when your data is a sample of a larger population.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Population vs. Sample: When to Use Which</h3>
      <p class="text-sm text-ink-secondary mb-3">The practical difference matters most with small groups. For a group with 1000 documents, the difference between <code>$stdDevPop</code> and <code>$stdDevSamp</code> is negligible. For a group with 5 documents, the sample standard deviation will be noticeably larger. The key question is: does your dataset represent the complete population, or is it a sample drawn from a larger population? If you are analyzing all users in your database, use <code>$stdDevPop</code>. If you are analyzing a random subset of users to infer statistics about all potential users, use <code>$stdDevSamp</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Edge Cases and Null Handling</h3>
      <p class="text-sm text-ink-secondary">Both operators ignore non-numeric values, nulls, and missing fields -- they only consider documents that have a valid numeric value for the specified field. If a group contains only a single numeric value, <code>$stdDevPop</code> returns <code>0</code> (zero deviation from the mean), while <code>$stdDevSamp</code> returns <code>null</code> because you cannot compute a sample standard deviation with N-1 = 0. If no documents in the group have a numeric value, both return <code>null</code>.</p>
    `,
    syntax: `// Population standard deviation
{
  $group: {
    _id: <group-key>,
    stdDev: { $stdDevPop: "$numericField" }
  }
}

// Sample standard deviation
{
  $group: {
    _id: <group-key>,
    stdDev: { $stdDevSamp: "$numericField" }
  }
}

// In $project (5.0+) -- operates on arrays within a document
{
  $project: {
    scoreSpread: { $stdDevPop: "$scores" }
  }
}`,
    examples: [
      {
        title: 'Price variability by product category',
        description: 'Compute the standard deviation of prices within each category to find which category has the most price variance',
        code: `db.products.aggregate([
  {
    $group: {
      _id: "$category",
      avgPrice: { $avg: "$price" },
      priceStdDev: { $stdDevPop: "$price" },
      productCount: { $sum: 1 }
    }
  },
  { $sort: { priceStdDev: -1 } }
])`,
        result: `[
  { _id: "electronics", avgPrice: 349.99, priceStdDev: 482.31, productCount: 42 },
  { _id: "clothing",    avgPrice: 54.50,  priceStdDev: 38.72,  productCount: 38 },
  { _id: "books",       avgPrice: 22.75,  priceStdDev: 15.40,  productCount: 25 }
]`
      },
      {
        title: 'Order consistency per customer (sample)',
        description: 'Use $stdDevSamp to measure how much a customer\'s order totals vary, treating orders as a sample',
        code: `db.orders.aggregate([
  {
    $group: {
      _id: "$customerId",
      avgTotal: { $avg: "$total" },
      totalStdDev: { $stdDevSamp: "$total" },
      orderCount: { $sum: 1 }
    }
  },
  { $match: { orderCount: { $gte: 5 } } },
  { $sort: { totalStdDev: 1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: "cust_033", avgTotal: 75.20,  totalStdDev: 8.45,   orderCount: 8 },
  { _id: "cust_017", avgTotal: 321.00, totalStdDev: 42.18,  orderCount: 10 },
  { _id: "cust_091", avgTotal: 575.10, totalStdDev: 198.33, orderCount: 5 }
]`
      },
      {
        title: 'Response time deviation in logs',
        description: 'Measure the consistency of API response times per endpoint',
        code: `db.logs.aggregate([
  { $match: { type: "api_request", responseTimeMs: { $exists: true } } },
  {
    $group: {
      _id: "$endpoint",
      avgResponseMs: { $avg: "$responseTimeMs" },
      stdDevMs: { $stdDevPop: "$responseTimeMs" },
      minMs: { $min: "$responseTimeMs" },
      maxMs: { $max: "$responseTimeMs" },
      requestCount: { $sum: 1 }
    }
  },
  { $sort: { stdDevMs: -1 } }
])`,
        result: `[
  { _id: "/api/search",   avgResponseMs: 245.8, stdDevMs: 312.5, minMs: 18,  maxMs: 2840, requestCount: 5420 },
  { _id: "/api/products", avgResponseMs: 89.2,  stdDevMs: 45.1,  minMs: 12,  maxMs: 580,  requestCount: 8230 },
  { _id: "/api/health",   avgResponseMs: 3.1,   stdDevMs: 1.2,   minMs: 1,   maxMs: 15,   requestCount: 42000 }
]`
      }
    ],
    gotchas: [
      '$stdDevSamp returns null for groups with only a single numeric value because the formula divides by (N-1), and N-1 = 0 causes a division by zero. $stdDevPop returns 0 in the same case.',
      'Both operators silently ignore null, missing, and non-numeric values. If your group has 10 documents but only 3 have numeric values for the field, the standard deviation is computed over those 3 values only.',
      'The result is always a double (floating-point number), even if all input values are integers. Be aware of floating-point precision issues when comparing standard deviations.',
      '$stdDevPop and $stdDevSamp are available in $group, $setWindowFields, and (since 5.0) in $project/$addFields for array fields. They are NOT available in $match or $sort expressions.',
      'For very large groups, standard deviation is computed in a single pass using Welford\'s algorithm internally, so it is memory-efficient. However, the result can suffer from floating-point drift with extremely large or extremely small values.'
    ],
    challenges: [
      { prompt: 'Find the product category with the most consistent pricing (lowest standard deviation). Return the category, average price, and standard deviation.', hint: 'Group by "$category", use $stdDevPop: "$price", then $sort: { priceStdDev: 1 } and $limit: 1' },
      { prompt: 'Identify customers whose order totals have a sample standard deviation greater than $200, indicating highly variable spending.', hint: 'Group by "$customerId" with $stdDevSamp: "$total", then $match: { totalStdDev: { $gt: 200 } }' },
      { prompt: 'Compare the population and sample standard deviations of order totals per month. Include both values and the order count to see when the difference is largest.', hint: 'Group by { $dateToString: { format: "%Y-%m", date: "$createdAt" } } and include both $stdDevPop and $stdDevSamp on "$total"' }
    ],
    starterCode: `// Statistical accumulators: $stdDevPop, $stdDevSamp\ndb.orders.aggregate([\n  {\n    $group: {\n      _id: "$customerId",\n      avgTotal: { $avg: "$total" },\n      popStdDev: { $stdDevPop: "$total" },\n      sampStdDev: { $stdDevSamp: "$total" },\n      orderCount: { $sum: 1 }\n    }\n  },\n  { $match: { orderCount: { $gte: 3 } } },\n  { $sort: { popStdDev: -1 } }\n])`
  },

  'query-language.agg-conditional.custom-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$accumulator and $function - Custom JavaScript Accumulators</h2>
      <p class="text-sm text-ink-secondary mb-4">When MongoDB's built-in accumulators are not sufficient, <code>$accumulator</code> lets you write custom accumulation logic in JavaScript. It defines four functions: <code>init</code> creates the initial state, <code>accumulate</code> processes each document and updates the state, <code>merge</code> combines partial states from parallel processing (sharded clusters or multi-threaded execution), and <code>finalize</code> (optional) transforms the final state into the output value. This gives you full programmatic control over what gets computed during grouping.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The $function Operator</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$function</code> is a related operator that runs custom JavaScript as an <strong>expression</strong> (not an accumulator). You can use it in <code>$project</code>, <code>$addFields</code>, <code>$match</code>, and other expression contexts to compute values that cannot be expressed with built-in operators. It takes a <code>body</code> (the JavaScript function), <code>args</code> (an array of aggregation expressions passed as arguments), and <code>lang</code> (always "js"). Together, <code>$accumulator</code> and <code>$function</code> are escape hatches for edge cases the aggregation framework does not natively support.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Penalty and Security</h3>
      <p class="text-sm text-ink-secondary">Both operators execute JavaScript in a sandboxed SpiderMonkey engine, which is <strong>significantly slower</strong> than native BSON operators -- typically 5-10x slower for simple operations. The server must also have <code>security.javascriptEnabled</code> set to <code>true</code> (the default). On Atlas shared-tier clusters, server-side JavaScript may be restricted. Always try to solve the problem with native operators first, and reach for <code>$accumulator</code>/<code>$function</code> only as a last resort.</p>
    `,
    syntax: `// $accumulator -- custom group accumulator
{
  $group: {
    _id: <group-key>,
    result: {
      $accumulator: {
        init: <code>,           // function() { return initialState; }
        initArgs: [<expr>],     // optional args passed to init
        accumulate: <code>,     // function(state, val1, val2, ...) { ... return newState; }
        accumulateArgs: [<expr1>, <expr2>],  // fields passed to accumulate
        merge: <code>,          // function(state1, state2) { ... return mergedState; }
        finalize: <code>,       // optional: function(state) { return finalValue; }
        lang: "js"
      }
    }
  }
}

// $function -- custom expression
{
  $project: {
    computed: {
      $function: {
        body: <code>,           // function(arg1, arg2) { return value; }
        args: [<expr1>, <expr2>],
        lang: "js"
      }
    }
  }
}`,
    examples: [
      {
        title: 'Weighted average with $accumulator',
        description: 'Compute a weighted average of product ratings, weighted by review count',
        code: `db.products.aggregate([
  {
    $group: {
      _id: "$category",
      weightedAvgRating: {
        $accumulator: {
          init: function() {
            return { weightedSum: 0, totalWeight: 0 };
          },
          accumulate: function(state, rating, reviewCount) {
            return {
              weightedSum: state.weightedSum + (rating * reviewCount),
              totalWeight: state.totalWeight + reviewCount
            };
          },
          accumulateArgs: ["$rating", "$reviewCount"],
          merge: function(state1, state2) {
            return {
              weightedSum: state1.weightedSum + state2.weightedSum,
              totalWeight: state1.totalWeight + state2.totalWeight
            };
          },
          finalize: function(state) {
            return state.totalWeight > 0
              ? Math.round((state.weightedSum / state.totalWeight) * 100) / 100
              : null;
          },
          lang: "js"
        }
      }
    }
  }
])`,
        result: `[
  { _id: "electronics", weightedAvgRating: 4.32 },
  { _id: "clothing",    weightedAvgRating: 3.87 },
  { _id: "books",       weightedAvgRating: 4.15 }
]`
      },
      {
        title: 'Custom string transformation with $function',
        description: 'Apply a complex formatting function that would be cumbersome with built-in operators',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      formattedPhone: {
        $function: {
          body: function(phone) {
            if (!phone) return "N/A";
            var digits = phone.replace(/\\D/g, "");
            if (digits.length === 10) {
              return "(" + digits.slice(0,3) + ") "
                + digits.slice(3,6) + "-" + digits.slice(6);
            }
            return phone;
          },
          args: ["$phone"],
          lang: "js"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Alice Chen",    formattedPhone: "(555) 123-4567" },
  { _id: ObjectId("..."), name: "Bob Smith",     formattedPhone: "(408) 987-6543" },
  { _id: ObjectId("..."), name: "Charlie Davis", formattedPhone: "N/A" }
]`
      },
      {
        title: 'Median calculation with $accumulator',
        description: 'Compute the median order total per customer (not natively available before 7.0)',
        code: `db.orders.aggregate([
  {
    $group: {
      _id: "$customerId",
      medianTotal: {
        $accumulator: {
          init: function() { return []; },
          accumulate: function(state, total) {
            state.push(total);
            return state;
          },
          accumulateArgs: ["$total"],
          merge: function(s1, s2) { return s1.concat(s2); },
          finalize: function(state) {
            state.sort(function(a, b) { return a - b; });
            var mid = Math.floor(state.length / 2);
            return state.length % 2 !== 0
              ? state[mid]
              : (state[mid - 1] + state[mid]) / 2;
          },
          lang: "js"
        }
      },
      orderCount: { $sum: 1 }
    }
  },
  { $sort: { medianTotal: -1 } }
])`,
        result: `[
  { _id: "cust_091", medianTotal: 520.00, orderCount: 5 },
  { _id: "cust_042", medianTotal: 215.50, orderCount: 12 },
  { _id: "cust_017", medianTotal: 189.99, orderCount: 10 }
]`
      }
    ],
    gotchas: [
      'The merge function is REQUIRED even on non-sharded deployments. MongoDB may split document processing across threads, and merge combines partial results. If your merge is wrong, results will be incorrect silently.',
      'JavaScript execution is 5-10x slower than native operators. For a $group over millions of documents, a $accumulator with simple logic can turn a 2-second query into a 20-second query.',
      'The state passed between init/accumulate/merge/finalize is serialized to BSON between calls. Complex JavaScript objects (Map, Set, RegExp) will not survive serialization -- use plain objects and arrays only.',
      '$function and $accumulator require server-side JavaScript to be enabled (security.javascriptEnabled: true). Some Atlas tiers and hardened deployments disable this. Always have a fallback plan.',
      'The finalize function is optional but only runs ONCE at the end. Do not put per-document logic in finalize -- it only sees the final accumulated state, not individual documents.'
    ],
    challenges: [
      { prompt: 'Write a custom $accumulator that computes the mode (most frequent value) of the "status" field per customer across their orders.', hint: 'Use init to create a frequency map {}, accumulate to increment counts, merge to combine maps, and finalize to find the key with the highest count' },
      { prompt: 'Use $function in a $match stage to find users whose email domain (after the @) matches their company domain.', hint: 'Use $function with args: ["$email", "$company.domain"] and split the email on "@" to compare the domain part' },
      { prompt: 'Create a $accumulator that computes the interquartile range (Q3 - Q1) of product prices per category.', hint: 'Collect all prices in accumulate, sort in finalize, then compute Q1 at index Math.floor(length*0.25) and Q3 at Math.floor(length*0.75)' }
    ],
    starterCode: `// Custom accumulators: $accumulator and $function\ndb.products.aggregate([\n  {\n    $group: {\n      _id: "$category",\n      weightedAvg: {\n        $accumulator: {\n          init: function() { return { sum: 0, weight: 0 }; },\n          accumulate: function(state, rating, count) {\n            return {\n              sum: state.sum + (rating * count),\n              weight: state.weight + count\n            };\n          },\n          accumulateArgs: ["$rating", "$reviewCount"],\n          merge: function(s1, s2) {\n            return { sum: s1.sum + s2.sum, weight: s1.weight + s2.weight };\n          },\n          finalize: function(s) {\n            return s.weight ? s.sum / s.weight : null;\n          },\n          lang: "js"\n        }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-conditional.merge-objects': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mergeObjects - Combining Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mergeObjects</code> combines multiple documents (objects) into a single document by performing a <strong>shallow merge</strong>. When two objects share the same field name, the value from the <em>later</em> object overwrites the earlier one. This operator works both as an <strong>expression</strong> (in <code>$project</code>, <code>$addFields</code>, etc.) where it merges a fixed list of objects, and as an <strong>accumulator</strong> (in <code>$group</code>) where it merges one document per group member into a running result.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Shallow Merge Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3">The merge is <strong>shallow</strong>, meaning it only operates at the top level of each object. If both objects contain a nested subdocument under the same key, the entire subdocument from the later object replaces the earlier one -- fields are NOT recursively merged. For example, merging <code>{ address: { city: "NYC", zip: "10001" } }</code> with <code>{ address: { city: "LA" } }</code> produces <code>{ address: { city: "LA" } }</code> -- the zip field is lost. If you need deep merging, you must handle nested fields explicitly.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Patterns</h3>
      <p class="text-sm text-ink-secondary">A frequent use case is combining a base document with computed fields: <code>{ $mergeObjects: ["$$ROOT", { fullName: { $concat: ["$first", " ", "$last"] } }] }</code>. In a <code>$group</code> context, <code>$mergeObjects</code> is used to "fold" documents together, often combined with <code>$first</code> or after a <code>$sort</code> to control which values win in case of conflicts. Another pattern is merging default values with actual values: <code>{ $mergeObjects: [{ status: "draft", priority: "low" }, "$$ROOT"] }</code> applies defaults that get overwritten by existing document fields.</p>
    `,
    syntax: `// As an expression -- merge a list of objects
{
  $project: {
    merged: { $mergeObjects: [ <obj1>, <obj2>, <obj3> ] }
  }
}

// As an accumulator in $group
{
  $group: {
    _id: <group-key>,
    combined: { $mergeObjects: "$subdocField" }
    // or: { $mergeObjects: "$$ROOT" }
  }
}

// Merging defaults with actual data
{
  $replaceRoot: {
    newRoot: {
      $mergeObjects: [
        { status: "unknown", tier: "free" },   // defaults
        "$$ROOT"                                // actual values overwrite
      ]
    }
  }
}`,
    examples: [
      {
        title: 'Apply default values to user profiles',
        description: 'Merge a defaults document with each user so missing fields get filled in',
        code: `db.users.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          {
            role: "viewer",
            theme: "light",
            notifications: true,
            language: "en"
          },
          "$$ROOT"
        ]
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Alice Chen", email: "alice@example.com", role: "admin", theme: "dark", notifications: true, language: "en" },
  { _id: ObjectId("..."), name: "Bob Smith", email: "bob@example.com", role: "viewer", theme: "light", notifications: false, language: "en" },
  { _id: ObjectId("..."), name: "Charlie Davis", email: "charlie@example.com", role: "viewer", theme: "light", notifications: true, language: "fr" }
]`
      },
      {
        title: 'Combine order with customer details using $lookup and $mergeObjects',
        description: 'Flatten a joined document by merging the looked-up customer into the order',
        code: `db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "customerId",
      foreignField: "_id",
      as: "customer"
    }
  },
  { $unwind: "$customer" },
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          "$$ROOT",
          { customerName: "$customer.name", customerEmail: "$customer.email" }
        ]
      }
    }
  },
  { $project: { customer: 0 } }
])`,
        result: `[
  { _id: ObjectId("..."), customerId: "cust_042", total: 249.99, status: "shipped", customerName: "Alice Chen", customerEmail: "alice@example.com" },
  { _id: ObjectId("..."), customerId: "cust_017", total: 89.50, status: "delivered", customerName: "Bob Smith", customerEmail: "bob@example.com" }
]`
      },
      {
        title: 'Merge metadata subdocuments in $group',
        description: 'Fold per-event metadata into a single combined object per user',
        code: `db.logs.aggregate([
  { $match: { type: "user_preference" } },
  { $sort: { timestamp: 1 } },
  {
    $group: {
      _id: "$userId",
      preferences: { $mergeObjects: "$metadata" },
      lastUpdated: { $max: "$timestamp" }
    }
  }
])`,
        result: `[
  {
    _id: "user_042",
    preferences: { theme: "dark", fontSize: 16, sidebar: "collapsed", language: "en" },
    lastUpdated: ISODate("2025-05-20T14:30:00Z")
  },
  {
    _id: "user_017",
    preferences: { theme: "light", fontSize: 14, sidebar: "expanded" },
    lastUpdated: ISODate("2025-05-19T09:15:00Z")
  }
]`
      }
    ],
    gotchas: [
      '$mergeObjects performs a SHALLOW merge. Nested objects are replaced entirely, not recursively merged. { a: { x: 1, y: 2 } } merged with { a: { x: 99 } } produces { a: { x: 99 } } -- y is lost.',
      'When used as an accumulator in $group, the merge order depends on document order. Without a preceding $sort, the "winning" value for duplicate keys is non-deterministic.',
      'null or missing values in the merge list are silently skipped. $mergeObjects: [null, { a: 1 }] produces { a: 1 }. This is useful but can hide bugs if you expect a document that turns out to be null.',
      'The result of $mergeObjects is always a plain object. If you merge an array field, the later array replaces the earlier one entirely -- arrays are NOT concatenated.',
      '$mergeObjects does not remove fields. If you want to exclude certain keys from the merged result, you need a subsequent $project or $unset stage.'
    ],
    challenges: [
      { prompt: 'Create a pipeline that merges a "defaults" object { status: "active", tier: "free", verified: false } with each user document, letting actual user fields take precedence.', hint: 'Use $replaceRoot with $mergeObjects: [defaultsObject, "$$ROOT"] -- put defaults first so actual values overwrite' },
      { prompt: 'After a $lookup that joins orders with products, use $mergeObjects to flatten the product details into each order item.', hint: '$unwind the joined array, then $replaceRoot: { newRoot: { $mergeObjects: ["$$ROOT", { productName: "$product.name", productPrice: "$product.price" }] } }' },
      { prompt: 'Use $mergeObjects as an accumulator to build a composite "preferences" object per user from multiple log entries, sorted by timestamp so newer preferences override older ones.', hint: '$sort by timestamp ascending, then $group with _id: "$userId" and $mergeObjects: "$preferences" -- later docs overwrite earlier' }
    ],
    starterCode: `// $mergeObjects: Combining documents\ndb.users.aggregate([\n  {\n    $replaceRoot: {\n      newRoot: {\n        $mergeObjects: [\n          { role: "viewer", theme: "light", notifications: true },\n          "$$ROOT"\n        ]\n      }\n    }\n  }\n])`
  },

  // ============================================================
  // MODULE: AGG-OBJECT
  // ============================================================

  'query-language.agg-object.dynamic-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$getField, $setField, $unsetField - Dynamic Field Access</h2>
      <p class="text-sm text-ink-secondary mb-4">Introduced in MongoDB 5.0, <code>$getField</code>, <code>$setField</code>, and <code>$unsetField</code> let you access and manipulate document fields whose names are <strong>determined at runtime</strong> or contain characters that would normally conflict with aggregation syntax. The most common use case is fields that contain a dollar sign (<code>$</code>) or a dot (<code>.</code>) in their names -- which cannot be referenced with the standard <code>"$fieldName"</code> syntax because the dollar sign is interpreted as a field path. For example, a field named <code>$price</code> or <code>stats.daily</code> (where the dot is literal, not a nested path) requires these operators.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$getField - Reading Dynamic Fields</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$getField</code> retrieves the value of a specified field from a document. The <code>field</code> parameter can be a literal string or an expression that evaluates to a string, enabling truly dynamic field access. You can also specify <code>input</code> to read from a subdocument rather than the current document. The shorthand form <code>{ $getField: "fieldName" }</code> reads directly from the current document, while the full form <code>{ $getField: { field: "name", input: expr } }</code> lets you target any object.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$setField and $unsetField - Writing and Removing</h3>
      <p class="text-sm text-ink-secondary"><code>$setField</code> returns a new document with the specified field set to a given value, and <code>$unsetField</code> returns a new document with the specified field removed. Neither modifies the original document in-place -- they return new objects, following the immutable expression model of the aggregation framework. These are typically used inside <code>$replaceRoot</code> or <code>$addFields</code> to transform documents. <code>$unsetField</code> is actually syntactic sugar for <code>$setField</code> with the value <code>"$$REMOVE"</code>.</p>
    `,
    syntax: `// $getField -- shorthand (read from current document)
{ $getField: "<fieldName>" }

// $getField -- full form (read from any object)
{ $getField: { field: <string-expr>, input: <object-expr> } }

// $setField -- returns new object with field set
{
  $setField: {
    field: <string-expr>,
    input: <object-expr>,    // typically "$$ROOT" or "$$CURRENT"
    value: <expr>
  }
}

// $unsetField -- returns new object with field removed
{
  $unsetField: {
    field: <string-expr>,
    input: <object-expr>
  }
}`,
    examples: [
      {
        title: 'Read a field whose name contains a dollar sign',
        description: 'Access a field named "$price" that cannot be referenced with normal "$fieldName" syntax',
        code: `// Given documents like: { item: "Widget", "$price": 29.99 }
db.products.aggregate([
  {
    $project: {
      item: 1,
      price: {
        $getField: {
          field: { $literal: "$price" },
          input: "$$ROOT"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), item: "Widget", price: 29.99 },
  { _id: ObjectId("..."), item: "Gadget", price: 49.99 }
]`
      },
      {
        title: 'Dynamic field access based on another field',
        description: 'Read a field whose name is stored in a "preferredMetric" field',
        code: `// Documents: { name: "Report A", preferredMetric: "revenue", revenue: 5000, profit: 1200 }
db.products.aggregate([
  {
    $project: {
      name: 1,
      preferredMetric: 1,
      metricValue: {
        $getField: {
          field: "$preferredMetric",
          input: "$$ROOT"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Report A", preferredMetric: "revenue", metricValue: 5000 },
  { _id: ObjectId("..."), name: "Report B", preferredMetric: "profit",  metricValue: 800 }
]`
      },
      {
        title: 'Remove a problematic field with $unsetField',
        description: 'Strip out a field with a dot in its name before further processing',
        code: `// Documents: { item: "Widget", "stats.daily": { views: 100 }, category: "tools" }
db.products.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $unsetField: {
          field: "stats.daily",
          input: "$$ROOT"
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), item: "Widget", category: "tools" },
  { _id: ObjectId("..."), item: "Gadget", category: "electronics" }
]`
      }
    ],
    gotchas: [
      '$getField, $setField, and $unsetField require MongoDB 5.0+. On older versions, fields with $ or . in their names are essentially inaccessible in the aggregation framework.',
      'To reference a literal dollar-sign field name (like "$price"), you must wrap it in $literal: { field: { $literal: "$price" } }. Without $literal, MongoDB interprets "$price" as a field path expression.',
      '$setField and $unsetField return NEW objects -- they do not mutate the input. You must assign the result back, typically via $replaceRoot or by nesting within $addFields.',
      '$getField returns null (not an error) if the specified field does not exist in the input document. This can mask typos in dynamic field names -- add validation upstream if needed.',
      'These operators work on the top level of the specified input object only. To access nested fields with dots in their names (not path separators), you may need to chain $getField calls.'
    ],
    challenges: [
      { prompt: 'Write a pipeline that reads a field whose name is stored in a user\'s "displayField" preference (e.g., "email" or "phone") and outputs it as "contactInfo".', hint: 'Use $getField: { field: "$displayField", input: "$$ROOT" } in a $project stage' },
      { prompt: 'You have documents with fields like "$cost" and "$revenue" (literal dollar signs). Project both fields with clean names "cost" and "revenue".', hint: 'Use $getField with $literal for each: { cost: { $getField: { field: { $literal: "$cost" }, input: "$$ROOT" } } }' },
      { prompt: 'Use $setField to add a "processedAt" timestamp to each document, then $unsetField to remove a legacy "old_status" field.', hint: 'Chain them: $replaceRoot with $unsetField wrapping $setField: { field: "processedAt", input: "$$ROOT", value: "$$NOW" }' }
    ],
    starterCode: `// Dynamic field access: $getField, $setField, $unsetField\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      dynamicValue: {\n        $getField: {\n          field: "$preferredMetric",\n          input: "$$ROOT"\n        }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-object.literal': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$literal - Return Values Without Expression Parsing</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$literal</code> returns a value without parsing or interpreting it as an aggregation expression. This is essential when you need to use a value that would otherwise be interpreted as an operator or field path. The most common scenario is returning a string that starts with <code>$</code> as a literal value rather than a field reference. For example, <code>{ $literal: "$notAField" }</code> returns the actual string <code>"$notAField"</code>, whereas <code>"$notAField"</code> alone would be interpreted as a reference to a field named "notAField".</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When You Need $literal</h3>
      <p class="text-sm text-ink-secondary mb-3">You need <code>$literal</code> in three main scenarios: (1) returning a string that starts with <code>$</code> as data, not a field path, (2) returning an object that contains a key starting with <code>$</code>, such as <code>{ $literal: { $type: "currency" } }</code> where <code>$type</code> is data and not the aggregation operator, and (3) returning a numeric value in a context where MongoDB might interpret it as something else, such as <code>{ $literal: 1 }</code> in a <code>$project</code> stage where <code>1</code> normally means "include this field". Without <code>$literal</code>, there is no way to distinguish between these semantic overloads.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$literal vs. Constant Expressions</h3>
      <p class="text-sm text-ink-secondary">Plain strings, numbers, and booleans that do not start with <code>$</code> are already treated as literal values in most expression contexts. You only need <code>$literal</code> when the value could be ambiguous. For instance, <code>{ $project: { status: "active" } }</code> sets the status field to the string "active" without needing <code>$literal</code>, because "active" does not start with <code>$</code>. But <code>{ $project: { status: { $literal: "$currentStatus" } } }</code> is needed if you want the output field to literally contain the string "$currentStatus".</p>
    `,
    syntax: `// Return a string starting with $ as a literal value
{ $literal: "$notAField" }

// Return an object with $ keys as data
{ $literal: { $type: "currency", $code: "USD" } }

// Return a number as a value (not a projection flag)
{ $literal: 1 }

// Use in $project
{
  $project: {
    fieldName: { $literal: <value> }
  }
}`,
    examples: [
      {
        title: 'Output a dollar-sign string as data',
        description: 'Return strings starting with $ without field path interpretation',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      priceLabel: {
        $concat: [
          { $literal: "$" },
          { $toString: "$price" }
        ]
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Widget",  price: 29.99, priceLabel: "$29.99" },
  { _id: ObjectId("..."), name: "Gadget",  price: 49.99, priceLabel: "$49.99" },
  { _id: ObjectId("..."), name: "Thingamajig", price: 9.99, priceLabel: "$9.99" }
]`
      },
      {
        title: 'Return an object with $ keys as metadata',
        description: 'Embed an object containing dollar-sign keys without triggering operator parsing',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      total: 1,
      currencyInfo: {
        $literal: {
          $type: "fiat",
          $code: "USD",
          $symbol: "$"
        }
      }
    }
  }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    orderId: "ORD-1001",
    total: 249.99,
    currencyInfo: { "$type": "fiat", "$code": "USD", "$symbol": "$" }
  }
]`
      },
      {
        title: 'Use $literal to set a field to the number 1 (not "include")',
        description: 'In $addFields context, assign a literal number to a new field',
        code: `db.users.aggregate([
  {
    $addFields: {
      version: { $literal: 1 },
      schemaTag: { $literal: "$v2" },
      isProcessed: { $literal: false }
    }
  },
  { $project: { name: 1, version: 1, schemaTag: 1, isProcessed: 1 } }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Alice Chen", version: 1, schemaTag: "$v2", isProcessed: false },
  { _id: ObjectId("..."), name: "Bob Smith",  version: 1, schemaTag: "$v2", isProcessed: false }
]`
      }
    ],
    gotchas: [
      'In a $project stage, { field: 1 } means "include this field" while { field: { $literal: 1 } } means "set this field to the value 1". This distinction catches many developers off guard.',
      '$literal is an expression that returns a constant. It is evaluated once per document, not once per pipeline. This matters if you expect it to be a compile-time constant -- it is not.',
      'You cannot nest aggregation operators inside $literal. Everything inside $literal is treated as raw data. { $literal: { $add: [1, 2] } } returns the OBJECT { $add: [1, 2] }, not the number 3.',
      '$literal: null returns null, not a missing field. If you want to remove a field, use "$$REMOVE" instead of { $literal: null }.',
      'When constructing strings with $concat, remember that { $literal: "$" } gives you the dollar sign character. Without $literal, "$" would be interpreted as a reference to the root document.'
    ],
    challenges: [
      { prompt: 'Create a pipeline that adds a "priceDisplay" field formatted as "$XX.XX" by concatenating a literal "$" with the stringified price.', hint: 'Use $concat: [{ $literal: "$" }, { $toString: "$price" }]' },
      { prompt: 'Add a metadata field to each order that contains the object { "$schema": "v2", "$source": "api" } as a literal value.', hint: 'Use { $literal: { "$schema": "v2", "$source": "api" } } in $addFields' },
      { prompt: 'In a $project stage, set a "priority" field to the literal number 1 for all documents (not the projection inclusion meaning of 1).', hint: 'Use priority: { $literal: 1 } inside $addFields or combine with other computed fields in $project' }
    ],
    starterCode: `// $literal: Return values without expression parsing\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      price: 1,\n      priceLabel: {\n        $concat: [\n          { $literal: "$" },\n          { $toString: "$price" }\n        ]\n      }\n    }\n  }\n])`
  },

  'query-language.agg-object.let-variables': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$let - Define and Use Variables in Expressions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$let</code> binds values to named variables and then evaluates an expression that can reference those variables. This is the aggregation framework's equivalent of <code>let</code> declarations in JavaScript. The <code>vars</code> object defines one or more variables, and the <code>in</code> expression uses them via the <code>$$</code> prefix. For example, <code>{ $let: { vars: { total: { $multiply: ["$price", "$quantity"] } }, in: { $gt: ["$$total", 100] } } }</code> computes a total once and then tests it, avoiding the need to repeat the <code>$multiply</code> expression.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Reducing Duplication and Improving Readability</h3>
      <p class="text-sm text-ink-secondary mb-3">Without <code>$let</code>, complex expressions that reuse intermediate results require duplicating the same sub-expression multiple times. This is not just verbose -- it is error-prone, because changing the logic means updating every copy. <code>$let</code> solves this by computing the value once, binding it to a variable, and referencing it multiple times in the <code>in</code> expression. Variables are scoped to the <code>$let</code> block and do not leak into other stages or expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Variable Scoping and System Variables</h3>
      <p class="text-sm text-ink-secondary">Variables defined in <code>$let</code> use the <code>$$</code> prefix (e.g., <code>$$total</code>) to distinguish them from field paths (which use a single <code>$</code>). You can nest <code>$let</code> expressions, and inner variables shadow outer ones with the same name. MongoDB also provides built-in system variables like <code>$$ROOT</code> (the original input document), <code>$$CURRENT</code> (the current document being processed), <code>$$NOW</code> (current timestamp), and <code>$$REMOVE</code> (sentinel to exclude a field). User-defined variables from <code>$let</code> coexist with these system variables.</p>
    `,
    syntax: `// $let structure
{
  $let: {
    vars: {
      <varName1>: <expression1>,
      <varName2>: <expression2>
    },
    in: <expression-using-$$varName1-and-$$varName2>
  }
}

// Example: compute once, use twice
{
  $let: {
    vars: {
      total: { $multiply: ["$price", "$quantity"] }
    },
    in: {
      total: "$$total",
      discounted: { $multiply: ["$$total", 0.9] }
    }
  }
}`,
    examples: [
      {
        title: 'Compute and reuse a subtotal in order processing',
        description: 'Calculate subtotal once, then use it for tax and grand total without repeating the expression',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      billing: {
        $let: {
          vars: {
            subtotal: { $multiply: ["$unitPrice", "$quantity"] },
            taxRate: 0.08
          },
          in: {
            subtotal: "$$subtotal",
            tax: { $multiply: ["$$subtotal", "$$taxRate"] },
            grandTotal: {
              $multiply: ["$$subtotal", { $add: [1, "$$taxRate"] }]
            }
          }
        }
      }
    }
  }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    orderId: "ORD-1001",
    billing: { subtotal: 149.97, tax: 11.998, grandTotal: 161.968 }
  },
  {
    _id: ObjectId("..."),
    orderId: "ORD-1002",
    billing: { subtotal: 499.50, tax: 39.96, grandTotal: 539.46 }
  }
]`
      },
      {
        title: 'Conditional logic with $let to avoid duplication',
        description: 'Compute a discount tier once and use it in both the label and the calculation',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      total: 1,
      discount: {
        $let: {
          vars: {
            rate: {
              $switch: {
                branches: [
                  { case: { $gte: ["$total", 1000] }, then: 0.20 },
                  { case: { $gte: ["$total", 500] },  then: 0.10 },
                  { case: { $gte: ["$total", 100] },  then: 0.05 }
                ],
                default: 0
              }
            }
          },
          in: {
            rate: "$$rate",
            amount: { $multiply: ["$total", "$$rate"] },
            finalPrice: {
              $subtract: ["$total", { $multiply: ["$total", "$$rate"] }]
            }
          }
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), orderId: "ORD-1001", total: 1249.99, discount: { rate: 0.20, amount: 250.00, finalPrice: 999.99 } },
  { _id: ObjectId("..."), orderId: "ORD-1002", total: 75.00,   discount: { rate: 0, amount: 0, finalPrice: 75.00 } }
]`
      },
      {
        title: 'Nested $let for multi-step computation',
        description: 'Use an outer $let to compute base values, and an inner $let for derived values',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      analysis: {
        $let: {
          vars: {
            revenue: { $multiply: ["$price", "$unitsSold"] },
            cost: { $multiply: ["$costPerUnit", "$unitsSold"] }
          },
          in: {
            $let: {
              vars: {
                profit: { $subtract: ["$$revenue", "$$cost"] }
              },
              in: {
                revenue: "$$revenue",
                cost: "$$cost",
                profit: "$$profit",
                margin: {
                  $cond: {
                    if: { $gt: ["$$revenue", 0] },
                    then: { $divide: ["$$profit", "$$revenue"] },
                    else: 0
                  }
                }
              }
            }
          }
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Widget", analysis: { revenue: 2999.00, cost: 1500.00, profit: 1499.00, margin: 0.4998 } },
  { _id: ObjectId("..."), name: "Gadget", analysis: { revenue: 4999.00, cost: 3200.00, profit: 1799.00, margin: 0.3598 } }
]`
      }
    ],
    gotchas: [
      'Variables in $let must be referenced with $$ (double dollar sign). Using a single $ (e.g., "$total" instead of "$$total") references a document field, not the $let variable. This is the most common $let bug.',
      '$let variables are scoped to the in expression only. They are not available in other stages, other $project fields, or even sibling expressions within the same stage.',
      'Variable names in $let cannot start with $. The name is just a plain string like "total", and you reference it as "$$total". Trying to define a variable named "$total" causes an error.',
      'The vars object is evaluated BEFORE the in expression. You cannot reference one variable from another within the same vars block. Use nested $let to create dependent variables.',
      'If you define a variable with the same name as a system variable (like "ROOT" or "NOW"), your user-defined variable takes precedence within the $let scope, potentially hiding the system variable.'
    ],
    challenges: [
      { prompt: 'Use $let to compute a user\'s "engagement score" (posts * 3 + comments * 2 + likes) and then categorize it as "high" (>100), "medium" (>50), or "low" in a single expression.', hint: 'Define vars: { score: { $add: [{ $multiply: ["$posts", 3] }, { $multiply: ["$comments", 2] }, "$likes"] } }, then use $switch in the in expression on $$score' },
      { prompt: 'In an order pipeline, compute the shipping cost (10% of subtotal if under $50, free otherwise) using $let to avoid recalculating the subtotal.', hint: 'vars: { sub: { $multiply: ["$price", "$qty"] } }, in: { $cond: { if: { $lt: ["$$sub", 50] }, then: { $multiply: ["$$sub", 0.1] }, else: 0 } }' },
      { prompt: 'Write a nested $let that first computes daysSinceLastLogin, then uses it to determine a retention category and a boolean shouldSendEmail flag.', hint: 'Outer $let computes days with $dateDiff, inner $let uses $$days for both the category ($switch) and the email flag ($gt: ["$$days", 30])' }
    ],
    starterCode: `// $let: Define and use variables\ndb.orders.aggregate([\n  {\n    $project: {\n      orderId: 1,\n      billing: {\n        $let: {\n          vars: {\n            subtotal: { $multiply: ["$unitPrice", "$quantity"] },\n            taxRate: 0.08\n          },\n          in: {\n            subtotal: "$$subtotal",\n            tax: { $multiply: ["$$subtotal", "$$taxRate"] },\n            grandTotal: {\n              $multiply: ["$$subtotal", { $add: [1, "$$taxRate"] }]\n            }\n          }\n        }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-object.type-inspection': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$type, $convert, $isNumber - Type Inspection and Conversion</h2>
      <p class="text-sm text-ink-secondary mb-4">In the aggregation framework, <code>$type</code> returns a string indicating the BSON type of a value -- such as <code>"string"</code>, <code>"int"</code>, <code>"double"</code>, <code>"objectId"</code>, <code>"date"</code>, <code>"null"</code>, or <code>"missing"</code>. This is the aggregation-specific <code>$type</code> (not to be confused with the query operator <code>$type</code> used in <code>$match</code>). It is invaluable for data quality checks, schema validation in pipelines, and handling heterogeneous data where the same field may contain different types across documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$convert - Safe Type Casting</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$convert</code> explicitly casts a value to a specified type. Its critical feature is the <code>onError</code> and <code>onNull</code> parameters, which let you handle conversion failures gracefully instead of crashing the pipeline. For example, converting a string "abc" to an integer would normally throw an error, but with <code>onError: 0</code>, it silently returns 0. MongoDB also provides shorthand conversion operators -- <code>$toInt</code>, <code>$toString</code>, <code>$toDouble</code>, <code>$toDate</code>, <code>$toObjectId</code>, <code>$toBool</code>, <code>$toLong</code>, <code>$toDecimal</code> -- but these lack the <code>onError</code>/<code>onNull</code> safety net.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Type-Checking Operators</h3>
      <p class="text-sm text-ink-secondary">MongoDB provides a family of boolean type-checking operators: <code>$isNumber</code> returns true if the value is an integer, long, double, or decimal128. <code>$isArray</code> checks for arrays. These are useful as guard clauses in <code>$cond</code> or <code>$switch</code> to handle fields that may be different types. For example, a "quantity" field might be a number in some documents and a string like "N/A" in others -- using <code>$isNumber</code> before doing arithmetic prevents runtime errors.</p>
    `,
    syntax: `// $type -- returns BSON type as string
{ $type: <expression> }

// $convert -- safe type casting
{
  $convert: {
    input: <expression>,
    to: <type-string-or-number>,    // "int", "double", "string", "date", "objectId", etc.
    onError: <fallback-expr>,       // returned if conversion fails
    onNull: <fallback-expr>         // returned if input is null/missing
  }
}

// Shorthand conversions (no onError/onNull)
{ $toInt: <expr> }
{ $toString: <expr> }
{ $toDouble: <expr> }
{ $toDate: <expr> }
{ $toBool: <expr> }

// Type-checking booleans
{ $isNumber: <expr> }
{ $isArray: <expr> }`,
    examples: [
      {
        title: 'Audit field types across a collection',
        description: 'Check the BSON type of the "price" field to find type inconsistencies',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      priceType: { $type: "$price" },
      hasNumericPrice: { $isNumber: "$price" }
    }
  },
  { $match: { hasNumericPrice: false } }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Gift Card",  price: "variable", priceType: "string",  hasNumericPrice: false },
  { _id: ObjectId("..."), name: "Free Sample", price: null,       priceType: "null",    hasNumericPrice: false },
  { _id: ObjectId("..."), name: "Coming Soon", priceType: "missing", hasNumericPrice: false }
]`
      },
      {
        title: 'Safe string-to-number conversion with $convert',
        description: 'Convert a "quantity" field that may be a string, null, or number to a consistent integer',
        code: `db.orders.aggregate([
  {
    $project: {
      orderId: 1,
      originalQuantity: "$quantity",
      originalType: { $type: "$quantity" },
      safeQuantity: {
        $convert: {
          input: "$quantity",
          to: "int",
          onError: 0,
          onNull: 0
        }
      }
    }
  }
])`,
        result: `[
  { _id: ObjectId("..."), orderId: "ORD-1001", originalQuantity: 5,      originalType: "int",    safeQuantity: 5 },
  { _id: ObjectId("..."), orderId: "ORD-1002", originalQuantity: "12",   originalType: "string", safeQuantity: 12 },
  { _id: ObjectId("..."), orderId: "ORD-1003", originalQuantity: "N/A",  originalType: "string", safeQuantity: 0 },
  { _id: ObjectId("..."), orderId: "ORD-1004", originalQuantity: null,   originalType: "null",   safeQuantity: 0 }
]`
      },
      {
        title: 'Type-safe arithmetic with $isNumber guard',
        description: 'Only compute revenue for documents where price is actually numeric',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      revenue: {
        $cond: {
          if: {
            $and: [
              { $isNumber: "$price" },
              { $isNumber: "$unitsSold" }
            ]
          },
          then: { $multiply: ["$price", "$unitsSold"] },
          else: null
        }
      },
      dataQuality: {
        $switch: {
          branches: [
            {
              case: { $not: { $isNumber: "$price" } },
              then: "invalid_price"
            },
            {
              case: { $not: { $isNumber: "$unitsSold" } },
              then: "invalid_units"
            }
          ],
          default: "ok"
        }
      }
    }
  },
  { $match: { dataQuality: { $ne: "ok" } } }
])`,
        result: `[
  { _id: ObjectId("..."), name: "Gift Card",   revenue: null, dataQuality: "invalid_price" },
  { _id: ObjectId("..."), name: "Coming Soon",  revenue: null, dataQuality: "invalid_price" },
  { _id: ObjectId("..."), name: "Beta Widget",  revenue: null, dataQuality: "invalid_units" }
]`
      }
    ],
    gotchas: [
      '$type in aggregation returns lowercase strings like "int", "double", "string". The query $type uses BSON type numbers (1, 2, 16) or aliases. Do not mix up the two -- aggregation $type always returns strings.',
      '$convert with onError catches conversion FAILURES (e.g., "abc" to int), but $toInt without onError throws an error and kills the entire pipeline. Always prefer $convert for untrusted data.',
      '$isNumber returns true for int, long, double, and decimal128 -- but NOT for strings that contain numeric characters like "42". Use $convert to parse numeric strings.',
      '$type returns "missing" (a string) when a field does not exist, but $isNumber returns false for missing fields. The string "missing" is truthy, so checking { $type: "$field" } in a boolean context always evaluates to true.',
      '$convert between incompatible types (e.g., object to int) triggers the onError handler. Without onError, this is a fatal pipeline error. Always provide onError and onNull when converting user data or imported data of unknown quality.'
    ],
    challenges: [
      { prompt: 'Write a data quality report that groups products by the BSON type of their "price" field. Count how many products have each type.', hint: 'Use $group with _id: { $type: "$price" } and count: { $sum: 1 }' },
      { prompt: 'Safely convert a "createdAt" field that may be a date, a string, or null into a consistent Date type using $convert with appropriate fallbacks.', hint: 'Use $convert: { input: "$createdAt", to: "date", onError: null, onNull: null }' },
      { prompt: 'Create a pipeline that computes the sum of order totals, but safely handles documents where "total" is stored as a string by converting it first.', hint: 'First $addFields to convert with $convert: { input: "$total", to: "double", onError: 0, onNull: 0 }, then $group with $sum on the converted field' }
    ],
    starterCode: `// Type inspection: $type, $convert, $isNumber\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      price: 1,\n      priceType: { $type: "$price" },\n      safePrice: {\n        $convert: {\n          input: "$price",\n          to: "double",\n          onError: 0,\n          onNull: 0\n        }\n      },\n      isValidPrice: { $isNumber: "$price" }\n    }\n  }\n])`
  }

};

export default aggConditionalObject;
