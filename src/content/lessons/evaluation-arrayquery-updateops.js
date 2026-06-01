// Lesson content for Evaluation Operators, Array Query Operators, and Update Field Operators
// Keys: "courseId.moduleId.lessonId"

const evaluationArrayQueryUpdateOps = {

  // ============================================================
  // EVALUATION OPERATORS
  // ============================================================

  'query-language.evaluation-ops.regex': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$regex -- Pattern Matching</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$regex</code> provides regular expression matching for string fields. It supports Perl-compatible regular expressions (PCRE) with options for case-insensitivity, multiline, extended, and dotall modes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two Syntax Forms</h3>
      <p class="text-sm text-ink-secondary mb-3">You can write regex two ways. The explicit <code>$regex</code> operator lets you separate pattern and options. The shorthand uses JavaScript regex literals directly.</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Explicit</strong>: <code>{ field: { $regex: /pattern/, $options: 'i' } }</code></li>
        <li><strong>Shorthand</strong>: <code>{ field: /pattern/i }</code></li>
        <li><strong>String form</strong>: <code>{ field: { $regex: 'pattern', $options: 'imxs' } }</code> -- required for <code>x</code> and <code>s</code> options</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>i</code> -- Case insensitive. <code>/alice/i</code> matches "Alice", "ALICE", "alice".</li>
        <li><code>m</code> -- Multiline. <code>^</code> and <code>$</code> match start/end of each line, not just the string.</li>
        <li><code>x</code> -- Extended. Ignores whitespace and allows <code>#</code> comments in the pattern. Must use <code>$regex</code> with string pattern.</li>
        <li><code>s</code> -- Dotall. Allows <code>.</code> to match newline characters. Must use <code>$regex</code> with string pattern.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage -- Critical for Performance</h3>
      <p class="text-sm text-ink-secondary mb-3"><strong>Anchored regex</strong> (starts with <code>^</code>) can use an index efficiently: <code>/^prefix/</code> translates to a range scan on the B-tree. <strong>Unanchored regex</strong> like <code>/substring/</code> forces a full collection scan (COLLSCAN) or full index scan -- every string must be tested.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Case-Insensitive Search Performance</h3>
      <p class="text-sm text-ink-secondary">The <code>i</code> option <strong>prevents efficient index usage</strong> even on anchored patterns because the B-tree is case-sensitive. For high-performance case-insensitive search, create a <strong>case-insensitive collation index</strong> with <code>{ locale: 'en', strength: 2 }</code> instead of using <code>$regex</code> with <code>i</code>.</p>
    `,
    syntax: `// Shorthand regex literal
db.users.find({ name: /^Alice/ })

// Explicit $regex with $options
db.users.find({ name: { $regex: /chen/, $options: 'i' } })

// String-based $regex (required for x and s options)
db.users.find({
  email: {
    $regex: '^[a-z]+@example\\\\.com$',
    $options: 'ix'
  }
})

// Anchored -- uses index (IXSCAN)
db.users.find({ email: /^alice/ })

// Unanchored -- full scan (COLLSCAN)
db.users.find({ email: /example/ })`,
    examples: [
      {
        title: 'Case-insensitive name search',
        description: 'Find users whose name contains "chen" regardless of case',
        code: `db.users.find({ name: { $regex: /chen/i } })`,
        result: `[{ name: "Alice Chen", email: "alice@example.com", ... }]`
      },
      {
        title: 'Anchored prefix match (index-friendly)',
        description: 'Find emails starting with "a" -- uses index if one exists on email',
        code: `db.users.find({ email: /^a/ })`,
        result: `[{ name: "Alice Chen", email: "alice@example.com", ... }]
// explain() would show IXSCAN if index exists on email`
      },
      {
        title: 'Match products with tags containing "wire"',
        description: '$regex on array fields checks each element',
        code: `db.products.find({ tags: { $regex: /^wire/ } })`,
        result: `[
  { name: "Wireless Mouse", tags: ["wireless", "mouse", "computer"], ... },
  { name: "Noise-Cancelling Headphones", tags: ["headphones", "anc", "wireless", "bluetooth"], ... }
]`
      },
      {
        title: 'Extended mode with comments',
        description: 'The x option lets you write readable regex with whitespace and comments',
        code: `db.users.find({
  email: {
    $regex: '^[a-z]+      # username\\n@example\\\\.com$  # domain',
    $options: 'x'
  }
})`,
        result: `// Whitespace in pattern is ignored, # starts a comment
// Matches: alice@example.com, bob@example.com, etc.`
      }
    ],
    gotchas: [
      'Unanchored regex (/substring/) ALWAYS causes COLLSCAN or full index scan. On a 10M-doc collection this is catastrophic.',
      'The i option prevents index usage even for anchored patterns. Use collation indexes for performant case-insensitive queries.',
      '$regex cannot use the $not operator with the shorthand syntax. Use { field: { $not: /pattern/ } } instead.',
      'The x and s options are ONLY available with string-form $regex, not with regex literals like /pattern/xs.',
      '$regex on array fields tests each element individually. If ANY element matches, the document is returned.',
      'Backslash escaping differs between regex literal /\\./ and string form "\\\\." -- string form needs double escaping.'
    ],
    challenges: [
      { prompt: 'Find users whose name starts with "A"', hint: 'db.users.find({ name: /^A/ })' },
      { prompt: 'Find products with tags matching "wire" (case-insensitive)', hint: 'db.products.find({ tags: { $regex: /wire/i } })' },
      { prompt: 'Find users with example.com emails using anchored regex', hint: 'db.users.find({ email: /^[a-z]+@example\\.com$/ })' },
      { prompt: 'Find log messages containing "timeout" (case-insensitive)', hint: 'db.logs.find({ message: { $regex: /timeout/i } })' }
    ],
    starterCode: `// $regex -- pattern matching\n// Anchored (^) regex can use indexes\n// Try finding names starting with a letter:\ndb.users.find({ name: /^A/ })`,
  },

  'query-language.evaluation-ops.expr': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$expr -- Aggregation Expressions in find()</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$expr</code> lets you use <strong>aggregation expressions</strong> inside a <code>find()</code> query. Its most important use case: <strong>comparing two fields in the same document</strong>. Regular query operators cannot do this.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why $expr Exists</h3>
      <p class="text-sm text-ink-secondary mb-3">Normal queries compare a field against a <em>literal value</em>: <code>{ price: { $gt: 100 } }</code>. But what if you need to find documents where <code>price > cost</code>, comparing two fields? Standard operators have no way to reference another field. <code>$expr</code> bridges this gap.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Syntax</h3>
      <p class="text-sm text-ink-secondary mb-3">Inside <code>$expr</code>, you use <strong>aggregation expression operators</strong> (prefixed with <code>$</code>) and reference fields with the <code>$fieldName</code> syntax.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Limitations</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$expr</code> <strong>cannot use regular query indexes efficiently</strong>. MongoDB must evaluate the expression for every document that passes prior filters. To mitigate this, always combine <code>$expr</code> with standard query operators in <code>$and</code> so the index narrows the set first.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$expr in $match</h3>
      <p class="text-sm text-ink-secondary"><code>$expr</code> also works inside the <code>$match</code> aggregation stage, with the same syntax and the same index limitations.</p>
    `,
    syntax: `// Compare two fields in the same document
db.collection.find({
  $expr: { $gt: ["$fieldA", "$fieldB"] }
})

// Combine with standard query for index usage
db.collection.find({
  status: "active",                          // uses index
  $expr: { $gt: ["$revenue", "$cost"] }      // evaluated after
})

// Complex expression
db.collection.find({
  $expr: {
    $and: [
      { $gte: ["$stock", 10] },
      { $lte: ["$price", { $multiply: ["$cost", 2] }] }
    ]
  }
})`,
    examples: [
      {
        title: 'Find products where stock exceeds review count',
        description: 'Comparing two fields -- impossible without $expr',
        code: `db.products.find({
  $expr: { $gt: ["$stock", "$reviews"] }
})`,
        result: `[
  { name: "Wireless Mouse", stock: 150, reviews: 89, ... },
  { name: "Yoga Mat", stock: 200, reviews: 67, ... },
  { name: "Water Bottle", stock: 500, reviews: 178, ... }
]`
      },
      {
        title: 'Orders where total exceeds sum of first item price * qty',
        description: 'Using $expr with nested array access',
        code: `db.orders.find({
  $expr: {
    $gt: [
      "$total",
      { $multiply: [
        { $arrayElemAt: ["$items.price", 0] },
        { $arrayElemAt: ["$items.qty", 0] }
      ]}
    ]
  }
})`,
        result: `// Returns orders where total > (first item price * qty)
