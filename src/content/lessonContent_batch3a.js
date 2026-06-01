// Batch 3a: Aggregation Advanced Stages (12) + Expressions Arithmetic (5) + Expressions String (6)
// Each lesson keyed by "courseId.moduleId.lessonId"

const batch3a = {

  // ============================================================
  // AGGREGATION ADVANCED STAGES (12 lessons)
  // ============================================================

  'query-language.agg-advanced.bucket': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bucket</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$bucket</code> categorizes incoming documents into groups (buckets) based on a specified expression and boundary values. Each bucket captures documents whose <code>groupBy</code> value falls within its range. Think of it as building a histogram.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Required Fields</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>groupBy</code> -- the expression to group by (usually a field path like <code>"$age"</code>)</li>
        <li><code>boundaries</code> -- an array of values that define bucket edges. Must be sorted ascending and all the same type.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Optional Fields</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>default</code> -- a bucket id for documents that don't fall into any boundary range (e.g., null values or out-of-range)</li>
        <li><code>output</code> -- accumulators like <code>$sum</code>, <code>$avg</code>, <code>$push</code> to compute per bucket</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Boundary Ranges</h3>
      <p class="text-sm text-ink-secondary mb-4">Each bucket includes the lower boundary and excludes the upper: <code>[lower, upper)</code>. So boundaries <code>[0, 25, 50, 100]</code> create three buckets: 0-24, 25-49, 50-99.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $bucket: {
      groupBy: "$fieldName",
      boundaries: [0, 25, 50, 75, 100],
      default: "Other",
      output: {
        count: { $sum: 1 },
        avgValue: { $avg: "$fieldName" },
        docs: { $push: "$name" }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Bucket users by age',
        description: 'Group users into age ranges',
        code: `db.users.aggregate([
  {
    $bucket: {
      groupBy: "$age",
      boundaries: [20, 30, 40, 60],
      default: "Unknown",
      output: {
        count: { $sum: 1 },
        names: { $push: "$name" }
      }
    }
  }
])`,
        result: `[
  { _id: 20, count: 3, names: ["Alice Chen","Dave Park","Frank Li"] },
  { _id: 30, count: 2, names: ["Bob Kumar","Eve Johnson"] },
  { _id: 40, count: 2, names: ["Carol Wright","Hank Wilson"] },
  { _id: "Unknown", count: 1, names: ["Grace Patel"] }
]`
      },
      {
        title: 'Bucket products by price tier',
        code: `db.products.aggregate([
  {
    $bucket: {
      groupBy: "$price",
      boundaries: [0, 50, 150, 400, 1000],
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" }
      }
    }
  }
])`,
        result: `[
  { _id: 0, count: 3, avgPrice: 30.32 },
  { _id: 50, count: 2, avgPrice: 134.99 },
  { _id: 150, count: 1, avgPrice: 349.99 },
  { _id: 400, count: 1, avgPrice: 599.99 }
]`
      }
    ],
    gotchas: [
      'Boundaries must be sorted in ascending order and all the same type. Mixing numbers and strings throws an error.',
      'Without a default bucket, documents outside the boundary range cause an error -- they have nowhere to go.',
      'A null or missing groupBy field value goes to the default bucket. If there is no default, it errors.',
      'The _id of each output document is the lower boundary of that bucket, not a range string.',
    ],
    challenges: [
      { prompt: 'Bucket users by age into groups: 0-25, 25-35, 35-60', hint: 'Use boundaries: [0, 25, 35, 60] with $bucket' },
      { prompt: 'Bucket products by price into tiers and count each', hint: 'groupBy: "$price" with boundaries and $sum: 1' },
    ],
    starterCode: `// $bucket: group documents into custom ranges\ndb.users.aggregate([\n  {\n    $bucket: {\n      groupBy: "$age",\n      boundaries: [20, 30, 40, 60],\n      default: "Unknown",\n      output: { count: { $sum: 1 } }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.bucket-auto': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bucketAuto</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$bucketAuto</code> automatically determines bucket boundaries to evenly distribute documents into a specified number of buckets. You tell it how many buckets you want, and MongoDB figures out the boundaries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>groupBy</code> -- the field expression to bucket by</li>
        <li><code>buckets</code> -- desired number of buckets (integer)</li>
        <li><code>output</code> -- optional accumulators per bucket</li>
        <li><code>granularity</code> -- optional preferred number series for boundaries</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Granularity Series</h3>
      <p class="text-sm text-ink-secondary mb-4">The optional <code>granularity</code> rounds boundaries to a preferred number series:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>"R5"</code> -- Renard R5 series (1, 1.6, 2.5, 4, 6.3, 10...)</li>
        <li><code>"R10"</code> -- Renard R10 series (finer steps)</li>
        <li><code>"R20"</code>, <code>"R40"</code>, <code>"R80"</code> -- progressively finer</li>
        <li><code>"1-2-5"</code> -- 1, 2, 5, 10, 20, 50... (common for charts)</li>
        <li><code>"E6"</code>, <code>"E12"</code>, <code>"E24"</code>, etc. -- electronics resistor series</li>
        <li><code>"POWERSOF2"</code> -- 1, 2, 4, 8, 16, 32...</li>
      </ul>
    `,
    syntax: `db.collection.aggregate([
  {
    $bucketAuto: {
      groupBy: "$fieldName",
      buckets: 4,
      output: {
        count: { $sum: 1 },
        avg: { $avg: "$fieldName" }
      },
      granularity: "R5"   // optional
    }
  }
])`,
    examples: [
      {
        title: 'Auto-bucket users by age',
        code: `db.users.aggregate([
  {
    $bucketAuto: {
      groupBy: "$age",
      buckets: 3,
      output: { count: { $sum: 1 } }
    }
  }
])`,
        result: `[
  { _id: { min: null, max: 28 }, count: 2 },
  { _id: { min: 28, max: 42 }, count: 4 },
  { _id: { min: 42, max: 55 }, count: 2 }
]`
      },
      {
        title: 'With POWERSOF2 granularity',
        code: `db.products.aggregate([
  {
    $bucketAuto: {
      groupBy: "$price",
      buckets: 4,
      granularity: "POWERSOF2"
    }
  }
])`,
        result: `// Boundaries snap to powers of 2
// e.g., 16, 32, 64, 128, 256, 512, 1024`
      }
    ],
    gotchas: [
      'The actual number of buckets may be less than requested if there are fewer distinct values than buckets.',
      '$bucketAuto output _id is an object { min, max }, not a single value like $bucket.',
      'granularity only works with numeric groupBy values. Using it on strings throws an error.',
      'Documents with null or missing groupBy values get their own bucket at the beginning.',
    ],
    challenges: [
      { prompt: 'Auto-bucket products by price into 3 buckets', hint: 'groupBy: "$price", buckets: 3' },
      { prompt: 'Auto-bucket users by loginCount with POWERSOF2 granularity', hint: 'groupBy: "$loginCount", granularity: "POWERSOF2"' },
    ],
    starterCode: `// $bucketAuto: let MongoDB pick the boundaries\ndb.products.aggregate([\n  {\n    $bucketAuto: {\n      groupBy: "$price",\n      buckets: 3,\n      output: { count: { $sum: 1 }, avgPrice: { $avg: "$price" } }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.facet': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$facet</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$facet</code> runs multiple aggregation sub-pipelines in parallel on the same set of input documents. Each sub-pipeline produces its own array of output documents, all returned in a single document with named fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">Each facet receives the exact same input documents. The sub-pipelines run independently. The output is a single document where each field name is a facet name, and its value is the array of results from that sub-pipeline.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>E-commerce faceted search: simultaneously compute price ranges, category counts, and brand lists</li>
        <li>Dashboard queries: get totals, breakdowns, and top items in one round trip</li>
        <li>Multi-dimensional analytics: produce different groupings from the same dataset</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Restrictions</h3>
      <p class="text-sm text-ink-secondary mb-4">Sub-pipelines cannot include <code>$out</code>, <code>$merge</code>, <code>$facet</code> (no nesting), or <code>$collStats</code>.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $facet: {
      "facetName1": [ /* pipeline stages */ ],
      "facetName2": [ /* pipeline stages */ ],
      "facetName3": [ /* pipeline stages */ ]
    }
  }
])`,
    examples: [
      {
        title: 'Product dashboard facets',
        description: 'Get category counts, price stats, and top rated in one query',
        code: `db.products.aggregate([
  {
    $facet: {
      byCategory: [
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ],
      priceStats: [
        { $group: {
            _id: null,
            avg: { $avg: "$price" },
            min: { $min: "$price" },
            max: { $max: "$price" }
        }}
      ],
      topRated: [
        { $sort: { rating: -1 } },
        { $limit: 3 },
        { $project: { name: 1, rating: 1 } }
      ]
    }
  }
])`,
        result: `[{
  byCategory: [
    { _id: "electronics", count: 4 },
    { _id: "sports", count: 3 },
    { _id: "furniture", count: 1 }
  ],
  priceStats: [{ _id: null, avg: 170.11, min: 24.99, max: 599.99 }],
  topRated: [
    { name: "Noise-Cancelling Headphones", rating: 4.9 },
    { name: "Standing Desk", rating: 4.8 },
    { name: "Mechanical Keyboard", rating: 4.7 }
  ]
}]`
      },
      {
        title: 'Paginated results with total count',
        code: `db.users.aggregate([
  {
    $facet: {
      metadata: [{ $count: "total" }],
      data: [
        { $sort: { name: 1 } },
        { $skip: 0 },
        { $limit: 5 }
      ]
    }
  }
])`,
        result: `[{
  metadata: [{ total: 8 }],
  data: [ /* first 5 users sorted by name */ ]
}]`
      }
    ],
    gotchas: [
      '$facet always returns exactly one document, even if input is empty. Each facet value would be an empty array [].',
      'You cannot nest $facet inside $facet. If you need nested groupings, use $group stages within the sub-pipelines.',
      'All sub-pipelines see the same input. A $match before $facet reduces documents for ALL facets. A $match inside a facet only affects that facet.',
      'Each sub-pipeline can use up to 100MB of RAM independently. Use allowDiskUse for large datasets.',
    ],
    challenges: [
      { prompt: 'Create a facet with user counts by role AND average age', hint: 'Two sub-pipelines: one $group by role, one $group with $avg' },
      { prompt: 'Build a faceted product search with category counts and price range', hint: 'Use $facet with two named sub-pipelines' },
    ],
    starterCode: `// $facet: multiple sub-pipelines in parallel\ndb.products.aggregate([\n  {\n    $facet: {\n      byCategory: [\n        { $group: { _id: "$category", count: { $sum: 1 } } }\n      ],\n      topRated: [\n        { $sort: { rating: -1 } },\n        { $limit: 3 }\n      ]\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.graph-lookup': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$graphLookup</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$graphLookup</code> performs a recursive search on a collection, following a chain of references from document to document. It is used for traversing graph or tree structures like org charts, social networks, or category hierarchies.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>from</code> -- the collection to search recursively</li>
        <li><code>startWith</code> -- expression for the initial value(s) to match</li>
        <li><code>connectFromField</code> -- field in each matching doc that provides the next value to look up</li>
        <li><code>connectToField</code> -- field in the target collection to match against</li>
        <li><code>as</code> -- output array field name for all traversed documents</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Optional Controls</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>maxDepth</code> -- maximum recursion depth (0 = direct connections only)</li>
        <li><code>depthField</code> -- adds a field to each result showing its depth from the start</li>
        <li><code>restrictSearchWithMatch</code> -- additional filter applied at each recursion level</li>
      </ul>
    `,
    syntax: `db.collection.aggregate([
  {
    $graphLookup: {
      from: "collectionName",
      startWith: "$startField",
      connectFromField: "parentField",
      connectToField: "_id",
      as: "ancestors",
      maxDepth: 5,
      depthField: "depth",
      restrictSearchWithMatch: { active: true }
    }
  }
])`,
    examples: [
      {
        title: 'Org chart traversal',
        description: 'Find the reporting chain for each employee',
        code: `// Given employees collection with managerId field:
db.employees.aggregate([
  {
    $graphLookup: {
      from: "employees",
      startWith: "$managerId",
      connectFromField: "managerId",
      connectToField: "_id",
      as: "reportingChain",
      maxDepth: 10,
      depthField: "level"
    }
  }
])`,
        result: `// Each employee now has "reportingChain" array
// containing all managers up to CEO, each with "level" field`
      },
      {
        title: 'Category hierarchy',
        code: `// Given categories with parentCategory field:
db.categories.aggregate([
  { $match: { _id: "smartphones" } },
  {
    $graphLookup: {
      from: "categories",
      startWith: "$parentCategory",
      connectFromField: "parentCategory",
      connectToField: "_id",
      as: "ancestors"
    }
  }
])`,
        result: `// smartphones -> electronics -> all-products
{
  _id: "smartphones",
  ancestors: [
    { _id: "electronics", parentCategory: "all-products" },
    { _id: "all-products", parentCategory: null }
  ]
}`
      }
    ],
    gotchas: [
      '$graphLookup does not follow a specific order of traversal (BFS or DFS). Use depthField and $sort to order results.',
      'maxDepth: 0 means only direct connections. Omitting maxDepth allows unlimited recursion (careful with cycles).',
      'Cycles are handled: $graphLookup will not visit the same document twice even in circular references.',
      'The "from" collection must be in the same database. You cannot do cross-database graph traversals.',
    ],
    challenges: [
      { prompt: 'Describe how $graphLookup differs from $lookup', hint: '$graphLookup is recursive; $lookup is a single-level join' },
      { prompt: 'What does maxDepth: 0 return?', hint: 'Only immediate/direct connections, no recursion beyond the first match' },
    ],
    starterCode: `// $graphLookup: recursive search through connected documents\n// Imagine an employees collection with managerId\n// This finds all managers up the chain\ndb.users.find({})`,
  },

  'query-language.agg-advanced.redact': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$redact</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$redact</code> restricts the content of documents based on field-level access control. It walks through each level of a document and decides whether to include or exclude each sub-document based on an expression.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">System Variables</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$$DESCEND</code> -- include this level and continue evaluating nested sub-documents</li>
        <li><code>$$PRUNE</code> -- exclude this entire sub-document (and everything nested inside it)</li>
        <li><code>$$KEEP</code> -- include this entire sub-document (and everything nested inside it, without further checks)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Recurses</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$redact</code> evaluates the expression at each document level. When it encounters an embedded document or array of documents, it evaluates the expression again for each nested document. This makes it powerful for field-level security where different parts of a document have different access levels.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Pattern</h3>
      <p class="text-sm text-ink-secondary mb-4">The typical pattern uses <code>$cond</code> with a test expression, returning one of the three system variables.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $redact: {
      $cond: {
        if: { /* boolean expression */ },
        then: "$$DESCEND",   // or "$$KEEP"
        else: "$$PRUNE"
      }
    }
  }
])`,
    examples: [
      {
        title: 'Redact based on access level',
        description: 'Only include sub-documents matching user access level',
        code: `// Each sub-doc has an "accessLevel" field
