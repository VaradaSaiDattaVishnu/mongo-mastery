// Aggregation Advanced Stages + Arithmetic Expressions + String Expressions
// Keyed by courseId.moduleId.lessonId

const aggAdvancedExpressions = {

  // ============================================================
  // MODULE: AGG-ADVANCED-STAGES
  // ============================================================

  'query-language.agg-advanced-stages.bucket': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bucket - Range-Based Grouping</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$bucket</code> groups incoming documents into discrete ranges (buckets) based on a specified expression and boundary values. Think of it as building a <strong>histogram</strong>: you define the bin edges, and MongoDB sorts each document into the correct bin.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-3">You provide an array of <strong>boundaries</strong> that define the edges of each bucket. Each bucket is a half-open interval <code>[lower, upper)</code> -- it includes the lower boundary and excludes the upper boundary. A document whose <code>groupBy</code> value equals 30 with boundaries <code>[0, 20, 40, 60]</code> falls into the <code>[20, 40)</code> bucket.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The default Bucket</h3>
      <p class="text-sm text-ink-secondary mb-3">If a document's value falls outside all boundaries (below the minimum or at/above the maximum), it goes into the <code>default</code> bucket. If no <code>default</code> is specified and a document falls outside the boundaries, <strong>MongoDB throws an error</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Output Accumulators</h3>
      <p class="text-sm text-ink-secondary mb-3">The <code>output</code> field lets you compute aggregations within each bucket using accumulators like <code>$sum</code>, <code>$avg</code>, <code>$min</code>, <code>$max</code>, and <code>$push</code>. If omitted, the default output is <code>{ count: { $sum: 1 } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance</h3>
      <p class="text-sm text-ink-secondary">Place <code>$match</code> before <code>$bucket</code> to reduce the number of documents processed. The <code>$bucket</code> stage loads all matching documents into memory (subject to the 100MB stage limit), so filtering early is critical for large collections.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $bucket: {
      groupBy: <expression>,          // Field or expression to group by
      boundaries: [ <val1>, <val2>, ... ],  // Sorted ascending, same type
      default: <literal>,             // Bucket _id for out-of-range docs
      output: {                       // Optional accumulators per bucket
        <field1>: { <accumulator>: <expression> },
        <field2>: { <accumulator>: <expression> }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Age histogram for users',
        description: 'Group users into age ranges and count each bucket',
        code: `db.users.aggregate([
  {
    $bucket: {
      groupBy: "$age",
      boundaries: [0, 18, 30, 45, 60, 100],
      default: "unknown",
      output: {
        count: { $sum: 1 },
        users: { $push: "$name" }
      }
    }
  }
])`,
        result: `[
  { _id: 18, count: 2, users: ["Alice Chen", "Bob Smith"] },
  { _id: 30, count: 3, users: ["Charlie Davis", "Diana Lopez", "Eve Park"] },
  { _id: 45, count: 1, users: ["Frank Miller"] },
  { _id: 60, count: 1, users: ["Grace Kim"] }
]`
      },
      {
        title: 'Product price tiers',
        description: 'Bucket products by price with revenue stats',
        code: `db.products.aggregate([
  {
    $bucket: {
      groupBy: "$price",
      boundaries: [0, 25, 100, 500, 2000],
      default: "premium",
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" },
        totalStock: { $sum: "$stock" },
        brands: { $addToSet: "$vendor" }
      }
    }
  }
])`,
        result: `[
  { _id: 0, count: 3, avgPrice: 14.99, totalStock: 450, brands: ["Acme", "Bolt"] },
  { _id: 25, count: 5, avgPrice: 62.50, totalStock: 230, brands: ["Acme", "Widget Co"] },
  { _id: 100, count: 4, avgPrice: 249.99, totalStock: 80, brands: ["TechPro", "Widget Co"] },
  { _id: 500, count: 2, avgPrice: 899.50, totalStock: 25, brands: ["TechPro"] },
  { _id: "premium", count: 1, avgPrice: 2499.99, totalStock: 5, brands: ["LuxBrand"] }
]`
      },
      {
        title: 'Order total distribution',
        description: 'Analyze order value distribution',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  {
    $bucket: {
      groupBy: "$total",
      boundaries: [0, 50, 150, 500, 1000, 5000],
      default: "whale",
      output: {
        orderCount: { $sum: 1 },
        revenue: { $sum: "$total" },
        avgOrderValue: { $avg: "$total" }
      }
    }
  }
])`,
        result: `[
  { _id: 0, orderCount: 8, revenue: 279.92, avgOrderValue: 34.99 },
  { _id: 50, orderCount: 15, revenue: 1350.50, avgOrderValue: 90.03 },
  { _id: 150, orderCount: 12, revenue: 3840.00, avgOrderValue: 320.00 },
  { _id: 500, orderCount: 5, revenue: 3799.95, avgOrderValue: 759.99 }
]`
      }
    ],
    gotchas: [
      'Boundaries MUST be sorted in ascending order and all be the same type. Mixing numbers and strings throws an error.',
      'Without a default bucket, any document whose groupBy value falls outside the boundaries causes the entire aggregation to fail.',
      'Buckets are half-open intervals [lower, upper). A value exactly equal to an upper boundary falls into the NEXT bucket, not the current one.',
      'null and missing values are NOT placed in any numeric bucket -- they go to the default bucket. If there is no default, they cause an error.',
      'The _id of each output document is the lower boundary of that bucket, not a range string. The bucket [20, 40) has _id: 20.',
      'You cannot use $bucket inside $facet if it exceeds the 100MB memory limit. The allowDiskUse option does not apply inside $facet sub-pipelines.'
    ],
    challenges: [
      { prompt: 'Create a histogram of user ages with buckets: 0-20, 20-35, 35-50, 50+, and include the average age in each bucket.', hint: 'Use boundaries [0, 20, 35, 50, 200] with output: { avgAge: { $avg: "$age" }, count: { $sum: 1 } }' },
      { prompt: 'Bucket products by their stock levels (0-10, 10-50, 50-200, 200+) and find which bucket has the most products.', hint: 'Use groupBy: "$stock" and boundaries: [0, 10, 50, 200, 10000] with a default for outliers' },
      { prompt: 'Create price buckets for orders and compute the average number of items per order in each bucket.', hint: 'Use $bucket on "$total" and compute avgItems: { $avg: { $size: "$items" } } in the output' }
    ],
    starterCode: `// $bucket: Create age-range histogram\ndb.users.aggregate([\n  {\n    $bucket: {\n      groupBy: "$age",\n      boundaries: [0, 18, 30, 45, 60, 100],\n      default: "other",\n      output: {\n        count: { $sum: 1 },\n        names: { $push: "$name" }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-advanced-stages.bucket-auto': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bucketAuto - Auto-Distributed Buckets</h2>
      <p class="text-sm text-ink-secondary mb-4">While <code>$bucket</code> requires you to manually specify boundary values, <code>$bucketAuto</code> automatically determines boundary values to evenly distribute documents across a specified number of buckets. You just say "give me N buckets" and MongoDB figures out the ranges.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Even Distribution</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB attempts to put roughly the same number of documents in each bucket. If you request 5 buckets from 100 documents, each bucket targets ~20 documents. The actual count may vary if many documents share the same groupBy value (they cannot be split across buckets).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Granularity</h3>
      <p class="text-sm text-ink-secondary mb-3">The optional <code>granularity</code> parameter snaps bucket boundaries to "preferred numbers" from established series:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>R5, R10, R20, R40, R80</code> -- Renard series (ISO 3)</li>
        <li><code>1-2-5</code> -- 1-2-5 series used in measurement scales</li>
        <li><code>E6, E12, E24, E48, E96, E192</code> -- E-series (electronics, resistor values)</li>
        <li><code>POWERSOF2</code> -- Powers of 2 (1, 2, 4, 8, 16, ...)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Output Format</h3>
      <p class="text-sm text-ink-secondary">Each bucket's <code>_id</code> is an object <code>{ min: &lt;value&gt;, max: &lt;value&gt; }</code> showing the inclusive lower and exclusive upper bounds. This is different from <code>$bucket</code>, which uses just the lower bound as the _id.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $bucketAuto: {
      groupBy: <expression>,       // Field or expression
      buckets: <number>,           // Target number of buckets
      output: {                    // Optional accumulators
        <field>: { <accumulator>: <expr> }
      },
      granularity: <string>        // Optional: "R5"|"R10"|...|"POWERSOF2"
    }
  }
])`,
    examples: [
      {
        title: 'Auto-bucket users by age',
        description: 'Let MongoDB determine 4 even age groups',
        code: `db.users.aggregate([
  {
    $bucketAuto: {
      groupBy: "$age",
      buckets: 4,
      output: {
        count: { $sum: 1 },
        names: { $push: "$name" }
      }
    }
  }
])`,
        result: `[
  { _id: { min: 22, max: 28 }, count: 3, names: ["Alice", "Bob", "Charlie"] },
  { _id: { min: 28, max: 35 }, count: 3, names: ["Diana", "Eve", "Frank"] },
  { _id: { min: 35, max: 48 }, count: 2, names: ["Grace", "Hank"] },
  { _id: { min: 48, max: 62 }, count: 2, names: ["Iris", "Jack"] }
]`
      },
      {
        title: 'Product price tiers with POWERSOF2 granularity',
        description: 'Snap bucket boundaries to powers of 2',
        code: `db.products.aggregate([
  {
    $bucketAuto: {
      groupBy: "$price",
      buckets: 5,
      granularity: "POWERSOF2",
      output: {
        count: { $sum: 1 },
        avgPrice: { $avg: "$price" },
        minPrice: { $min: "$price" },
        maxPrice: { $max: "$price" }
      }
    }
  }
])`,
        result: `[
  { _id: { min: 8, max: 32 }, count: 4, avgPrice: 18.74, minPrice: 9.99, maxPrice: 29.99 },
  { _id: { min: 32, max: 128 }, count: 5, avgPrice: 74.99, minPrice: 49.99, maxPrice: 99.99 },
  { _id: { min: 128, max: 512 }, count: 3, avgPrice: 299.99, minPrice: 199.99, maxPrice: 449.99 },
  { _id: { min: 512, max: 2048 }, count: 2, avgPrice: 899.99, minPrice: 699.99, maxPrice: 1099.99 },
  { _id: { min: 2048, max: 4096 }, count: 1, avgPrice: 2499.99, minPrice: 2499.99, maxPrice: 2499.99 }
]`
      },
      {
        title: 'Order size analysis with R5 granularity',
        description: 'Distribute orders into clean Renard-series boundaries',
        code: `db.orders.aggregate([
  {
    $bucketAuto: {
      groupBy: "$total",
      buckets: 4,
      granularity: "R5"
    }
  }
])`,
        result: `[
  { _id: { min: 10, max: 40 }, count: 8 },
  { _id: { min: 40, max: 160 }, count: 12 },
  { _id: { min: 160, max: 630 }, count: 10 },
  { _id: { min: 630, max: 2500 }, count: 5 }
]`
      }
    ],
    gotchas: [
      'The actual number of buckets may be LESS than requested if there are fewer distinct groupBy values than the requested bucket count.',
      'granularity only works with numeric groupBy values. Using it with strings or dates throws an error.',
      'The _id format is { min, max } unlike $bucket which uses the lower bound. Your downstream $match or $sort must account for this object _id.',
      'Documents with null or missing groupBy values are grouped together in a single bucket with _id: { min: null, max: null }.',
      'If many documents share the same value (e.g., 500 users all age 25), they MUST go in the same bucket, so distribution cannot be perfectly even.',
      'POWERSOF2 granularity is especially useful for data size analysis (bytes, memory). R-series is ideal for engineering/scientific data.'
    ],
    challenges: [
      { prompt: 'Create 3 auto-buckets of products by rating and include the average price in each bucket.', hint: 'Use groupBy: "$rating", buckets: 3, output: { avgPrice: { $avg: "$price" }, count: { $sum: 1 } }' },
      { prompt: 'Use $bucketAuto with POWERSOF2 granularity to analyze user loginCount distribution across 4 buckets.', hint: 'groupBy: "$loginCount", buckets: 4, granularity: "POWERSOF2"' },
      { prompt: 'Compare $bucket with manual boundaries [0,50,200,1000] vs $bucketAuto with 3 buckets on order totals. Which gives more even distribution?', hint: 'Run both pipelines and compare the count in each bucket' }
    ],
    starterCode: `// $bucketAuto: Let MongoDB pick the ranges\ndb.users.aggregate([\n  {\n    $bucketAuto: {\n      groupBy: "$age",\n      buckets: 4,\n      output: {\n        count: { $sum: 1 },\n        avgAge: { $avg: "$age" }\n      }\n    }\n  }\n])`
  },

  'query-language.agg-advanced-stages.facet': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$facet - Multi-Pipeline Aggregation</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$facet</code> processes the <strong>same set of input documents</strong> through multiple independent aggregation pipelines in a single stage. Each pipeline receives the same input and produces its own array of results. All results are combined into a single output document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why $facet?</h3>
      <p class="text-sm text-ink-secondary mb-3">Without <code>$facet</code>, generating multiple aggregation views (e.g., totals, top items, and distribution) requires separate queries. With <code>$facet</code>, you scan the data once and produce all views simultaneously -- a massive performance win.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Parallel Execution</h3>
      <p class="text-sm text-ink-secondary mb-3">Each facet pipeline runs independently. Pipeline A cannot see the output of Pipeline B. They all start from the same input documents that were passed into the <code>$facet</code> stage.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Restrictions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-3">
        <li>Cannot use <code>$out</code> or <code>$merge</code> inside a facet pipeline</li>
        <li>Cannot nest <code>$facet</code> inside <code>$facet</code></li>
        <li>Each facet pipeline is subject to the 100MB memory limit individually</li>
        <li><code>allowDiskUse</code> does not apply to sub-pipelines within <code>$facet</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Output Shape</h3>
      <p class="text-sm text-ink-secondary">The output is always a <strong>single document</strong> where each field name is the facet name and each value is an array of that pipeline's results.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $facet: {
      <outputField1>: [ <pipeline1> ],
      <outputField2>: [ <pipeline2> ],
      <outputField3>: [ <pipeline3> ]
    }
  }
])`,
    examples: [
      {
        title: 'Product dashboard: stats, top items, and categories',
        description: 'Generate multiple views of products in one query',
        code: `db.products.aggregate([
  {
    $facet: {
      stats: [
        { $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          avgPrice: { $avg: "$price" },
          avgRating: { $avg: "$rating" }
        }}
      ],
      topRated: [
        { $sort: { rating: -1 } },
        { $limit: 3 },
        { $project: { name: 1, rating: 1, price: 1 } }
      ],
      byCategory: [
        { $group: {
          _id: "$category",
          count: { $sum: 1 },
          avgPrice: { $avg: "$price" }
        }},
        { $sort: { count: -1 } }
      ]
    }
  }
])`,
        result: `[{
  stats: [{ _id: null, totalProducts: 15, avgPrice: 189.99, avgRating: 4.2 }],
  topRated: [
    { _id: "p003", name: "Mechanical Keyboard", rating: 4.9, price: 149.99 },
    { _id: "p007", name: "Noise Cancelling Headphones", rating: 4.8, price: 299.99 },
    { _id: "p001", name: "Wireless Mouse", rating: 4.7, price: 29.99 }
  ],
  byCategory: [
    { _id: "electronics", count: 6, avgPrice: 249.99 },
    { _id: "accessories", count: 5, avgPrice: 59.99 },
    { _id: "software", count: 4, avgPrice: 89.99 }
  ]
}]`
      },
      {
        title: 'Order analytics with pagination metadata',
        description: 'Get paginated results alongside total count',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } },
  {
    $facet: {
      metadata: [
        { $count: "totalCount" }
      ],
      data: [
        { $sort: { createdAt: -1 } },
        { $skip: 0 },
        { $limit: 10 },
        { $project: { total: 1, status: 1, createdAt: 1 } }
      ]
    }
  }
])`,
        result: `[{
  metadata: [{ totalCount: 42 }],
  data: [
    { _id: "ord042", total: 299.99, status: "delivered", createdAt: "2024-03-15" },
    { _id: "ord041", total: 59.99, status: "delivered", createdAt: "2024-03-14" }
    // ... up to 10 results
  ]
}]`
      },
      {
        title: 'User segmentation with $bucket inside $facet',
        description: 'Combine bucketing with other analytics',
        code: `db.users.aggregate([
  {
    $facet: {
      ageDistribution: [
        { $bucket: {
          groupBy: "$age",
          boundaries: [0, 25, 35, 50, 100],
          default: "other",
          output: { count: { $sum: 1 } }
        }}
      ],
      roleBreakdown: [
        { $group: { _id: "$role", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ],
      recentJoiners: [
        { $sort: { joinedAt: -1 } },
        { $limit: 5 },
        { $project: { name: 1, joinedAt: 1 } }
      ]
    }
  }
])`,
        result: `[{
  ageDistribution: [
    { _id: 0, count: 1 }, { _id: 25, count: 4 },
    { _id: 35, count: 3 }, { _id: 50, count: 2 }
  ],
  roleBreakdown: [
    { _id: "user", count: 5 }, { _id: "admin", count: 3 },
    { _id: "editor", count: 2 }
  ],
  recentJoiners: [
    { _id: "u010", name: "Jack Wilson", joinedAt: "2024-03-01" },
    { _id: "u009", name: "Iris Chen", joinedAt: "2024-02-15" }
  ]
}]`
      }
    ],
    gotchas: [
      '$facet output is ALWAYS a single document. If any sub-pipeline returns no results, its field is an empty array [], not missing.',
      'You CANNOT nest $facet inside $facet. If you need nested multi-pipeline logic, restructure into sequential stages.',
      '$out and $merge are forbidden inside $facet pipelines -- these stages write to collections, which conflicts with the parallel-pipeline model.',
      'Each sub-pipeline independently counts toward the 100MB memory limit. A $facet with 5 pipelines could use up to 500MB total.',
      'The output is a single document, so the combined result must fit within the 16MB document size limit. This can be a problem with large $push operations.',
      'Indexes are NOT used by stages inside $facet sub-pipelines. Only $match BEFORE the $facet stage benefits from indexes.'
    ],
    challenges: [
      { prompt: 'Build a $facet that returns: (1) total order count, (2) top 3 orders by total, (3) orders grouped by status.', hint: 'Three facet pipelines: [{ $count: "total" }], [{ $sort: { total: -1 }}, { $limit: 3 }], [{ $group: { _id: "$status", count: { $sum: 1 }}}]' },
      { prompt: 'Create a product search with $facet that returns both paginated results (page 1, 5 per page) and filter counts by category.', hint: 'data: [{ $skip: 0 }, { $limit: 5 }], categories: [{ $group: { _id: "$category", count: { $sum: 1 } } }]' },
      { prompt: 'Use $facet to generate a user report with: average age, city distribution (top 5), and the newest and oldest user by joinedAt.', hint: 'stats: $group with $avg, byCities: $group + $sort + $limit, newest: $sort desc + $limit 1, oldest: $sort asc + $limit 1' }
    ],
    starterCode: `// $facet: Multiple aggregation views in one pass\ndb.products.aggregate([\n  {\n    $facet: {\n      overview: [\n        { $group: { _id: null, count: { $sum: 1 }, avgPrice: { $avg: "$price" } } }\n      ],\n      topByRating: [\n        { $sort: { rating: -1 } },\n        { $limit: 3 },\n        { $project: { name: 1, rating: 1 } }\n      ]\n    }\n  }\n])`
  },

  'query-language.agg-advanced-stages.graph-lookup': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$graphLookup - Recursive Graph Traversal</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$graphLookup</code> performs recursive search on a collection, following links from document to document. It is MongoDB's answer to hierarchical and graph queries: org charts, friend-of-friend networks, category trees, bill-of-materials, and dependency graphs.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-3">Starting from a value (<code>startWith</code>), MongoDB looks up documents where <code>connectToField</code> matches that value. For each found document, it reads <code>connectFromField</code> and uses that value to find the next level of documents. This continues recursively up to <code>maxDepth</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Fields</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>from</code> -- Collection to search (can be the same collection for self-joins)</li>
        <li><code>startWith</code> -- Expression giving the initial value(s) to match</li>
        <li><code>connectFromField</code> -- Field in each found doc to recurse from</li>
        <li><code>connectToField</code> -- Field in the target collection to match against</li>
        <li><code>as</code> -- Output array field name for all discovered documents</li>
        <li><code>maxDepth</code> -- Maximum recursion depth (0 = direct connections only)</li>
        <li><code>depthField</code> -- Adds a field to each result showing its depth level</li>
        <li><code>restrictSearchWithMatch</code> -- Filter applied at each recursion level</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Considerations</h3>
      <p class="text-sm text-ink-secondary">Index <code>connectToField</code> for dramatically better performance. Without an index, each recursion level does a collection scan. For deep graphs, set <code>maxDepth</code> to prevent runaway recursion.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $graphLookup: {
      from: "<collection>",
      startWith: <expression>,
      connectFromField: "<field>",
      connectToField: "<field>",
      as: "<arrayField>",
      maxDepth: <number>,                    // optional
      depthField: "<string>",                // optional
      restrictSearchWithMatch: { <match> }   // optional
    }
  }
])`,
    examples: [
      {
        title: 'Org chart: find all reports under a manager',
        description: 'Recursively find all direct and indirect reports',
        code: `// Assume users have a "reportsTo" field