// i.e., orders with multiple items contributing to total`
      },
      {
        title: 'Combine $expr with standard filter for performance',
        description: 'Let the index narrow results, then $expr filters further',
        code: `db.products.find({
  category: "electronics",
  $expr: { $lt: ["$stock", "$reviews"] }
})`,
        result: `[
  { name: "Mechanical Keyboard", stock: 42, reviews: 234, ... },
  { name: "Noise-Cancelling Headphones", stock: 28, reviews: 521, ... }
]
// category:"electronics" uses index, $expr runs on 4 docs not 8`
      },
      {
        title: 'Using $expr with date comparison',
        description: 'Find orders shipped more than 1 day after creation',
        code: `db.orders.find({
  $expr: {
    $gt: [
      { $subtract: ["$shippedAt", "$createdAt"] },
      86400000  // 1 day in milliseconds
    ]
  }
})`,
        result: `// Returns orders where shippedAt - createdAt > 24 hours`
      }
    ],
    gotchas: [
      '$expr CANNOT efficiently use indexes on its own. Always pair it with standard query operators that can leverage indexes.',
      'Inside $expr, field references use $ prefix: "$price" not "price". Forgetting the $ gives you a literal string.',
      '$expr evaluates to a boolean. If the expression returns a falsy value (0, null, false, undefined), the document is excluded.',
      '$expr with $match in aggregation has the same index limitations. Place a non-$expr $match before it in the pipeline.',
      'You cannot use standard query operators ($gt, $lt, etc.) inside $expr. You must use aggregation expression operators ($gt returns boolean, not a filter).',
      'Performance on large collections is poor if $expr is the only filter. On 10M docs, every single document is evaluated.'
    ],
    challenges: [
      { prompt: 'Find products where stock is greater than reviews', hint: 'db.products.find({ $expr: { $gt: ["$stock", "$reviews"] } })' },
      { prompt: 'Find products where rating is greater than price divided by 100', hint: 'db.products.find({ $expr: { $gt: ["$rating", { $divide: ["$price", 100] }] } })' },
      { prompt: 'Find users where loginCount is greater than age times 10', hint: 'db.users.find({ $expr: { $gt: ["$loginCount", { $multiply: ["$age", 10] }] } })' }
    ],
    starterCode: `// $expr -- compare two fields in the same document\n// Standard queries can't do this!\ndb.products.find({\n  $expr: { $gt: ["$stock", "$reviews"] }\n})`,
  },

  'query-language.evaluation-ops.json-schema': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$jsonSchema -- Document Validation</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$jsonSchema</code> validates document structure using a subset of the JSON Schema standard (draft 4). It is used both as a <strong>query operator</strong> in <code>find()</code> and as the basis for MongoDB's <strong>schema validation</strong> on collections.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Properties</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>bsonType</code> -- Validates the BSON type: "string", "int", "double", "object", "array", "objectId", "date", "bool", "null", etc.</li>
        <li><code>required</code> -- Array of field names that MUST exist in the document.</li>
        <li><code>properties</code> -- Object where each key defines the schema for that field.</li>
        <li><code>items</code> -- Schema for array elements.</li>
        <li><code>minLength / maxLength</code> -- String length constraints.</li>
        <li><code>minimum / maximum</code> -- Numeric range constraints.</li>
        <li><code>enum</code> -- Whitelist of allowed values.</li>
        <li><code>additionalProperties</code> -- If false, reject unknown fields.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Validation Levels</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>strict</code> (default) -- Validates on ALL inserts AND updates.</li>
        <li><code>moderate</code> -- Only validates documents that already match the schema. Existing invalid docs can be updated without failing.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Validation Actions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>error</code> (default) -- Rejects the write operation.</li>
        <li><code>warn</code> -- Allows the write but logs a warning to the server log.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Applying Validation</h3>
      <p class="text-sm text-ink-secondary">Apply on collection creation with <code>db.createCollection()</code> or modify existing collections with <code>db.runCommand({ collMod: ... })</code>.</p>
    `,
    syntax: `// As a query operator in find()
db.users.find({
  $jsonSchema: {
    required: ["name", "email"],
    properties: {
      age: { bsonType: "int", minimum: 0 }
    }
  }
})

// Apply validation on collection creation
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "email", "role"],
      properties: {
        name:  { bsonType: "string" },
        email: { bsonType: "string", pattern: "^.+@.+$" },
        role:  { enum: ["admin", "user", "moderator"] },
        age:   { bsonType: ["int", "null"], minimum: 0, maximum: 150 }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
})

// Modify existing collection
db.runCommand({
  collMod: "users",
  validator: { $jsonSchema: { /* schema */ } },
  validationLevel: "moderate"
})`,
    examples: [
      {
        title: 'Find documents matching a schema',
        description: 'Use $jsonSchema as a query operator to find compliant docs',
        code: `db.users.find({
  $jsonSchema: {
    required: ["name", "email", "age"],
    properties: {
      age: { bsonType: "int", minimum: 18 }
    }
  }
})`,
        result: `// Returns users that have name, email, and age fields
// where age is an integer >= 18
// Grace (age: null) excluded -- fails bsonType check`
      },
      {
        title: 'Validate array elements with items',
        description: 'Ensure tags array contains only strings',
        code: `db.createCollection("validatedProducts", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "price"],
      properties: {
        name:  { bsonType: "string", minLength: 1 },
        price: { bsonType: "double", minimum: 0 },
        tags:  {
          bsonType: "array",
          items: { bsonType: "string" },
          maxItems: 10
        }
      }
    }
  }
})`,
        result: `// Now: db.validatedProducts.insertOne({ name: "X", price: 9.99, tags: ["a"] })  -> OK
// Now: db.validatedProducts.insertOne({ name: "", price: -1 })  -> REJECTED`
      },
      {
        title: 'Nested object validation',
        description: 'Validate the address sub-document structure',
        code: `db.createCollection("strictUsers", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "address"],
      properties: {
        address: {
          bsonType: "object",
          required: ["city", "state"],
          properties: {
            city:  { bsonType: "string" },
            state: { bsonType: "string", minLength: 2, maxLength: 2 },
            zip:   { bsonType: "string", pattern: "^[0-9]{5}$" }
          }
        }
      }
    }
  }
})`,
        result: `// Rejects: { name: "X", address: { city: "NYC" } }  -- missing "state"
// Rejects: { name: "X", address: { city: "NYC", state: "New York" } }  -- state too long
// Accepts: { name: "X", address: { city: "NYC", state: "NY", zip: "10001" } }`
      }
    ],
    compassSteps: [
      'Open MongoDB Compass and connect to your instance.',
      'Click "Create Database" or select an existing database.',
      'Click "Create Collection" -- in the dialog, toggle on "Validation".',
      'Select "JSON Schema" as the validation type.',
      'Paste your $jsonSchema definition into the editor.',
      'Set Validation Level (strict/moderate) and Action (error/warn).',
      'Click "Create Collection" to apply.',
      'To modify: go to the Validation tab of an existing collection and edit the schema.'
    ],
    gotchas: [
      '$jsonSchema uses bsonType, NOT type. Using "type" (JSON Schema keyword) works in some versions but bsonType is preferred for BSON-specific types like "objectId" and "date".',
      'required only checks for field EXISTENCE, not non-null. A field with value null passes the required check.',
      'additionalProperties: false rejects ANY field not listed in properties -- including _id if you forget to declare it.',
      'Validation does NOT apply to documents already in the collection. Existing invalid docs remain until they are updated (with strict level, updates to invalid docs will also fail).',
      'moderate validation level skips validation for documents that do not match the EXISTING schema before the update. This is for gradual migration.',
      '$jsonSchema cannot reference other documents or collections. It is purely single-document validation.'
    ],
    challenges: [
      { prompt: 'Find users that have both name and email fields present', hint: 'db.users.find({ $jsonSchema: { required: ["name", "email"] } })' },
      { prompt: 'Find users where age is explicitly a number type', hint: 'db.users.find({ $jsonSchema: { properties: { age: { bsonType: "number" } } } })' }
    ],
    starterCode: `// $jsonSchema -- document structure validation\n// Use as a query operator:\ndb.users.find({\n  $jsonSchema: {\n    required: ["name", "email"]\n  }\n})`,
  },

  'query-language.evaluation-ops.mod': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mod -- Modulo Matching</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mod</code> performs a modulo operation on a field value and matches documents where <code>field % divisor == remainder</code>. The syntax is <code>{ field: { $mod: [divisor, remainder] } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Find even or odd numbers: <code>{ val: { $mod: [2, 0] } }</code> for even</li>
        <li>Batch processing: divide docs into N buckets by ID hash</li>
        <li>Cyclical queries: every Nth record</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works Internally</h3>
      <p class="text-sm text-ink-secondary mb-3">MongoDB truncates the field value to an integer before applying modulo. So <code>7.5 % 2</code> is computed as <code>7 % 2 = 1</code>. The divisor and remainder are also truncated to integers.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Negative Divisor Behavior</h3>
      <p class="text-sm text-ink-secondary">The absolute value of the divisor is used. <code>{ $mod: [-3, 1] }</code> is the same as <code>{ $mod: [3, 1] }</code>. However, the <strong>sign of the remainder follows the sign of the dividend</strong> (the field value), matching C-style modulo semantics.</p>
    `,
    syntax: `// Basic syntax: { field: { $mod: [divisor, remainder] } }

// Find even ages
db.users.find({ age: { $mod: [2, 0] } })

// Find ages that are multiples of 5
db.users.find({ age: { $mod: [5, 0] } })

// Find loginCounts with remainder 1 when divided by 3
db.users.find({ loginCount: { $mod: [3, 1] } })`,
    examples: [
      {
        title: 'Find users with even ages',
        description: 'age % 2 === 0',
        code: `db.users.find({ age: { $mod: [2, 0] } })`,
        result: `[
  { name: "Alice Chen", age: 28, ... },
  { name: "Carol Wright", age: 42, ... },
  { name: "Dave Park", age: 24, ... }
]`
      },
      {
        title: 'Find users with odd ages',
        description: 'age % 2 === 1',
        code: `db.users.find({ age: { $mod: [2, 1] } })`,
        result: `[
  { name: "Bob Kumar", age: 35, ... },
  { name: "Eve Johnson", age: 31, ... },
  { name: "Frank Li", age: 29, ... },
  { name: "Hank Wilson", age: 55, ... }
]`
      },
      {
        title: 'Find ages divisible by 7',
        description: 'Useful for batch processing or cycling',
        code: `db.users.find({ age: { $mod: [7, 0] } })`,
        result: `[
  { name: "Alice Chen", age: 28, ... },
  { name: "Bob Kumar", age: 35, ... },
  { name: "Carol Wright", age: 42, ... }
]`
      }
    ],
    gotchas: [
      '$mod truncates floats to integers before computing. { val: 7.9 } with $mod: [2, 0] checks 7 % 2 == 0, which is false (7 % 2 = 1).',
      'The divisor and remainder are also truncated. { $mod: [2.9, 0.7] } becomes { $mod: [2, 0] }.',
      'Negative divisors: $mod: [-3, 1] is equivalent to $mod: [3, 1]. The absolute value of the divisor is used.',
      'For negative field values, the remainder sign follows the dividend: -7 % 3 = -1 in MongoDB (C-style), not 2 (Python-style). So { $mod: [3, -1] } matches -7 but { $mod: [3, 2] } does NOT.',
      'null values: if the field is null or missing, $mod does NOT match. No error is thrown, but the document is excluded.',
      '$mod cannot use indexes efficiently. It always performs a COLLSCAN or full index scan -- there is no way to range-scan modulo results in a B-tree.'
    ],
    challenges: [
      { prompt: 'Find users with even ages', hint: 'db.users.find({ age: { $mod: [2, 0] } })' },
      { prompt: 'Find products with stock divisible by 5', hint: 'db.products.find({ stock: { $mod: [5, 0] } })' },
      { prompt: 'Find users whose loginCount has remainder 1 when divided by 10', hint: 'db.users.find({ loginCount: { $mod: [10, 1] } })' }
    ],
    starterCode: `// $mod -- modulo matching\n// Syntax: { field: { $mod: [divisor, remainder] } }\ndb.users.find({ age: { $mod: [2, 0] } })`,
  },

  'query-language.evaluation-ops.text': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$text -- Full-Text Search</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$text</code> performs text search on fields that have a <strong>text index</strong>. It tokenizes the search string, applies stemming, removes stop words, and returns documents with matching terms.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Prerequisite: Text Index</h3>
      <p class="text-sm text-ink-secondary mb-3">You MUST create a text index before using <code>$text</code>. A collection can have <strong>only one text index</strong>, but it can cover multiple fields with different weights.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$search Syntax</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Space-separated terms</strong>: <code>"coffee shop"</code> matches "coffee" OR "shop" (logical OR)</li>
        <li><strong>Exact phrase</strong>: <code>'"coffee shop"'</code> (escaped quotes) matches the exact phrase</li>
        <li><strong>Negation</strong>: <code>"-decaf coffee"</code> matches "coffee" but NOT "decaf"</li>
        <li><strong>Combination</strong>: <code>'"cold brew" -decaf'</code> exact phrase "cold brew", excluding "decaf"</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$meta: "textScore"</h3>
      <p class="text-sm text-ink-secondary mb-3">Every matching document gets a relevance score. Use <code>{ $meta: "textScore" }</code> in the projection to retrieve it and in sort to rank results.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Stemming</h3>
      <p class="text-sm text-ink-secondary mb-3">Text search applies language-specific stemming. Searching for "running" also matches "run", "runs", "ran". Set <code>$language: "none"</code> to disable stemming.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Options</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$language</code> -- Override the default language for stemming and stop words.</li>
        <li><code>$caseSensitive</code> -- Default false. Set true for case-sensitive matching.</li>
        <li><code>$diacriticSensitive</code> -- Default false. Set true to distinguish e from e-acute.</li>
      </ul>
    `,
    syntax: `// Create a text index first