db.reports.aggregate([
  {
    $redact: {
      $cond: {
        if: { $lte: ["$accessLevel", 3] },
        then: "$$DESCEND",
        else: "$$PRUNE"
      }
    }
  }
])`,
        result: `// Sub-documents with accessLevel > 3 are pruned
// Sub-documents with accessLevel <= 3 are kept,
// and their children are evaluated recursively`
      },
      {
        title: '$redact as a $match alternative',
        description: '$$KEEP and $$PRUNE at top level works like $match',
        code: `db.orders.aggregate([
  {
    $redact: {
      $cond: {
        if: { $gt: ["$total", 100] },
        then: "$$KEEP",
        else: "$$PRUNE"
      }
    }
  }
])`,
        result: `// Equivalent to { $match: { total: { $gt: 100 } } }
// but $redact can also work at nested levels`
      }
    ],
    gotchas: [
      '$redact evaluates at EVERY document level. If your condition field exists only at certain levels, you may get unexpected prunes. Use $ifNull to handle missing fields.',
      'Using $$DESCEND on a leaf (non-document) field has no effect -- it is equivalent to $$KEEP at that point.',
      'Unlike $project, $redact keeps all fields at a level. It only decides whether to include or exclude entire sub-documents.',
      '$redact + $$KEEP at the top level skips recursion into nested docs. Use $$DESCEND if you need to check every level.',
    ],
    challenges: [
      { prompt: 'What is the difference between $$DESCEND and $$KEEP?', hint: '$$DESCEND continues checking nested levels, $$KEEP includes everything without further checks' },
      { prompt: 'Use $redact to filter orders with total > 200', hint: '$cond with $gt and $$KEEP / $$PRUNE' },
    ],
    starterCode: `// $redact: field-level access control\n// Keep only orders with total > 100\ndb.orders.aggregate([\n  {\n    $redact: {\n      $cond: {\n        if: { $gt: ["$total", 100] },\n        then: "$$KEEP",\n        else: "$$PRUNE"\n      }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.replace-root': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$replaceRoot</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$replaceRoot</code> promotes an embedded document to the top level, replacing all existing fields. The specified <code>newRoot</code> expression becomes the entire document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">newRoot Expression</h3>
      <p class="text-sm text-ink-secondary mb-4">The <code>newRoot</code> can be any expression that resolves to a document: a field path (like <code>"$address"</code>), a <code>$mergeObjects</code> expression, or any computed document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceWith</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$replaceWith</code> is an alias for <code>$replaceRoot</code> introduced in MongoDB 4.2. Instead of <code>{ $replaceRoot: { newRoot: expr } }</code>, you write <code>{ $replaceWith: expr }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Pattern: Merge + Replace</h3>
      <p class="text-sm text-ink-secondary mb-4">Use <code>$mergeObjects</code> with <code>$replaceRoot</code> to promote an embedded document while preserving some top-level fields.</p>
    `,
    syntax: `// $replaceRoot
db.collection.aggregate([
  { $replaceRoot: { newRoot: "$embeddedDoc" } }
])

// $replaceWith (alias, shorter)
db.collection.aggregate([
  { $replaceWith: "$embeddedDoc" }
])

// Merge then replace
db.collection.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          { originalId: "$_id" },
          "$embeddedDoc"
        ]
      }
    }
  }
])`,
    examples: [
      {
        title: 'Promote address to top level',
        code: `db.users.aggregate([
  { $replaceRoot: { newRoot: "$address" } }
])`,
        result: `[
  { city: "San Francisco", state: "CA", zip: "94102" },
  { city: "New York", state: "NY", zip: "10001" },
  { city: "Chicago", state: "IL", zip: "60601" },
  ...
]`
      },
      {
        title: 'Merge parent fields with embedded doc',
        code: `db.users.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          { userName: "$name", userEmail: "$email" },
          "$address"
        ]
      }
    }
  }
])`,
        result: `[
  { userName: "Alice Chen", userEmail: "alice@example.com",
    city: "San Francisco", state: "CA", zip: "94102" },
  ...
]`
      },
      {
        title: 'Promote product specs',
        code: `db.products.aggregate([
  {
    $replaceWith: {
      $mergeObjects: [
        { name: "$name", price: "$price" },
        "$specs"
      ]
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99,
    weight: "85g", battery: "AA", dpi: 1600 },
  ...
]`
      }
    ],
    gotchas: [
      'If newRoot resolves to a non-document (null, string, number), the stage throws an error. Guard with $ifNull or $cond.',
      'If the embedded field is missing on some documents, those documents will error. Use { $ifNull: ["$field", {}] } as a fallback.',
      'All original top-level fields are GONE after $replaceRoot. Use $mergeObjects to preserve any fields you need.',
      '$replaceWith is just syntactic sugar for $replaceRoot. They are functionally identical.',
    ],
    challenges: [
      { prompt: 'Extract all user addresses as top-level documents', hint: '{ $replaceRoot: { newRoot: "$address" } }' },
      { prompt: 'Promote specs while keeping product name and price', hint: 'Use $mergeObjects inside $replaceRoot' },
    ],
    starterCode: `// $replaceRoot: promote embedded document to top level\ndb.users.aggregate([\n  {\n    $replaceRoot: {\n      newRoot: {\n        $mergeObjects: [\n          { name: "$name" },\n          "$address"\n        ]\n      }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.sample': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sample</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sample</code> randomly selects a specified number of documents from the input. It is useful for getting a representative sample, A/B testing, random recommendations, or exploring unfamiliar data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>size</code> -- the number of documents to randomly select (required, positive integer)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two Internal Strategies</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB uses one of two methods depending on conditions:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Random sort</strong>: If <code>$sample</code> is the first stage AND size is less than 5% of collection AND collection has more than 100 documents, MongoDB uses a pseudo-random cursor. This is fast.</li>
        <li><strong>In-memory sort</strong>: Otherwise, it adds a random key to every document, sorts by it, and takes the first N. This is slower and subject to the 100MB memory limit.</li>
      </ul>
    `,
    syntax: `db.collection.aggregate([
  { $sample: { size: N } }
])`,
    examples: [
      {
        title: 'Get 3 random users',
        code: `db.users.aggregate([
  { $sample: { size: 3 } }
])`,
        result: `// Returns 3 randomly selected user documents
// Results differ on each execution`
      },
      {
        title: 'Random product recommendation',
        description: 'Get a random highly-rated product',
        code: `db.products.aggregate([
  { $match: { rating: { $gte: 4.5 } } },
  { $sample: { size: 1 } },
  { $project: { name: 1, price: 1, rating: 1 } }
])`,
        result: `// One random product with rating >= 4.5
[{ name: "Standing Desk", price: 599.99, rating: 4.8 }]`
      }
    ],
    gotchas: [
      '$sample is pseudo-random, not cryptographically random. Do not use it for security-sensitive random selection.',
      'When $sample is NOT the first stage, it uses in-memory random sort, which is much slower and subject to the 100MB RAM limit.',
      'If size is greater than the number of documents, $sample returns all documents (no duplicates, no error).',
      '$sample does not use indexes. Performance depends entirely on collection size and the internal strategy chosen.',
    ],
    challenges: [
      { prompt: 'Get 2 random products from the collection', hint: '{ $sample: { size: 2 } }' },
      { prompt: 'Get 1 random order that was delivered', hint: '$match for status "delivered" then $sample size 1' },
    ],
    starterCode: `// $sample: random document selection\ndb.products.aggregate([\n  { $sample: { size: 2 } }\n])`,
  },

  'query-language.agg-advanced.sort-by-count': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sortByCount</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sortByCount</code> groups documents by a specified expression, counts the occurrences of each group, and sorts by count in descending order. It is a convenient shorthand that replaces a common <code>$group</code> + <code>$sort</code> pattern.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Equivalent Pipeline</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>{ $sortByCount: "$field" }</code> is equivalent to:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>{ $group: { _id: "$field", count: { $sum: 1 } } }</code></li>
        <li><code>{ $sort: { count: -1 } }</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Expression Input</h3>
      <p class="text-sm text-ink-secondary mb-4">The argument can be any valid expression, not just a field path. You can use operators like <code>$toLower</code>, <code>$arrayElemAt</code>, or <code>$cond</code> to transform values before counting.</p>
    `,
    syntax: `// Shorthand