db.users.aggregate([
  { $match: { name: "Alice Chen" } },
  {
    $graphLookup: {
      from: "users",
      startWith: "$name",
      connectFromField: "name",
      connectToField: "reportsTo",
      as: "allReports",
      maxDepth: 5,
      depthField: "level"
    }
  },
  { $project: {
    name: 1,
    allReports: {
      $map: {
        input: "$allReports",
        as: "r",
        in: { name: "$$r.name", role: "$$r.role", level: "$$r.level" }
      }
    }
  }}
])`,
        result: `[{
  _id: "u001", name: "Alice Chen",
  allReports: [
    { name: "Bob Smith", role: "developer", level: 0 },
    { name: "Charlie Davis", role: "developer", level: 0 },
    { name: "Diana Lopez", role: "intern", level: 1 },
    { name: "Eve Park", role: "intern", level: 1 }
  ]
}]`
      },
      {
        title: 'Category tree traversal',
        description: 'Find all ancestor categories for a product category',
        code: `// categories: { _id, name, parent }
db.categories.aggregate([
  { $match: { name: "Gaming Keyboards" } },
  {
    $graphLookup: {
      from: "categories",
      startWith: "$parent",
      connectFromField: "parent",
      connectToField: "name",
      as: "ancestors",
      depthField: "depth"
    }
  }
])`,
        result: `[{
  _id: "cat042", name: "Gaming Keyboards", parent: "Keyboards",
  ancestors: [
    { _id: "cat010", name: "Keyboards", parent: "Peripherals", depth: 0 },
    { _id: "cat003", name: "Peripherals", parent: "Electronics", depth: 1 },
    { _id: "cat001", name: "Electronics", parent: null, depth: 2 }
  ]
}]`
      },
      {
        title: 'Friend-of-friend network with depth limit',
        description: 'Find connections up to 2 degrees, filtering active users only',
        code: `db.users.aggregate([
  { $match: { name: "Bob Smith" } },
  {
    $graphLookup: {
      from: "users",
      startWith: "$tags",
      connectFromField: "tags",
      connectToField: "tags",
      as: "similarUsers",
      maxDepth: 1,
      restrictSearchWithMatch: { active: true }
    }
  },
  { $project: {
    name: 1,
    similarUsers: { $size: "$similarUsers" },
    topMatches: { $slice: ["$similarUsers", 3] }
  }}
])`,
        result: `[{
  _id: "u002", name: "Bob Smith",
  similarUsers: 5,
  topMatches: [
    { _id: "u001", name: "Alice Chen", tags: ["developer", "lead"] },
    { _id: "u005", name: "Eve Park", tags: ["developer", "backend"] },
    { _id: "u008", name: "Hank Brown", tags: ["developer", "frontend"] }
  ]
}]`
      }
    ],
    gotchas: [
      '$graphLookup does NOT detect cycles. If document A points to B and B points to A, it will loop until maxDepth is reached. Always set maxDepth.',
      'The connectToField should be indexed. Without an index, each recursion level performs a collection scan, making deep lookups extremely slow.',
      'All discovered documents are stored in memory in the "as" array. For large graphs, this can easily exceed the 100MB stage limit.',
      'startWith can be an array expression. If it resolves to [val1, val2], the lookup starts from BOTH values simultaneously.',
      '$graphLookup flattens all results into a single array regardless of depth. Use depthField to reconstruct the tree structure in application code.',
      'restrictSearchWithMatch is applied at EVERY recursion level. If a mid-level node is filtered out, its descendants are also unreachable.'
    ],
    challenges: [
      { prompt: 'Use $graphLookup to find all users who share tags with user "Alice Chen", up to depth 2. Include the depth field.', hint: 'startWith: "$tags", connectFromField: "tags", connectToField: "tags", maxDepth: 2, depthField: "degree"' },
      { prompt: 'Build a category breadcrumb by traversing parent references upward. Add a "depth" field to show the hierarchy level.', hint: 'startWith: "$parent", connectFromField: "parent", connectToField: "name", depthField: "depth"' },
      { prompt: 'Find all active users connected through shared tags, but restrict to only users with role "developer".', hint: 'Use restrictSearchWithMatch: { active: true, role: "developer" }' }
    ],
    starterCode: `// $graphLookup: Recursive graph traversal\n// Find users connected through shared tags\ndb.users.aggregate([\n  { $match: { name: "Alice Chen" } },\n  {\n    $graphLookup: {\n      from: "users",\n      startWith: "$tags",\n      connectFromField: "tags",\n      connectToField: "tags",\n      as: "connected",\n      maxDepth: 2,\n      depthField: "depth"\n    }\n  },\n  { $project: { name: 1, connections: { $size: "$connected" } } }\n])`
  },

  'query-language.agg-advanced-stages.redact': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$redact - Field-Level Access Control</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$redact</code> restricts the content of documents based on information stored within the documents themselves. It recursively walks through each document and at every level evaluates an expression to decide: keep, prune, or descend.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Three System Variables</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><code>$$DESCEND</code> -- Keep this level's fields, but continue checking child embedded documents and arrays. Like saying "this level is okay, but keep checking deeper."</li>
        <li><code>$$PRUNE</code> -- Remove this entire level AND all of its children. The document/sub-document is excluded from results.</li>
        <li><code>$$KEEP</code> -- Keep this entire level AND all of its children without further checks. Include everything from this point down.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Recursive Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3">The expression is evaluated at each nested level of the document. For arrays of embedded documents, each element is evaluated independently. This makes <code>$redact</code> ideal for documents with per-field or per-section access levels.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Pattern</h3>
      <p class="text-sm text-ink-secondary">The most common pattern uses <code>$cond</code> with a field like <code>accessLevel</code> or <code>tags</code> at each nested level to decide visibility. Each sub-document carries its own access metadata.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $redact: {
      $cond: {
        if: <boolean expression>,
        then: "$$DESCEND" | "$$PRUNE" | "$$KEEP",
        else: "$$DESCEND" | "$$PRUNE" | "$$KEEP"
      }
    }
  }
])`,
    examples: [
      {
        title: 'Filter by access level tags',
        description: 'Only show sections with matching access level',
        code: `// Docs have "access" field at each level
db.products.aggregate([
  {
    $redact: {
      $cond: {
        if: { $or: [
          { $eq: [ { $ifNull: ["$access", "public"] }, "public" ] },
          { $in: ["admin", { $ifNull: ["$access", []] }] }
        ]},
        then: "$$DESCEND",
        else: "$$PRUNE"
      }
    }
  }
])`,
        result: `// Only sub-documents where access is "public" or
// includes "admin" are retained. Internal/private
// sections at any nesting depth are removed.`
      },
      {
        title: 'Prune orders below a minimum total',
        description: 'Use $redact like a $match but with document-level semantics',
        code: `db.orders.aggregate([
  {
    $redact: {
      $cond: {
        if: { $gte: ["$total", 100] },
        then: "$$KEEP",
        else: "$$PRUNE"
      }
    }
  }
])`,
        result: `// Only orders with total >= 100 are returned.
// Equivalent to $match for top-level filtering,
// but $redact applies recursively to nested docs.
[
  { _id: "ord002", total: 149.98, status: "shipped", ... },
  { _id: "ord003", total: 699.97, status: "delivered", ... }
]`
      },
      {
        title: 'Selective field exposure based on user role',
        description: 'Show different data based on clearance level',
        code: `// Each sub-doc has a "minClearance" number
// User clearance: 3
let userClearance = 3;

db.users.aggregate([
  {
    $redact: {
      $cond: {
        if: { $lte: [
          { $ifNull: ["$minClearance", 0] },
          userClearance
        ]},
        then: "$$DESCEND",
        else: "$$PRUNE"
      }
    }
  }
])`,
        result: `// Sub-documents with minClearance <= 3 are shown.
// Those with minClearance > 3 are pruned at that
// level and all children below them.`
      }
    ],
    gotchas: [
      '$$DESCEND only retains the current level and continues checking children. $$KEEP retains the current level AND all children without further checks. They are NOT the same.',
      '$redact evaluates the expression at EVERY nested level of the document. If your condition references a field that does not exist at all levels, use $ifNull to provide a default.',
      'For arrays of embedded documents, each element is evaluated independently. Some elements may be kept while others are pruned from the same array.',
      '$redact is NOT the same as $project for removing fields. $redact works on access-control logic per sub-document; $project selects/excludes specific named fields.',
      'If your expression returns anything other than $$DESCEND, $$PRUNE, or $$KEEP, the aggregation throws an error.',
      'Using $redact as a $match replacement works but is slower -- $match can use indexes, $redact cannot.'
    ],
    challenges: [
      { prompt: 'Use $redact to filter out any order whose total is less than 50. Return only high-value orders.', hint: '$cond: { if: { $gte: ["$total", 50] }, then: "$$KEEP", else: "$$PRUNE" }' },
      { prompt: 'Create a $redact stage that keeps document sections only if they contain a "public" tag in a "visibility" array field (use $ifNull for levels without the field).', hint: '$cond: { if: { $in: ["public", { $ifNull: ["$visibility", ["public"]] }] }, then: "$$DESCEND", else: "$$PRUNE" }' },
      { prompt: 'Combine $redact with $match: first match active users, then redact to only show address info if address.state is "CA".', hint: 'Pipeline: $match then $redact checking $ifNull on $state field' }
    ],
    starterCode: `// $redact: Field-level access control\n// Keep only orders with total >= 100\ndb.orders.aggregate([\n  {\n    $redact: {\n      $cond: {\n        if: { $gte: ["$total", 100] },\n        then: "$$KEEP",\n        else: "$$PRUNE"\n      }\n    }\n  }\n])`
  },

  'query-language.agg-advanced-stages.replace-root': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$replaceRoot / $replaceWith - Promote Embedded Documents</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$replaceRoot</code> replaces the entire input document with a specified embedded document or computed expression. The promoted document becomes the new top-level document. <code>$replaceWith</code> (added in MongoDB 4.2) is a shorthand alias.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <p class="text-sm text-ink-secondary mb-3">Common scenarios: promoting an embedded document after an <code>$unwind</code>, flattening nested structures, or restructuring documents for a different output shape. It is the aggregation equivalent of "make this sub-document the entire document."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceWith vs $replaceRoot</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$replaceWith</code> takes the expression directly: <code>{ $replaceWith: "$address" }</code>. <code>$replaceRoot</code> uses <code>{ $replaceRoot: { newRoot: "$address" } }</code>. They are functionally identical.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Safety with $mergeObjects</h3>
      <p class="text-sm text-ink-secondary">If the expression resolves to a non-object (null, missing, or a scalar), the stage throws an error. Use <code>$mergeObjects</code> with a default object to safely handle missing embedded documents.</p>
    `,
    syntax: `// $replaceRoot
db.collection.aggregate([
  { $replaceRoot: { newRoot: <expression> } }
])

// $replaceWith (alias, MongoDB 4.2+)
db.collection.aggregate([
  { $replaceWith: <expression> }
])

// Safe pattern with $mergeObjects
db.collection.aggregate([
  { $replaceWith: {
    $mergeObjects: [
      { defaultField: "fallback" },
      "$embeddedDoc"
    ]
  }}
])`,
    examples: [
      {
        title: 'Promote address to top level',
        description: 'Extract user addresses as standalone documents',
        code: `db.users.aggregate([
  { $replaceRoot: { newRoot: "$address" } }
])

// Equivalent with $replaceWith:
db.users.aggregate([
  { $replaceWith: "$address" }
])`,
        result: `[
  { city: "San Francisco", state: "CA", zip: "94102" },
  { city: "New York", state: "NY", zip: "10001" },
  { city: "Chicago", state: "IL", zip: "60601" }
]`
      },
      {
        title: 'Safe promotion with $mergeObjects',
        description: 'Handle missing embedded documents without errors',
        code: `db.users.aggregate([
  { $replaceWith: {
    $mergeObjects: [
      { city: "unknown", state: "unknown", zip: "00000" },
      "$address"
    ]
  }}
])`,
        result: `// Users without an address field get defaults:
[
  { city: "San Francisco", state: "CA", zip: "94102" },
  { city: "unknown", state: "unknown", zip: "00000" },  // had no address
  { city: "New York", state: "NY", zip: "10001" }
]`
      },
      {
        title: 'Promote after $unwind for order line items',
        description: 'Turn each order item into its own document',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  { $replaceWith: {
    $mergeObjects: [
      "$items",
      { orderId: "$_id", orderStatus: "$status", orderDate: "$createdAt" }
    ]
  }}
])`,
        result: `[
  { productId: "p001", name: "Wireless Mouse", qty: 1, price: 29.99,
    orderId: "ord001", orderStatus: "delivered", orderDate: "2024-01-15" },
  { productId: "p003", name: "Keyboard", qty: 2, price: 59.99,
    orderId: "ord001", orderStatus: "delivered", orderDate: "2024-01-15" },
  { productId: "p005", name: "Monitor", qty: 1, price: 299.99,
    orderId: "ord002", orderStatus: "shipped", orderDate: "2024-02-01" }
]`
      }
    ],
    gotchas: [
      'If the newRoot expression resolves to a non-object (null, undefined, number, string, array), the stage throws an error. ALWAYS guard with $mergeObjects or $cond.',
      '$replaceRoot removes ALL original fields. If you need to keep some top-level fields alongside the promoted document, merge them with $mergeObjects first.',
      '$replaceWith is just syntactic sugar for $replaceRoot. Under the hood, MongoDB treats them identically. Use whichever reads better.',
      'When used after $unwind, $replaceRoot effectively "flattens" the document. But the _id from the original document is lost unless you merge it in explicitly.',
      '$mergeObjects processes arguments left to right. Later objects overwrite earlier ones for duplicate keys. Put defaults FIRST, actual data SECOND.',
      'The resulting document still needs an _id for $out or $merge. If your promoted document lacks _id, MongoDB may auto-generate one or throw an error depending on the context.'
    ],
    challenges: [
      { prompt: 'Use $replaceRoot to promote user addresses to top level. Include the user name alongside the address using $mergeObjects.', hint: '{ $replaceWith: { $mergeObjects: [{ userName: "$name" }, "$address"] } }' },
      { prompt: 'Unwind order items and use $replaceWith to create a flat line-item report with orderId, item name, qty, and price.', hint: '$unwind: "$items" then $replaceWith: { $mergeObjects: ["$items", { orderId: "$_id" }] }' },
      { prompt: 'Safely promote product specs to top level, providing defaults for products that have no specs field.', hint: '$replaceWith: { $mergeObjects: [{ weight: "N/A", dimensions: "N/A" }, "$specs", { productName: "$name" }] }' }
    ],
    starterCode: `// $replaceRoot: Promote embedded docs to top level\ndb.users.aggregate([\n  { $replaceWith: {\n    $mergeObjects: [\n      { userName: "$name" },\n      "$address"\n    ]\n  }}\n])`
  },

  'query-language.agg-advanced-stages.sample': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sample - Random Document Selection</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sample</code> randomly selects the specified number of documents from its input. It is the aggregation pipeline's built-in way to get random samples without application-side logic.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two Internal Strategies</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><strong>N < 5% of collection AND $sample is first stage AND collection has > 100 docs</strong>: Uses a pseudo-random cursor. Very fast -- does not scan the full collection. Performs a random walk on the _id index.</li>
        <li><strong>Otherwise</strong>: Performs a random sort of all input documents, then takes the first N. Much slower for large collections because it loads everything into memory.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary mb-3">Random sampling is essential for: A/B testing, statistical analysis on large datasets, generating preview content, random quiz questions, quality control spot-checks, and development/testing with representative data subsets.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Randomness Quality</h3>
      <p class="text-sm text-ink-secondary">The pseudo-random cursor approach may return duplicates or slightly biased results for very small collections. For statistical rigor on small datasets, consider using <code>$addFields</code> with <code>$rand</code> plus <code>$sort</code> and <code>$limit</code> instead.</p>
    `,
    syntax: `db.collection.aggregate([
  { $sample: { size: <positive integer> } }
])`,
    examples: [
      {
        title: 'Get 3 random users',
        description: 'Simple random sample for testing',
        code: `db.users.aggregate([
  { $sample: { size: 3 } }
])`,
        result: `// Different results each time:
[
  { _id: "u005", name: "Eve Park", age: 31, ... },
  { _id: "u002", name: "Bob Smith", age: 28, ... },
  { _id: "u008", name: "Hank Brown", age: 45, ... }
]`
      },
      {
        title: 'Random sample from a filtered set',
        description: 'First filter, then sample (uses the slower sort-based method)',
        code: `db.products.aggregate([
  { $match: { category: "electronics" } },
  { $sample: { size: 2 } },
  { $project: { name: 1, price: 1, rating: 1 } }
])`,
        result: `[
  { _id: "p003", name: "Mechanical Keyboard", price: 149.99, rating: 4.9 },
  { _id: "p009", name: "USB Hub", price: 24.99, rating: 4.3 }
]`
      },
      {
        title: 'Alternative: $rand for better randomness control',
        description: 'Manual random sort for more control',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $addFields: { randomScore: { $rand: {} } } },
  { $sort: { randomScore: 1 } },
  { $limit: 5 },
  { $project: { randomScore: 0 } }
])`,
        result: `// Guaranteed unique results, fully shuffled:
[
  { _id: "ord015", total: 89.99, status: "delivered", ... },
  { _id: "ord003", total: 299.99, status: "delivered", ... },
  { _id: "ord021", total: 45.50, status: "delivered", ... },
  { _id: "ord007", total: 159.99, status: "delivered", ... },
  { _id: "ord042", total: 699.99, status: "delivered", ... }
]`
      }
    ],
    gotchas: [
      '$sample uses the fast pseudo-random cursor ONLY when it is the first stage AND the requested size is < 5% of total documents. Adding $match before $sample forces the slow random-sort path.',
      'The pseudo-random cursor approach may return duplicate documents in rare cases, especially with small collections (< 100 documents).',
      '$sample size must be a positive integer. Using 0 or a negative number throws an error.',
      'For the slow path, $sample loads all input documents into memory for the random sort. This is subject to the 100MB stage memory limit.',
      'Results are NOT reproducible -- there is no seed parameter. If you need reproducible random samples, use $addFields with a hash-based approach instead.',
      '$sample does not guarantee exactly N unique documents when using the fast cursor on collections with frequent deletes (gaps in _id space).'
    ],
    challenges: [
      { prompt: 'Get 5 random products and project only name, price, and category.', hint: '[$sample then $project with the three fields]' },
      { prompt: 'Sample 3 random orders that were delivered, showing the total and date. Note which sampling strategy MongoDB will use.', hint: '$match first (forces slow path), then $sample: { size: 3 }' },
      { prompt: 'Use $rand instead of $sample to get 2 random users with guaranteed uniqueness.', hint: '$addFields: { r: { $rand: {} } } then $sort: { r: 1 } then $limit: 2 then $project: { r: 0 }' }
    ],
    starterCode: `// $sample: Random document selection\ndb.users.aggregate([\n  { $sample: { size: 3 } },\n  { $project: { name: 1, age: 1, role: 1 } }\n])`
  },

  'query-language.agg-advanced-stages.sort-by-count': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sortByCount - Frequency Analysis Shorthand</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$sortByCount</code> groups incoming documents by a specified expression, counts documents in each group, and sorts the results by count in descending order. It is a convenient shorthand for the common <code>$group</code> + <code>$sort</code> pattern.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Equivalent Pipeline</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ $sortByCount: "$field" }</code> is equivalent to:</p>
      <pre class="text-xs text-ink-secondary mb-4"><code>[
  { $group: { _id: "$field", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
]</code></pre>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Expression Support</h3>
      <p class="text-sm text-ink-secondary mb-3">The argument is not limited to field paths -- it can be any valid aggregation expression. You can use <code>$toLower</code>, <code>$concat</code>, computed fields, or even <code>$cond</code> to create custom grouping logic.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Output Shape</h3>
      <p class="text-sm text-ink-secondary">Each output document has exactly two fields: <code>_id</code> (the grouped value) and <code>count</code> (number of documents). The results are always sorted by <code>count</code> descending.</p>
    `,
    syntax: `db.collection.aggregate([
  { $sortByCount: <expression> }
])

// Equivalent to:
db.collection.aggregate([
  { $group: { _id: <expression>, count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])`,
    examples: [
      {
        title: 'Count users by role',
        description: 'Quick frequency analysis of user roles',
        code: `db.users.aggregate([
  { $sortByCount: "$role" }
])`,
        result: `[
  { _id: "user", count: 5 },
  { _id: "admin", count: 3 },
  { _id: "editor", count: 2 }
]`
      },
      {
        title: 'Product tag frequency with $unwind',
        description: 'Count how often each tag appears across all products',
        code: `db.products.aggregate([
  { $unwind: "$tags" },
  { $sortByCount: "$tags" }
])`,
        result: `[
  { _id: "electronics", count: 8 },
  { _id: "sale", count: 6 },
  { _id: "new", count: 5 },
  { _id: "popular", count: 4 },
  { _id: "limited", count: 2 }
]`
      },
      {
        title: 'Order status distribution with expression',
        description: 'Use an expression for custom grouping',
        code: `db.orders.aggregate([
  { $sortByCount: {
    $cond: {
      if: { $gte: ["$total", 200] },
      then: "high-value",
      else: "standard"
    }
  }}
])`,
        result: `[
  { _id: "standard", count: 28 },
  { _id: "high-value", count: 12 }
]`
      }
    ],
    gotchas: [
      '$sortByCount output always has exactly _id and count. You CANNOT add additional accumulators like $avg or $sum. Use explicit $group + $sort if you need extra fields.',
      'For arrays, $sortByCount counts the array itself as the _id, not individual elements. Use $unwind first to count array elements.',
      'null and missing values are grouped together under _id: null. This is often a significant bucket you need to filter or handle.',
      'The sort is always descending by count. You cannot change the sort direction or sort by _id. Use explicit $group + $sort for custom sorting.',
      '$sortByCount is subject to the same 100MB memory limit as $group. For very high-cardinality fields, use allowDiskUse: true.',
      'The expression form { $sortByCount: { $toLower: "$category" } } lets you normalize values before counting, preventing "Electronics" and "electronics" from being separate groups.'
    ],
    challenges: [
      { prompt: 'Find the most common user city by using $sortByCount on the nested address.city field.', hint: '{ $sortByCount: "$address.city" }' },
      { prompt: 'Count the frequency of each tag across ALL products (hint: unwind first).', hint: '[$unwind: "$tags", then $sortByCount: "$tags"]' },
      { prompt: 'Use $sortByCount with a $cond expression to categorize orders as "fulfilled" (shipped or delivered) vs "pending" (everything else).', hint: '$cond: { if: { $in: ["$status", ["shipped", "delivered"]] }, then: "fulfilled", else: "pending" }' }
    ],
    starterCode: `// $sortByCount: Quick frequency analysis\ndb.users.aggregate([\n  { $sortByCount: "$role" }\n])`
  },

  'query-language.agg-advanced-stages.union-with': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unionWith - Combine Collections</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unionWith</code> combines documents from two collections into a single result set, similar to SQL's <code>UNION ALL</code>. It appends documents from the specified collection to the pipeline, optionally transforming them with a sub-pipeline first.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Behavior</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Acts as <strong>UNION ALL</strong> -- duplicates are NOT removed. Use <code>$group</code> after to deduplicate.</li>
        <li>Schema does not need to match. Fields present in one collection but not the other simply appear as missing in those documents.</li>
        <li>Fields with the same name but different types are kept as-is (no type coercion).</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sub-Pipeline</h3>
      <p class="text-sm text-ink-secondary mb-3">The optional <code>pipeline</code> parameter lets you transform or filter documents from the other collection before combining. This is powerful for schema normalization -- you can reshape the second collection's documents to match the first.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple Unions</h3>
      <p class="text-sm text-ink-secondary">You can chain multiple <code>$unionWith</code> stages to combine more than two collections. Each stage appends documents from another collection.</p>
    `,
    syntax: `// Simple form
db.collection.aggregate([
  { $unionWith: "<otherCollection>" }
])

// With pipeline
db.collection.aggregate([
  { $unionWith: {
    coll: "<otherCollection>",
    pipeline: [ <stage1>, <stage2>, ... ]
  }}
])`,
    examples: [
      {
        title: 'Combine users and logs for a unified activity feed',
        description: 'Union two different collections with normalization',
        code: `db.users.aggregate([
  { $project: {
    type: "user",
    description: { $concat: ["User: ", "$name"] },
    timestamp: "$joinedAt"
  }},
  { $unionWith: {
    coll: "logs",
    pipeline: [
      { $project: {
        type: "log",
        description: { $concat: ["[", "$level", "] ", "$message"] },
        timestamp: "$timestamp"
      }}
    ]
  }},
  { $sort: { timestamp: -1 } },
  { $limit: 10 }
])`,
        result: `[
  { type: "log", description: "[error] Connection timeout", timestamp: "2024-03-15T..." },
  { type: "user", description: "User: Jack Wilson", timestamp: "2024-03-01T..." },
  { type: "log", description: "[warn] High memory usage", timestamp: "2024-02-28T..." },
  { type: "user", description: "User: Iris Chen", timestamp: "2024-02-15T..." }
]`
      },
      {
        title: 'Union products from two category searches',
        description: 'Combine with filtering sub-pipeline',
        code: `db.products.aggregate([
  { $match: { category: "electronics" } },
  { $unionWith: {
    coll: "products",
    pipeline: [
      { $match: { category: "accessories" } }
    ]
  }},
  { $sort: { price: -1 } }
])`,
        result: `// All electronics + all accessories, sorted by price
[
  { _id: "p010", name: "4K Monitor", category: "electronics", price: 599.99 },
  { _id: "p003", name: "Mech Keyboard", category: "electronics", price: 149.99 },
  { _id: "p012", name: "Desk Mat", category: "accessories", price: 39.99 },
  { _id: "p001", name: "Mouse Pad", category: "accessories", price: 14.99 }
]`
      },
      {
        title: 'Aggregate totals across collections',
        description: 'Count and sum from multiple sources',
        code: `db.orders.aggregate([
  { $project: { source: "orders", amount: "$total" } },
  { $unionWith: {
    coll: "logs",
    pipeline: [
      { $match: { level: "error" } },
      { $project: { source: "errors", amount: { $literal: 1 } } }
    ]
  }},
  { $group: {
    _id: "$source",
    total: { $sum: "$amount" },
    count: { $sum: 1 }
  }}
])`,
        result: `[
  { _id: "orders", total: 15420.50, count: 40 },
  { _id: "errors", total: 23, count: 23 }
]`
      }
    ],
    gotchas: [
      '$unionWith is UNION ALL, not UNION. Duplicate documents are NOT removed. Add $group with $first to deduplicate if needed.',
      'The sub-pipeline in $unionWith cannot contain $out or $merge stages. These write stages are only allowed at the end of the main pipeline.',
      'Field type mismatches are silent. If collection A has "price" as a number and collection B has "price" as a string, both are included as-is. This can break downstream $sort or $group.',
      '$unionWith does NOT guarantee any document order. The combined results can be interleaved in any way. Always add $sort after if order matters.',
      'You can $unionWith the same collection to combine different filtered views (like the OR of two $match conditions), but $match with $or is usually faster.',
      'Each $unionWith stage opens a new cursor on the target collection. Chaining many unions can exhaust connection pool limits.'
    ],
    challenges: [
      { prompt: 'Union users and products into a single feed: project type ("user"/"product"), name, and a date field (joinedAt for users, createdAt for products).', hint: 'First $project on users, then $unionWith products with its own $project pipeline' },
      { prompt: 'Combine all orders with all logs, then $group by a computed "hour" field to see activity over time.', hint: 'Project a common timestamp from both, union, then $group by { $hour: "$timestamp" }' },
      { prompt: 'Use $unionWith to combine two filtered subsets of the same collection (products with rating > 4 and products with price < 20) and deduplicate.', hint: '$match rating, $unionWith same collection with $match price, then $group by _id with $first' }
    ],
    starterCode: `// $unionWith: Combine collections\ndb.users.aggregate([\n  { $project: { type: "user", label: "$name", date: "$joinedAt" } },\n  { $unionWith: {\n    coll: "logs",\n    pipeline: [\n      { $project: { type: "log", label: "$message", date: "$timestamp" } }\n    ]\n  }},\n  { $sort: { date: -1 } },\n  { $limit: 10 }\n])`
  },

  'query-language.agg-advanced-stages.densify': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$densify - Fill Gaps in Sequences</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$densify</code> (MongoDB 5.1+) creates new documents to fill gaps in a sequence of values -- typically time series data. If you have daily sales data but some days have no records, <code>$densify</code> inserts placeholder documents for the missing days.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Range Specification</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>step</code> -- The increment between values (e.g., 1 for every day, 2 for every other day)</li>
        <li><code>unit</code> -- For dates: "millisecond", "second", "minute", "hour", "day", "week", "month", "quarter", "year"</li>
        <li><code>bounds</code> -- "full" (full range of data) or [lower, upper] (explicit range)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Partition Bounds</h3>
      <p class="text-sm text-ink-secondary mb-3"><strong>Full bounds</strong>: Densify across the global min-max range of all documents. <strong>Partition bounds</strong>: Densify within each partition's own min-max range independently. The choice dramatically affects which documents are generated.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Newly Created Documents</h3>
      <p class="text-sm text-ink-secondary">Generated documents contain ONLY the densify field (and partition fields if specified). All other fields are missing. Use <code>$fill</code> after <code>$densify</code> to populate the missing values.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $densify: {
      field: "<fieldName>",
      partitionByFields: ["<field1>", "<field2>"],  // optional
      range: {
        step: <number>,
        unit: "<dateUnit>",      // required for date fields
        bounds: "full" | "partition" | [<lower>, <upper>]
      }
    }
  }
])`,
    examples: [
      {
        title: 'Fill missing dates in order data',
        description: 'Create entries for every day, even with no orders',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },
    dailyTotal: { $sum: "$total" },
    orderCount: { $sum: 1 }
  }},
  { $sort: { _id: 1 } },
  {
    $densify: {
      field: "_id",
      range: {
        step: 1,
        unit: "day",
        bounds: [
          ISODate("2024-01-01"),
          ISODate("2024-01-31")
        ]
      }
    }
  }
])`,
        result: `[
  { _id: "2024-01-01T00:00:00Z", dailyTotal: 299.99, orderCount: 3 },
  { _id: "2024-01-02T00:00:00Z" },   // generated -- no orders this day
  { _id: "2024-01-03T00:00:00Z", dailyTotal: 149.50, orderCount: 2 },
  { _id: "2024-01-04T00:00:00Z" },   // generated
  { _id: "2024-01-05T00:00:00Z", dailyTotal: 89.99, orderCount: 1 },
  // ... continues through Jan 31
]`
      },
      {
        title: 'Densify numeric ranges',
        description: 'Fill in missing age values',
        code: `db.users.aggregate([
  { $group: { _id: "$age", count: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  {
    $densify: {
      field: "_id",
      range: { step: 1, bounds: "full" }
    }
  }
])`,
        result: `[
  { _id: 22, count: 1 },
  { _id: 23 },           // generated, no users age 23
  { _id: 24 },           // generated
  { _id: 25, count: 2 },
  { _id: 26 },           // generated
  { _id: 27, count: 1 },
  // ... fills every integer age between min and max
]`
      },
      {
        title: 'Partitioned densify: hourly logs per service',
        description: 'Fill gaps independently for each service',
        code: `db.logs.aggregate([
  { $group: {
    _id: {
      service: "$service",
      hour: { $dateTrunc: { date: "$timestamp", unit: "hour" } }
    },
    count: { $sum: 1 }
  }},
  { $densify: {
    field: "_id.hour",
    partitionByFields: ["_id.service"],
    range: {
      step: 1,
      unit: "hour",
      bounds: "partition"
    }
  }}
])`,
        result: `// Each service gets its own complete hourly timeline
// Missing hours are filled independently per service`
      }
    ],
    gotchas: [
      'Generated documents only contain the densify field (and partition fields). All other fields are missing/null. Follow with $fill or $addFields to populate defaults.',
      '"full" bounds use the global min/max across ALL partitions. "partition" bounds use each partition independently. This difference can create vastly different output sizes.',
      'Explicit bounds [lower, upper] are inclusive on lower, exclusive on upper -- just like $bucket.',
      '$densify can generate a HUGE number of documents. Densifying milliseconds over a year generates 31.5 billion documents. Always calculate expected output size.',
      'The field must contain values that are all numeric or all dates. Mixed types cause errors.',
      '$densify must appear after $sort on the densify field if you want predictable output ordering. Otherwise generated documents may be interleaved unpredictably.'
    ],
    challenges: [
      { prompt: 'Densify order dates to fill every day in January 2024, then use $addFields to set missing dailyTotal to 0.', hint: '$densify with step: 1, unit: "day", bounds: [ISODate("2024-01-01"), ISODate("2024-02-01")], then $addFields: { dailyTotal: { $ifNull: ["$dailyTotal", 0] } }' },
      { prompt: 'Group logs by hour, then densify to fill missing hours using "full" bounds.', hint: '$group by $dateTrunc hour, $densify field: "_id" with step: 1, unit: "hour", bounds: "full"' },
      { prompt: 'Create a complete age distribution from 18-65 using $densify on user age groups, filling missing ages with count: 0.', hint: '$group by $age, $densify with bounds: [18, 66] and step: 1, then $addFields for default count' }
    ],
    starterCode: `// $densify: Fill gaps in time series\ndb.orders.aggregate([\n  { $group: {\n    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },\n    total: { $sum: "$total" }\n  }},\n  { $sort: { _id: 1 } },\n  { $densify: {\n    field: "_id",\n    range: { step: 1, unit: "day", bounds: "full" }\n  }}\n])`
  },

  'query-language.agg-advanced-stages.fill': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$fill - Fill Null and Missing Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$fill</code> (MongoDB 5.3+) populates null and missing field values. It is the perfect companion to <code>$densify</code>. After densifying a time series, use <code>$fill</code> to populate the generated placeholder documents with meaningful values.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Fill Methods</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><code>value: &lt;literal&gt;</code> -- Fill with a constant value. Simple and predictable.</li>
        <li><code>method: "locf"</code> -- <strong>Last Observation Carried Forward</strong>. Uses the most recent non-null value. Requires <code>sortBy</code>.</li>
        <li><code>method: "linear"</code> -- <strong>Linear interpolation</strong> between the nearest non-null neighbors. Requires <code>sortBy</code> and numeric values.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Partitioning</h3>
      <p class="text-sm text-ink-secondary mb-3">Use <code>partitionBy</code> or <code>partitionByFields</code> to fill independently within groups. LOCF only carries forward within its partition, not across partitions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sort Requirement</h3>
      <p class="text-sm text-ink-secondary"><code>sortBy</code> is <strong>required</strong> for <code>locf</code> and <code>linear</code> methods (they need to know document order). It is optional for <code>value</code> fills. The sort applies within each partition if partitioning is used.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $fill: {
      partitionBy: <expression>,            // optional
      partitionByFields: ["<field>", ...],   // optional (alternative)
      sortBy: { <field>: 1|-1 },            // required for locf/linear
      output: {
        <field1>: { value: <literal> },
        <field2>: { method: "locf" },
        <field3>: { method: "linear" }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Fill missing daily totals with zero',
        description: 'After $densify, fill gaps with a constant',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },
    dailyTotal: { $sum: "$total" },
    orderCount: { $sum: 1 }
  }},
  { $densify: {
    field: "_id",
    range: { step: 1, unit: "day", bounds: "full" }
  }},
  {
    $fill: {
      sortBy: { _id: 1 },
      output: {
        dailyTotal: { value: 0 },
        orderCount: { value: 0 }
      }
    }
  }
])`,
        result: `[
  { _id: "2024-01-01", dailyTotal: 299.99, orderCount: 3 },
  { _id: "2024-01-02", dailyTotal: 0, orderCount: 0 },       // was missing
  { _id: "2024-01-03", dailyTotal: 149.50, orderCount: 2 },
  { _id: "2024-01-04", dailyTotal: 0, orderCount: 0 },       // was missing
  { _id: "2024-01-05", dailyTotal: 89.99, orderCount: 1 }
]`
      },
      {
        title: 'LOCF: carry forward last known value',
        description: 'Use the most recent value for gaps',
        code: `// Sensor readings with gaps