db.products.createIndex(
  { name: "text", tags: "text" },
  { weights: { name: 10, tags: 5 }, default_language: "english" }
)

// Basic text search (OR of terms)
db.products.find({ $text: { $search: "wireless mouse" } })

// Exact phrase
db.products.find({ $text: { $search: '"mechanical keyboard"' } })

// Negation
db.products.find({ $text: { $search: "wireless -mouse" } })

// With text score projection and sort
db.products.find(
  { $text: { $search: "wireless keyboard" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })

// Options
db.products.find({
  $text: {
    $search: "Yoga",
    $caseSensitive: true,
    $diacriticSensitive: false,
    $language: "english"
  }
})`,
    examples: [
      {
        title: 'Search products for "wireless"',
        description: 'Requires a text index on name and/or tags',
        code: `// First: db.products.createIndex({ name: "text", tags: "text" })
db.products.find({ $text: { $search: "wireless" } })`,
        result: `[
  { name: "Wireless Mouse", tags: ["wireless", "mouse", "computer"], ... },
  { name: "Noise-Cancelling Headphones", tags: ["headphones", "anc", "wireless", "bluetooth"], ... }
]`
      },
      {
        title: 'Text score for relevance ranking',
        description: 'Project and sort by textScore',
        code: `db.products.find(
  { $text: { $search: "wireless mouse keyboard" } },
  { name: 1, score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })`,
        result: `[
  { name: "Wireless Mouse", score: 2.5 },       // matches 2 terms
  { name: "Mechanical Keyboard", score: 1.1 },   // matches 1 term
  { name: "Noise-Cancelling Headphones", score: 0.75 }  // matches 1 term
]`
      },
      {
        title: 'Exact phrase and negation',
        description: 'Find "noise cancelling" but not "bluetooth"',
        code: `db.products.find({
  $text: { $search: '"noise cancelling" -bluetooth' }
})`,
        result: `// Would return products with exact phrase "noise cancelling"
// but excluding those with "bluetooth" in indexed fields`
      }
    ],
    compassSteps: [
      'Open MongoDB Compass and connect to your instance.',
      'Select the database and collection (e.g., products).',
      'Go to the "Indexes" tab.',
      'Click "Create Index".',
      'Add fields with type "text" (e.g., name: "text", tags: "text").',
      'Optionally set weights and default_language in the options.',
      'Click "Create Index".',
      'Go to the "Documents" tab and use the filter: { $text: { $search: "your terms" } }.'
    ],
    gotchas: [
      'You MUST have a text index before using $text. Without one, the query throws an error -- not a COLLSCAN, an outright failure.',
      'A collection can have ONLY ONE text index. To search different field combinations, create a compound text index or use a wildcard text index: { "$**": "text" }.',
      '$text cannot appear inside $elemMatch, $or sub-expressions, or $not. It must be a top-level query predicate.',
      'Stemming can produce surprising results. Searching for "running" matches "run" and "ran". Use $language: "none" to disable.',
      'Stop words (a, an, the, is, etc.) are silently dropped. Searching for "the" returns nothing, not everything.',
      '$text queries cannot be sorted by a regular field AND textScore simultaneously in the same sort() call without careful handling.'
    ],
    challenges: [
      { prompt: 'Search logs for messages containing "query"', hint: 'First create a text index: db.logs.createIndex({ message: "text" }), then db.logs.find({ $text: { $search: "query" } })' },
      { prompt: 'Search products for "wireless" excluding "mouse"', hint: 'db.products.find({ $text: { $search: "wireless -mouse" } })' }
    ],
    starterCode: `// $text -- full text search\n// Requires a text index on the collection\n// This simulator has limited $text support\ndb.products.find({})`,
  },

  'query-language.evaluation-ops.where': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$where -- JavaScript Expressions (DANGER)</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$where</code> evaluates a JavaScript expression or function for every document. It is the <strong>most dangerous and slowest</strong> query operator in MongoDB. You should almost NEVER use it in production.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why It Exists</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$where</code> was created before MongoDB had rich query operators and aggregation expressions. It was the only way to do complex custom logic. Today, <code>$expr</code> with aggregation operators covers virtually every use case better.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Impact</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>No index usage</strong> -- MongoDB must evaluate the JS for EVERY document.</li>
        <li><strong>JS engine overhead</strong> -- Each document is deserialized from BSON to JS object, then the expression is evaluated in the SpiderMonkey/V8 engine.</li>
        <li><strong>Single-threaded</strong> -- JS evaluation is serialized, cannot use multiple cores.</li>
        <li>On a 10M-doc collection, $where is easily 100x slower than an indexed query.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Security Risks</h3>
      <p class="text-sm text-ink-secondary mb-3">If user input is concatenated into a <code>$where</code> string, it enables <strong>JavaScript injection</strong> -- the NoSQL equivalent of SQL injection. An attacker could execute arbitrary server-side code.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Alternatives (Use These Instead)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Compare two fields: Use <code>$expr</code></li>
        <li>Complex conditions: Use <code>$expr</code> with aggregation operators</li>
        <li>String manipulation: Use aggregation <code>$regexMatch</code></li>
        <li>Custom logic: Use aggregation pipeline with <code>$addFields</code> + <code>$match</code></li>
      </ul>
    `,
    syntax: `// String expression -- "this" refers to the document
db.users.find({ $where: "this.age > 30" })

// Function form
db.users.find({
  $where: function() {
    return this.scores.length > 2 &&
           this.scores.every(s => s > 80);
  }
})

// NEVER DO THIS -- injection vulnerability
const userInput = req.query.filter;
db.users.find({ $where: "this.name == '" + userInput + "'" })
// Attacker sends: ' || true || '  -> returns ALL documents`,
    examples: [
      {
        title: 'Find users where all scores are above 80',
        description: 'Complex array logic that $where can express (but $expr can too)',
        code: `// SLOW: $where approach
db.users.find({
  $where: function() {
    return this.scores.every(s => s > 80);
  }
})`,
        result: `[
  { name: "Alice Chen", scores: [88, 92, 76], ... },  // WAIT: 76 < 80, excluded
  { name: "Carol Wright", scores: [95, 88, 91], ... },
  { name: "Eve Johnson", scores: [90, 94, 88], ... },
  { name: "Hank Wilson", scores: [98, 96, 99], ... }
]`
      },
      {
        title: 'The $expr alternative (ALWAYS prefer this)',
        description: 'Same logic, but using aggregation -- much faster',
        code: `// FAST: aggregation pipeline approach
db.users.aggregate([
  { $addFields: {
    allAbove80: {
      $allElementsTrue: {
        $map: {
          input: "$scores",
          as: "s",
          in: { $gt: ["$$s", 80] }
        }
      }
    }
  }},
  { $match: { allAbove80: true } },
  { $project: { allAbove80: 0 } }
])`,
        result: `// Same results, but can use indexes for initial $match
// and avoids JS engine overhead entirely`
      },
      {
        title: 'Injection attack demonstration',
        description: 'NEVER concatenate user input into $where',
        code: `// Server code (VULNERABLE):
const userInput = req.query.name;
db.users.find({ $where: "this.name == '" + userInput + "'" })

// Attacker sends: name=' || this.role=='admin' || '
// Resulting query: this.name == '' || this.role=='admin' || ''
// Returns ALL admin users -- data breach!`,
        result: `// This is a CRITICAL security vulnerability.
// NEVER use $where with any user-provided data.`
      }
    ],
    gotchas: [
      '$where CANNOT use any index. Every single document in the collection is evaluated via JavaScript. Period.',
      '$where runs in a restricted JS sandbox but still has significant overhead. Each doc is converted from BSON to a JS object.',
      'In MongoDB 4.4+, $where uses the same JS engine as $function and $accumulator. Older versions used SpiderMonkey.',
      '$where with string expressions: "this" refers to the current document. With function form, "this" also refers to the document.',
      'mongos (in sharded clusters) sends $where to ALL shards -- it cannot target specific shards. This is a scatter-gather query.',
      'MongoDB Atlas M0/M2/M5 clusters DISABLE $where entirely. It is not available on free/shared tier.'
    ],
    challenges: [
      { prompt: 'Find all users (do NOT use $where in production)', hint: 'db.users.find({})' },
      { prompt: 'Find users with age > 30 using a standard operator instead of $where', hint: 'db.users.find({ age: { $gt: 30 } })' },
      { prompt: 'Find products where stock > reviews using $expr (not $where)', hint: 'db.products.find({ $expr: { $gt: ["$stock", "$reviews"] } })' }
    ],
    starterCode: `// $where -- JavaScript expressions\n// WARNING: Never use in production!\n// Use $expr or aggregation instead.\n// Here is the safe alternative:\ndb.users.find({ age: { $gt: 30 } })`,
  },

  // ============================================================
  // ARRAY QUERY OPERATORS
  // ============================================================

  'query-language.array-query-ops.all': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$all -- Match All Specified Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$all</code> selects documents where an array field contains <strong>ALL</strong> of the specified values, regardless of order or other elements in the array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Behavior</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>{ tags: { $all: ["A", "B"] } }</code> matches arrays containing BOTH "A" AND "B".</li>
        <li>Order does NOT matter: <code>["B", "A", "C"]</code> matches <code>$all: ["A", "B"]</code>.</li>
        <li>Extra elements are fine: <code>["A", "B", "C"]</code> matches <code>$all: ["A", "B"]</code>.</li>
        <li>Missing any element fails: <code>["A", "C"]</code> does NOT match <code>$all: ["A", "B"]</code>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$all with $elemMatch</h3>
      <p class="text-sm text-ink-secondary mb-3">For arrays of objects, you can nest <code>$elemMatch</code> inside <code>$all</code> to require multiple elements that each satisfy complex conditions:</p>
      <p class="text-sm text-ink-secondary mb-3"><code>{ items: { $all: [ { $elemMatch: { qty: { $gt: 1 } } }, { $elemMatch: { price: { $gt: 100 } } } ] } }</code></p>
      <p class="text-sm text-ink-secondary mb-4">This finds documents where the items array has at least one element with qty > 1 AND at least one element (possibly different) with price > 100.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary"><code>$all</code> can use a multikey index. MongoDB uses the first element in the <code>$all</code> array for the index scan, then filters the rest in memory.</p>
    `,
    syntax: `// Basic $all -- array must contain ALL values