db.collection.aggregate([
  { $sortByCount: "$fieldName" }
])

// Equivalent to:
db.collection.aggregate([
  { $group: { _id: "$fieldName", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])`,
    examples: [
      {
        title: 'Count users by role',
        code: `db.users.aggregate([
  { $sortByCount: "$role" }
])`,
        result: `[
  { _id: "user", count: 3 },
  { _id: "admin", count: 3 },
  { _id: "moderator", count: 1 },
  { _id: null, count: 1 }
]`
      },
      {
        title: 'Count products by category',
        code: `db.products.aggregate([
  { $sortByCount: "$category" }
])`,
        result: `[
  { _id: "electronics", count: 4 },
  { _id: "sports", count: 3 },
  { _id: "furniture", count: 1 }
]`
      },
      {
        title: 'Count log entries by level',
        code: `db.logs.aggregate([
  { $sortByCount: "$level" }
])`,
        result: `[
  { _id: "error", count: 2 },
  { _id: "warn", count: 2 },
  { _id: "info", count: 2 }
]`
      }
    ],
    gotchas: [
      '$sortByCount always sorts descending by count. You cannot change the sort order without adding an additional $sort stage.',
      'The output field is always named "count". You cannot rename it within $sortByCount -- use a subsequent $project to rename.',
      'If you need additional accumulators (like $avg, $push), you cannot use $sortByCount. Use explicit $group + $sort instead.',
      'Null and missing values are grouped together under _id: null.',
    ],
    challenges: [
      { prompt: 'Count orders by status and sort by most common', hint: '{ $sortByCount: "$status" }' },
      { prompt: 'Count users by state (nested field)', hint: '{ $sortByCount: "$address.state" }' },
    ],
    starterCode: `// $sortByCount: shorthand for $group + $sort\ndb.users.aggregate([\n  { $sortByCount: "$role" }\n])`,
  },

  'query-language.agg-advanced.union-with': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unionWith</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unionWith</code> combines the results of two collections into a single result set, similar to SQL's <code>UNION ALL</code>. It appends documents from the specified collection to the pipeline. Duplicates are NOT removed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>coll</code> -- the name of the collection to union with</li>
        <li><code>pipeline</code> -- optional aggregation pipeline to apply to the union collection before combining</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Schema Flexibility</h3>
      <p class="text-sm text-ink-secondary mb-4">The collections do not need to have the same schema. Documents from both collections are combined as-is. Fields that exist in one collection but not the other simply won't appear on those documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple Unions</h3>
      <p class="text-sm text-ink-secondary mb-4">Chain multiple <code>$unionWith</code> stages to combine more than two collections.</p>
    `,
    syntax: `// Simple union
db.collectionA.aggregate([
  { $unionWith: "collectionB" }
])

// With pipeline on the union collection
db.collectionA.aggregate([
  {
    $unionWith: {
      coll: "collectionB",
      pipeline: [
        { $match: { status: "active" } },
        { $project: { name: 1, type: 1 } }
      ]
    }
  }
])`,
    examples: [
      {
        title: 'Combine users and logs for audit',
        code: `db.users.aggregate([
  { $project: { source: "users", name: 1, date: "$joinedAt" } },
  {
    $unionWith: {
      coll: "logs",
      pipeline: [
        { $project: { source: "logs", name: "$message", date: "$timestamp" } }
      ]
    }
  },
  { $sort: { date: -1 } }
])`,
        result: `// All documents combined and sorted by date
// Each has source, name, and date fields`
      },
      {
        title: 'Union with filtering',
        code: `db.users.aggregate([
  { $match: { role: "admin" } },
  { $project: { name: 1, type: { $literal: "admin" } } },
  {
    $unionWith: {
      coll: "users",
      pipeline: [
        { $match: { role: "moderator" } },
        { $project: { name: 1, type: { $literal: "mod" } } }
      ]
    }
  }
])`,
        result: `// Admins and moderators combined with type labels`
      }
    ],
    gotchas: [
      '$unionWith is UNION ALL, not UNION. Duplicate documents appear multiple times. Add a $group stage to deduplicate if needed.',
      'You can $unionWith the same collection you are already querying. This is useful for combining different filtered subsets.',
      'The pipeline parameter only applies to the union collection, not to the main pipeline documents.',
      'On sharded clusters, $unionWith can read from collections on different shards, but both collections must be in the same database.',
    ],
    challenges: [
      { prompt: 'Combine all user names and product names into one list', hint: '$project name from users, then $unionWith products projecting name' },
      { prompt: 'Union users and orders with a "source" label field', hint: 'Add a literal "source" field in each $project' },
    ],
    starterCode: `// $unionWith: combine collections like SQL UNION ALL\ndb.users.aggregate([\n  { $project: { name: 1, source: { $literal: "user" } } },\n  {\n    $unionWith: {\n      coll: "products",\n      pipeline: [\n        { $project: { name: 1, source: { $literal: "product" } } }\n      ]\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.densify': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$densify</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$densify</code> fills gaps in a sequence of values by generating new documents where values are missing. This is essential for time-series data where you need entries for every interval, even when no events occurred.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>field</code> -- the field to densify (must contain numeric or date values)</li>
        <li><code>range</code> -- controls how gaps are filled:
          <ul class="ml-4 space-y-1">
            <li><code>step</code> -- increment between generated values</li>
            <li><code>unit</code> -- time unit for dates (hour, day, week, month, year, etc.)</li>
            <li><code>bounds</code> -- <code>"full"</code> (min to max of data) or <code>"partition"</code> (within each partition) or <code>[lower, upper]</code> explicit range</li>
          </ul>
        </li>
        <li><code>partitionByFields</code> -- optional array of fields to densify within groups independently</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Generated Documents</h3>
      <p class="text-sm text-ink-secondary mb-4">Generated documents contain ONLY the densify field (and partition fields if specified). All other fields are missing. Use <code>$fill</code> after <code>$densify</code> to populate them.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $densify: {
      field: "timestamp",
      range: {
        step: 1,
        unit: "hour",       // for date fields
        bounds: "full"       // or "partition" or [lower, upper]
      },
      partitionByFields: ["category"]  // optional
    }
  }
])`,
    examples: [
      {
        title: 'Fill hourly gaps in log timestamps',
        code: `db.logs.aggregate([
  { $sort: { timestamp: 1 } },
  {
    $densify: {
      field: "timestamp",
      range: {
        step: 1,
        unit: "hour",
        bounds: "full"
      }
    }
  }
])`,
        result: `// Original logs had gaps between entries
// Now every hour has a document
// Generated docs have only the "timestamp" field
// Original docs retain all their fields`
      },
      {
        title: 'Densify numeric sequence',
        code: `// Given scores: [10, 20, 50]
db.scores.aggregate([
  {
    $densify: {
      field: "value",
      range: {
        step: 10,
        bounds: "full"
      }
    }
  }
])`,
        result: `// Output: value = 10, 20, 30, 40, 50
// Documents for 30 and 40 are generated (only have "value" field)`
      }
    ],
    gotchas: [
      'Generated documents only have the densify field and partition fields. All other fields are missing/undefined. Follow with $fill to populate them.',
      'bounds: "full" uses the min and max values from the entire dataset. bounds: "partition" uses min/max within each partition.',
      'For date fields, you must specify the "unit" parameter. For numeric fields, omit "unit".',
      '$densify must come after $sort on the densify field, otherwise the behavior is undefined for partitioned data.',
    ],
    challenges: [
      { prompt: 'Why would you use $densify followed by $fill?', hint: '$densify creates placeholder docs for gaps, $fill populates their missing fields' },
      { prompt: 'What does bounds: "partition" do differently from "full"?', hint: 'It densifies within each group independently rather than across the whole dataset' },
    ],
    starterCode: `// $densify: fill gaps in sequences\n// Fill hourly gaps in log timestamps\ndb.logs.aggregate([\n  { $sort: { timestamp: 1 } },\n  {\n    $densify: {\n      field: "timestamp",\n      range: {\n        step: 1,\n        unit: "hour",\n        bounds: "full"\n      }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.fill': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$fill</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$fill</code> populates null or missing field values. It is typically used after <code>$densify</code> to populate the generated placeholder documents, or independently to handle sparse data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Fill Methods</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>value</code> -- fill with a constant value or expression</li>
        <li><code>method: "linear"</code> -- linear interpolation between surrounding non-null values (numeric fields only)</li>
        <li><code>method: "locf"</code> -- Last Observation Carried Forward: use the most recent non-null value</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>partitionBy</code> or <code>partitionByFields</code> -- fill within groups independently</li>
        <li><code>sortBy</code> -- required when using "linear" or "locf" methods (determines order for interpolation)</li>
        <li><code>output</code> -- object specifying which fields to fill and how</li>
      </ul>
    `,
    syntax: `db.collection.aggregate([
  {
    $fill: {
      partitionByFields: ["category"],   // optional
      sortBy: { timestamp: 1 },          // required for linear/locf
      output: {
        "price": { method: "linear" },
        "status": { method: "locf" },
        "region": { value: "unknown" }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Fill with LOCF (Last Observation Carried Forward)',
        description: 'Carry the last known value forward for missing entries',
        code: `// After $densify created gaps in hourly data