db.logs.aggregate([
  { $match: { service: "temperature-sensor" } },
  {
    $fill: {
      sortBy: { timestamp: 1 },
      output: {
        "meta.temperature": { method: "locf" }
      }
    }
  }
])`,
        result: `[
  { timestamp: "10:00", meta: { temperature: 72.5 } },
  { timestamp: "10:15", meta: { temperature: 72.5 } },   // carried forward
  { timestamp: "10:30", meta: { temperature: 73.1 } },
  { timestamp: "10:45", meta: { temperature: 73.1 } },   // carried forward
  { timestamp: "11:00", meta: { temperature: 71.8 } }
]`
      },
      {
        title: 'Linear interpolation for numeric gaps',
        description: 'Estimate missing values between known points',
        code: `db.logs.aggregate([
  { $match: { service: "cpu-monitor" } },
  {
    $fill: {
      sortBy: { timestamp: 1 },
      partitionByFields: ["service"],
      output: {
        "meta.cpuPercent": { method: "linear" }
      }
    }
  }
])`,
        result: `[
  { timestamp: "10:00", meta: { cpuPercent: 40 } },
  { timestamp: "10:15", meta: { cpuPercent: 50 } },   // interpolated (40+60)/2
  { timestamp: "10:30", meta: { cpuPercent: 60 } },
  { timestamp: "10:45", meta: { cpuPercent: 55 } },   // interpolated
  { timestamp: "11:00", meta: { cpuPercent: 50 } }
]`
      }
    ],
    gotchas: [
      'sortBy is REQUIRED for locf and linear methods. Without it, MongoDB throws an error because it cannot determine document order.',
      'locf only carries FORWARD -- if the first document has a null value, it stays null because there is no previous value to carry.',
      'linear interpolation requires numeric values. Using it on strings, dates, or booleans throws an error.',
      'partitionBy and partitionByFields are mutually exclusive. Use partitionBy for expressions, partitionByFields for simple field names.',
      '$fill only fills null and missing values. It does NOT fill zero, empty strings, or empty arrays. Use $set with $cond to handle those.',
      'You can mix methods in the same $fill stage: some fields with value, others with locf, others with linear. Each field uses its own method independently.'
    ],
    challenges: [
      { prompt: 'After densifying order dates, use $fill to set missing orderCount to 0 and missing dailyTotal to 0.', hint: '$fill with sortBy: { _id: 1 }, output: { orderCount: { value: 0 }, dailyTotal: { value: 0 } }' },
      { prompt: 'Use LOCF to fill missing log levels by carrying forward the last known level, sorted by timestamp.', hint: '$fill: { sortBy: { timestamp: 1 }, output: { level: { method: "locf" } } }' },
      { prompt: 'Use linear interpolation to fill missing product ratings, partitioned by category and sorted by createdAt.', hint: 'partitionByFields: ["category"], sortBy: { createdAt: 1 }, output: { rating: { method: "linear" } }' },
      { prompt: 'Combine $densify and $fill: create an hourly log count timeline and fill missing hours with count: 0.', hint: '$group by hour, $densify with step: 1, unit: "hour", then $fill with value: 0' }
    ],
    starterCode: `// $fill: Populate null/missing values\n// After densify, fill gaps with defaults\ndb.orders.aggregate([\n  { $group: {\n    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },\n    total: { $sum: "$total" }\n  }},\n  { $densify: {\n    field: "_id",\n    range: { step: 1, unit: "day", bounds: "full" }\n  }},\n  { $fill: {\n    sortBy: { _id: 1 },\n    output: { total: { value: 0 } }\n  }}\n])`
  },

  'query-language.agg-advanced-stages.set-window-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$setWindowFields - Window Functions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$setWindowFields</code> (MongoDB 5.0+) brings SQL-style window functions to MongoDB. It lets you compute values across a "window" of documents -- running totals, moving averages, rankings, and lead/lag values -- without collapsing the documents like <code>$group</code> does.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Components</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>partitionBy</code> -- Divide documents into groups (like PARTITION BY in SQL)</li>
        <li><code>sortBy</code> -- Order documents within each partition</li>
        <li><code>output</code> -- Define window function calculations with optional window specification</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Window Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Ranking</strong>: <code>$rank</code>, <code>$denseRank</code>, <code>$documentNumber</code></li>
        <li><strong>Cumulative</strong>: <code>$sum</code>, <code>$avg</code>, <code>$min</code>, <code>$max</code> (with window)</li>
        <li><strong>Positional</strong>: <code>$first</code>, <code>$last</code>, <code>$shift</code> (lag/lead)</li>
        <li><strong>Statistical</strong>: <code>$expMovingAvg</code>, <code>$stdDevPop</code>, <code>$stdDevSamp</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Window Types</h3>
      <p class="text-sm text-ink-secondary mb-3"><strong>Documents window</strong>: <code>{ documents: [-2, 0] }</code> means "current row and 2 preceding." <strong>Range window</strong>: <code>{ range: [-10, 10] }</code> means "all docs within +/- 10 of current doc's sort key value." <code>"unbounded"</code> means from/to the edge of the partition.</p>
    `,
    syntax: `db.collection.aggregate([
  {
    $setWindowFields: {
      partitionBy: <expression>,       // optional
      sortBy: { <field>: 1|-1 },       // required for most operators
      output: {
        <newField>: {
          <windowOperator>: <expression>,
          window: {                    // optional window frame
            documents: [<lower>, <upper>],
            // OR
            range: [<lower>, <upper>],
            unit: "<dateUnit>"         // if range with dates
          }
        }
      }
    }
  }
])`,
    examples: [
      {
        title: 'Rank products by price within category',
        description: 'Window ranking without collapsing results',
        code: `db.products.aggregate([
  {
    $setWindowFields: {
      partitionBy: "$category",
      sortBy: { price: -1 },
      output: {
        priceRank: { $rank: {} },
        denseRank: { $denseRank: {} },
        rowNum: { $documentNumber: {} }
      }
    }
  },
  { $project: { name: 1, category: 1, price: 1, priceRank: 1, denseRank: 1 } }
])`,
        result: `[
  { name: "4K Monitor", category: "electronics", price: 599.99, priceRank: 1, denseRank: 1 },
  { name: "Laptop Stand", category: "electronics", price: 149.99, priceRank: 2, denseRank: 2 },
  { name: "USB Hub", category: "electronics", price: 24.99, priceRank: 3, denseRank: 3 },
  { name: "Desk Mat", category: "accessories", price: 39.99, priceRank: 1, denseRank: 1 },
  { name: "Cable Clips", category: "accessories", price: 9.99, priceRank: 2, denseRank: 2 }
]`
      },
      {
        title: 'Running total and moving average on orders',
        description: 'Cumulative sum and 3-day moving average',
        code: `db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $group: {
    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },
    dailyTotal: { $sum: "$total" }
  }},
  { $setWindowFields: {
    sortBy: { _id: 1 },
    output: {
      runningTotal: {
        $sum: "$dailyTotal",
        window: { documents: ["unbounded", "current"] }
      },
      movingAvg3Day: {
        $avg: "$dailyTotal",
        window: { documents: [-2, 0] }
      }
    }
  }}
])`,
        result: `[
  { _id: "2024-01-01", dailyTotal: 299.99, runningTotal: 299.99, movingAvg3Day: 299.99 },
  { _id: "2024-01-02", dailyTotal: 150.00, runningTotal: 449.99, movingAvg3Day: 224.99 },
  { _id: "2024-01-03", dailyTotal: 75.50,  runningTotal: 525.49, movingAvg3Day: 175.16 },
  { _id: "2024-01-04", dailyTotal: 420.00, runningTotal: 945.49, movingAvg3Day: 215.17 }
]`
      },
      {
        title: '$shift for lag/lead analysis',
        description: 'Compare each value to previous and next values',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },
    dailyTotal: { $sum: "$total" }
  }},
  { $setWindowFields: {
    sortBy: { _id: 1 },
    output: {
      previousDay: {
        $shift: { output: "$dailyTotal", by: -1, default: 0 }
      },
      nextDay: {
        $shift: { output: "$dailyTotal", by: 1, default: 0 }
      }
    }
  }},
  { $addFields: {
    dayOverDayChange: { $subtract: ["$dailyTotal", "$previousDay"] }
  }}
])`,
        result: `[
  { _id: "2024-01-01", dailyTotal: 299.99, previousDay: 0, nextDay: 150.00, dayOverDayChange: 299.99 },
  { _id: "2024-01-02", dailyTotal: 150.00, previousDay: 299.99, nextDay: 75.50, dayOverDayChange: -149.99 },
  { _id: "2024-01-03", dailyTotal: 75.50, previousDay: 150.00, nextDay: 420.00, dayOverDayChange: -74.50 }
]`
      },
      {
        title: 'Exponential moving average',
        description: 'Smoothed trend line for time series',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $dateTrunc: { date: "$createdAt", unit: "day" } },
    dailyTotal: { $sum: "$total" }
  }},
  { $setWindowFields: {
    sortBy: { _id: 1 },
    output: {
      ema: {
        $expMovingAvg: { input: "$dailyTotal", N: 5 }
      }
    }
  }}
])`,
        result: `[
  { _id: "2024-01-01", dailyTotal: 299.99, ema: 299.99 },
  { _id: "2024-01-02", dailyTotal: 150.00, ema: 249.99 },
  { _id: "2024-01-03", dailyTotal: 75.50,  ema: 191.41 },
  { _id: "2024-01-04", dailyTotal: 420.00, ema: 267.61 }
]`
      }
    ],
    gotchas: [
      '$rank vs $denseRank: $rank creates gaps (1,1,3 for ties), $denseRank does not (1,1,2). $documentNumber always gives unique sequential numbers.',
      'Window specification { documents: [-2, 0] } means 2 PRECEDING and CURRENT. Positive values mean FOLLOWING. "unbounded" means edge of partition.',
      '$shift by: -1 is LAG (previous), by: 1 is LEAD (next). The "default" parameter prevents null for edge rows.',
      '$expMovingAvg takes either N (number of historical values) or alpha (smoothing factor 0-1). Not both.',
      'Without a window specification, most operators use the ENTIRE partition as the window. A $sum without a window gives the same value for every row in the partition.',
      'sortBy is required for $rank, $denseRank, $shift, $expMovingAvg, and any operator with a documents/range window. Only $sum/$avg/$count over the entire partition can skip sortBy.'
    ],
    challenges: [
      { prompt: 'Rank all products by price (most expensive = rank 1) within their category. Include both $rank and $denseRank.', hint: 'partitionBy: "$category", sortBy: { price: -1 }, output with $rank and $denseRank' },
      { prompt: 'Compute a running total of order amounts sorted by date, and a 7-day moving average.', hint: 'runningTotal: $sum with window: { documents: ["unbounded", "current"] }, movingAvg: $avg with window: { documents: [-6, 0] }' },
      { prompt: 'Use $shift to add a "previousOrderTotal" field showing the prior order total for each user, sorted by createdAt.', hint: 'partitionBy: "$userId", sortBy: { createdAt: 1 }, $shift: { output: "$total", by: -1, default: null }' },
      { prompt: 'Compute the exponential moving average (N=3) of daily log counts, partitioned by service.', hint: 'partitionBy: "$service", sortBy: { timestamp: 1 }, $expMovingAvg: { input: "$count", N: 3 }' }
    ],
    starterCode: `// $setWindowFields: Window functions\n// Rank products by price within category\ndb.products.aggregate([\n  {\n    $setWindowFields: {\n      partitionBy: "$category",\n      sortBy: { price: -1 },\n      output: {\n        priceRank: { $rank: {} },\n        categoryAvgPrice: {\n          $avg: "$price",\n          window: { documents: ["unbounded", "unbounded"] }\n        }\n      }\n    }\n  },\n  { $project: { name: 1, category: 1, price: 1, priceRank: 1, categoryAvgPrice: 1 } }\n])`
  },


  // ============================================================
  // MODULE: AGG-ARITHMETIC
  // ============================================================

  'query-language.agg-arithmetic.add-subtract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$add / $subtract - Arithmetic and Date Math</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$add</code> and <code>$subtract</code> perform addition and subtraction on numbers -- but they have a powerful dual purpose: they also work with <strong>dates</strong>. Adding a number to a date adds milliseconds. Subtracting two dates returns the difference in milliseconds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$add Behavior</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Accepts an array of two or more expressions: <code>{ $add: [expr1, expr2, expr3] }</code></li>
        <li>All numbers: returns the sum</li>
        <li>One date + numbers: adds the numbers as milliseconds to the date</li>
        <li>If any argument is null: returns null</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$subtract Behavior</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Accepts exactly two arguments: <code>{ $subtract: [expr1, expr2] }</code></li>
        <li>Two numbers: returns the difference</li>
        <li>Date - number: subtracts milliseconds from the date, returns a date</li>
        <li>Date - date: returns the difference in milliseconds (a number)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Millisecond Constants</h3>
      <p class="text-sm text-ink-secondary">Useful for date math: 1 second = 1000, 1 minute = 60000, 1 hour = 3600000, 1 day = 86400000, 1 week = 604800000.</p>
    `,
    syntax: `// $add: sum numbers or add millis to date
{ $add: [ <expression1>, <expression2>, ... ] }