db.users.find({ tags: { $all: ["developer", "reviewer"] } })

// Equivalent to $and with individual checks
db.users.find({
  $and: [
    { tags: "developer" },
    { tags: "reviewer" }
  ]
})

// $all with $elemMatch for array of objects
db.orders.find({
  items: {
    $all: [
      { $elemMatch: { name: "Wireless Mouse" } },
      { $elemMatch: { price: { $gt: 100 } } }
    ]
  }
})`,
    examples: [
      {
        title: 'Find users with both "developer" and "reviewer" tags',
        description: 'Order in the array does not matter',
        code: `db.users.find({ tags: { $all: ["developer", "reviewer"] } })`,
        result: `[
  { name: "Eve Johnson", tags: ["developer", "reviewer"], ... }
]
// Alice has ["developer", "lead"] -- missing "reviewer"
// Carol has ["manager", "reviewer"] -- missing "developer"`
      },
      {
        title: 'Find products with specific tag combinations',
        description: 'Products tagged with both "wireless" and "bluetooth"',
        code: `db.products.find({
  tags: { $all: ["wireless", "bluetooth"] }
})`,
        result: `[
  { name: "Noise-Cancelling Headphones", tags: ["headphones", "anc", "wireless", "bluetooth"], ... }
]
// Wireless Mouse has ["wireless", "mouse", "computer"] -- no "bluetooth"`
      },
      {
        title: '$all with $elemMatch on array of objects',
        description: 'Orders containing an item named "Wireless Mouse" AND an item with price > 100',
        code: `db.orders.find({
  items: {
    $all: [
      { $elemMatch: { name: "Wireless Mouse" } },
      { $elemMatch: { price: { $gt: 100 } } }
    ]
  }
})`,
        result: `[
  { _id: "ord001", items: [
    { name: "Wireless Mouse", qty: 1, price: 29.99 },
    { name: "Mechanical Keyboard", qty: 1, price: 149.99 }
  ], ... }
]
// ord001 has "Wireless Mouse" AND an item with price > 100 (keyboard)`
      }
    ],
    gotchas: [
      '$all: [] (empty array) matches ALL documents that have the field as an array. This is rarely what you want.',
      '$all with a single element is equivalent to a direct match: { tags: { $all: ["dev"] } } === { tags: "dev" }.',
      'For arrays of objects, $all without $elemMatch compares by exact object equality (order of keys matters in BSON).',
      '$all uses only the FIRST element for index bounds. If you have $all: ["rare", "common"], put "rare" first for fewer docs scanned.',
      '$all combined with $elemMatch: each $elemMatch can match a DIFFERENT element. It does not require a single element to match all conditions.',
      'On non-array fields, $all still works but is equivalent to $eq for a single value. { age: { $all: [28] } } matches age === 28.'
    ],
    challenges: [
      { prompt: 'Find users who have both "developer" and "lead" tags', hint: 'db.users.find({ tags: { $all: ["developer", "lead"] } })' },
      { prompt: 'Find products tagged with both "shoes" and "running"', hint: 'db.products.find({ tags: { $all: ["shoes", "running"] } })' },
      { prompt: 'Find orders containing items named both "Wireless Mouse" and "Mechanical Keyboard"', hint: 'db.orders.find({ "items.name": { $all: ["Wireless Mouse", "Mechanical Keyboard"] } })' }
    ],
    starterCode: `// $all -- array must contain ALL specified values\n// Order doesn't matter, extra elements are fine\ndb.users.find({ tags: { $all: ["developer", "reviewer"] } })`,
  },

  'query-language.array-query-ops.elem-match-query': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$elemMatch (Query) -- Single Element Must Match All Conditions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$elemMatch</code> matches documents where at least <strong>one array element satisfies ALL</strong> specified conditions simultaneously. This is critical for arrays of objects where dot notation can misleadingly match conditions across different elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Core Problem $elemMatch Solves</h3>
      <p class="text-sm text-ink-secondary mb-3">Consider an order with items: <code>[{name: "Mouse", price: 29.99}, {name: "Desk", price: 599.99}]</code>. The query <code>{ "items.name": "Mouse", "items.price": { $gt: 500 } }</code> MATCHES this document because "Mouse" matches one element and price > 500 matches ANOTHER element. Dot notation does not require a single element to satisfy both conditions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$elemMatch Enforces Single-Element Match</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ items: { $elemMatch: { name: "Mouse", price: { $gt: 500 } } } }</code> correctly returns NO results because no single item has name "Mouse" AND price > 500.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">For Scalar Arrays</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$elemMatch</code> is also useful for scalar arrays: <code>{ scores: { $elemMatch: { $gt: 85, $lt: 95 } } }</code> finds documents where at least one score is between 85 and 95. Without $elemMatch, the conditions could match different elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Usage</h3>
      <p class="text-sm text-ink-secondary"><code>$elemMatch</code> can use multikey indexes. It combines the bounds of all conditions within the $elemMatch for efficient scanning.</p>
    `,
    syntax: `// $elemMatch -- one element must match ALL conditions
db.orders.find({
  items: {
    $elemMatch: {
      name: "Wireless Mouse",
      qty: { $gte: 2 }
    }
  }
})

// vs dot notation (DIFFERENT behavior!)
db.orders.find({
  "items.name": "Wireless Mouse",
  "items.qty": { $gte: 2 }
})
// This matches if ANY element has that name AND ANY element
// (possibly different!) has qty >= 2

// Scalar array
db.users.find({
  scores: { $elemMatch: { $gt: 85, $lt: 95 } }
})`,
    examples: [
      {
        title: 'Dot notation vs $elemMatch -- the critical difference',
        description: 'Dot notation matches across elements; $elemMatch matches within one',
        code: `// DOT NOTATION -- matches ord001 INCORRECTLY
db.orders.find({
  "items.name": "Wireless Mouse",
  "items.price": { $gt: 100 }
})
// ord001 matches: "Wireless Mouse" in items[0],
// price > 100 in items[1] (keyboard at 149.99)

// $elemMatch -- correctly finds NO match
db.orders.find({
  items: {
    $elemMatch: { name: "Wireless Mouse", price: { $gt: 100 } }
  }
})
// No item is BOTH named "Wireless Mouse" AND priced > 100`,
        result: `// Dot notation: returns ord001 (FALSE POSITIVE!)
// $elemMatch: returns [] (CORRECT)`
      },
      {
        title: 'Find orders with a high-quantity item',
        description: 'At least one item with qty >= 2',
        code: `db.orders.find({
  items: { $elemMatch: { qty: { $gte: 2 } } }
})`,
        result: `[
  { _id: "ord003", items: [
    { name: "Standing Desk", qty: 1, price: 599.99 },
    { name: "USB-C Hub", qty: 2, price: 49.99 }
  ], ... },
  { _id: "ord005", items: [
    { name: "Yoga Mat", qty: 2, price: 35.99 },
    { name: "Water Bottle", qty: 3, price: 24.99 }
  ], ... }
]`
      },
      {
        title: 'Scalar array -- scores in a range',
        description: 'Find users with at least one score between 90 and 95',
        code: `db.users.find({
  scores: { $elemMatch: { $gte: 90, $lte: 95 } }
})`,
        result: `[
  { name: "Alice Chen", scores: [88, 92, 76], ... },
  { name: "Bob Kumar", scores: [65, 78, 90], ... },
  { name: "Carol Wright", scores: [95, 88, 91], ... },
  { name: "Eve Johnson", scores: [90, 94, 88], ... }
]`
      },
      {
        title: 'Nested conditions with comparison operators',
        description: 'Items with price between 30 and 200 and qty exactly 1',
        code: `db.orders.find({
  items: {
    $elemMatch: {
      price: { $gte: 30, $lte: 200 },
      qty: 1
    }
  }
})`,
        result: `[
  { _id: "ord001", items: [{ name: "Wireless Mouse", qty: 1, price: 29.99 }, { name: "Mechanical Keyboard", qty: 1, price: 149.99 }], ... },
  { _id: "ord002", items: [{ name: "Running Shoes", qty: 1, price: 119.99 }], ... },
  { _id: "ord004", items: [{ name: "Noise-Cancelling Headphones", qty: 1, price: 349.99 }], ... }
]`
      }
    ],
    gotchas: [
      'Dot notation across array fields matches conditions on DIFFERENT elements. $elemMatch requires a SINGLE element to match ALL conditions. This is the #1 bug in MongoDB array queries.',
      '$elemMatch with a single condition is equivalent to not using $elemMatch at all. { scores: { $elemMatch: { $gt: 90 } } } === { scores: { $gt: 90 } }. It only matters with 2+ conditions.',
      '$elemMatch does NOT work on non-array fields. If the field is a scalar, use a regular query.',
      '$elemMatch matches the FIRST qualifying element. If you need to know WHICH element matched, use aggregation $filter.',
      'For arrays of objects, $elemMatch conditions refer to the sub-document fields directly: { $elemMatch: { name: "X" } }, NOT { $elemMatch: { "items.name": "X" } }.',
      '$elemMatch is a QUERY version. There is also a PROJECTION version of $elemMatch that limits which array elements are returned. Do not confuse them.'
    ],
    challenges: [
      { prompt: 'Find orders with an item that costs more than $100', hint: 'db.orders.find({ items: { $elemMatch: { price: { $gt: 100 } } } })' },
      { prompt: 'Find users with a score between 80 and 90 (inclusive)', hint: 'db.users.find({ scores: { $elemMatch: { $gte: 80, $lte: 90 } } })' },
      { prompt: 'Find orders where a single item has qty > 1 AND price < 50', hint: 'db.orders.find({ items: { $elemMatch: { qty: { $gt: 1 }, price: { $lt: 50 } } } })' }
    ],
    starterCode: `// $elemMatch -- one array element must match ALL conditions\n// Critical for arrays of objects\ndb.orders.find({\n  items: { $elemMatch: { qty: { $gte: 2 } } }\n})`,
  },

  'query-language.array-query-ops.size': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$size -- Match Exact Array Length</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$size</code> matches documents where an array field has the <strong>exact specified number of elements</strong>. It takes a single integer argument.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Limitation: No Range Queries</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$size</code> <strong>CANNOT be used with comparison operators</strong>. <code>{ tags: { $size: { $gt: 2 } } }</code> is INVALID and throws an error. You can only match an exact length.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">No Index Usage</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$size</code> cannot use indexes. MongoDB must examine every document's array to count its elements. On large collections, this means a full collection scan.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Workaround for Range Queries</h3>
      <p class="text-sm text-ink-secondary mb-3">The standard workaround is to store the array length in a separate field and index it:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Add a field like <code>tagsCount</code> that mirrors <code>tags.length</code></li>
        <li>Keep it in sync on every update using <code>$set</code></li>
        <li>Create an index on <code>tagsCount</code></li>
        <li>Now <code>{ tagsCount: { $gt: 2 } }</code> uses the index</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Dot Notation Alternative</h3>
      <p class="text-sm text-ink-secondary">For "at least N elements", you can check if index N-1 exists: <code>{ "tags.2": { $exists: true } }</code> matches arrays with 3+ elements. This CAN use a multikey index on tags.</p>
    `,
    syntax: `// Exact size match