db.metrics.aggregate([
  { $sort: { timestamp: 1 } },
  {
    $fill: {
      sortBy: { timestamp: 1 },
      output: {
        "temperature": { method: "locf" },
        "status": { method: "locf" }
      }
    }
  }
])`,
        result: `// Missing temperature values are filled with
// the last known temperature reading
// e.g., if 10:00=72, 11:00=null, 12:00=null, 13:00=75
// becomes: 10:00=72, 11:00=72, 12:00=72, 13:00=75`
      },
      {
        title: 'Fill with linear interpolation',
        code: `db.sensors.aggregate([
  {
    $fill: {
      sortBy: { readingTime: 1 },
      output: {
        "value": { method: "linear" }
      }
    }
  }
])`,
        result: `// Gaps are filled with linearly interpolated values
// e.g., if values are 10, null, null, 40
// becomes: 10, 20, 30, 40`
      },
      {
        title: 'Fill with a constant value',
        code: `db.users.aggregate([
  {
    $fill: {
      output: {
        "age": { value: 0 },
        "role": { value: "unassigned" }
      }
    }
  }
])`,
        result: `// Any null/missing age becomes 0
// Any null/missing role becomes "unassigned"`
      }
    ],
    gotchas: [
      'sortBy is required when using "linear" or "locf" methods. It is not needed for constant "value" fills.',
      '"linear" interpolation only works with numeric fields. Using it on strings or dates causes an error.',
      'LOCF at the start of a partition (no previous value exists) leaves the field null. It cannot look backward.',
      'Each field in output can use a different fill method. You can mix "linear", "locf", and "value" in the same $fill stage.',
    ],
    challenges: [
      { prompt: 'What does LOCF stand for and when is it useful?', hint: 'Last Observation Carried Forward -- useful for time-series with sporadic readings' },
      { prompt: 'Fill null ages in users with value 0', hint: 'output: { "age": { value: 0 } }' },
    ],
    starterCode: `// $fill: populate null/missing values\ndb.users.aggregate([\n  {\n    $fill: {\n      output: {\n        "age": { value: 0 }\n      }\n    }\n  }\n])`,
  },

  'query-language.agg-advanced.set-window-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$setWindowFields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$setWindowFields</code> performs window function computations on a sorted partition of documents, similar to SQL window functions (OVER / PARTITION BY / ORDER BY). Each document gets new computed fields based on its surrounding documents in the window.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parameters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>partitionBy</code> -- expression to group documents (like SQL PARTITION BY)</li>
        <li><code>sortBy</code> -- determines document order within each partition</li>
        <li><code>output</code> -- defines new fields using window functions and optional window specification</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Window Specification</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>documents: [-N, N]</code> -- row-based window (e.g., <code>[-1, 1]</code> = previous, current, next)</li>
        <li><code>range: [-N, N]</code> -- value-based window relative to sortBy value</li>
        <li><code>"unbounded"</code> -- extends to the beginning or end of the partition</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Available Window Functions</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$sum</code>, <code>$avg</code>, <code>$min</code>, <code>$max</code>, <code>$count</code>, <code>$rank</code>, <code>$denseRank</code>, <code>$documentNumber</code>, <code>$shift</code>, <code>$first</code>, <code>$last</code>, <code>$stdDevPop</code>, <code>$stdDevSamp</code>, <code>$derivative</code>, <code>$integral</code>, <code>$expMovingAvg</code>, and more.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $setWindowFields: {
      partitionBy: "$category",
      sortBy: { price: 1 },
      output: {
        priceRank: { $rank: {} },
        runningTotal: {
          $sum: "$price",
          window: { documents: ["unbounded", "current"] }
        },
        movingAvg: {
          $avg: "$price",
          window: { documents: [-2, 0] }
        }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Rank products by price within category',
        code: `db.products.aggregate([
  {
    $setWindowFields: {
      partitionBy: "$category",
      sortBy: { price: 1 },
      output: {
        priceRank: { $rank: {} },
        categoryAvg: {
          $avg: "$price",
          window: { documents: ["unbounded", "unbounded"] }
        }
      }
    }
  },
  { $project: { name: 1, category: 1, price: 1, priceRank: 1, categoryAvg: 1 } }
])`,
        result: `[
  { name: "Water Bottle", category: "sports", price: 24.99,
    priceRank: 1, categoryAvg: 60.32 },
  { name: "Yoga Mat", category: "sports", price: 35.99,
    priceRank: 2, categoryAvg: 60.32 },
  ...
]`
      },
      {
        title: 'Running total of order amounts',
        code: `db.orders.aggregate([
  {
    $setWindowFields: {
      sortBy: { createdAt: 1 },
      output: {
        runningTotal: {
          $sum: "$total",
          window: { documents: ["unbounded", "current"] }
        },
        orderNumber: { $documentNumber: {} }
      }
    }
  }
])`,
        result: `// Each order gets its running total and sequential number
// Order 1: total=179.98, runningTotal=179.98, orderNumber=1
// Order 2: total=119.99, runningTotal=299.97, orderNumber=2
// ...`
      }
    ],
    gotchas: [
      'Without a window specification, many operators default to the entire partition (unbounded on both sides). Always be explicit.',
      '$rank and $denseRank do not accept a window specification -- they always operate over the entire partition.',
      'documents: ["unbounded", "current"] is the cumulative/running window. documents: [-1, 1] is a sliding 3-row window.',
      'sortBy is required when using positional operators ($rank, $documentNumber, $shift) or document/range windows.',
    ],
    challenges: [
      { prompt: 'Add a rank to users ordered by loginCount', hint: 'partitionBy is optional, sortBy: { loginCount: -1 }, output with $rank' },
      { prompt: 'Compute a running total of order amounts sorted by date', hint: '$sum with window: { documents: ["unbounded", "current"] }' },
    ],
    starterCode: `// $setWindowFields: SQL-like window functions\ndb.products.aggregate([\n  {\n    $setWindowFields: {\n      partitionBy: "$category",\n      sortBy: { price: 1 },\n      output: {\n        priceRank: { $rank: {} }\n      }\n    }\n  },\n  { $project: { name: 1, category: 1, price: 1, priceRank: 1 } }\n])`,
  },

  // ============================================================
  // EXPRESSIONS -- ARITHMETIC (5 lessons)
  // ============================================================

  'query-language.expr-arithmetic.add-subtract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$add & $subtract</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$add</code> adds numbers or adds a number of milliseconds to a date. <code>$subtract</code> subtracts numbers or subtracts milliseconds from a date. Both work in aggregation expressions (e.g., inside <code>$project</code>, <code>$addFields</code>, <code>$group</code>).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$add with Numbers</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$add</code> accepts an array of expressions. It sums all values: <code>{ $add: [expr1, expr2, ...] }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$add with Dates</h3>
      <p class="text-sm text-ink-secondary mb-4">If one argument is a Date and the other is a number, the number is treated as milliseconds. <code>{ $add: ["$createdAt", 86400000] }</code> adds 1 day.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$subtract</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$subtract</code> takes exactly two arguments: <code>{ $subtract: [expr1, expr2] }</code>. Subtracting two dates returns the difference in milliseconds.</p>
    `,
    syntax: `// $add: sum numbers
{ $add: ["$price", "$tax", "$shipping"] }