// $subtract: difference of numbers or dates
{ $subtract: [ <expression1>, <expression2> ] }`,
    examples: [
      {
        title: 'Add computed fields to products',
        description: 'Calculate total value (price * stock) and price with tax',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    price: 1,
    priceWithTax: { $add: ["$price", { $multiply: ["$price", 0.08] }] },
    totalValue: { $multiply: ["$price", "$stock"] }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, priceWithTax: 32.39, totalValue: 1499.50 },
  { name: "Keyboard", price: 59.99, priceWithTax: 64.79, totalValue: 2999.50 }
]`
      },
      {
        title: 'Date arithmetic: add 30 days to order date',
        description: 'Calculate estimated delivery date',
        code: `db.orders.aggregate([
  { $project: {
    _id: 1,
    createdAt: 1,
    estimatedDelivery: {
      $add: ["$createdAt", 30 * 24 * 60 * 60 * 1000]  // 30 days in ms
    }
  }}
])`,
        result: `[
  { _id: "ord001",
    createdAt: ISODate("2024-01-15"),
    estimatedDelivery: ISODate("2024-02-14") },
  { _id: "ord002",
    createdAt: ISODate("2024-02-01"),
    estimatedDelivery: ISODate("2024-03-02") }
]`
      },
      {
        title: 'Subtract dates to find shipping duration',
        description: 'Calculate days between order creation and shipping',
        code: `db.orders.aggregate([
  { $match: { shippedAt: { $exists: true } } },
  { $project: {
    _id: 1,
    status: 1,
    shippingDurationMs: { $subtract: ["$shippedAt", "$createdAt"] },
    shippingDays: {
      $divide: [
        { $subtract: ["$shippedAt", "$createdAt"] },
        86400000  // ms per day
      ]
    }
  }}
])`,
        result: `[
  { _id: "ord001", status: "delivered",
    shippingDurationMs: 259200000, shippingDays: 3 },
  { _id: "ord002", status: "shipped",
    shippingDurationMs: 172800000, shippingDays: 2 }
]`
      }
    ],
    gotchas: [
      'If ANY argument to $add is null, the entire result is null. Use $ifNull to provide defaults: { $add: [{ $ifNull: ["$price", 0] }, "$tax"] }.',
      '$add with dates: you can only have ONE date argument. Two dates in $add is an error. Use $subtract for date difference.',
      '$subtract with dates: Date - Date = milliseconds (number). Date - Number = date. Number - Date is an error.',
      '$add accepts multiple arguments (more than 2), but $subtract always takes exactly 2. { $subtract: [a, b, c] } is an error.',
      'Date arithmetic uses milliseconds, not days or hours. Forgetting to convert (e.g., adding 30 instead of 30*86400000) adds 30 milliseconds, not 30 days.',
      'Integer overflow: adding two very large Int64 values can overflow. MongoDB does not throw an error; the result wraps around silently.'
    ],
    challenges: [
      { prompt: 'Calculate the age of each order in days (difference between now and createdAt, converted from ms to days).', hint: '$divide: [{ $subtract: [new Date(), "$createdAt"] }, 86400000]' },
      { prompt: 'Add a "priceWithShipping" field that adds a flat $5.99 shipping fee to each product price. Handle null prices safely.', hint: '{ $add: [{ $ifNull: ["$price", 0] }, 5.99] }' },
      { prompt: 'For orders with shippedAt, compute shipping duration in hours. For orders without shippedAt, show null.', hint: '$cond to check if shippedAt exists, then $divide of $subtract by 3600000' },
      { prompt: 'Add a field showing each user joinedAt date plus 365 days (their "anniversary" date).', hint: '{ $add: ["$joinedAt", 365 * 24 * 60 * 60 * 1000] }' }
    ],
    starterCode: `// $add and $subtract: Number and date math\ndb.orders.aggregate([\n  { $match: { shippedAt: { $exists: true } } },\n  { $project: {\n    total: 1,\n    createdAt: 1,\n    shippedAt: 1,\n    shippingDays: {\n      $divide: [\n        { $subtract: ["$shippedAt", "$createdAt"] },\n        86400000\n      ]\n    }\n  }}\n])`
  },

  'query-language.agg-arithmetic.multiply-divide': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$multiply / $divide - Products and Quotients</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$multiply</code> multiplies numbers together and <code>$divide</code> divides one number by another. These are workhorses for financial calculations, unit conversions, percentage computations, and data normalization in aggregation pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$multiply</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Accepts an array of two or more expressions: <code>{ $multiply: [a, b, c] }</code></li>
        <li>All arguments must resolve to numbers</li>
        <li>If any argument is null, returns null</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$divide</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Accepts exactly two arguments: <code>{ $divide: [dividend, divisor] }</code></li>
        <li>Division by zero throws an error -- <strong>always guard with $cond</strong></li>
        <li>Integer / Integer returns a double (not integer division)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Type Coercion</h3>
      <p class="text-sm text-ink-secondary">MongoDB automatically coerces between numeric types. Multiplying Int32 by Double yields Double. Int32 by Int64 yields Int64. Be aware of this when downstream stages expect specific types.</p>
    `,
    syntax: `// $multiply: product of expressions
{ $multiply: [ <expression1>, <expression2>, ... ] }

// $divide: quotient
{ $divide: [ <dividend>, <divisor> ] }`,
    examples: [
      {
        title: 'Calculate order line item subtotals',
        description: 'Multiply quantity by price for each item',
        code: `db.orders.aggregate([
  { $unwind: "$items" },
  { $project: {
    itemName: "$items.name",
    qty: "$items.qty",
    unitPrice: "$items.price",
    subtotal: { $multiply: ["$items.qty", "$items.price"] }
  }}
])`,
        result: `[
  { itemName: "Wireless Mouse", qty: 2, unitPrice: 29.99, subtotal: 59.98 },
  { itemName: "Keyboard", qty: 1, unitPrice: 59.99, subtotal: 59.99 },
  { itemName: "Monitor", qty: 1, unitPrice: 299.99, subtotal: 299.99 }
]`
      },
      {
        title: 'Safe division with zero guard',
        description: 'Calculate average item price per order, handling empty orders',
        code: `db.orders.aggregate([
  { $project: {
    total: 1,
    itemCount: { $size: "$items" },
    avgItemPrice: {
      $cond: {
        if: { $gt: [{ $size: "$items" }, 0] },
        then: { $divide: ["$total", { $size: "$items" }] },
        else: 0
      }
    }
  }}
])`,
        result: `[
  { _id: "ord001", total: 179.98, itemCount: 3, avgItemPrice: 59.99 },
  { _id: "ord002", total: 299.99, itemCount: 1, avgItemPrice: 299.99 },
  { _id: "ord003", total: 0, itemCount: 0, avgItemPrice: 0 }
]`
      },
      {
        title: 'Percentage and discount calculations',
        description: 'Apply discount and calculate tax percentage',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    originalPrice: "$price",
    discountedPrice: {
      $multiply: ["$price", 0.85]  // 15% off
    },
    taxAmount: {
      $multiply: ["$price", 0.08]  // 8% tax
    },
    finalPrice: {
      $multiply: ["$price", 0.85, 1.08]  // discount then tax
    }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", originalPrice: 29.99,
    discountedPrice: 25.49, taxAmount: 2.40, finalPrice: 27.53 },
  { name: "Keyboard", originalPrice: 59.99,
    discountedPrice: 50.99, taxAmount: 4.80, finalPrice: 55.07 }
]`
      }
    ],
    gotchas: [
      '$divide by zero throws an error, not Infinity or NaN. ALWAYS wrap in $cond: { if: { $ne: ["$divisor", 0] }, then: { $divide: ... }, else: 0 }.',
      '$multiply with null returns null. If any field might be null, use $ifNull: { $multiply: [{ $ifNull: ["$qty", 0] }, "$price"] }.',
      'Integer division does NOT truncate. 7 / 2 = 3.5 (Double), not 3. Use $trunc or $floor if you need integer results.',
      '$multiply accepts multiple arguments (more than 2). { $multiply: [a, b, c, d] } is valid and more readable than nested calls.',
      'Floating point precision: $multiply: [0.1, 0.2] may not equal exactly 0.02. Use Decimal128 for financial calculations requiring exact precision.',
      'Type promotion: Int32 * Double = Double. Int32 * Int64 = Int64. Be aware of this if downstream operations expect specific types.'
    ],
    challenges: [
      { prompt: 'Calculate the total inventory value for each product (price * stock) and sort by value descending.', hint: '{ $multiply: ["$price", "$stock"] } then $sort: { inventoryValue: -1 }' },
      { prompt: 'For each order, compute the average price per item (total / number of items), safely handling orders with no items.', hint: 'Use $cond to check { $gt: [{ $size: "$items" }, 0] } before dividing' },
      { prompt: 'Apply a tiered discount: 10% off for products under $50, 20% off for products $50+. Show original and final price.', hint: '$cond to pick 0.9 or 0.8 multiplier based on $lt/$gte on price' },
      { prompt: 'Calculate what percentage each order is of the maximum order total across all orders (requires two stages).', hint: 'First $group to find $max total, then $lookup or $setWindowFields to compare each order' }
    ],
    starterCode: `// $multiply and $divide\ndb.products.aggregate([\n  { $project: {\n    name: 1,\n    price: 1,\n    stock: 1,\n    inventoryValue: { $multiply: ["$price", "$stock"] },\n    priceWithTax: {\n      $multiply: ["$price", 1.08]\n    }\n  }},\n  { $sort: { inventoryValue: -1 } }\n])`
  },

  'query-language.agg-arithmetic.mod-expr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mod in Aggregation - Modulo Operator</h2>
      <p class="text-sm text-ink-secondary mb-4">The <code>$mod</code> aggregation expression returns the remainder of dividing the first number by the second. It is the aggregation pipeline equivalent of the <code>%</code> operator in most programming languages. Do not confuse it with the query operator <code>$mod</code> used in <code>find()</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax and Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ $mod: [ dividend, divisor ] }</code> returns the remainder. The sign of the result follows the <strong>dividend</strong> (the first argument), matching C/Java behavior.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sign Rules</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$mod: [17, 5]</code> = 2 (positive dividend, positive result)</li>
        <li><code>$mod: [-17, 5]</code> = -2 (negative dividend, negative result)</li>
        <li><code>$mod: [17, -5]</code> = 2 (positive dividend, positive result)</li>
        <li><code>$mod: [-17, -5]</code> = -2 (negative dividend, negative result)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Even/odd checks, cyclic grouping (e.g., assign to N queues), extracting time components, batch numbering, and detecting divisibility.</p>
    `,
    syntax: `// Aggregation expression $mod
{ $mod: [ <dividend>, <divisor> ] }