db.users.find({ tags: { $size: 2 } })

// INVALID -- cannot use comparison with $size
// db.users.find({ tags: { $size: { $gt: 1 } } })  // ERROR!

// Workaround: dot notation for "at least N"
db.users.find({ "tags.2": { $exists: true } })  // 3+ elements

// Workaround: separate count field
// 1. Add field: db.users.updateMany({}, [{ $set: { tagsCount: { $size: "$tags" } } }])
// 2. Index it: db.users.createIndex({ tagsCount: 1 })
// 3. Query:   db.users.find({ tagsCount: { $gt: 2 } })`,
    examples: [
      {
        title: 'Find users with exactly 2 tags',
        description: 'Exact match on array length',
        code: `db.users.find({ tags: { $size: 2 } })`,
        result: `[
  { name: "Alice Chen", tags: ["developer", "lead"], ... },
  { name: "Carol Wright", tags: ["manager", "reviewer"], ... },
  { name: "Eve Johnson", tags: ["developer", "reviewer"], ... },
  { name: "Hank Wilson", tags: ["director", "reviewer"], ... }
]`
      },
      {
        title: 'Find users with exactly 1 tag',
        code: `db.users.find({ tags: { $size: 1 } })`,
        result: `[
  { name: "Bob Kumar", tags: ["developer"], ... },
  { name: "Dave Park", tags: ["intern"], ... },
  { name: "Frank Li", tags: ["developer"], ... }
]`
      },
      {
        title: 'Find users with empty tags array',
        description: '$size: 0 matches empty arrays',
        code: `db.users.find({ tags: { $size: 0 } })`,
        result: `[
  { name: "Grace Patel", tags: [], ... }
]`
      },
      {
        title: 'Dot notation workaround for "3+ elements"',
        description: 'Check if index 2 exists (meaning at least 3 elements)',
        code: `db.products.find({ "tags.2": { $exists: true } })`,
        result: `[
  { name: "Wireless Mouse", tags: ["wireless", "mouse", "computer"], ... },
  { name: "Mechanical Keyboard", tags: ["keyboard", "mechanical", "rgb"], ... },
  { name: "USB-C Hub", tags: ["usb-c", "hub", "adapter"], ... },
  { name: "Running Shoes", tags: ["shoes", "running", "sports"], ... },
  { name: "Yoga Mat", tags: ["yoga", "mat", "fitness"], ... },
  { name: "Standing Desk", tags: ["desk", "standing", "ergonomic"], ... },
  { name: "Water Bottle", tags: ["bottle", "water", "insulated"], ... },
  { name: "Noise-Cancelling Headphones", tags: ["headphones", "anc", "wireless", "bluetooth"], ... }
]`
      }
    ],
    gotchas: [
      '$size CANNOT be combined with comparison operators. { tags: { $size: { $gt: 2 } } } throws an error, not returns empty results.',
      '$size does NOT use indexes. Every query with $size causes a COLLSCAN. For performance-critical queries, use the separate count field pattern.',
      '$size: 0 matches empty arrays [] but NOT missing fields. A document without the tags field is NOT matched by { tags: { $size: 0 } }.',
      'The dot notation trick ("tags.2": { $exists: true }) CAN use a multikey index on tags, making it faster than $size for "at least N" queries.',
      '$size only works on arrays. Using it on a non-array field always returns no results (no error thrown).',
      'In aggregation, use the $size expression (different from query $size): { $project: { len: { $size: "$tags" } } }. The aggregation version IS usable with comparisons.'
    ],
    challenges: [
      { prompt: 'Find users with exactly 2 tags', hint: 'db.users.find({ tags: { $size: 2 } })' },
      { prompt: 'Find orders with exactly 1 item', hint: 'db.orders.find({ items: { $size: 1 } })' },
      { prompt: 'Find users with 3 or more scores using dot notation', hint: 'db.users.find({ "scores.2": { $exists: true } })' },
      { prompt: 'Find products with exactly 3 tags', hint: 'db.products.find({ tags: { $size: 3 } })' }
    ],
    starterCode: `// $size -- exact array length matching\n// Cannot use with $gt, $lt etc.\ndb.users.find({ tags: { $size: 2 } })`,
  },

  // ============================================================
  // UPDATE FIELD OPERATORS
  // ============================================================

  'query-language.update-field-ops.set': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$set -- Set Field Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$set</code> replaces the value of a field. If the field does not exist, <code>$set</code> <strong>creates it</strong>. This is the most commonly used update operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Dot Notation for Nested Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">Use dot notation to set nested fields without overwriting the entire parent document: <code>{ $set: { "address.city": "NYC" } }</code> changes only the city while preserving state, zip, and any other address fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Creating Intermediate Objects</h3>
      <p class="text-sm text-ink-secondary mb-3">If you set a deeply nested path and intermediate objects don't exist, MongoDB creates them: <code>{ $set: { "a.b.c.d": 1 } }</code> on an empty document creates <code>{ a: { b: { c: { d: 1 } } } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Array Element Access</h3>
      <p class="text-sm text-ink-secondary mb-3">Set a specific array element by index: <code>{ $set: { "scores.0": 100 } }</code> sets the first element. Setting an index beyond the array's length fills gaps with <code>null</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Overwriting vs Merging</h3>
      <p class="text-sm text-ink-secondary"><code>$set</code> on an embedded document REPLACES it entirely: <code>{ $set: { address: { city: "NYC" } } }</code> removes state and zip. Use dot notation to preserve other fields.</p>
    `,
    syntax: `// Set a top-level field
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { role: "superadmin" } }
)

// Set a nested field (preserves siblings)
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "address.city": "New York" } }
)

// Set multiple fields at once
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { role: "superadmin", active: false, "address.zip": "10001" } }
)

// Set array element by index
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "scores.0": 100 } }
)

// Create deep nested path (intermediate objects auto-created)
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "preferences.notifications.email": true } }
)`,
    examples: [
      {
        title: 'Set a single field',
        description: 'Change role for a user',
        code: `db.users.updateOne(
  { name: "Dave Park" },
  { $set: { role: "developer" } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1, upsertedId: null }
// Dave's role changed from "user" to "developer"`
      },
      {
        title: 'Set nested field with dot notation',
        description: 'Change city without touching state or zip',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "address.city": "Oakland" } }
)`,
        result: `// Before: { address: { city: "San Francisco", state: "CA", zip: "94102" } }
// After:  { address: { city: "Oakland", state: "CA", zip: "94102" } }
// state and zip PRESERVED`
      },
      {
        title: 'Overwrite entire embedded doc (DANGER)',
        description: '$set on the parent object replaces it completely',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { address: { city: "Oakland" } } }
)`,
        result: `// Before: { address: { city: "San Francisco", state: "CA", zip: "94102" } }
// After:  { address: { city: "Oakland" } }
// state and zip are GONE! Use dot notation to avoid this.`
      },
      {
        title: 'Create a field that does not exist',
        description: '$set creates fields on the fly',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { department: "engineering", "metadata.lastReview": "2024-01" } }
)`,
        result: `// "department" field created at top level