// $add: add milliseconds to date
{ $add: ["$createdAt", 3600000] }  // +1 hour

// $subtract: numbers
{ $subtract: ["$price", "$discount"] }

// $subtract: date - milliseconds
{ $subtract: ["$expiresAt", 86400000] }  // -1 day

// $subtract: date - date = milliseconds
{ $subtract: ["$endDate", "$startDate"] }`,
    examples: [
      {
        title: 'Calculate total with tax',
        code: `db.orders.aggregate([
  {
    $project: {
      total: 1,
      withTax: { $add: ["$total", { $multiply: ["$total", 0.08] }] }
    }
  }
])`,
        result: `[
  { _id: "ord001", total: 179.98, withTax: 194.38 },
  { _id: "ord002", total: 119.99, withTax: 129.59 },
  ...
]`
      },
      {
        title: 'Days since order was created',
        code: `db.orders.aggregate([
  {
    $project: {
      _id: 1,
      daysSinceOrder: {
        $divide: [
          { $subtract: [new Date(), "$createdAt"] },
          86400000  // ms per day
        ]
      }
    }
  }
])`,
        result: `// Each order shows days elapsed since creation
[{ _id: "ord001", daysSinceOrder: 405.3 }, ...]`
      },
      {
        title: 'Add 30 days to order date',
        code: `db.orders.aggregate([
  {
    $project: {
      createdAt: 1,
      warrantyExpires: {
        $add: ["$createdAt", 2592000000]  // 30 days in ms
      }
    }
  }
])`,
        result: `// createdAt + 30 days = warrantyExpires`
      }
    ],
    gotchas: [
      '$add can take 2+ arguments for numbers. $subtract always takes exactly 2 arguments.',
      'Date arithmetic is always in milliseconds. There is no built-in "add 1 month" -- months have variable lengths. Use $dateAdd (MongoDB 5.0+) for calendar-aware arithmetic.',
      'If any $add argument is null, the result is null. Use $ifNull to provide defaults.',
      'Subtracting two dates returns a number (milliseconds), not a Date. Divide by 86400000 for days.',
    ],
    challenges: [
      { prompt: 'Calculate net price as price minus a 10% discount for each product', hint: '$subtract with $multiply for the discount amount' },
      { prompt: 'Find the time difference in hours between order creation and shipping', hint: '$subtract dates and $divide by 3600000' },
    ],
    starterCode: `// $add and $subtract for numbers and dates\ndb.orders.aggregate([\n  {\n    $project: {\n      total: 1,\n      withTax: { $add: ["$total", { $multiply: ["$total", 0.08] }] }\n    }\n  }\n])`,
  },

  'query-language.expr-arithmetic.multiply-divide': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$multiply & $divide</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$multiply</code> multiplies numbers together. <code>$divide</code> divides one number by another. Both are aggregation expression operators used inside stages like <code>$project</code>, <code>$addFields</code>, or <code>$group</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$multiply</h3>
      <p class="text-sm text-ink-secondary mb-4">Accepts an array of expressions: <code>{ $multiply: [expr1, expr2, ...] }</code>. Multiplies all values together.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$divide</h3>
      <p class="text-sm text-ink-secondary mb-4">Takes exactly two arguments: <code>{ $divide: [dividend, divisor] }</code>. Returns the quotient as a double.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Divide by Zero</h3>
      <p class="text-sm text-ink-secondary mb-4">Dividing by zero does not throw an error. Instead, it returns <code>Infinity</code>, <code>-Infinity</code>, or <code>NaN</code> depending on the dividend. To avoid this, guard with <code>$cond</code> or <code>$switch</code>.</p>
    `,
    syntax: `// $multiply
{ $multiply: ["$price", "$qty"] }
{ $multiply: ["$price", 1.08] }       // add 8% tax

// $divide
{ $divide: ["$total", "$qty"] }        // price per unit
{ $divide: ["$total", 100] }           // convert cents to dollars`,
    examples: [
      {
        title: 'Calculate line item totals',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  {
    $project: {
      item: "$items.name",
      lineTotal: { $multiply: ["$items.price", "$items.qty"] }
    }
  }
])`,
        result: `[
  { item: "Wireless Mouse", lineTotal: 29.99 },
  { item: "Mechanical Keyboard", lineTotal: 149.99 },
  { item: "Running Shoes", lineTotal: 119.99 },
  ...
]`
      },
      {
        title: 'Average price per item in orders',
        code: `db.orders.aggregate([
  {
    $project: {
      avgItemPrice: {
        $divide: [
          "$total",
          { $size: "$items" }
        ]
      }
    }
  }
])`,
        result: `[
  { _id: "ord001", avgItemPrice: 89.99 },
  { _id: "ord002", avgItemPrice: 119.99 },
  ...
]`
      },
      {
        title: 'Safe divide with zero guard',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      reviewsPerStar: {
        $cond: {
          if: { $eq: ["$rating", 0] },
          then: 0,
          else: { $divide: ["$reviews", "$rating"] }
        }
      }
    }
  }
])`,
        result: `// Avoids division by zero with $cond guard`
      }
    ],
    gotchas: [
      '$multiply can take 2+ arguments. $divide always takes exactly 2.',
      'Dividing by zero returns Infinity or NaN, not an error. Always guard with $cond if the divisor could be zero.',
      'If any argument is null, the result is null. This is true for both $multiply and $divide.',
      '$divide always returns a double (floating-point). Use $trunc or $round if you need integer results.',
    ],
    challenges: [
      { prompt: 'Calculate total value of each product (price * stock)', hint: '{ $multiply: ["$price", "$stock"] }' },
      { prompt: 'Find reviews per dollar of price for each product', hint: '{ $divide: ["$reviews", "$price"] }' },
    ],
    starterCode: `// $multiply and $divide\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      inventoryValue: { $multiply: ["$price", "$stock"] }\n    }\n  }\n])`,
  },

  'query-language.expr-arithmetic.mod-expr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mod (Expression)</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mod</code> in an aggregation expression returns the remainder of dividing one number by another. This is the expression form of modulo, used inside <code>$project</code>, <code>$addFields</code>, etc. -- distinct from the query operator <code>$mod</code> used in <code>$match</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>{ $mod: [dividend, divisor] }</code> returns <code>dividend % divisor</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Check even/odd values</li>
        <li>Cycle through categories (e.g., assign round-robin groups)</li>
        <li>Extract time components (e.g., minutes from milliseconds)</li>
        <li>Validate divisibility</li>
      </ul>
    `,
    syntax: `// Remainder operation
{ $mod: ["$fieldA", "$fieldB"] }
{ $mod: ["$value", 2] }        // even/odd check
{ $mod: ["$total", 100] }      // cents portion`,
    examples: [
      {
        title: 'Classify users by even/odd age',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      age: 1,
      ageGroup: {
        $cond: {
          if: { $eq: [{ $mod: ["$age", 2] }, 0] },
          then: "even",
          else: "odd"
        }
      }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", age: 28, ageGroup: "even" },
  { name: "Bob Kumar", age: 35, ageGroup: "odd" },
  ...
]`
      },
      {
        title: 'Extract cents from price',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      cents: {
        $mod: [
          { $multiply: ["$price", 100] },
          100
        ]
      }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, cents: 99 },
  { name: "Standing Desk", price: 599.99, cents: 99 },
  ...
]`
      }
    ],
    gotchas: [
      'The expression $mod and the query operator $mod are different. Expression: { $mod: [a, b] }. Query: { field: { $mod: [divisor, remainder] } }.',
      '$mod with a divisor of 0 returns NaN, not an error.',
      'If either argument is null, $mod returns null.',
      '$mod preserves the sign of the dividend. { $mod: [-7, 3] } returns -1, not 2.',
    ],
    challenges: [
      { prompt: 'Find products whose price in cents ends in 99', hint: '$mod with $multiply to get cents, check if remainder is 99' },
      { prompt: 'Tag users with loginCount divisible by 10 as "milestone"', hint: '{ $mod: ["$loginCount", 10] } equals 0' },
    ],
    starterCode: `// $mod: remainder operation\ndb.users.aggregate([\n  {\n    $project: {\n      name: 1,\n      age: 1,\n      isEvenAge: { $eq: [{ $mod: ["$age", 2] }, 0] }\n    }\n  }\n])`,
  },

  'query-language.expr-arithmetic.rounding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Rounding: $round, $ceil, $floor, $trunc</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides four rounding operators in aggregation expressions, each with different behavior for handling fractional values.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$round</h3>
      <p class="text-sm text-ink-secondary mb-4">Rounds to the nearest value. Takes an optional precision parameter: <code>{ $round: ["$value", 2] }</code> rounds to 2 decimal places. Positive precision = decimal places, negative precision = powers of 10 (e.g., -1 rounds to nearest 10).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$ceil</h3>
      <p class="text-sm text-ink-secondary mb-4">Rounds UP to the nearest integer: <code>{ $ceil: "$value" }</code>. Example: 4.1 becomes 5, -4.9 becomes -4.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$floor</h3>
      <p class="text-sm text-ink-secondary mb-4">Rounds DOWN to the nearest integer: <code>{ $floor: "$value" }</code>. Example: 4.9 becomes 4, -4.1 becomes -5.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$trunc</h3>
      <p class="text-sm text-ink-secondary mb-4">Truncates toward zero (removes decimals without rounding): <code>{ $trunc: ["$value", 2] }</code>. Accepts an optional precision parameter like <code>$round</code>.</p>
    `,
    syntax: `// $round: round to nearest, with optional precision
{ $round: ["$price", 0] }    // round to integer
{ $round: ["$avg", 2] }      // round to 2 decimal places
{ $round: ["$total", -2] }   // round to nearest 100