// Note: This is DIFFERENT from query $mod:
// Query: db.col.find({ field: { $mod: [divisor, remainder] } })
// Agg:   { $mod: [ "$field", divisor ] }`,
    examples: [
      {
        title: 'Even/odd user age classification',
        description: 'Use $mod to check if age is even or odd',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    age: 1,
    ageType: {
      $cond: {
        if: { $eq: [{ $mod: ["$age", 2] }, 0] },
        then: "even",
        else: "odd"
      }
    }
  }}
])`,
        result: `[
  { name: "Alice Chen", age: 28, ageType: "even" },
  { name: "Bob Smith", age: 31, ageType: "odd" },
  { name: "Charlie Davis", age: 45, ageType: "odd" }
]`
      },
      {
        title: 'Assign orders to processing queues',
        description: 'Distribute orders across 3 queues using modulo',
        code: `db.orders.aggregate([
  { $addFields: {
    // Use a hash of _id to distribute evenly
    queueNumber: {
      $mod: [{ $toInt: { $substr: [{ $toString: "$_id" }, 20, 4] } }, 3]
    }
  }},
  { $group: {
    _id: "$queueNumber",
    orders: { $push: "$_id" },
    count: { $sum: 1 }
  }}
])`,
        result: `[
  { _id: 0, orders: ["ord001", "ord004", "ord007"], count: 3 },
  { _id: 1, orders: ["ord002", "ord005", "ord008"], count: 3 },
  { _id: 2, orders: ["ord003", "ord006", "ord009"], count: 3 }
]`
      },
      {
        title: 'Extract hour-of-day grouping with $mod',
        description: 'Group logs into 6-hour blocks',
        code: `db.logs.aggregate([
  { $addFields: {
    hourBlock: {
      $subtract: [
        { $hour: "$timestamp" },
        { $mod: [{ $hour: "$timestamp" }, 6] }
      ]
    }
  }},
  { $group: {
    _id: "$hourBlock",
    logCount: { $sum: 1 }
  }},
  { $sort: { _id: 1 } }
])`,
        result: `[
  { _id: 0, logCount: 145 },   // 00:00 - 05:59
  { _id: 6, logCount: 234 },   // 06:00 - 11:59
  { _id: 12, logCount: 567 },  // 12:00 - 17:59
  { _id: 18, logCount: 389 }   // 18:00 - 23:59
]`
      }
    ],
    gotchas: [
      'Aggregation $mod takes [dividend, divisor]. Query $mod takes [divisor, remainder]. The argument ORDER is different -- do not mix them up.',
      'The sign of the result follows the DIVIDEND (first argument), not the divisor. $mod: [-7, 3] = -1, not 2.',
      '$mod by zero throws an error, just like $divide by zero. Always guard: { $cond: { if: { $ne: [divisor, 0] }, then: { $mod: [...] }, else: null } }.',
      'Floating-point $mod works but can have precision issues. $mod: [10.5, 3.2] may not equal exactly 0.9 due to IEEE 754 representation.',
      'null input returns null. If either argument is null, the result is null. Use $ifNull to guard.',
      '$mod is not available in the query language for $expr until MongoDB 5.0. In earlier versions, use $subtract with $multiply and $floor to simulate it.'
    ],
    challenges: [
      { prompt: 'Find all users with an even loginCount using $mod in a $match with $expr.', hint: '$match: { $expr: { $eq: [{ $mod: ["$loginCount", 2] }, 0] } }' },
      { prompt: 'Distribute products into 4 buckets using $mod on a numeric hash of the product name, then count each bucket.', hint: '$addFields with $mod, then $group by the bucket number' },
      { prompt: 'Group orders by day-of-week (0=Sun to 6=Sat) using $dayOfWeek and show the order count for each day.', hint: '$group: { _id: { $dayOfWeek: "$createdAt" }, count: { $sum: 1 } }' }
    ],
    starterCode: `// $mod: Modulo in aggregation\ndb.users.aggregate([\n  { $project: {\n    name: 1,\n    age: 1,\n    isEvenAge: { $eq: [{ $mod: ["$age", 2] }, 0] }\n  }}\n])`
  },

  'query-language.agg-arithmetic.rounding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Rounding Functions: $abs, $ceil, $floor, $round, $trunc</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides a full suite of rounding and absolute value functions for the aggregation pipeline. These are essential for financial calculations, display formatting, and data normalization.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Functions</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><code>$abs</code> -- Absolute value. <code>$abs: -5</code> returns 5.</li>
        <li><code>$ceil</code> -- Rounds UP to the nearest integer. <code>$ceil: 4.1</code> returns 5.</li>
        <li><code>$floor</code> -- Rounds DOWN to the nearest integer. <code>$floor: 4.9</code> returns 4.</li>
        <li><code>$round</code> -- Rounds to specified decimal places. <code>$round: [4.567, 2]</code> returns 4.57. Uses "round half to even" (banker's rounding).</li>
        <li><code>$trunc</code> -- Truncates toward zero. <code>$trunc: [4.567, 2]</code> returns 4.56. No rounding, just chops digits.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$round Place Value</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$round</code> and <code>$trunc</code> accept an optional second argument for decimal places. Positive = digits right of decimal. Zero = integer. <strong>Negative</strong> = digits left of decimal: <code>$round: [1234, -2]</code> returns 1200.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Null Handling</h3>
      <p class="text-sm text-ink-secondary">All rounding functions return <strong>null</strong> for null input. They do not throw errors.</p>
    `,
    syntax: `{ $abs: <expression> }
{ $ceil: <expression> }
{ $floor: <expression> }
{ $round: [ <expression>, <place> ] }   // place is optional, default 0
{ $trunc: [ <expression>, <place> ] }   // place is optional, default 0`,
    examples: [
      {
        title: 'Format product prices for display',
        description: 'Round, ceiling, and floor on computed prices',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    rawPrice: { $multiply: ["$price", 1.08] },  // with tax
    rounded: { $round: [{ $multiply: ["$price", 1.08] }, 2] },
    ceiling: { $ceil: { $multiply: ["$price", 1.08] } },
    floored: { $floor: { $multiply: ["$price", 1.08] } },
    truncated: { $trunc: [{ $multiply: ["$price", 1.08] }, 2] }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", rawPrice: 32.3892,
    rounded: 32.39, ceiling: 33, floored: 32, truncated: 32.38 },
  { name: "Keyboard", rawPrice: 64.7892,
    rounded: 64.79, ceiling: 65, floored: 64, truncated: 64.78 }
]`
      },
      {
        title: 'Negative place value rounding',
        description: 'Round to nearest hundred or thousand',
        code: `db.orders.aggregate([
  { $project: {
    total: 1,
    roundedTo10: { $round: ["$total", -1] },
    roundedTo100: { $round: ["$total", -2] }
  }}
])`,
        result: `[
  { total: 1234.56, roundedTo10: 1230, roundedTo100: 1200 },
  { total: 5678.90, roundedTo10: 5680, roundedTo100: 5700 },
  { total: 149.99, roundedTo10: 150, roundedTo100: 100 }
]`
      },
      {
        title: 'Absolute value for difference calculations',
        description: 'Find absolute deviation from average price',
        code: `db.products.aggregate([
  { $group: { _id: null, avgPrice: { $avg: "$price" } } },
  { $lookup: { from: "products", pipeline: [], as: "products" } },
  { $unwind: "$products" },
  { $project: {
    name: "$products.name",
    price: "$products.price",
    deviation: {
      $abs: { $subtract: ["$products.price", "$avgPrice"] }
    },
    deviationRounded: {
      $round: [
        { $abs: { $subtract: ["$products.price", "$avgPrice"] } },
        2
      ]
    }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, deviation: 160.01, deviationRounded: 160.01 },
  { name: "4K Monitor", price: 599.99, deviation: 410.01, deviationRounded: 410.01 }
]`
      }
    ],
    gotchas: [
      '$round uses "round half to even" (banker\'s rounding). $round: [2.5, 0] = 2, $round: [3.5, 0] = 4. This minimizes cumulative rounding bias.',
      '$trunc truncates TOWARD ZERO, not toward negative infinity. $trunc: -4.7 = -4, not -5. $floor: -4.7 = -5. Big difference for negatives.',
      'All five functions return null for null input, not 0 or an error. Use $ifNull if you need a default.',
      'Negative place values in $round/$trunc round to the LEFT of the decimal. -1 = tens, -2 = hundreds, -3 = thousands.',
      '$ceil and $floor do not accept a place argument. They always round to the nearest integer. For rounding to 2 decimal places, use $round.',
      '$round with no second argument defaults to 0 (rounds to integer). This catches people who expect it to default to 2 decimal places.'
    ],
    challenges: [
      { prompt: 'Round all product prices to the nearest dollar (0 decimal places) and the nearest dime (1 decimal place).', hint: '$round: ["$price", 0] and $round: ["$price", 1]' },
      { prompt: 'Calculate the absolute difference between each order total and the average order total, rounded to 2 decimal places.', hint: 'Use $setWindowFields or two stages to get average, then $abs of $subtract, then $round' },
      { prompt: 'Create a "pricing tier" by flooring product prices to the nearest $50 (hint: divide, floor, multiply).', hint: '{ $multiply: [{ $floor: { $divide: ["$price", 50] } }, 50] }' },
      { prompt: 'Show the difference between $trunc and $round for all product prices at 1 decimal place.', hint: 'Project both $trunc: ["$price", 1] and $round: ["$price", 1] side by side' }
    ],
    starterCode: `// Rounding functions\ndb.products.aggregate([\n  { $project: {\n    name: 1,\n    price: 1,\n    rounded: { $round: ["$price", 0] },\n    ceiling: { $ceil: "$price" },\n    floored: { $floor: "$price" },\n    truncated: { $trunc: ["$price", 1] },\n    absolute: { $abs: { $subtract: ["$price", 100] } }\n  }}\n])`
  },

  'query-language.agg-arithmetic.math-functions': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Math Functions: $pow, $sqrt, $exp, $ln, $log, $log10</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB includes advanced mathematical functions for analytics, scientific computing, and statistical operations within the aggregation pipeline. These eliminate the need to export data for mathematical processing.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Power and Root</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$pow: [base, exponent]</code> -- Raises base to the power of exponent. <code>$pow: [2, 10]</code> = 1024.</li>
        <li><code>$sqrt: &lt;expression&gt;</code> -- Square root. <code>$sqrt: 144</code> = 12. Negative input throws an error.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Exponential and Logarithmic</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$exp: &lt;expression&gt;</code> -- Euler's number (e) raised to the power. <code>$exp: 1</code> = 2.718...</li>
        <li><code>$ln: &lt;expression&gt;</code> -- Natural logarithm (base e). <code>$ln: 2.718</code> ≈ 1.</li>
        <li><code>$log: [number, base]</code> -- Logarithm with specified base. <code>$log: [100, 10]</code> = 2.</li>
        <li><code>$log10: &lt;expression&gt;</code> -- Base-10 logarithm. Shorthand for <code>$log: [x, 10]</code>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Popularity scoring (logarithmic scaling), distance calculations (Euclidean), compound interest, standard deviation, decay functions, and scientific data analysis.</p>
    `,
    syntax: `{ $pow: [ <base>, <exponent> ] }
{ $sqrt: <expression> }
{ $exp: <expression> }         // e^x
{ $ln: <expression> }          // log base e
{ $log: [ <number>, <base> ] }
{ $log10: <expression> }       // log base 10`,
    examples: [
      {
        title: 'Logarithmic popularity score',
        description: 'Scale review counts logarithmically for fairer ranking',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    reviews: 1,
    rating: 1,
    // Wilson score approximation: rating weighted by log of reviews
    popularityScore: {
      $round: [
        { $multiply: [
          "$rating",
          { $add: [1, { $ln: { $add: ["$reviews", 1] } }] }
        ]},
        2
      ]
    }
  }},
  { $sort: { popularityScore: -1 } }
])`,
        result: `[
  { name: "Wireless Mouse", reviews: 1250, rating: 4.7, popularityScore: 38.18 },
  { name: "Keyboard", reviews: 890, rating: 4.9, popularityScore: 38.18 },
  { name: "USB Hub", reviews: 45, rating: 4.3, popularityScore: 20.70 }
]`
      },
      {
        title: 'Euclidean distance calculation',
        description: 'Compute distance between two score vectors',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    scores: 1,
    distanceFromPerfect: {
      $sqrt: {
        $reduce: {
          input: "$scores",
          initialValue: 0,
          in: { $add: [
            "$$value",
            { $pow: [{ $subtract: [100, "$$this"] }, 2] }
          ]}
        }
      }
    }
  }},
  { $sort: { distanceFromPerfect: 1 } }
])`,
        result: `[
  { name: "Alice Chen", scores: [95, 98, 92], distanceFromPerfect: 9.11 },
  { name: "Bob Smith", scores: [88, 92, 76], distanceFromPerfect: 28.64 },
  { name: "Charlie Davis", scores: [72, 65, 81], distanceFromPerfect: 51.23 }
]`
      },
      {
        title: 'Compound growth and order-of-magnitude analysis',
        description: 'Calculate compound growth and classify by magnitude',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    price: 1,
    // Price after 5% annual increase compounded 3 years
    futurePrice: {
      $round: [
        { $multiply: ["$price", { $pow: [1.05, 3] }] },
        2
      ]
    },
    // Order of magnitude (power of 10)
    magnitude: { $floor: { $log10: "$price" } }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", price: 29.99, futurePrice: 34.72, magnitude: 1 },
  { name: "4K Monitor", price: 599.99, futurePrice: 694.69, magnitude: 2 },
  { name: "Cable Clips", price: 4.99, futurePrice: 5.78, magnitude: 0 }
]`
      }
    ],
    gotchas: [
      '$sqrt of a negative number throws an error, not NaN. Guard with $cond: { if: { $gte: ["$val", 0] }, then: { $sqrt: "$val" }, else: null }.',
      '$ln and $log of zero or negative numbers throw errors. Always validate inputs. $ln: 0 is undefined (negative infinity).',
      '$pow: [0, 0] returns 1 (mathematical convention). $pow: [0, -1] throws a division-by-zero error.',
      'All math functions return null for null input. They do not throw errors for null -- only for mathematically invalid inputs (negative sqrt, log of zero).',
      '$exp of a large number can overflow to Infinity. $exp: 1000 exceeds the Double range. Consider checking bounds first.',
      '$log10 is just shorthand for $log: [x, 10] but is more readable and very slightly faster. Use it when you specifically need base-10.'
    ],
    challenges: [
      { prompt: 'Create a logarithmic rating score that combines product rating and review count: rating * ln(reviews + 1). Sort by this score.', hint: '$multiply: ["$rating", { $ln: { $add: ["$reviews", 1] } }]' },
      { prompt: 'Calculate the Euclidean distance of each user\'s scores from [100, 100, 100] using $pow, $subtract, $add, and $sqrt.', hint: '$sqrt of sum of $pow: [{ $subtract: [100, score] }, 2] for each score' },
      { prompt: 'Classify products into price tiers based on order of magnitude using $log10: tier 0 ($1-$9), tier 1 ($10-$99), tier 2 ($100-$999).', hint: '{ $floor: { $log10: "$price" } }' },
      { prompt: 'Project the price of each product after 5 years of 3% annual compound growth using $pow.', hint: '{ $multiply: ["$price", { $pow: [1.03, 5] }] }' }
    ],
    starterCode: `// Math functions: $pow, $sqrt, $ln, $log, $log10, $exp\ndb.products.aggregate([\n  { $project: {\n    name: 1,\n    price: 1,\n    reviews: 1,\n    logScore: {\n      $round: [\n        { $multiply: ["$rating", { $ln: { $add: ["$reviews", 1] } }] },\n        2\n      ]\n    },\n    priceMagnitude: { $floor: { $log10: "$price" } }\n  }},\n  { $sort: { logScore: -1 } }\n])`
  },


  // ============================================================
  // MODULE: AGG-STRING
  // ============================================================

  'query-language.agg-string.concat-substr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$concat / $substr / $substrBytes / $substrCP</h2>
      <p class="text-sm text-ink-secondary mb-4">String concatenation and substring extraction are fundamental operations for building computed string fields. MongoDB provides <code>$concat</code> for joining strings and multiple substring operators to handle both byte-level and code-point-level extraction.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$concat</h3>
      <p class="text-sm text-ink-secondary mb-3">Concatenates any number of strings. If any argument resolves to null, the entire result is null.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Substring Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><code>$substr</code> -- <strong>Deprecated</strong>. Alias for $substrBytes. Avoid in new code.</li>
        <li><code>$substrBytes</code> -- Extract substring by byte index and byte count. Fast but can split multi-byte UTF-8 characters (producing invalid UTF-8).</li>
        <li><code>$substrCP</code> -- Extract substring by code point index and code point count. Safe for multi-byte characters (CJK, emoji, accented letters).</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Byte vs Code Point</h3>
      <p class="text-sm text-ink-secondary">ASCII characters are 1 byte each. But many characters are multi-byte in UTF-8: accented letters (2 bytes), CJK characters (3 bytes), emoji (4 bytes). <code>$substrBytes</code> counts bytes; <code>$substrCP</code> counts characters. For pure ASCII data, they behave identically.</p>
    `,
    syntax: `// Concatenate strings
{ $concat: [ <string1>, <string2>, ... ] }

// Substring by byte position (deprecated alias)
{ $substr: [ <string>, <start>, <length> ] }

// Substring by byte position
{ $substrBytes: [ <string>, <byteIndex>, <byteCount> ] }

// Substring by code point position (UTF-8 safe)
{ $substrCP: [ <string>, <cpIndex>, <cpCount> ] }`,
    examples: [
      {
        title: 'Build display names and email addresses',
        description: 'Concatenate fields into formatted strings',
        code: `db.users.aggregate([
  { $project: {
    displayName: {
      $concat: ["$name", " (", "$role", ")"]
    },
    nameInitial: {
      $substrCP: ["$name", 0, 1]
    },
    emailDomain: {
      $substrCP: [
        "$email",
        { $add: [{ $indexOfCP: ["$email", "@"] }, 1] },
        { $subtract: [
          { $strLenCP: "$email" },
          { $add: [{ $indexOfCP: ["$email", "@"] }, 1] }
        ]}
      ]
    }
  }}
])`,
        result: `[
  { displayName: "Alice Chen (admin)", nameInitial: "A", emailDomain: "example.com" },
  { displayName: "Bob Smith (user)", nameInitial: "B", emailDomain: "test.org" }
]`
      },
      {
        title: 'Format order summary strings',
        description: 'Build human-readable order descriptions',
        code: `db.orders.aggregate([
  { $project: {
    summary: {
      $concat: [
        "Order #", { $toString: "$_id" },
        " - $", { $toString: "$total" },
        " (", "$status", ")",
        " - ", { $toString: { $size: "$items" } }, " items"
      ]
    }
  }}
])`,
        result: `[
  { summary: "Order #ord001 - $179.98 (delivered) - 3 items" },
  { summary: "Order #ord002 - $299.99 (shipped) - 1 items" },
  { summary: "Order #ord003 - $29.99 (cancelled) - 1 items" }
]`
      },
      {
        title: '$substrBytes vs $substrCP with multi-byte characters',
        description: 'Demonstrate the difference with UTF-8 strings',
        code: `// If a product name contains multi-byte chars:
// name: "Cafe\\u0301" (Cafe with combining accent, or CJK chars)
db.products.aggregate([
  { $project: {
    name: 1,
    // Safe: counts characters
    firstThreeChars: { $substrCP: ["$name", 0, 3] },
    // Risky: counts bytes (may split multi-byte char)
    firstThreeBytes: { $substrBytes: ["$name", 0, 3] },
    nameLength: { $strLenCP: "$name" },
    byteLength: { $strLenBytes: "$name" }
  }}
])`,
        result: `// For "Wireless Mouse" (ASCII only):
{ name: "Wireless Mouse",
  firstThreeChars: "Wir", firstThreeBytes: "Wir",
  nameLength: 14, byteLength: 14 }

// For multi-byte text, bytes != characters:
// $substrBytes may produce invalid UTF-8 if it splits a character`
      }
    ],
    gotchas: [
      '$concat returns null if ANY argument is null. Use $ifNull: { $concat: [{ $ifNull: ["$firstName", ""] }, " ", { $ifNull: ["$lastName", ""] }] }.',
      '$substr is DEPRECATED. It is an alias for $substrBytes and can corrupt multi-byte UTF-8 strings. Use $substrCP for safety.',
      '$substrBytes with a start index or length that lands in the middle of a multi-byte character produces an error (not invalid data).',
      'Index is 0-based for all substring operators. The first character/byte is at index 0.',
      '$concat only works with strings. Numbers, dates, and booleans must be converted first with $toString: { $concat: ["Count: ", { $toString: "$count" }] }.',
      'For $substrCP, if start + length exceeds the string length, it returns characters up to the end without error. But a start past the end returns an empty string.'
    ],
    challenges: [
      { prompt: 'Build a "userLabel" field that combines name and city: "Alice Chen - San Francisco". Handle users with no address.', hint: '$concat: ["$name", " - ", { $ifNull: ["$address.city", "Unknown"] }]' },
      { prompt: 'Extract the first name from the "name" field (everything before the first space) using $substrCP and $indexOfCP.', hint: '{ $substrCP: ["$name", 0, { $indexOfCP: ["$name", " "] }] }' },
      { prompt: 'Create a product SKU from the first 3 characters of category + first 3 of name, all uppercase.', hint: '$toUpper of $concat of two $substrCP calls' },
      { prompt: 'Extract the domain from each user email using $substrCP, $indexOfCP, and $strLenCP.', hint: 'Start at $indexOfCP of "@" + 1, length = $strLenCP - startIndex' }
    ],
    starterCode: `// $concat and $substrCP: String building\ndb.users.aggregate([\n  { $project: {\n    displayName: {\n      $concat: ["$name", " (", "$role", ")"]\n    },\n    initials: {\n      $concat: [\n        { $substrCP: ["$name", 0, 1] },\n        { $substrCP: [\n          "$name",\n          { $add: [{ $indexOfCP: ["$name", " "] }, 1] },\n          1\n        ]}\n      ]\n    }\n  }}\n])`
  },

  'query-language.agg-string.case-trim': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$toLower / $toUpper / $trim / $ltrim / $rtrim</h2>
      <p class="text-sm text-ink-secondary mb-4">Case conversion and whitespace trimming are essential for data normalization, search preparation, and display formatting. MongoDB provides operators for both case transformation and configurable trimming.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Case Conversion</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$toLower</code> -- Converts string to lowercase. "HELLO" becomes "hello".</li>
        <li><code>$toUpper</code> -- Converts string to uppercase. "hello" becomes "HELLO".</li>
      </ul>
      <p class="text-sm text-ink-secondary mb-3"><strong>Important</strong>: Case conversion is <strong>locale-unaware</strong>. It uses simple Unicode case mapping, which does not handle locale-specific rules (e.g., Turkish dotless-i, German eszett). For most English text and common Unicode, it works fine.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Trimming</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$trim</code> -- Trims from both ends</li>
        <li><code>$ltrim</code> -- Trims from the left (start) only</li>
        <li><code>$rtrim</code> -- Trims from the right (end) only</li>
      </ul>
      <p class="text-sm text-ink-secondary mb-3">By default, they trim whitespace (space, tab, newline, carriage return). The <code>chars</code> option lets you specify custom characters to trim.</p>
    `,
    syntax: `{ $toLower: <expression> }
{ $toUpper: <expression> }

// Trim both ends (default: whitespace)
{ $trim: { input: <string>, chars: <string> } }

// Trim left only
{ $ltrim: { input: <string>, chars: <string> } }

// Trim right only
{ $rtrim: { input: <string>, chars: <string> } }`,
    examples: [
      {
        title: 'Normalize category names for grouping',
        description: 'Case-insensitive grouping using $toLower',
        code: `db.products.aggregate([
  { $group: {
    _id: { $toLower: "$category" },
    count: { $sum: 1 },
    avgPrice: { $avg: "$price" }
  }},
  { $sort: { count: -1 } }
])`,
        result: `// "Electronics", "electronics", "ELECTRONICS" all grouped together:
[
  { _id: "electronics", count: 8, avgPrice: 249.99 },
  { _id: "accessories", count: 5, avgPrice: 39.99 },
  { _id: "software", count: 2, avgPrice: 89.99 }
]`
      },
      {
        title: 'Clean and normalize user input data',
        description: 'Trim whitespace and normalize case',
        code: `db.users.aggregate([
  { $project: {
    cleanName: {
      $trim: { input: "$name" }
    },
    normalizedEmail: {
      $toLower: { $trim: { input: "$email" } }
    },
    upperRole: { $toUpper: "$role" }
  }}
])`,
        result: `[
  { cleanName: "Alice Chen",
    normalizedEmail: "alice@example.com",
    upperRole: "ADMIN" },
  { cleanName: "Bob Smith",
    normalizedEmail: "bob@test.org",
    upperRole: "USER" }
]`
      },
      {
        title: 'Custom character trimming',
        description: 'Remove specific characters from strings',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    // Remove leading/trailing dashes and spaces
    cleanName: {
      $trim: { input: "$name", chars: "- " }
    },
    // Remove leading zeros from a code field
    cleanCode: {
      $ltrim: { input: "$vendor", chars: "0" }
    },
    // Remove trailing slashes
    cleanPath: {
      $rtrim: { input: "$category", chars: "/" }
    }
  }}
])`,
        result: `[
  { name: "- Wireless Mouse -", cleanName: "Wireless Mouse",
    cleanCode: "42", cleanPath: "electronics" },
  { name: "  Keyboard  ", cleanName: "Keyboard",
    cleanCode: "7", cleanPath: "peripherals" }
]`
      }
    ],
    gotchas: [
      '$toLower and $toUpper are LOCALE-UNAWARE. Turkish "I" does not become dotless "i". German "ss" does not become "SS". For most Latin-script text this is fine.',
      '$trim removes ALL specified characters from both ends, not just the first occurrence. $trim: { input: "---hello---", chars: "-" } returns "hello".',
      'The chars option specifies individual characters, not a substring. chars: "ab" trims any "a" or "b", not the sequence "ab".',
      'null input returns null for all five operators. They do not throw errors for null.',
      '$trim with no chars option trims whitespace characters: space, tab (\\t), newline (\\n), carriage return (\\r), form feed (\\f), and vertical tab (\\v).',
      'These operators do NOT modify the original document. They return new values in the aggregation output. To persist changes, pipe into $merge or $out.'
    ],
    challenges: [
      { prompt: 'Group products by case-normalized category (toLower) and count each category.', hint: '$group: { _id: { $toLower: "$category" }, count: { $sum: 1 } }' },
      { prompt: 'Create a cleaned user record: trimmed name, lowercase email, uppercase role.', hint: '$project with $trim, $toLower, $toUpper on respective fields' },
      { prompt: 'Find users whose email domain matches "example.com" regardless of case (extract domain first, then toLower, then match).', hint: 'Use $substrCP to extract domain, $toLower it, then $match with $expr' },
      { prompt: 'Remove leading zeros and trailing spaces from product vendor codes using $ltrim and $rtrim separately.', hint: '$ltrim: { input: "$vendor", chars: "0" } and $rtrim: { input: result, chars: " " }' }
    ],
    starterCode: `// Case conversion and trimming\ndb.products.aggregate([\n  { $group: {\n    _id: { $toLower: "$category" },\n    products: { $push: "$name" },\n    count: { $sum: 1 }\n  }},\n  { $sort: { count: -1 } }\n])`
  },

  'query-language.agg-string.search-index': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$strcasecmp / $indexOfBytes / $indexOfCP</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators let you compare strings case-insensitively and search for substrings within strings. They are the building blocks for text analysis and pattern matching in aggregation pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$strcasecmp</h3>
      <p class="text-sm text-ink-secondary mb-3">Case-insensitive string comparison. Returns:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>-1</code> if first string < second string</li>
        <li><code>0</code> if strings are equal (case-insensitive)</li>
        <li><code>1</code> if first string > second string</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$indexOfBytes / $indexOfCP</h3>
      <p class="text-sm text-ink-secondary mb-3">Search for a substring within a string. Returns the <strong>0-based index</strong> of the first occurrence, or <strong>-1</strong> if not found.</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$indexOfBytes</code> -- Returns byte position. Fast for ASCII text.</li>
        <li><code>$indexOfCP</code> -- Returns code point position. Safe for multi-byte UTF-8.</li>
        <li>Both accept optional start and end range parameters.</li>
      </ul>
    `,
    syntax: `// Case-insensitive comparison
{ $strcasecmp: [ <string1>, <string2> ] }

// Find substring position (bytes)
{ $indexOfBytes: [ <string>, <substring>, <start>, <end> ] }

// Find substring position (code points, UTF-8 safe)
{ $indexOfCP: [ <string>, <substring>, <start>, <end> ] }`,
    examples: [
      {
        title: 'Case-insensitive role matching',
        description: 'Compare roles regardless of case',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    role: 1,
    isAdmin: { $eq: [{ $strcasecmp: ["$role", "admin"] }, 0] },
    roleComparison: { $strcasecmp: ["$role", "editor"] }
  }}
])`,
        result: `[
  { name: "Alice Chen", role: "Admin", isAdmin: true, roleComparison: -1 },
  { name: "Bob Smith", role: "user", isAdmin: false, roleComparison: 1 },
  { name: "Charlie Davis", role: "ADMIN", isAdmin: true, roleComparison: -1 }
]`
      },
      {
        title: 'Find "@" position in emails for domain extraction',
        description: 'Use $indexOfCP to locate characters',
        code: `db.users.aggregate([
  { $project: {
    email: 1,
    atPosition: { $indexOfCP: ["$email", "@"] },
    localPart: {
      $substrCP: ["$email", 0, { $indexOfCP: ["$email", "@"] }]
    },
    domain: {
      $substrCP: [
        "$email",
        { $add: [{ $indexOfCP: ["$email", "@"] }, 1] },
        -1  // -1 = rest of string
      ]
    }
  }}
])`,
        result: `[
  { email: "alice@example.com", atPosition: 5,
    localPart: "alice", domain: "example.com" },
  { email: "bob.smith@test.org", atPosition: 9,
    localPart: "bob.smith", domain: "test.org" }
]`
      },
      {
        title: 'Search within product names with range',
        description: 'Find substring position with start and end bounds',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    // Does the name contain "Mouse"?
    hasMouseAnywhere: {
      $ne: [{ $indexOfCP: ["$name", "Mouse"] }, -1]
    },
    // Find "e" starting from position 5
    eAfterPos5: {
      $indexOfCP: ["$name", "e", 5]
    }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", hasMouseAnywhere: true, eAfterPos5: 12 },
  { name: "Mechanical Keyboard", hasMouseAnywhere: false, eAfterPos5: 13 },
  { name: "USB Hub", hasMouseAnywhere: false, eAfterPos5: -1 }
]`
      }
    ],
    gotchas: [
      '$strcasecmp returns -1, 0, or 1, NOT a boolean. To use as a boolean check, compare: { $eq: [{ $strcasecmp: [...] }, 0] }.',
      '$indexOfBytes and $indexOfCP return -1 when the substring is NOT found. This is different from some languages that return null or throw errors.',
      'If the string argument is null, $indexOfBytes/$indexOfCP return null, NOT -1. Null and "not found" have different return values.',
      '$indexOfCP start and end are optional. If omitted, it searches the entire string. The end parameter is exclusive.',
      '$strcasecmp uses simple Unicode case folding, not locale-aware comparison. It may not handle all scripts correctly (same limitation as $toLower/$toUpper).',
      '$substrCP with -1 as the count does NOT mean "rest of string" in older MongoDB versions. Use $strLenCP to calculate the remaining length explicitly.'
    ],
    challenges: [
      { prompt: 'Find all users whose role equals "admin" regardless of case using $strcasecmp in $match with $expr.', hint: '$match: { $expr: { $eq: [{ $strcasecmp: ["$role", "admin"] }, 0] } }' },
      { prompt: 'Extract the email username (everything before @) and domain (everything after @) for all users.', hint: 'Use $indexOfCP to find "@", then $substrCP for each part' },
      { prompt: 'Find products whose name contains "Key" (case-sensitive) and return their position within the name.', hint: '$addFields: { pos: { $indexOfCP: ["$name", "Key"] } } then $match: { pos: { $ne: -1 } }' },
      { prompt: 'Sort users alphabetically by name in a case-insensitive manner using $strcasecmp in a custom sort expression.', hint: 'Use $addFields with $toLower on name, then $sort on that field' }
    ],
    starterCode: `// String search and comparison\ndb.users.aggregate([\n  { $project: {\n    name: 1,\n    email: 1,\n    isAdmin: { $eq: [{ $strcasecmp: ["$role", "admin"] }, 0] },\n    emailDomain: {\n      $substrCP: [\n        "$email",\n        { $add: [{ $indexOfCP: ["$email", "@"] }, 1] },\n        100\n      ]\n    }\n  }}\n])`
  },

  'query-language.agg-string.split-regex': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$split / $regexFind / $regexFindAll / $regexMatch</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides <code>$split</code> for simple delimiter-based string splitting and a family of regex operators for pattern matching within the aggregation pipeline. These are essential for parsing semi-structured string data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$split</h3>
      <p class="text-sm text-ink-secondary mb-3">Splits a string by a delimiter and returns an array of substrings. The delimiter is not included in the results. If the delimiter is not found, the entire string is returned as a single-element array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Regex Operators (MongoDB 4.2+)</h3>
      <ul class="text-sm text-ink-secondary space-y-2 mb-4">
        <li><code>$regexMatch</code> -- Returns <strong>true/false</strong> whether the regex matches.</li>
        <li><code>$regexFind</code> -- Returns the <strong>first match</strong> object: <code>{ match, idx, captures }</code>. Returns null if no match.</li>
        <li><code>$regexFindAll</code> -- Returns an <strong>array of all matches</strong>, each with <code>{ match, idx, captures }</code>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Regex Options</h3>
      <p class="text-sm text-ink-secondary">All regex operators accept an <code>options</code> string: <code>"i"</code> (case-insensitive), <code>"m"</code> (multiline), <code>"x"</code> (extended with comments), <code>"s"</code> (dot matches newline).</p>
    `,
    syntax: `// Split by delimiter
{ $split: [ <string>, <delimiter> ] }

// Regex: boolean match
{ $regexMatch: { input: <string>, regex: <pattern>, options: <string> } }

// Regex: first match details
{ $regexFind: { input: <string>, regex: <pattern>, options: <string> } }