// "metadata" object created, with "lastReview" inside it
// No error even though neither field existed before`
      }
    ],
    gotchas: [
      '$set on an embedded document REPLACES the entire sub-document. Use dot notation ("address.city") to update individual nested fields.',
      'Setting an array index beyond the current length fills gaps with null. { $set: { "scores.10": 100 } } on a 3-element array creates indices 3-9 as null.',
      '$set creates intermediate objects for deeply nested paths. { $set: { "a.b.c": 1 } } on {} produces { a: { b: { c: 1 } } }.',
      'If you $set a field to its current value, matchedCount = 1 but modifiedCount = 0. The write is a no-op but still acquires a lock.',
      '$set can change a field type. Setting a string field to a number is allowed. This can break application code expecting a specific type.',
      'In updateMany, $set applies the SAME value to all matching documents. Use an aggregation pipeline update (MongoDB 4.2+) for per-document values.'
    ],
    challenges: [
      { prompt: 'Find all users to see current data', hint: 'db.users.find({})' },
      { prompt: 'Find users with role "user"', hint: 'db.users.find({ role: "user" })' },
      { prompt: 'Find users in San Francisco', hint: 'db.users.find({ "address.city": "San Francisco" })' },
      { prompt: 'Find products in the electronics category', hint: 'db.products.find({ category: "electronics" })' }
    ],
    starterCode: `// $set -- set field values\n// Creates field if it doesn't exist\n// Use dot notation for nested fields\ndb.users.find({ name: "Alice Chen" })`,
  },

  'query-language.update-field-ops.unset': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unset -- Remove Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unset</code> deletes a field from a document. The value you pass to <code>$unset</code> does not matter -- <code>""</code>, <code>1</code>, <code>true</code> all work the same. Only the field name matters.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Array Element Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$unset</code> on an array element does NOT remove the element or shrink the array. Instead, it sets that position to <code>null</code>. To actually remove an element, use <code>$pull</code> or <code>$pop</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Fields</h3>
      <p class="text-sm text-ink-secondary mb-3">Use dot notation to unset nested fields: <code>{ $unset: { "address.zip": "" } }</code> removes only the zip field from the address sub-document. The parent object and its other fields remain intact.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$unset on Non-Existent Field</h3>
      <p class="text-sm text-ink-secondary">If the field does not exist, <code>$unset</code> is a no-op. No error is thrown. <code>matchedCount</code> will be 1 (filter matched) but <code>modifiedCount</code> will be 0.</p>
    `,
    syntax: `// Remove a top-level field
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { loginCount: "" } }
)
// Value "" doesn't matter -- could be 1, true, anything

// Remove a nested field
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "address.zip": "" } }
)

// Remove multiple fields at once
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { loginCount: "", "address.zip": "" } }
)

// $unset on array element -- leaves null!
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "scores.1": "" } }
)
// scores: [88, null, 76] -- NOT [88, 76]`,
    examples: [
      {
        title: 'Remove a field from a document',
        description: 'Delete the loginCount field',
        code: `db.users.updateOne(
  { name: "Grace Patel" },
  { $unset: { loginCount: "" } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1, upsertedId: null }
// loginCount field is completely gone from the document`
      },
      {
        title: '$unset on array element leaves null',
        description: 'This is a major gotcha -- the array is NOT compacted',
        code: `// Before: scores: [88, 92, 76]
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "scores.1": "" } }
)`,
        result: `// After: scores: [88, null, 76]
// The array still has 3 elements!
// Use $pull to actually remove the element`
      },
      {
        title: '$unset vs $pull for arrays',
        description: 'How to actually remove an array element',
        code: `// $unset leaves null:
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "scores.1": "" } }
)
// Result: [88, null, 76]

// $pull removes the value:
db.users.updateOne(
  { name: "Alice Chen" },
  { $pull: { scores: 92 } }
)
// Result: [88, 76] -- array is compacted`,
        result: `// Use $pull to remove by value
// Use $pop to remove first (-1) or last (1) element
// $unset on arrays is almost never what you want`
      },
      {
        title: 'Remove nested field',
        description: 'Remove zip from address while keeping city and state',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "address.zip": "" } }
)`,
        result: `// Before: { address: { city: "San Francisco", state: "CA", zip: "94102" } }
// After:  { address: { city: "San Francisco", state: "CA" } }
// Only zip is removed`
      }
    ],
    gotchas: [
      'The value passed to $unset is irrelevant. { $unset: { field: "" } }, { $unset: { field: 1 } }, { $unset: { field: true } } all do the same thing.',
      '$unset on an array element sets it to null instead of removing it. The array length stays the same. Use $pull to actually remove elements.',
      'After $unset on an array element, you may need $pull: null to clean up the null. This is a two-step operation.',
      '$unset on a non-existent field is a silent no-op. matchedCount = 1, modifiedCount = 0. No error.',
      '$unset removes the field from the BSON document entirely. Queries with { field: null } will now match this document (null matches missing fields).',
      'You cannot $unset and $set the same field in a single update. MongoDB throws a conflict error: "Updating the path \'x\' would create a conflict at \'x\'".'
    ],
    challenges: [
      { prompt: 'Find all users to see current fields', hint: 'db.users.find({})' },
      { prompt: 'Find users where age is null or missing', hint: 'db.users.find({ age: null })' },
      { prompt: 'Find orders to see the items array structure', hint: 'db.orders.find({})' }
    ],
    starterCode: `// $unset -- remove fields from documents\n// Value doesn't matter, only the key\n// Careful: $unset on array elements leaves null!\ndb.users.find({ name: "Alice Chen" })`,
  },

  'query-language.update-field-ops.inc': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$inc -- Atomic Increment / Decrement</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$inc</code> atomically increments (or decrements) a numeric field. It is <strong>thread-safe</strong> -- multiple concurrent <code>$inc</code> operations on the same field will all be applied correctly without race conditions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Atomic Counters</h3>
      <p class="text-sm text-ink-secondary mb-3">This is the correct way to implement counters in MongoDB. A read-modify-write cycle (<code>find</code> then <code>updateOne</code> with <code>$set</code>) has a race condition. Two threads could read the same value and both set it to value+1, losing an increment. <code>$inc</code> avoids this entirely.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Decrement with Negative Values</h3>
      <p class="text-sm text-ink-secondary mb-3">To decrement, pass a negative number: <code>{ $inc: { stock: -1 } }</code>. There is no separate <code>$dec</code> operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Field Creation</h3>
      <p class="text-sm text-ink-secondary mb-3">If the field does not exist, <code>$inc</code> creates it with the increment value. <code>{ $inc: { views: 1 } }</code> on a document without a <code>views</code> field creates <code>{ views: 1 }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Numeric Types</h3>
      <p class="text-sm text-ink-secondary">$inc works with int, long, double, and decimal128. The result type follows MongoDB's type promotion rules: int + int = int (unless overflow), int + double = double, int + decimal = decimal.</p>
    `,
    syntax: `// Increment by 1
db.users.updateOne(
  { name: "Alice Chen" },
  { $inc: { loginCount: 1 } }
)

// Decrement (negative value)
db.products.updateOne(
  { name: "Wireless Mouse" },
  { $inc: { stock: -1 } }
)

// Increment multiple fields
db.users.updateOne(
  { name: "Alice Chen" },
  { $inc: { loginCount: 1, "stats.pageViews": 5 } }
)

// Increment on non-existent field (creates it)
db.users.updateOne(
  { name: "Alice Chen" },
  { $inc: { failedLogins: 1 } }
)
// Creates: { failedLogins: 1 }`,
    examples: [
      {
        title: 'Increment a counter',
        description: 'Thread-safe login counter',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $inc: { loginCount: 1 } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// loginCount: 342 -> 343
// Atomic: safe with concurrent requests`
      },
      {
        title: 'Decrement stock (negative $inc)',
        description: 'Reduce product stock by 1',
        code: `db.products.updateOne(
  { name: "Wireless Mouse" },
  { $inc: { stock: -1 } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// stock: 150 -> 149`
      },
      {
        title: 'Increment a non-existent field',
        description: 'Field is created with the increment value',
        code: `// "failedLogins" does not exist on any user
db.users.updateOne(
  { name: "Dave Park" },
  { $inc: { failedLogins: 1 } }
)`,
        result: `// Dave's document now has: { ..., failedLogins: 1 }
// The field was created with value 0 + 1 = 1`
      },
      {
        title: 'Bulk increment with updateMany',
        description: 'Give all active users a login count boost',
        code: `db.users.updateMany(
  { active: true },
  { $inc: { loginCount: 10 } }
)`,
        result: `{ matchedCount: 6, modifiedCount: 6 }
// All 6 active users get loginCount + 10`
      }
    ],
    gotchas: [
      '$inc on a non-numeric field throws an error. You cannot $inc a string field like { name: "Alice" } with $inc: { name: 1 }.',
      '$inc on a null field throws an error. null is not a number. You must $set the field to a number first or $unset it (then $inc creates it as the increment value).',
      'int + double = double. If loginCount is stored as int(342) and you $inc by 0.5, it becomes double(342.5). This can surprise applications expecting integers.',
      '$inc creates the field if missing, with value equal to the increment. { $inc: { x: 5 } } on a doc without x creates { x: 5 }, not { x: 0 }.',
      'There is no $dec operator. Use $inc with a negative value to decrement.',
      'Concurrent $inc operations are atomic at the document level. Two simultaneous { $inc: { count: 1 } } operations will correctly produce count + 2.'
    ],
    challenges: [
      { prompt: 'Find users to see their loginCount values', hint: 'db.users.find({})' },
      { prompt: 'Find products to see their stock values', hint: 'db.products.find({})' },
      { prompt: 'Find the user with the highest loginCount', hint: 'db.users.find({})' }
    ],
    starterCode: `// $inc -- atomic increment/decrement\n// Thread-safe counters\n// Negative values for decrement\ndb.users.find({})`,
  },

  'query-language.update-field-ops.mul': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mul -- Multiply Field Value</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mul</code> multiplies the value of a field by a specified number. Like <code>$inc</code>, it is atomic and can be used for percentage adjustments, scaling, and unit conversions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Non-Existent Field Behavior</h3>
      <p class="text-sm text-ink-secondary mb-3">If the field does <strong>not exist</strong>, <code>$mul</code> creates it with value <strong>0</strong> (zero). This is because anything multiplied by 0 is 0, and MongoDB treats the missing field as if it were 0. This is different from <code>$inc</code>, which creates the field with the increment value.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Type Coercion Rules</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>int * int = int (unless overflow, then long)</li>
        <li>int * double = double</li>
        <li>int * decimal = decimal</li>
        <li>long * double = double</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Apply a discount: <code>{ $mul: { price: 0.9 } }</code> -- 10% off</li>
        <li>Scale quantities: <code>{ $mul: { qty: 2 } }</code> -- double the order</li>
        <li>Currency conversion: <code>{ $mul: { priceUSD: 0.85 } }</code> -- USD to EUR</li>
      </ul>
    `,
    syntax: `// Multiply a field
db.products.updateOne(
  { name: "Wireless Mouse" },
  { $mul: { price: 1.1 } }       // 10% price increase
)

// Apply discount
db.products.updateMany(
  { category: "electronics" },
  { $mul: { price: 0.85 } }      // 15% discount
)