// $ceil: round up
{ $ceil: "$rating" }          // 4.1 -> 5

// $floor: round down
{ $floor: "$rating" }         // 4.9 -> 4

// $trunc: truncate toward zero
{ $trunc: ["$price", 1] }    // 29.99 -> 29.9`,
    examples: [
      {
        title: 'Round product prices to whole dollars',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      rounded: { $round: ["$price", 0] },
      ceiling: { $ceil: "$price" },
      floored: { $floor: "$price" },
      truncated: { $trunc: ["$price", 0] }
    }
  }
])`,
        result: `[{
  name: "Wireless Mouse", price: 29.99,
  rounded: 30, ceiling: 30, floored: 29, truncated: 29
}, {
  name: "Mechanical Keyboard", price: 149.99,
  rounded: 150, ceiling: 150, floored: 149, truncated: 149
}]`
      },
      {
        title: 'Round averages to 2 decimal places',
        code: `db.products.aggregate([
  {
    $group: {
      _id: "$category",
      avgPrice: { $avg: "$price" }
    }
  },
  {
    $project: {
      avgPrice: { $round: ["$avgPrice", 2] }
    }
  }
])`,
        result: `[
  { _id: "electronics", avgPrice: 144.99 },
  { _id: "sports", avgPrice: 60.32 },
  { _id: "furniture", avgPrice: 599.99 }
]`
      }
    ],
    gotchas: [
      '$round uses "round half to even" (banker\'s rounding). 2.5 rounds to 2, 3.5 rounds to 4. This differs from typical math rounding.',
      '$ceil and $floor do not accept a precision parameter. They always produce integers.',
      'Negative precision in $round and $trunc rounds to powers of 10. { $round: [1234, -2] } returns 1200.',
      'For null input, all rounding operators return null.',
    ],
    challenges: [
      { prompt: 'Round all product prices to 1 decimal place', hint: '{ $round: ["$price", 1] }' },
      { prompt: 'Show the ceiling of each user age divided by 10 (decade bucket)', hint: '{ $ceil: { $divide: ["$age", 10] } }' },
    ],
    starterCode: `// Rounding operators\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      price: 1,\n      roundedPrice: { $round: ["$price", 0] },\n      priceFloor: { $floor: "$price" }\n    }\n  }\n])`,
  },

  'query-language.expr-arithmetic.math-functions': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Math Functions</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides a set of mathematical functions for aggregation expressions: <code>$abs</code>, <code>$exp</code>, <code>$ln</code>, <code>$log</code>, <code>$log10</code>, <code>$pow</code>, and <code>$sqrt</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Absolute Value</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>{ $abs: expr }</code> returns the absolute (non-negative) value.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Exponential & Logarithms</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$exp</code> -- raises Euler's number <em>e</em> to the specified power: <code>e^x</code></li>
        <li><code>$ln</code> -- natural logarithm (base <em>e</em>)</li>
        <li><code>$log</code> -- logarithm with custom base: <code>{ $log: [number, base] }</code></li>
        <li><code>$log10</code> -- base-10 logarithm</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Power & Square Root</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$pow</code> -- raise to a power: <code>{ $pow: [base, exponent] }</code></li>
        <li><code>$sqrt</code> -- square root: <code>{ $sqrt: expr }</code></li>
      </ul>
    `,
    syntax: `{ $abs: "$value" }                   // |value|
{ $exp: "$value" }                   // e^value
{ $ln: "$value" }                    // ln(value)
{ $log: ["$value", 2] }             // log base 2
{ $log10: "$value" }                 // log base 10
{ $pow: ["$base", "$exponent"] }     // base^exponent
{ $sqrt: "$value" }                  // sqrt(value)`,
    examples: [
      {
        title: 'Absolute difference between scores',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      scoreDiff: {
        $abs: {
          $subtract: [
            { $arrayElemAt: ["$scores", 0] },
            { $arrayElemAt: ["$scores", 2] }
          ]
        }
      }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", scoreDiff: 12 },
  { name: "Bob Kumar", scoreDiff: 25 },
  ...
]`
      },
      {
        title: 'Calculate distance (Euclidean)',
        code: `// Given two 2D points as fields
db.points.aggregate([
  {
    $project: {
      distance: {
        $sqrt: {
          $add: [
            { $pow: [{ $subtract: ["$x2", "$x1"] }, 2] },
            { $pow: [{ $subtract: ["$y2", "$y1"] }, 2] }
          ]
        }
      }
    }
  }
])`,
        result: `// Euclidean distance = sqrt((x2-x1)^2 + (y2-y1)^2)`
      },
      {
        title: 'Logarithmic scale for review counts',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      reviews: 1,
      logReviews: { $round: [{ $log10: "$reviews" }, 2] }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", reviews: 89, logReviews: 1.95 },
  { name: "Noise-Cancelling Headphones", reviews: 521, logReviews: 2.72 },
  ...
]`
      }
    ],
    gotchas: [
      '$sqrt of a negative number returns NaN, not an error. Guard with $abs if the input might be negative.',
      '$ln and $log of zero or negative numbers return NaN or -Infinity. Always validate inputs.',
      '$pow with very large exponents can overflow to Infinity.',
      'All math functions return null if the input is null.',
    ],
    challenges: [
      { prompt: 'Compute the absolute value of (age - 30) for each user', hint: '{ $abs: { $subtract: ["$age", 30] } }' },
      { prompt: 'Calculate the square root of each product review count', hint: '{ $sqrt: "$reviews" }' },
    ],
    starterCode: `// Math functions: $abs, $pow, $sqrt, $log\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      reviews: 1,\n      sqrtReviews: { $round: [{ $sqrt: "$reviews" }, 2] }\n    }\n  }\n])`,
  },

  // ============================================================
  // EXPRESSIONS -- STRING (6 lessons)
  // ============================================================

  'query-language.expr-string.concat-substr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$concat, $substr, $substrBytes, $substrCP</h2>
      <p class="text-sm text-ink-secondary mb-4">String concatenation and substring extraction are fundamental string operations in aggregation expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$concat</h3>
      <p class="text-sm text-ink-secondary mb-4">Concatenates any number of strings: <code>{ $concat: [str1, str2, ...] }</code>. Returns null if any argument is null.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$substr (deprecated alias)</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$substr</code> is an alias for <code>$substrBytes</code>. It extracts a substring by byte position. Prefer the explicit variants below.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$substrBytes vs $substrCP</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$substrBytes</code> -- substring by <strong>byte</strong> index and length. Fast but can break multi-byte UTF-8 characters.</li>
        <li><code>$substrCP</code> -- substring by <strong>code point</strong> index and length. Safe for Unicode/multi-byte characters.</li>
      </ul>
      <p class="text-sm text-ink-secondary mb-4">Both take: <code>{ $substrCP: [string, startIndex, length] }</code> where index is 0-based.</p>
    `,
    syntax: `// $concat
{ $concat: ["$firstName", " ", "$lastName"] }

// $substrBytes (byte-based)
{ $substrBytes: ["$name", 0, 5] }    // first 5 bytes