// Regex: all matches
{ $regexFindAll: { input: <string>, regex: <pattern>, options: <string> } }`,
    examples: [
      {
        title: 'Split tags and emails',
        description: 'Parse comma-separated and @-separated strings',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    nameParts: { $split: ["$name", " "] },
    emailParts: { $split: ["$email", "@"] },
    firstName: {
      $arrayElemAt: [{ $split: ["$name", " "] }, 0]
    },
    lastName: {
      $arrayElemAt: [{ $split: ["$name", " "] }, 1]
    }
  }}
])`,
        result: `[
  { name: "Alice Chen",
    nameParts: ["Alice", "Chen"],
    emailParts: ["alice", "example.com"],
    firstName: "Alice", lastName: "Chen" },
  { name: "Bob Smith",
    nameParts: ["Bob", "Smith"],
    emailParts: ["bob", "test.org"],
    firstName: "Bob", lastName: "Smith" }
]`
      },
      {
        title: 'Regex matching on log messages',
        description: 'Find log entries matching error patterns',
        code: `db.logs.aggregate([
  { $addFields: {
    isErrorLog: {
      $regexMatch: {
        input: "$message",
        regex: /error|fail|exception/,
        options: "i"
      }
    },
    errorDetails: {
      $regexFind: {
        input: "$message",
        regex: /(error|fail):\\s*(.+)/,
        options: "i"
      }
    }
  }},
  { $match: { isErrorLog: true } }
])`,
        result: `[
  { message: "Connection Error: timeout after 30s", level: "error",
    isErrorLog: true,
    errorDetails: {
      match: "Error: timeout after 30s",
      idx: 11,
      captures: ["Error", "timeout after 30s"]
    }
  },
  { message: "Auth FAIL: invalid token", level: "warn",
    isErrorLog: true,
    errorDetails: {
      match: "FAIL: invalid token",
      idx: 5,
      captures: ["FAIL", "invalid token"]
    }
  }
]`
      },
      {
        title: 'Extract all numeric values from strings',
        description: 'Use $regexFindAll to find all numbers',
        code: `db.logs.aggregate([
  { $project: {
    message: 1,
    numbers: {
      $regexFindAll: {
        input: "$message",
        regex: /\\d+/
      }
    },
    extractedValues: {
      $map: {
        input: {
          $regexFindAll: { input: "$message", regex: /\\d+/ }
        },
        as: "m",
        in: "$$m.match"
      }
    }
  }}
])`,
        result: `[
  { message: "Processed 150 items in 3.2 seconds",
    numbers: [
      { match: "150", idx: 10, captures: [] },
      { match: "3", idx: 24, captures: [] },
      { match: "2", idx: 26, captures: [] }
    ],
    extractedValues: ["150", "3", "2"] }
]`
      }
    ],
    gotchas: [
      '$split returns an array. If the delimiter is not found, the result is a single-element array containing the entire string, NOT null.',
      '$regexFind returns null when there is no match. $regexFindAll returns an empty array []. $regexMatch returns false. Three different "no match" formats.',
      'Regex capture groups appear in the "captures" array of each match object. captures[0] is the first group, captures[1] the second, etc.',
      '$split does NOT support regex delimiters. You cannot split by a pattern. For pattern-based splitting, use $regexFindAll with a capture group around the non-delimiter parts.',
      'The regex can be specified as a BSON regex literal (/pattern/) or as a string ("pattern"). String form requires double-escaping: "\\\\d+" instead of /\\d+/.',
      '$regexFindAll on a large string with a greedy pattern can be extremely slow. Always anchor patterns where possible (^, $) and avoid .* without bounds.'
    ],
    challenges: [
      { prompt: 'Split user names into firstName and lastName fields using $split and $arrayElemAt.', hint: '$split: ["$name", " "] then $arrayElemAt at index 0 and 1' },
      { prompt: 'Use $regexMatch to find all log entries that contain an IP address pattern (\\d+\\.\\d+\\.\\d+\\.\\d+).', hint: '$regexMatch: { input: "$message", regex: /\\d+\\.\\d+\\.\\d+\\.\\d+/ }' },
      { prompt: 'Extract all email addresses from log messages using $regexFindAll with a basic email pattern.', hint: '$regexFindAll: { input: "$message", regex: /[\\w.]+@[\\w.]+/ }' },
      { prompt: 'Split product tags (if stored as comma-separated string) and unwind to count each tag frequency.', hint: '$addFields with $split, then $unwind, then $sortByCount' }
    ],
    starterCode: `// $split and regex operators\ndb.users.aggregate([\n  { $project: {\n    fullName: "$name",\n    firstName: { $arrayElemAt: [{ $split: ["$name", " "] }, 0] },\n    lastName: { $arrayElemAt: [{ $split: ["$name", " "] }, 1] },\n    hasGmailLike: {\n      $regexMatch: {\n        input: "$email",\n        regex: /@(gmail|yahoo|hotmail)\\./,\n        options: "i"\n      }\n    }\n  }}\n])`
  },

  'query-language.agg-string.replace': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$replaceOne / $replaceAll - String Replacement</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$replaceOne</code> and <code>$replaceAll</code> (MongoDB 4.4+) replace occurrences of a substring within a string. They are the aggregation pipeline equivalents of <code>string.replace()</code> and <code>string.replaceAll()</code> in JavaScript.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceOne</h3>
      <p class="text-sm text-ink-secondary mb-3">Replaces the <strong>first</strong> occurrence of the search string. If the search string is not found, the original string is returned unchanged.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$replaceAll</h3>
      <p class="text-sm text-ink-secondary mb-3">Replaces <strong>ALL</strong> occurrences of the search string. Useful for sanitization, normalization, and bulk text cleanup.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Null Handling</h3>
      <p class="text-sm text-ink-secondary mb-3">If <code>input</code>, <code>find</code>, or <code>replacement</code> is null or refers to a missing field, the entire expression returns <strong>null</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Important Limitation</h3>
      <p class="text-sm text-ink-secondary">These operators do NOT support regex patterns. The find argument is a literal string. For regex-based replacement, combine <code>$regexFindAll</code> with <code>$reduce</code> or handle in application code.</p>
    `,
    syntax: `// Replace first occurrence
{ $replaceOne: {
  input: <string>,
  find: <string>,
  replacement: <string>
}}

// Replace all occurrences
{ $replaceAll: {
  input: <string>,
  find: <string>,
  replacement: <string>
}}`,
    examples: [
      {
        title: 'Sanitize and format product names',
        description: 'Clean up product names by replacing characters',
        code: `db.products.aggregate([
  { $project: {
    originalName: "$name",
    // Replace underscores with spaces
    displayName: {
      $replaceAll: {
        input: "$name",
        find: "_",
        replacement: " "
      }
    },
    // Replace first dash with colon
    formattedName: {
      $replaceOne: {
        input: "$name",
        find: " - ",
        replacement: ": "
      }
    }
  }}
])`,
        result: `[
  { originalName: "wireless_mouse_pro",
    displayName: "wireless mouse pro",
    formattedName: "wireless_mouse_pro" },
  { originalName: "Keyboard - Mechanical - RGB",
    displayName: "Keyboard - Mechanical - RGB",
    formattedName: "Keyboard: Mechanical - RGB" }
]`
      },
      {
        title: 'Mask sensitive data in emails',
        description: 'Partially hide email addresses',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    maskedEmail: {
      $concat: [
        { $substrCP: ["$email", 0, 2] },
        "***",
        { $substrCP: [
          "$email",
          { $indexOfCP: ["$email", "@"] },
          { $subtract: [
            { $strLenCP: "$email" },
            { $indexOfCP: ["$email", "@"] }
          ]}
        ]}
      ]
    }
  }}
])`,
        result: `[
  { name: "Alice Chen", maskedEmail: "al***@example.com" },
  { name: "Bob Smith", maskedEmail: "bo***@test.org" }
]`
      },
      {
        title: 'URL slug generation',
        description: 'Convert product names to URL-friendly slugs',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    slug: {
      $toLower: {
        $replaceAll: {
          input: {
            $replaceAll: {
              input: { $trim: { input: "$name" } },
              find: "  ",          // double spaces
              replacement: " "
            }
          },
          find: " ",
          replacement: "-"
        }
      }
    }
  }}
])`,
        result: `[
  { name: "Wireless Mouse", slug: "wireless-mouse" },
  { name: "Mechanical Keyboard Pro", slug: "mechanical-keyboard-pro" },
  { name: "USB  Hub  3.0", slug: "usb-hub-3.0" }
]`
      }
    ],
    gotchas: [
      '$replaceOne and $replaceAll do NOT support regex. The find parameter is a LITERAL string. "." means the period character, not "any character".',
      'If input, find, OR replacement is null, the result is null. Use $ifNull to provide defaults: { $replaceAll: { input: { $ifNull: ["$field", ""] }, ... } }.',
      '$replaceAll replaces ALL non-overlapping occurrences from left to right. Overlapping patterns: "aaa" find "aa" replace "b" = "ba" (first two a\'s replaced, third stays).',
      'These operators are case-SENSITIVE. To do case-insensitive replacement, first $toLower the input, or use $regexFindAll with the "i" option for detection.',
      'An empty string as find ("") is an error for $replaceAll (infinite matches). $replaceOne with empty find is also an error.',
      'For complex replacement patterns (e.g., "replace all digits with X"), use $regexFindAll + $reduce or handle string transformation in application code.'
    ],
    challenges: [
      { prompt: 'Replace all spaces in product names with hyphens and convert to lowercase for URL slugs.', hint: '$toLower: { $replaceAll: { input: "$name", find: " ", replacement: "-" } }' },
      { prompt: 'Sanitize log messages by replacing any occurrence of "password" with "***" (case sensitive).', hint: '$replaceAll: { input: "$message", find: "password", replacement: "***" }' },
      { prompt: 'Create a clean email list: trim whitespace, replace ".." with ".", and lowercase all emails.', hint: 'Chain $trim, then $replaceAll for "..", then $toLower' },
      { prompt: 'Replace the first occurrence of "v1" with "v2" in product names to simulate a version bump.', hint: '$replaceOne: { input: "$name", find: "v1", replacement: "v2" }' }
    ],
    starterCode: `// $replaceOne and $replaceAll\ndb.products.aggregate([\n  { $project: {\n    name: 1,\n    slug: {\n      $toLower: {\n        $replaceAll: {\n          input: "$name",\n          find: " ",\n          replacement: "-"\n        }\n      }\n    }\n  }}\n])`
  },

  'query-language.agg-string.type-conversion': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Type Conversion Expressions</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides a suite of type conversion operators for transforming data types within the aggregation pipeline. These are essential when dealing with mixed-type data, preparing strings for numeric operations, or formatting output.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Specific Type Converters</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$toString</code> -- Convert to string</li>
        <li><code>$toInt</code> -- Convert to 32-bit integer</li>
        <li><code>$toLong</code> -- Convert to 64-bit integer</li>
        <li><code>$toDouble</code> -- Convert to double-precision float</li>
        <li><code>$toDecimal</code> -- Convert to Decimal128 (exact decimal)</li>
        <li><code>$toBool</code> -- Convert to boolean</li>
        <li><code>$toDate</code> -- Convert to Date</li>
        <li><code>$toObjectId</code> -- Convert to ObjectId</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$convert: The Safe Alternative</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$convert</code> is the generic conversion operator with built-in error handling. The specific operators (<code>$toInt</code>, etc.) throw errors on invalid input. <code>$convert</code> has <code>onError</code> and <code>onNull</code> parameters for graceful fallbacks.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$toBool Truth Table</h3>
      <p class="text-sm text-ink-secondary">Numeric 0 = false, non-zero = true. Empty string = true (NOT false). null = error. ObjectId = true.</p>
    `,
    syntax: `// Specific converters (throw on error)
{ $toString: <expression> }
{ $toInt: <expression> }
{ $toLong: <expression> }
{ $toDouble: <expression> }
{ $toDecimal: <expression> }
{ $toBool: <expression> }
{ $toDate: <expression> }
{ $toObjectId: <expression> }

// Safe conversion with error handling
{ $convert: {
  input: <expression>,
  to: <type>,                // "string", "int", "long", "double", etc.
  onError: <expression>,     // returned on conversion error
  onNull: <expression>       // returned when input is null
}}`,
    examples: [
      {
        title: 'Safe type conversion with $convert',
        description: 'Convert with fallback values for errors and nulls',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    priceAsString: { $toString: "$price" },
    stockAsDouble: { $toDouble: "$stock" },
    // Safe conversion with fallbacks
    ratingInt: {
      $convert: {
        input: "$rating",
        to: "int",
        onError: 0,
        onNull: 0
      }
    },
    priceDecimal: {
      $convert: {
        input: "$price",
        to: "decimal",
        onError: NumberDecimal("0"),
        onNull: NumberDecimal("0")
      }
    }
  }}
])`,
        result: `[
  { name: "Wireless Mouse",
    priceAsString: "29.99",
    stockAsDouble: 50.0,
    ratingInt: 4,
    priceDecimal: NumberDecimal("29.99") },
  { name: "Keyboard",
    priceAsString: "59.99",
    stockAsDouble: 50.0,
    ratingInt: 4,
    priceDecimal: NumberDecimal("59.99") }
]`
      },
      {
        title: 'Parse date strings and numeric strings',
        description: 'Convert stored strings into proper types',
        code: `db.logs.aggregate([
  { $project: {
    message: 1,
    // Convert ISO string timestamp to Date
    parsedDate: {
      $convert: {
        input: "$timestamp",
        to: "date",
        onError: null,
        onNull: null
      }
    },
    // Convert string log level to sortable number
    levelNumber: {
      $switch: {
        branches: [
          { case: { $eq: ["$level", "error"] }, then: 3 },
          { case: { $eq: ["$level", "warn"] }, then: 2 },
          { case: { $eq: ["$level", "info"] }, then: 1 },
        ],
        default: 0
      }
    }
  }}
])`,
        result: `[
  { message: "Connection timeout",
    parsedDate: ISODate("2024-03-15T10:30:00Z"),
    levelNumber: 3 },
  { message: "High memory usage",
    parsedDate: ISODate("2024-03-15T10:25:00Z"),
    levelNumber: 2 }
]`
      },
      {
        title: 'Build formatted output with $toString',
        description: 'Convert various types for string concatenation',
        code: `db.orders.aggregate([
  { $project: {
    receipt: {
      $concat: [
        "Order: ", { $toString: "$_id" },
        " | Items: ", { $toString: { $size: "$items" } },
        " | Total: $", { $toString: { $round: ["$total", 2] } },
        " | Date: ", { $toString: "$createdAt" }
      ]
    }
  }}
])`,
        result: `[
  { receipt: "Order: ord001 | Items: 3 | Total: $179.98 | Date: 2024-01-15T00:00:00Z" },
  { receipt: "Order: ord002 | Items: 1 | Total: $299.99 | Date: 2024-02-01T00:00:00Z" }
]`
      },
      {
        title: 'Boolean conversion for active/inactive flag',
        description: 'Convert various representations to boolean',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    loginCount: 1,
    isActiveBool: { $toBool: "$active" },
    hasLoggedIn: { $toBool: "$loginCount" },
    // Safe boolean with $convert
    safeActive: {
      $convert: {
        input: "$active",
        to: "bool",
        onError: false,
        onNull: false
      }
    }
  }}
])`,
        result: `[
  { name: "Alice", loginCount: 45, isActiveBool: true, hasLoggedIn: true, safeActive: true },
  { name: "Bob", loginCount: 0, isActiveBool: true, hasLoggedIn: false, safeActive: true },
  { name: "Inactive", loginCount: 12, isActiveBool: false, hasLoggedIn: true, safeActive: false }
]`
      }
    ],
    gotchas: [
      'The specific converters ($toInt, $toString, etc.) THROW ERRORS on invalid input. Always use $convert with onError/onNull for untrusted data.',
      '$toInt truncates decimals: $toInt: 4.9 = 4, NOT 5. Use $round first if you want rounding: $toInt: { $round: ["$val", 0] }.',
      '$toBool: empty string "" is TRUE, not false. Only numeric 0 and boolean false are false. null throws an error (use $convert).',
      '$toDate accepts: numeric (milliseconds since epoch), string (ISO 8601 format), or ObjectId (extracts timestamp). Other formats error.',
      '$toObjectId requires a 24-character hex string. Any other input throws an error. This is a very strict conversion.',
      '$convert "to" parameter accepts type aliases: "string", "int", "long", "double", "decimal", "bool", "date", "objectId", or BSON type numbers (2, 16, 18, etc.).'
    ],
    challenges: [
      { prompt: 'Convert all product prices to Decimal128 for precise financial calculations using $convert with appropriate error handling.', hint: '$convert: { input: "$price", to: "decimal", onError: NumberDecimal("0"), onNull: NumberDecimal("0") }' },
      { prompt: 'Build a summary string for each user combining name, age (as string), and city. Handle null ages gracefully.', hint: 'Use $concat with $toString for age, wrap age in $convert with onNull: "N/A"' },
      { prompt: 'Convert user loginCount to boolean (has ever logged in) and filter to only users who have never logged in.', hint: '$addFields: { hasLogged: { $toBool: "$loginCount" } } then $match: { hasLogged: false }' },
      { prompt: 'Parse log timestamps from strings to dates using $convert, defaulting to the current date for unparseable entries.', hint: '$convert: { input: "$timestamp", to: "date", onError: new Date(), onNull: new Date() }' }
    ],
    starterCode: `// Type conversion expressions\ndb.products.aggregate([\n  { $project: {\n    name: 1,\n    priceString: { $toString: "$price" },\n    ratingInt: {\n      $convert: {\n        input: "$rating",\n        to: "int",\n        onError: 0,\n        onNull: 0\n      }\n    },\n    priceDecimal: {\n      $convert: {\n        input: "$price",\n        to: "decimal",\n        onError: NumberDecimal("0"),\n        onNull: NumberDecimal("0")\n      }\n    }\n  }}\n])`
  }

};

export default aggAdvancedExpressions;