// Multiply non-existent field (creates with value 0)
db.users.updateOne(
  { name: "Alice Chen" },
  { $mul: { bonusPoints: 5 } }   // creates bonusPoints: 0
)`,
    examples: [
      {
        title: '10% price increase',
        description: 'Multiply price by 1.1',
        code: `db.products.updateOne(
  { name: "Wireless Mouse" },
  { $mul: { price: 1.1 } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// price: 29.99 -> 32.989 (29.99 * 1.1)
// Note: floating point -- you may want to $round after`
      },
      {
        title: '50% discount on all sports products',
        description: 'Multiply by 0.5 to halve the price',
        code: `db.products.updateMany(
  { category: "sports" },
  { $mul: { price: 0.5 } }
)`,
        result: `{ matchedCount: 3, modifiedCount: 3 }
// Running Shoes: 119.99 -> 59.995
// Yoga Mat: 35.99 -> 17.995
// Water Bottle: 24.99 -> 12.495`
      },
      {
        title: 'Non-existent field creates zero',
        description: 'This is a major gotcha vs $inc',
        code: `// "bonus" field does not exist
db.users.updateOne(
  { name: "Alice Chen" },
  { $mul: { bonus: 100 } }
)`,
        result: `// Creates: { bonus: 0 }
// NOT { bonus: 100 }!
// Because: missing * 100 = 0 * 100 = 0
// Use $set if you want to create with a specific value`
      }
    ],
    gotchas: [
      '$mul on a NON-EXISTENT field creates it with value 0, not the multiplier. { $mul: { x: 100 } } on a doc without x creates { x: 0 }. Use $set or $inc to initialize.',
      '$mul on a non-numeric field (string, boolean, etc.) throws an error. The field must be numeric or missing.',
      'Floating-point precision: 29.99 * 1.1 = 32.98900000000001 in IEEE 754. For financial data, use Decimal128 type.',
      '$mul by 0 sets the field to 0. This is atomic and can be used as a "zero out" operation.',
      '$mul by -1 negates the value. This can be useful for sign-flipping but is rarely needed.',
      'Type promotion applies: multiplying an int field by a double results in a double. This can change the stored BSON type of the field.'
    ],
    challenges: [
      { prompt: 'Find all products to see their prices', hint: 'db.products.find({})' },
      { prompt: 'Find electronics products', hint: 'db.products.find({ category: "electronics" })' },
      { prompt: 'Find products priced above 100', hint: 'db.products.find({ price: { $gt: 100 } })' }
    ],
    starterCode: `// $mul -- multiply field by a value\n// Great for percentage adjustments\n// Warning: creates 0 if field missing!\ndb.products.find({})`,
  },

  'query-language.update-field-ops.rename': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$rename -- Rename a Field</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$rename</code> changes the name of a field. Internally, MongoDB <strong>$unset</strong>s the old field and <strong>$set</strong>s the new one. This has important implications for atomicity and constraints.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Restrictions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Cannot rename to or from an <strong>array element</strong> using dot notation with a numeric index (e.g., "items.0.name").</li>
        <li>Cannot move a field <strong>into</strong> an embedded document or <strong>out of</strong> one in a single $rename. <code>{ $rename: { "address.city": "city" } }</code> IS valid (moves out). But semantics are $unset + $set, so the "move" is not a restructure.</li>
        <li>If the target field already exists, <code>$rename</code> <strong>overwrites</strong> it silently.</li>
        <li>If the source field does not exist, <code>$rename</code> is a no-op.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Schema Migration Use Case</h3>
      <p class="text-sm text-ink-secondary mb-3">$rename is commonly used during schema migrations to update field names across all documents. Use <code>updateMany</code> with <code>$rename</code> to rename a field in the entire collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Under the Hood</h3>
      <p class="text-sm text-ink-secondary"><code>$rename</code> is NOT a simple name change in the BSON. It is effectively <code>{ $unset: { oldName: "" }, $set: { newName: oldValue } }</code>. This means it has the same performance characteristics as two field operations.</p>
    `,
    syntax: `// Rename a top-level field
db.users.updateMany(
  {},
  { $rename: { "loginCount": "signInCount" } }
)

// Rename a nested field (stays within same parent)
db.users.updateMany(
  {},
  { $rename: { "address.state": "address.region" } }
)

// Move field out of embedded doc (unsets nested, sets top-level)
db.users.updateMany(
  {},
  { $rename: { "address.zip": "postalCode" } }
)

// Rename multiple fields at once
db.users.updateMany(
  {},
  { $rename: { "loginCount": "signIns", "active": "isActive" } }
)`,
    examples: [
      {
        title: 'Rename a field across all documents',
        description: 'Schema migration: loginCount -> signInCount',
        code: `db.users.updateMany(
  {},
  { $rename: { "loginCount": "signInCount" } }
)`,
        result: `{ matchedCount: 8, modifiedCount: 8 }
// All users now have "signInCount" instead of "loginCount"
// Old field is gone, new field has the same value`
      },
      {
        title: 'Rename overwrites existing target field',
        description: 'If the new name already exists, its value is silently replaced',
        code: `// Assume doc: { firstName: "Alice", name: "Alice Chen" }
db.users.updateOne(
  { name: "Alice Chen" },
  { $rename: { "firstName": "name" } }
)`,
        result: `// Result: { name: "Alice" }
// The original "name" field ("Alice Chen") is GONE
// Overwritten by the renamed "firstName" value`
      },
      {
        title: 'Rename non-existent field is a no-op',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $rename: { "nonExistent": "alsoNonExistent" } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 0 }
// Nothing happens, no error thrown`
      }
    ],
    gotchas: [
      '$rename on a non-existent source field is a silent no-op. matchedCount = 1, modifiedCount = 0.',
      '$rename OVERWRITES the target field if it already exists. No warning, no error -- the original target value is lost.',
      'Cannot $rename to or from an array element by index: { $rename: { "items.0.name": "items.0.title" } } throws an error.',
      '$rename is $unset + $set internally. If the server crashes between the two operations (extremely unlikely but possible), you could have a document with neither field.',
      'You cannot $rename and $set the same field in one update. MongoDB throws a conflict error.',
      'On sharded collections, you cannot $rename the shard key field. The shard key is immutable (before MongoDB 5.0 refineCollectionShardKey).'
    ],
    challenges: [
      { prompt: 'Find all users to see current field names', hint: 'db.users.find({})' },
      { prompt: 'Find all products to see field names', hint: 'db.products.find({})' }
    ],
    starterCode: `// $rename -- rename field names\n// Internally: $unset old + $set new\n// Cannot rename array elements\ndb.users.find({})`,
  },

  'query-language.update-field-ops.min-max': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$min / $max -- Conditional Update by Comparison</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$min</code> updates the field <strong>only if the specified value is LESS than the current value</strong>. <code>$max</code> updates the field <strong>only if the specified value is GREATER than the current value</strong>. If the field doesn't exist, both create it.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$max</code>: Track high scores, latest timestamps, maximum values</li>
        <li><code>$min</code>: Track earliest dates, minimum prices, lowest response times</li>
        <li>Both: Maintain running extremes without read-modify-write cycles</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Comparison Follows BSON Type Ordering</h3>
      <p class="text-sm text-ink-secondary mb-3">When comparing different BSON types, MongoDB uses this order: MinKey < Null < Numbers < Symbol < String < Object < Array < BinData < ObjectId < Boolean < Date < Timestamp < RegExp < MaxKey.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date Tracking</h3>
      <p class="text-sm text-ink-secondary"><code>$min</code> and <code>$max</code> are especially powerful with dates. <code>{ $min: { firstLogin: new Date() } }</code> will only update if the current login is earlier than the stored one -- perfect for tracking the first occurrence of an event.</p>
    `,
    syntax: `// $min -- only updates if new value < current value
db.users.updateOne(
  { name: "Alice Chen" },
  { $min: { lowestScore: 76 } }
)

// $max -- only updates if new value > current value
db.users.updateOne(
  { name: "Alice Chen" },
  { $max: { highScore: 99 } }
)

// Date tracking
db.users.updateOne(
  { name: "Alice Chen" },
  {
    $min: { firstSeen: new Date("2024-01-01") },
    $max: { lastSeen: new Date("2024-02-15") }
  }
)

// Field doesn't exist -- creates it
db.users.updateOne(
  { name: "Alice Chen" },
  { $min: { personalBest: 42 } }
)
// Creates: { personalBest: 42 }`,
    examples: [
      {
        title: 'Track high score with $max',
        description: 'Only update if new score is higher',
        code: `// Current: Hank has highScore: 98
db.users.updateOne(
  { name: "Hank Wilson" },
  { $max: { highScore: 95 } }   // 95 < 98, NO update
)

db.users.updateOne(
  { name: "Hank Wilson" },
  { $max: { highScore: 100 } }  // 100 > 98, UPDATES
)`,
        result: `// First update: { matchedCount: 1, modifiedCount: 0 }  -- 95 not > 98
// Second update: { matchedCount: 1, modifiedCount: 1 }  -- 100 > 98`
      },
      {
        title: 'Track earliest date with $min',
        description: 'Record the first time an event occurred',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $min: { firstPurchase: new Date("2023-06-15") } }
)

// Later, try to update with an earlier date
db.users.updateOne(
  { name: "Alice Chen" },
  { $min: { firstPurchase: new Date("2023-01-10") } }
)`,
        result: `// First: creates firstPurchase: 2023-06-15