// $substrCP (code-point-based, Unicode-safe)
{ $substrCP: ["$name", 0, 5] }       // first 5 characters`,
    examples: [
      {
        title: 'Build full display string',
        code: `db.users.aggregate([
  {
    $project: {
      display: {
        $concat: ["$name", " (", "$role", ")"]
      }
    }
  }
])`,
        result: `[
  { display: "Alice Chen (admin)" },
  { display: "Bob Kumar (user)" },
  { display: "Carol Wright (admin)" },
  ...
]`
      },
      {
        title: 'Extract initials from name',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      firstInitial: { $substrCP: ["$name", 0, 1] }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", firstInitial: "A" },
  { name: "Bob Kumar", firstInitial: "B" },
  ...
]`
      },
      {
        title: 'Email username extraction',
        code: `db.users.aggregate([
  {
    $project: {
      email: 1,
      username: {
        $substrCP: [
          "$email",
          0,
          { $indexOfCP: ["$email", "@"] }
        ]
      }
    }
  }
])`,
        result: `[
  { email: "alice@example.com", username: "alice" },
  { email: "bob@example.com", username: "bob" },
  ...
]`
      }
    ],
    gotchas: [
      '$concat returns null if ANY argument is null. Use $ifNull to provide defaults: { $ifNull: ["$field", ""] }.',
      '$substrBytes can produce invalid UTF-8 if you split a multi-byte character. Use $substrCP for safe Unicode handling.',
      'Both $substrBytes and $substrCP use 0-based indexing. Passing a negative index throws an error.',
      '$substr is officially an alias for $substrBytes, not $substrCP. Be aware when working with non-ASCII data.',
    ],
    challenges: [
      { prompt: 'Concatenate user name and email as "Name <email>"', hint: '{ $concat: ["$name", " <", "$email", ">"] }' },
      { prompt: 'Extract the first 3 characters of each product name', hint: '{ $substrCP: ["$name", 0, 3] }' },
    ],
    starterCode: `// $concat and $substrCP\ndb.users.aggregate([\n  {\n    $project: {\n      display: {\n        $concat: ["$name", " <", "$email", ">"]\n      }\n    }\n  }\n])`,
  },

  'query-language.expr-string.case-trim': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$toLower, $toUpper, $trim, $ltrim, $rtrim</h2>
      <p class="text-sm text-ink-secondary mb-4">Case conversion and whitespace trimming operators for cleaning and normalizing string data in aggregation expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Case Conversion</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$toLower</code> -- converts string to lowercase: <code>{ $toLower: "$name" }</code></li>
        <li><code>$toUpper</code> -- converts string to uppercase: <code>{ $toUpper: "$name" }</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Trimming</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$trim</code> -- removes characters from both ends</li>
        <li><code>$ltrim</code> -- removes characters from the left (start) only</li>
        <li><code>$rtrim</code> -- removes characters from the right (end) only</li>
      </ul>
      <p class="text-sm text-ink-secondary mb-4">The <code>chars</code> parameter is optional. If omitted, whitespace is trimmed. If provided, it specifies which characters to remove.</p>
    `,
    syntax: `// Case conversion
{ $toLower: "$field" }
{ $toUpper: "$field" }

// Trim (whitespace by default)
{ $trim: { input: "$field" } }
{ $ltrim: { input: "$field" } }
{ $rtrim: { input: "$field" } }

// Trim specific characters
{ $trim: { input: "$field", chars: "-_" } }`,
    examples: [
      {
        title: 'Normalize email to lowercase',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      normalizedEmail: { $toLower: "$email" }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", normalizedEmail: "alice@example.com" },
  ...
]`
      },
      {
        title: 'Create uppercase category labels',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      categoryLabel: { $toUpper: "$category" }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", categoryLabel: "ELECTRONICS" },
  { name: "Running Shoes", categoryLabel: "SPORTS" },
  ...
]`
      },
      {
        title: 'Trim whitespace and special characters',
        code: `db.products.aggregate([
  {
    $project: {
      original: "$name",
      trimmed: { $trim: { input: "$name" } },
      customTrim: {
        $trim: { input: "$name", chars: "WY" }
      }
    }
  }
])`,
        result: `// $trim removes leading/trailing whitespace by default
// chars: "WY" removes W and Y from both ends`
      }
    ],
    gotchas: [
      '$toLower and $toUpper return null for null input. They do not throw errors.',
      '$trim chars removes each CHARACTER in the string independently. chars: "ab" removes all leading/trailing a and b characters, not the substring "ab".',
      'These operators do not handle locale-specific case rules. For example, Turkish dotted/dotless i is not handled correctly.',
      '$trim, $ltrim, $rtrim were added in MongoDB 4.0. Earlier versions require workarounds with $substrCP and $indexOfCP.',
    ],
    challenges: [
      { prompt: 'Create a case-insensitive email comparison by converting to lowercase', hint: '{ $toLower: "$email" }' },
      { prompt: 'Build an uppercase label from product category and vendor', hint: '{ $toUpper: { $concat: ["$category", " - ", "$vendor"] } }' },
    ],
    starterCode: `// Case and trim operations\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      upperCategory: { $toUpper: "$category" },\n      lowerVendor: { $toLower: "$vendor" }\n    }\n  }\n])`,
  },

  'query-language.expr-string.search-index': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$indexOfBytes, $indexOfCP, $strcasecmp</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators search within strings and compare strings in aggregation expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$indexOfBytes</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns the byte index of the first occurrence of a substring. Returns <code>-1</code> if not found. Takes optional start and end positions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$indexOfCP</h3>
      <p class="text-sm text-ink-secondary mb-4">Same as <code>$indexOfBytes</code> but uses code point (character) positions. Unicode-safe. Returns <code>-1</code> if not found.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$strcasecmp</h3>
      <p class="text-sm text-ink-secondary mb-4">Performs case-insensitive string comparison. Returns:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>0</code> if the strings are equal (case-insensitive)</li>
        <li><code>1</code> if the first string is greater</li>
        <li><code>-1</code> if the first string is less</li>
      </ul>
    `,
    syntax: `// $indexOfBytes: find byte position of substring
{ $indexOfBytes: ["$string", "substring"] }
{ $indexOfBytes: ["$string", "sub", startIdx, endIdx] }

// $indexOfCP: find code-point position (Unicode-safe)
{ $indexOfCP: ["$email", "@"] }

// $strcasecmp: case-insensitive comparison
{ $strcasecmp: ["$fieldA", "$fieldB"] }
// returns: 0 (equal), 1 (a > b), -1 (a < b)`,
    examples: [
      {
        title: 'Find position of @ in email',
        code: `db.users.aggregate([
  {
    $project: {
      email: 1,
      atPosition: { $indexOfCP: ["$email", "@"] }
    }
  }
])`,
        result: `[
  { email: "alice@example.com", atPosition: 5 },
  { email: "bob@example.com", atPosition: 3 },
  { email: "carol@example.com", atPosition: 5 },
  ...
]`
      },
      {
        title: 'Case-insensitive role comparison',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      role: 1,
      isAdmin: { $eq: [{ $strcasecmp: ["$role", "ADMIN"] }, 0] }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", role: "admin", isAdmin: true },
  { name: "Bob Kumar", role: "user", isAdmin: false },
  ...
]`
      },
      {
        title: 'Check if name contains a substring',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      containsChen: {
        $ne: [{ $indexOfCP: ["$name", "Chen"] }, -1]
      }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", containsChen: true },
  { name: "Bob Kumar", containsChen: false },
  ...
]`
      }
    ],
    gotchas: [
      '$indexOfBytes and $indexOfCP return -1 when not found, not null. This differs from some programming languages.',
      '$indexOfBytes can give wrong positions for multi-byte characters (e.g., emoji, CJK). Use $indexOfCP for Unicode text.',
      '$strcasecmp uses simple byte-level case folding. It does not handle locale-specific comparisons (e.g., German eszett).',
      'If the input string is null, $indexOfBytes and $indexOfCP return null, not -1.',
    ],
    challenges: [
      { prompt: 'Find the position of the space in each user name', hint: '{ $indexOfCP: ["$name", " "] }' },
      { prompt: 'Compare user role to "admin" case-insensitively', hint: '{ $strcasecmp: ["$role", "admin"] }' },
    ],
    starterCode: `// String search and comparison\ndb.users.aggregate([\n  {\n    $project: {\n      email: 1,\n      atPos: { $indexOfCP: ["$email", "@"] },\n      isAdmin: { $eq: [{ $strcasecmp: ["$role", "admin"] }, 0] }\n    }\n  }\n])`,
  },

  'query-language.expr-string.split-regex': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$split, $regexFind, $regexFindAll, $regexMatch</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators split strings and perform regular expression matching within aggregation expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$split</h3>
      <p class="text-sm text-ink-secondary mb-4">Splits a string by a delimiter and returns an array of substrings: <code>{ $split: ["$field", delimiter] }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$regexFind</h3>
      <p class="text-sm text-ink-secondary mb-4">Finds the first regex match. Returns an object with <code>match</code>, <code>idx</code>, and <code>captures</code> (for capture groups). Returns null if no match.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$regexFindAll</h3>
      <p class="text-sm text-ink-secondary mb-4">Like <code>$regexFind</code> but returns ALL matches as an array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$regexMatch</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns <code>true</code> or <code>false</code> based on whether the regex matches the string. Use this for boolean filtering.</p>
    `,
    syntax: `// $split
{ $split: ["$email", "@"] }

// $regexFind: first match
{ $regexFind: {
    input: "$field",
    regex: /pattern/,
    options: "i"       // optional: i, m, x, s
}}

// $regexFindAll: all matches
{ $regexFindAll: {
    input: "$field",
    regex: /\\d+/
}}

// $regexMatch: boolean
{ $regexMatch: {
    input: "$field",
    regex: /^admin/i
}}`,
    examples: [
      {
        title: 'Split email into user and domain',
        code: `db.users.aggregate([
  {
    $project: {
      email: 1,
      parts: { $split: ["$email", "@"] },
      username: { $arrayElemAt: [{ $split: ["$email", "@"] }, 0] },
      domain: { $arrayElemAt: [{ $split: ["$email", "@"] }, 1] }
    }
  }
])`,
        result: `[
  { email: "alice@example.com",
    parts: ["alice", "example.com"],
    username: "alice", domain: "example.com" },
  ...
]`
      },
      {
        title: 'Regex match for product names starting with a letter',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      startsWithW: {
        $regexMatch: { input: "$name", regex: /^W/i }
      }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", startsWithW: true },
  { name: "Mechanical Keyboard", startsWithW: false },
  { name: "Water Bottle", startsWithW: true },
  ...
]`
      },
      {
        title: 'Extract numbers from log messages',
        code: `db.logs.aggregate([
  {
    $project: {
      message: 1,
      numbers: {
        $regexFindAll: { input: "$message", regex: /\\d+/ }
      }
    }
  }
])`,
        result: `[
  { message: "Slow query detected: 2340ms",
    numbers: [{ match: "2340", idx: 22, captures: [] }] },
  { message: "High connection count: 450/500",
    numbers: [
      { match: "450", idx: 24, captures: [] },
      { match: "500", idx: 28, captures: [] }
    ]},
  ...
]`
      }
    ],
    gotchas: [
      '$split returns an array with one element (the original string) if the delimiter is not found.',
      '$regexFind returns null (not an empty object) when there is no match. $regexFindAll returns an empty array [].',
      'Regex options must be passed as a string ("i", "m", "x", "s"), not as regex flags when using the object syntax.',
      '$regexMatch, $regexFind, $regexFindAll were added in MongoDB 4.2. Earlier versions must use $match with $regex.',
    ],
    challenges: [
      { prompt: 'Split user names into first and last name', hint: '{ $split: ["$name", " "] } then $arrayElemAt' },
      { prompt: 'Find all log messages containing a number', hint: '$regexMatch with /\\d+/' },
    ],
    starterCode: `// $split and regex operations\ndb.users.aggregate([\n  {\n    $project: {\n      email: 1,\n      username: { $arrayElemAt: [{ $split: ["$email", "@"] }, 0] },\n      domain: { $arrayElemAt: [{ $split: ["$email", "@"] }, 1] }\n    }\n  }\n])`,
  },

  'query-language.expr-string.replace': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$replaceOne & $replaceAll</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$replaceOne</code> replaces the first occurrence of a substring. <code>$replaceAll</code> replaces every occurrence. Both were introduced in MongoDB 4.4.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceOne</h3>
      <p class="text-sm text-ink-secondary mb-4">Replaces the first occurrence of <code>find</code> with <code>replacement</code> in the <code>input</code> string. If the substring is not found, returns the original string unchanged.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceAll</h3>
      <p class="text-sm text-ink-secondary mb-4">Replaces all occurrences of <code>find</code> with <code>replacement</code>. Useful for sanitizing data, normalizing formats, or bulk string transformations.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Important</h3>
      <p class="text-sm text-ink-secondary mb-4">These are literal string replacements, not regex-based. For regex replacement, you would need to combine <code>$regexFindAll</code> with <code>$reduce</code> or handle it in application code.</p>
    `,
    syntax: `// $replaceOne: replace first occurrence
{
  $replaceOne: {
    input: "$field",
    find: "oldSubstring",
    replacement: "newSubstring"
  }
}

// $replaceAll: replace all occurrences
{
  $replaceAll: {
    input: "$field",
    find: " ",
    replacement: "_"
  }
}`,
    examples: [
      {
        title: 'Replace domain in emails',
        code: `db.users.aggregate([
  {
    $project: {
      email: 1,
      newEmail: {
        $replaceOne: {
          input: "$email",
          find: "example.com",
          replacement: "company.io"
        }
      }
    }
  }
])`,
        result: `[
  { email: "alice@example.com", newEmail: "alice@company.io" },
  { email: "bob@example.com", newEmail: "bob@company.io" },
  ...
]`
      },
      {
        title: 'Slugify product names',
        description: 'Replace spaces with hyphens and convert to lowercase',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      slug: {
        $toLower: {
          $replaceAll: {
            input: "$name",
            find: " ",
            replacement: "-"
          }
        }
      }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", slug: "wireless-mouse" },
  { name: "Mechanical Keyboard", slug: "mechanical-keyboard" },
  { name: "Noise-Cancelling Headphones", slug: "noise-cancelling-headphones" },
  ...
]`
      },
      {
        title: 'Sanitize log messages',
        code: `db.logs.aggregate([
  {
    $project: {
      cleaned: {
        $replaceAll: {
          input: "$message",
          find: ":",
          replacement: " -"
        }
      }
    }
  }
])`,
        result: `[
  { cleaned: "Connection timeout to database" },
  { cleaned: "Slow query detected - 2340ms" },
  ...
]`
      }
    ],
    gotchas: [
      '$replaceOne and $replaceAll are literal string matching only. They do not support regular expressions.',
      'If any of input, find, or replacement is null, the result is null.',
      'The find string is case-sensitive. To do case-insensitive replacement, convert to a common case first with $toLower.',
      'These operators were added in MongoDB 4.4. Earlier versions require application-level string processing.',
    ],
    challenges: [
      { prompt: 'Replace spaces in user names with underscores', hint: '$replaceAll with find: " " and replacement: "_"' },
      { prompt: 'Replace "example.com" with "newdomain.com" in all emails', hint: '$replaceOne with the appropriate find and replacement' },
    ],
    starterCode: `// $replaceOne and $replaceAll\ndb.products.aggregate([\n  {\n    $project: {\n      name: 1,\n      slug: {\n        $toLower: {\n          $replaceAll: {\n            input: "$name",\n            find: " ",\n            replacement: "-"\n          }\n        }\n      }\n    }\n  }\n])`,
  },

  'query-language.expr-string.type-conversion': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Type Conversion: $toString, $toInt, $toLong, $toDouble, $convert</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides operators to convert values between types in aggregation expressions. These are essential for cleaning mixed-type data and preparing data for computation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Shorthand Converters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$toString</code> -- converts any value to its string representation</li>
        <li><code>$toInt</code> -- converts to 32-bit integer (truncates decimals)</li>
        <li><code>$toLong</code> -- converts to 64-bit integer</li>
        <li><code>$toDouble</code> -- converts to double (floating-point)</li>
        <li><code>$toObjectId</code> -- converts a 24-character hex string to ObjectId</li>
        <li><code>$toDate</code> -- converts to Date (from number, string, or ObjectId)</li>
        <li><code>$toBool</code> -- converts to boolean</li>
        <li><code>$toDecimal</code> -- converts to Decimal128</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$convert (Full Control)</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$convert</code> provides explicit type conversion with error handling via <code>onError</code> and <code>onNull</code> fallback values.</p>
    `,
    syntax: `// Shorthand converters
{ $toString: "$age" }
{ $toInt: "$stringNum" }
{ $toDouble: "$price" }
{ $toDate: "$dateString" }

// $convert: with error handling
{
  $convert: {
    input: "$value",
    to: "int",              // "double","string","objectId","bool","date","long","decimal"
    onError: 0,             // fallback if conversion fails
    onNull: 0               // fallback if input is null
  }
}`,
    examples: [
      {
        title: 'Convert age to string for display',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      ageLabel: {
        $concat: ["Age: ", { $toString: "$age" }]
      }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", ageLabel: "Age: 28" },
  { name: "Bob Kumar", ageLabel: "Age: 35" },
  ...
]`
      },
      {
        title: 'Safe conversion with $convert',
        description: 'Handle null and invalid values gracefully',
        code: `db.users.aggregate([
  {
    $project: {
      name: 1,
      safeAge: {
        $convert: {
          input: "$age",
          to: "int",
          onError: -1,
          onNull: 0
        }
      }
    }
  }
])`,
        result: `[
  { name: "Alice Chen", safeAge: 28 },
  { name: "Grace Patel", safeAge: 0 },  // age was null
  ...
]`
      },
      {
        title: 'Convert price to integer (truncate cents)',
        code: `db.products.aggregate([
  {
    $project: {
      name: 1,
      price: 1,
      wholeDollars: { $toInt: "$price" }
    }
  }
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, wholeDollars: 29 },
  { name: "Standing Desk", price: 599.99, wholeDollars: 599 },
  ...
]`
      }
    ],
    gotchas: [
      'Shorthand converters ($toInt, $toString, etc.) throw errors on invalid conversions. Use $convert with onError for safe conversion.',
      '$toInt truncates the decimal part. It does NOT round. 29.99 becomes 29, not 30.',
      'Converting null with $toString returns null, not the string "null". Handle nulls explicitly.',
      '$toInt overflows silently if the value exceeds 32-bit integer range (-2^31 to 2^31-1). Use $toLong for large numbers.',
    ],
    challenges: [
      { prompt: 'Convert user ages to strings and concatenate with their names', hint: '{ $concat: ["$name", " - ", { $toString: "$age" }] }' },
      { prompt: 'Safely convert age to int with a fallback of 0 for null values', hint: 'Use $convert with onNull: 0' },
    ],
    starterCode: `// Type conversion operators\ndb.users.aggregate([\n  {\n    $project: {\n      name: 1,\n      ageStr: { $toString: "$age" },\n      safeAge: {\n        $convert: {\n          input: "$age",\n          to: "int",\n          onNull: 0,\n          onError: -1\n        }\n      }\n    }\n  }\n])`,
  },

}

export default batch3a