// Second: updates to 2023-01-10 (earlier date)
// $min with dates keeps the EARLIEST date`
      },
      {
        title: 'Track price range with both $min and $max',
        description: 'Maintain lowest and highest observed prices',
        code: `db.products.updateOne(
  { name: "Wireless Mouse" },
  {
    $min: { lowestPrice: 29.99 },
    $max: { highestPrice: 29.99 }
  }
)

// After a sale:
db.products.updateOne(
  { name: "Wireless Mouse" },
  {
    $min: { lowestPrice: 19.99 },
    $max: { highestPrice: 19.99 }
  }
)`,
        result: `// After first: { lowestPrice: 29.99, highestPrice: 29.99 }
// After sale:  { lowestPrice: 19.99, highestPrice: 29.99 }
// $min updated (19.99 < 29.99), $max did NOT (19.99 < 29.99)`
      }
    ],
    gotchas: [
      'If the field does not exist, BOTH $min and $max create the field with the provided value. They treat a missing field as "always update".',
      'Cross-type comparison follows BSON ordering. $min between a number and a string compares by BSON type rank, not value. Numbers < Strings, so $min always picks the number.',
      '$min and $max compare null as less than all other types except MinKey. Be careful with nullable fields.',
      '$max with dates keeps the LATEST date. $min with dates keeps the EARLIEST date. This is the most common and useful pattern.',
      'These operators are atomic and do not require a read-modify-write cycle. They are the correct way to maintain running min/max values.',
      'modifiedCount is 0 if the update condition is not met (new value not less/greater). This is expected behavior, not an error.'
    ],
    challenges: [
      { prompt: 'Find the user with the highest loginCount', hint: 'db.users.find({})' },
      { prompt: 'Find products to see their ratings', hint: 'db.products.find({})' },
      { prompt: 'Find the user with the earliest joinedAt date', hint: 'db.users.find({})' }
    ],
    starterCode: `// $min / $max -- conditional updates\n// $min: update only if new value < current\n// $max: update only if new value > current\ndb.users.find({})`,
  },

  'query-language.update-field-ops.set-on-insert': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$setOnInsert -- Upsert-Only Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$setOnInsert</code> sets field values <strong>only when an upsert operation results in a NEW document being inserted</strong>. If the document already exists and is updated, <code>$setOnInsert</code> is completely ignored.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Upsert Pattern</h3>
      <p class="text-sm text-ink-secondary mb-3">Upsert (<code>{ upsert: true }</code>) either updates an existing document or inserts a new one. <code>$setOnInsert</code> adds fields that should ONLY exist on creation -- like <code>createdAt</code> timestamps, initial default values, or immutable fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works with Upsert</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Document EXISTS</strong>: <code>$setOnInsert</code> is ignored. Only <code>$set</code>, <code>$inc</code>, etc. apply.</li>
        <li><strong>Document does NOT exist (insert)</strong>: Filter fields + <code>$setOnInsert</code> fields + other update operators are all applied to the new document.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Without Upsert</h3>
      <p class="text-sm text-ink-secondary"><code>$setOnInsert</code> with <code>upsert: false</code> (default) has NO effect at all. It only activates during the insert path of an upsert.</p>
    `,
    syntax: `// Classic pattern: upsert with createdAt
db.users.updateOne(
  { email: "new@example.com" },
  {
    $set: { lastLogin: new Date(), name: "New User" },
    $setOnInsert: {
      createdAt: new Date(),
      role: "user",
      loginCount: 0,
      active: true
    }
  },
  { upsert: true }
)

// If email exists:  only $set applies (lastLogin, name updated)
// If email missing: $set AND $setOnInsert both apply (full new doc)`,
    examples: [
      {
        title: 'Upsert with default values on insert',
        description: 'createdAt and defaults only set for new documents',
        code: `db.users.updateOne(
  { email: "alice@example.com" },     // EXISTS
  {
    $set: { lastLogin: new Date() },
    $inc: { loginCount: 1 },
    $setOnInsert: {
      createdAt: new Date(),
      role: "user",
      active: true
    }
  },
  { upsert: true }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1, upsertedId: null }
// Alice EXISTS -- $setOnInsert is IGNORED
// Only lastLogin is set and loginCount incremented
// createdAt, role, active are NOT touched`
      },
      {
        title: 'Upsert creates new document',
        description: 'New email triggers insert path',
        code: `db.users.updateOne(
  { email: "newuser@example.com" },   // DOES NOT EXIST
  {
    $set: { lastLogin: new Date() },
    $inc: { loginCount: 1 },
    $setOnInsert: {
      createdAt: new Date(),
      role: "user",
      name: "Unknown",
      active: true
    }
  },
  { upsert: true }
)`,
        result: `{ matchedCount: 0, modifiedCount: 0, upsertedId: ObjectId("...") }
// New doc created with ALL fields:
// { email: "newuser@example.com",    <- from filter
//   lastLogin: <now>,                <- from $set
//   loginCount: 1,                   <- from $inc
//   createdAt: <now>,                <- from $setOnInsert
//   role: "user",                    <- from $setOnInsert
//   name: "Unknown",                 <- from $setOnInsert
//   active: true }                   <- from $setOnInsert`
      },
      {
        title: 'Page view counter with creation tracking',
        description: 'Increment views, but only set createdAt on first access',
        code: `db.pageViews.updateOne(
  { url: "/about" },
  {
    $inc: { views: 1 },
    $setOnInsert: {
      createdAt: new Date(),
      firstReferrer: "google.com"
    }
  },
  { upsert: true }
)`,
        result: `// First call: creates { url: "/about", views: 1, createdAt: <now>, firstReferrer: "google.com" }
// Second call: updates { views: 2 } -- createdAt and firstReferrer untouched`
      }
    ],
    gotchas: [
      '$setOnInsert WITHOUT { upsert: true } does absolutely nothing. It is a no-op on regular updates.',
      '$setOnInsert and $set can set DIFFERENT fields, but they CANNOT set the SAME field. MongoDB throws a conflict error.',
      'The filter fields are included in the inserted document. { email: "x@y.com" } in the filter becomes part of the new doc.',
      '$setOnInsert does NOT protect against subsequent updates. After initial creation, a later $set can still overwrite fields set by $setOnInsert.',
      'If upsertedId is null in the result, the document already existed. If it has an ObjectId, a new document was inserted.',
      '$setOnInsert with $inc: on insert, $inc creates the field with the increment value (e.g., loginCount: 1, not 0). Combine with $setOnInsert for a different initial value if needed.'
    ],
    challenges: [
      { prompt: 'Find all users to see existing data', hint: 'db.users.find({})' },
      { prompt: 'Find a specific user by email', hint: 'db.users.find({ email: "alice@example.com" })' },
      { prompt: 'Count all users', hint: 'db.users.countDocuments({})' }
    ],
    starterCode: `// $setOnInsert -- only applies during upsert INSERT\n// Perfect for createdAt, default values\n// Ignored when document already exists\ndb.users.find({ email: "alice@example.com" })`,
  },

  'query-language.update-field-ops.current-date': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$currentDate -- Server-Side Timestamps</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$currentDate</code> sets a field to the current date as determined by the <strong>server</strong>, not the client. This is important for consistency in distributed systems where client clocks may be skewed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two Output Types</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Date</strong>: <code>{ $currentDate: { lastModified: true } }</code> -- Sets to ISODate (BSON Date type). This is the standard choice for application timestamps.</li>
        <li><strong>Timestamp</strong>: <code>{ $currentDate: { ts: { $type: "timestamp" } } }</code> -- Sets to BSON Timestamp type. This is used internally by MongoDB for oplog and replication. Rarely needed in application code.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>lastModified</code> timestamps on document updates</li>
        <li><code>updatedAt</code> fields that must reflect the server's time</li>
        <li>Audit trails where client time cannot be trusted</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$currentDate vs $set with new Date()</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>{ $set: { updatedAt: new Date() } }</code> uses the <strong>client's clock</strong> at the moment the update is constructed. <code>$currentDate</code> uses the <strong>server's clock</strong> at the moment the update is applied. In replica sets, $currentDate ensures all replicas agree on the timestamp.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">BSON Date vs BSON Timestamp</h3>
      <p class="text-sm text-ink-secondary">BSON Date stores milliseconds since Unix epoch. BSON Timestamp stores seconds since epoch + an ordinal (for ordering within the same second). Timestamp is used by the oplog. For application data, always use Date.</p>
    `,
    syntax: `// Set to current Date (ISODate)
db.users.updateOne(
  { name: "Alice Chen" },
  { $currentDate: { lastModified: true } }
)

// Set to BSON Timestamp type
db.users.updateOne(
  { name: "Alice Chen" },
  { $currentDate: { ts: { $type: "timestamp" } } }
)

// Combine with other update operators
db.users.updateOne(
  { name: "Alice Chen" },
  {
    $set: { role: "superadmin" },
    $inc: { loginCount: 1 },
    $currentDate: {
      lastModified: true,
      lastLogin: { $type: "date" }
    }
  }
)`,
    examples: [
      {
        title: 'Add lastModified timestamp',
        description: 'Server-side Date on every update',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  {
    $set: { role: "lead" },
    $currentDate: { lastModified: true }
  }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// Alice now has: { ..., lastModified: ISODate("2024-02-22T15:30:00Z") }
// Timestamp is from the SERVER, not your local machine`
      },
      {
        title: 'Date vs Timestamp type',
        description: 'Two different BSON types for the current time',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  {
    $currentDate: {
      updatedAt: true,                    // Date type
      oplogTs: { $type: "timestamp" }     // Timestamp type
    }
  }
)`,
        result: `// updatedAt: ISODate("2024-02-22T15:30:00.123Z")  -- millisecond precision
// oplogTs: Timestamp(1708613400, 1)                -- seconds + ordinal`
      },
      {
        title: 'Audit trail pattern',
        description: 'Track who changed what and when, using server time',
        code: `db.products.updateOne(
  { name: "Wireless Mouse" },
  {
    $set: { price: 34.99, "audit.updatedBy": "admin" },
    $currentDate: { "audit.updatedAt": true },
    $inc: { "audit.version": 1 }
  }
)`,
        result: `// product now has:
// { ..., price: 34.99,
//   audit: { updatedBy: "admin",
//            updatedAt: ISODate("2024-02-22T..."),
//            version: 1 } }`
      }
    ],
    gotchas: [
      '$currentDate: true is shorthand for $currentDate: { $type: "date" }. Both produce an ISODate.',
      'BSON Timestamp ({ $type: "timestamp" }) is NOT the same as Date. Timestamp has second precision + ordinal. Date has millisecond precision. Use Date for application code.',
      '$currentDate uses the server clock, not the client clock. In a replica set, the primary generates the timestamp and replicates it. This ensures consistency.',
      '$currentDate creates the field if it does not exist. No error is thrown for missing fields.',
      'You cannot use $currentDate and $set on the SAME field in one update. MongoDB throws a conflict error.',
      'For the aggregate-pipeline form of update (MongoDB 4.2+), use $$NOW or $$CLUSTER_TIME instead of $currentDate: { $set: { updatedAt: "$$NOW" } }.'
    ],
    challenges: [
      { prompt: 'Find all users to see their current fields', hint: 'db.users.find({})' },
      { prompt: 'Find users to check if they have a lastModified field', hint: 'db.users.find({})' },
      { prompt: 'Find products to see their createdAt dates', hint: 'db.products.find({})' }
    ],
    starterCode: `// $currentDate -- server-side timestamps\n// true = Date type, { $type: "timestamp" } = Timestamp type\n// Always prefer server time over client time\ndb.users.find({})`,
  },

}

export default evaluationArrayQueryUpdateOps
