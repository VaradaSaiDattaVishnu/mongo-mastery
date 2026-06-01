// Batch 4: Indexes Deep Dive (17) + MongoDB at Scale (55)
// Each lesson keyed by "courseId.moduleId.lessonId"

const batch4 = {

  // ============================================================
  // INDEXES DEEP DIVE (17 lessons)
  // ============================================================

  'query-language.indexes.btree-internals': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">B-Tree Internals</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB indexes are implemented as <strong>B-trees</strong> (specifically B+ trees in WiredTiger). Understanding how they work internally helps you design better indexes and predict query performance.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">B-Tree Structure</h3>
      <p class="text-sm text-ink-secondary mb-4">A B-tree is a self-balancing tree data structure that maintains sorted data and allows searches, insertions, and deletions in <strong>O(log n)</strong> time. Every path from root to leaf has the same length -- this is what makes it "balanced."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Branch Nodes vs Leaf Nodes</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Branch (internal) nodes</strong>: contain keys and pointers to child nodes. They guide the search downward.</li>
        <li><strong>Leaf nodes</strong>: contain the actual index entries (key + pointer to document on disk). In a B+ tree, all data lives in leaves.</li>
        <li><strong>Root node</strong>: the topmost branch node. A search always starts here.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How a Lookup Works</h3>
      <p class="text-sm text-ink-secondary mb-4">To find <code>age: 28</code>, MongoDB starts at the root, compares keys, follows the correct child pointer down through branch nodes, and arrives at the leaf node containing <code>28</code> and the pointer to the document's location on disk. On a 100M document collection with a branching factor of ~500, this takes only about 3-4 node reads.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Size in WiredTiger</h3>
      <p class="text-sm text-ink-secondary">WiredTiger stores each index as a separate file. The index pages are cached in the WiredTiger internal cache (default: 50% of RAM minus 1GB). Hot indexes that fit in cache deliver sub-millisecond lookups.</p>
    `,
    syntax: `// View index sizes
db.users.stats().indexSizes

// View all indexes on a collection
db.users.getIndexes()

// The default _id index is always a B-tree
// { "v": 2, "key": { "_id": 1 }, "name": "_id_" }`,
    examples: [
      {
        title: 'Visualizing B-tree depth',
        description: 'With a branching factor of ~500, very few levels are needed',
        code: `// Branching factor ~500 (typical for WiredTiger)
// Level 0 (root):        1 node
// Level 1:             500 nodes
// Level 2:         250,000 nodes
// Level 3:     125,000,000 leaf entries

// So 125M documents need only 4 levels!
// Each lookup = 4 disk reads (or cache hits)`,
        result: `// 1M docs   -> ~3 levels -> 3 comparisons
// 100M docs -> ~4 levels -> 4 comparisons
// 1B docs   -> ~5 levels -> 5 comparisons`
      },
      {
        title: 'Check index sizes in memory',
        code: `db.users.stats().indexSizes
// or
db.users.totalIndexSize()`,
        result: `{
  "_id_": 36864,
  "email_1": 36864,
  "age_1_role_1": 36864
}
// Sizes in bytes`
      }
    ],
    gotchas: [
      'WiredTiger uses B+ trees specifically, where all values live in leaf nodes and leaves are linked for efficient range scans.',
      'Index pages compete for space in WiredTiger cache. Too many indexes = cache pressure = disk reads = slow queries.',
      'Each index adds overhead to every write: insert, update, and delete must update ALL indexes on the collection.',
      'A B-tree with 100M entries and branching factor 500 needs only ~4 levels. Doubling the data adds at most 1 level.',
      'The _id index is mandatory and cannot be dropped. It is always a B-tree unique index.',
    ],
    challenges: [
      { prompt: 'List all indexes on the users collection', hint: 'db.users.getIndexes()' },
      { prompt: 'How many users are there?', hint: 'db.users.countDocuments({})' },
    ],
    starterCode: `// B-tree internals\n// Every collection has at least one index: _id\ndb.users.getIndexes()`,
  },

  'query-language.indexes.single-field': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Single Field Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">A single field index indexes the values of one field. It is the simplest and most common index type. MongoDB can traverse it in either direction, so <code>{ age: 1 }</code> and <code>{ age: -1 }</code> are functionally equivalent for single-field queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Creating a Single Field Index</h3>
      <p class="text-sm text-ink-secondary mb-4">Use <code>createIndex()</code> with a document specifying the field and sort direction. <code>1</code> = ascending, <code>-1</code> = descending. For single field indexes, direction does not matter for query performance -- MongoDB can walk the B-tree in either direction.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ascending vs Descending</h3>
      <p class="text-sm text-ink-secondary mb-4">Direction only matters for <strong>compound indexes</strong> when sorting on multiple fields. For a single field, <code>{ age: 1 }</code> supports both <code>.sort({ age: 1 })</code> and <code>.sort({ age: -1 })</code> equally well.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Embedded Document Fields</h3>
      <p class="text-sm text-ink-secondary">You can index nested fields with dot notation: <code>createIndex({ "address.city": 1 })</code>. You can also index the entire embedded document: <code>createIndex({ address: 1 })</code>, but this requires exact match on the whole sub-document including field order.</p>
    `,
    syntax: `// Create ascending index on age
db.users.createIndex({ age: 1 })

// Create descending index (same perf for single field)
db.users.createIndex({ age: -1 })

// Index on nested field (dot notation)
db.users.createIndex({ "address.city": 1 })

// Index on entire embedded document
db.users.createIndex({ address: 1 })

// Name your index
db.users.createIndex({ email: 1 }, { name: "email_lookup" })

// Drop an index
db.users.dropIndex("email_lookup")
// or
db.users.dropIndex({ email: 1 })`,
    examples: [
      {
        title: 'Create index and verify',
        code: `db.users.createIndex({ email: 1 })
db.users.getIndexes()`,
        result: `[
  { "v": 2, "key": { "_id": 1 }, "name": "_id_" },
  { "v": 2, "key": { "email": 1 }, "name": "email_1" }
]`
      },
      {
        title: 'Index on nested field',
        code: `db.users.createIndex({ "address.state": 1 })
// Now this query uses the index:
db.users.find({ "address.state": "CA" })`,
        result: `// IXSCAN on address.state_1 instead of COLLSCAN`
      },
      {
        title: 'Auto-generated index names',
        description: 'MongoDB names indexes by concatenating field names and directions',
        code: `db.users.createIndex({ age: 1 })
// Name: "age_1"

db.users.createIndex({ "address.city": -1 })
// Name: "address.city_-1"`,
        result: `// Convention: field_direction_field_direction...
// Max index name length: 128 characters`
      }
    ],
    gotchas: [
      'For single-field indexes, ascending (1) vs descending (-1) makes NO difference for query or sort performance. MongoDB walks the B-tree in either direction.',
      'Indexing an entire embedded document ({ address: 1 }) requires queries to match the ENTIRE sub-document in exact field order. Use dot notation ({ "address.city": 1 }) for individual fields.',
      'Creating an index on a large existing collection can take minutes to hours. In production, use background builds.',
      'Each index consumes disk space and RAM. A collection with 20 indexes will have 20x the write amplification.',
      'Index names have a 128-character limit. Long dotted paths can exceed this -- use the name option.',
    ],
    challenges: [
      { prompt: 'View existing indexes on the users collection', hint: 'db.users.getIndexes()' },
      { prompt: 'Find users in state CA using dot notation', hint: 'db.users.find({ "address.state": "CA" })' },
    ],
    starterCode: `// Single field indexes\n// See what indexes already exist:\ndb.users.getIndexes()`,
  },

  'query-language.indexes.compound-index': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Compound Indexes & The ESR Rule</h2>
      <p class="text-sm text-ink-secondary mb-4">A compound index includes multiple fields in a specific order. The order of fields in the index definition is critical -- it determines which queries the index can support.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Prefix Rule</h3>
      <p class="text-sm text-ink-secondary mb-4">A compound index <code>{ a: 1, b: 1, c: 1 }</code> supports queries on: <code>{ a }</code>, <code>{ a, b }</code>, and <code>{ a, b, c }</code>. It does NOT efficiently support queries on <code>{ b }</code>, <code>{ c }</code>, or <code>{ b, c }</code> alone. The leftmost fields form the "prefix."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The ESR Rule (Equality, Sort, Range)</h3>
      <p class="text-sm text-ink-secondary mb-4">For optimal compound index design, order your fields as:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>E - Equality</strong> fields first (exact match: <code>status: "active"</code>)</li>
        <li><strong>S - Sort</strong> fields next (fields in your <code>.sort()</code>)</li>
        <li><strong>R - Range</strong> fields last (operators like <code>$gt</code>, <code>$lt</code>, <code>$in</code>)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sort Direction in Compound Indexes</h3>
      <p class="text-sm text-ink-secondary">Unlike single-field indexes, direction MATTERS in compound indexes. <code>{ a: 1, b: -1 }</code> supports <code>.sort({ a: 1, b: -1 })</code> and <code>.sort({ a: -1, b: 1 })</code> (full reversal), but NOT <code>.sort({ a: 1, b: 1 })</code>.</p>
    `,
    syntax: `// Create compound index
db.orders.createIndex({ status: 1, createdAt: -1 })

// ESR example: equality + sort + range
db.orders.createIndex({ status: 1, total: 1, createdAt: 1 })
// Supports:
//   find({ status: "active" }).sort({ total: 1 })
//   find({ status: "active", createdAt: { $gt: date } })

// Prefix usage
db.collection.createIndex({ a: 1, b: 1, c: 1 })
// Supports queries on: {a}, {a,b}, {a,b,c}
// Does NOT support: {b}, {c}, {b,c}`,
    examples: [
      {
        title: 'ESR in action',
        description: 'Design an index for: find active orders, sorted by date, in a price range',
        code: `// Query: find({ status: "active", total: { $gt: 50 } })
//        .sort({ createdAt: -1 })

// ESR order:
// E: status (equality)
// S: createdAt (sort)
// R: total (range)
db.orders.createIndex({ status: 1, createdAt: -1, total: 1 })`,
        result: `// This index serves the query with:
// 1. Seek to status="active" (equality)
// 2. Walk in order for createdAt sort (no in-memory sort!)
// 3. Filter total > 50 from index entries (range)`
      },
      {
        title: 'Prefix rule demonstration',
        code: `db.users.createIndex({ role: 1, age: 1, active: 1 })

// Uses index (prefix match):
db.users.find({ role: "admin" })
db.users.find({ role: "admin", age: 28 })
db.users.find({ role: "admin", age: 28, active: true })

// Does NOT use index efficiently:
db.users.find({ age: 28 })           // skips "role"
db.users.find({ active: true })       // skips "role", "age"`,
        result: `// The prefix { role } must be present for the index to be used`
      }
    ],
    gotchas: [
      'The ESR rule is a guideline, not a hard law. Test with explain() -- some queries behave differently with specific data distributions.',
      'A compound index { a: 1, b: 1 } is NOT the same as two single indexes { a: 1 } and { b: 1 }. Compound is almost always better for queries filtering on both fields.',
      'Direction matters for compound sorts. { a: 1, b: -1 } supports sort({ a: 1, b: -1 }) and sort({ a: -1, b: 1 }) but NOT sort({ a: 1, b: 1 }).',
      'MongoDB has a limit of 32 fields in a compound index.',
      '$in is treated as a RANGE operation for ESR purposes, not equality, because it expands to multiple values.',
    ],
    challenges: [
      { prompt: 'Find all delivered orders', hint: 'db.orders.find({ status: "delivered" })' },
      { prompt: 'Find orders by status sorted by total', hint: 'db.orders.find({ status: "delivered" })' },
    ],
    starterCode: `// Compound indexes\n// Explore orders data:\ndb.orders.find({})`,
  },

  'query-language.indexes.multikey': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Multikey Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">When you index a field that contains an array, MongoDB creates a <strong>multikey index</strong> -- a separate index entry for EACH element of the array. This is automatic; you do not need special syntax.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">For a document <code>{ tags: ["wireless", "mouse", "computer"] }</code>, a multikey index on <code>tags</code> creates three index entries, each pointing back to the same document. This allows efficient queries like <code>{ tags: "wireless" }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Compound Multikey Limitation</h3>
      <p class="text-sm text-ink-secondary mb-4">A compound index can include <strong>at most one array field</strong>. MongoDB cannot index <code>{ tags: 1, scores: 1 }</code> if both <code>tags</code> and <code>scores</code> are arrays, because the cross-product would be prohibitively large.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Arrays of Embedded Documents</h3>
      <p class="text-sm text-ink-secondary">You can create multikey indexes on fields within arrays of objects: <code>createIndex({ "items.productId": 1 })</code> indexes the <code>productId</code> field from each element of the <code>items</code> array.</p>
    `,
    syntax: `// Multikey index (automatic for array fields)
db.products.createIndex({ tags: 1 })

// Index on field within array of objects
db.orders.createIndex({ "items.productId": 1 })

// Compound: one array + one scalar = OK
db.products.createIndex({ category: 1, tags: 1 })

// Compound: two arrays = ERROR
// db.x.createIndex({ arrA: 1, arrB: 1 }) // FAILS`,
    examples: [
      {
        title: 'Multikey on tags array',
        code: `db.products.createIndex({ tags: 1 })

// Each product's tags array gets exploded into entries:
// "wireless" -> p001
// "mouse"    -> p001
// "computer" -> p001
// "keyboard" -> p002
// "mechanical" -> p002
// ... etc

db.products.find({ tags: "wireless" })`,
        result: `// Returns p001 (Wireless Mouse) via IXSCAN`
      },
      {
        title: 'Multikey on nested array fields',
        code: `db.orders.createIndex({ "items.productId": 1 })

// Finds all orders containing product p001
db.orders.find({ "items.productId": "p001" })`,
        result: `// Returns ord001 and ord006 (both have p001 in items)`
      }
    ],
    gotchas: [
      'Multikey indexes can be large. An array with 100 elements creates 100 index entries per document.',
      'At most ONE array field per compound index. { arrA: 1, arrB: 1 } is rejected if both are arrays in any document.',
      'MongoDB determines multikey status at insert time. If a field is scalar in all existing docs but you later insert an array, the index becomes multikey.',
      'Multikey indexes cannot support covered queries -- MongoDB must always fetch the document.',
      '$elemMatch may be needed for precise matching on arrays of objects to avoid cross-element matches.',
    ],
    challenges: [
      { prompt: 'Find products with the "wireless" tag', hint: 'db.products.find({ tags: "wireless" })' },
      { prompt: 'Find orders containing product p001', hint: 'db.orders.find({ "items.productId": "p001" })' },
    ],
    starterCode: `// Multikey indexes\n// Products have a tags array:\ndb.products.find({})`,
  },

  'query-language.indexes.text-index': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Text Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">Text indexes support <strong>full-text search</strong> on string fields. MongoDB tokenizes the text, stems words, removes stop words, and builds an inverted index for fast text queries.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Creating Text Indexes</h3>
      <p class="text-sm text-ink-secondary mb-4">Use the special value <code>"text"</code> instead of <code>1</code> or <code>-1</code>. A collection can have <strong>at most one text index</strong>, but it can cover multiple fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Weights</h3>
      <p class="text-sm text-ink-secondary mb-4">You can assign weights to fields so matches in certain fields rank higher. By default all fields have weight 1. A field with weight 10 makes matches in that field 10x more significant in the text score.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Wildcard Text Index</h3>
      <p class="text-sm text-ink-secondary">Use <code>{ "$**": "text" }</code> to index ALL string fields in every document. Useful for schemaless collections where you do not know which fields will be searched.</p>
    `,
    syntax: `// Text index on single field
db.products.createIndex({ name: "text" })

// Text index on multiple fields with weights
db.products.createIndex(
  { name: "text", tags: "text" },
  { weights: { name: 10, tags: 5 }, default_language: "english" }
)

// Wildcard text index (all string fields)
db.products.createIndex({ "$**": "text" })

// Search with $text
db.products.find({ $text: { $search: "wireless mouse" } })

// Search with text score
db.products.find(
  { $text: { $search: "wireless mouse" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })`,
    examples: [
      {
        title: 'Basic text search',
        code: `db.products.createIndex({ name: "text", tags: "text" })
db.products.find({ $text: { $search: "wireless keyboard" } })`,
        result: `// Returns products matching "wireless" OR "keyboard"
// p001 (Wireless Mouse), p002 (Mechanical Keyboard)`
      },
      {
        title: 'Exact phrase search',
        code: `db.products.find({
  $text: { $search: '"wireless mouse"' }
})`,
        result: `// Wrapping in escaped quotes searches for exact phrase
// Returns only p001 (Wireless Mouse)`
      },
      {
        title: 'Negation in text search',
        code: `db.products.find({
  $text: { $search: "wireless -mouse" }
})`,
        result: `// Matches "wireless" but excludes docs containing "mouse"
// Returns p007 (headphones with wireless tag)`
      }
    ],
    gotchas: [
      'Only ONE text index per collection. If you need text search on multiple fields, include them all in a single text index.',
      'Text indexes do not support partial/substring matching. "mous" will NOT match "mouse". Use $regex or Atlas Search for that.',
      'Text search is case-insensitive and diacritic-insensitive by default.',
      'Stop words (the, is, a, an) are ignored. Searching for "the" returns nothing.',
      'Text indexes can be very large -- they store every unique stemmed word. Consider Atlas Search for production full-text needs.',
    ],
    challenges: [
      { prompt: 'Find all products in the electronics category', hint: 'db.products.find({ category: "electronics" })' },
      { prompt: 'Find products with "mouse" in the name', hint: 'db.products.find({ name: /mouse/i })' },
    ],
    starterCode: `// Text indexes\n// Explore product names and tags:\ndb.products.find({})`,
  },

  'query-language.indexes.geospatial': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Geospatial Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB supports geospatial queries for location data using two index types: <strong>2dsphere</strong> for Earth-like spherical geometry and <strong>2d</strong> for flat Euclidean planes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2dsphere Index</h3>
      <p class="text-sm text-ink-secondary mb-4">Use for real-world coordinates (longitude, latitude). Supports GeoJSON objects: <code>Point</code>, <code>LineString</code>, <code>Polygon</code>, <code>MultiPoint</code>, etc. Calculations account for Earth's curvature.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">GeoJSON Format</h3>
      <p class="text-sm text-ink-secondary mb-4">GeoJSON requires <code>type</code> and <code>coordinates</code> fields. Coordinates are <strong>[longitude, latitude]</strong> -- note longitude comes first, which is the opposite of Google Maps convention.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Query Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$near</code> / <code>$nearSphere</code>: find points near a location, sorted by distance</li>
        <li><code>$geoWithin</code>: find points within a shape (polygon, circle)</li>
        <li><code>$geoIntersects</code>: find geometries that intersect a shape</li>
      </ul>
    `,
    syntax: `// Store location as GeoJSON
{
  name: "Central Park",
  location: {
    type: "Point",
    coordinates: [-73.9654, 40.7829]  // [longitude, latitude]
  }
}

// Create 2dsphere index
db.places.createIndex({ location: "2dsphere" })

// Find near a point (within 1000 meters)
db.places.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.97, 40.77] },
      $maxDistance: 1000  // meters
    }
  }
})

// Find within a polygon
db.places.find({
  location: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[[-74,40.7],[-73.9,40.7],[-73.9,40.8],[-74,40.8],[-74,40.7]]]
      }
    }
  }
})`,
    examples: [
      {
        title: 'Store and query locations',
        code: `// Insert stores with GeoJSON points
db.stores.insertMany([
  { name: "Store A", location: { type: "Point", coordinates: [-73.97, 40.77] } },
  { name: "Store B", location: { type: "Point", coordinates: [-73.98, 40.76] } }
])

db.stores.createIndex({ location: "2dsphere" })
db.stores.find({
  location: { $near: {
    $geometry: { type: "Point", coordinates: [-73.975, 40.765] },
    $maxDistance: 500
  }}
})`,
        result: `// Returns stores within 500 meters, sorted by distance`
      },
      {
        title: '$geoWithin a circle',
        code: `db.stores.find({
  location: {
    $geoWithin: {
      $centerSphere: [[-73.975, 40.765], 1 / 6378.1]
      // 1 km radius (divide by Earth radius in km)
    }
  }
})`,
        result: `// Returns all stores within 1km radius
// Unlike $near, results are NOT sorted by distance`
      }
    ],
    gotchas: [
      'GeoJSON coordinates are [longitude, latitude], NOT [latitude, longitude]. This is the #1 geospatial mistake.',
      '$near requires a 2dsphere (or 2d) index. Without one, the query errors.',
      '$geoWithin does NOT require an index (but is much faster with one) and does NOT sort by distance.',
      'A 2dsphere index can be part of a compound index. Place the geospatial field alongside scalar filters for best performance.',
      'Polygons must be closed: the first and last coordinate pair must be identical.',
    ],
    challenges: [
      { prompt: 'Find all users (pretend they have locations)', hint: 'db.users.find({})' },
      { prompt: 'Explore the products collection', hint: 'db.products.find({})' },
    ],
    starterCode: `// Geospatial indexes\n// Note: our sample data does not have geo fields\n// Explore available data:\ndb.users.find({})`,
  },

  'query-language.indexes.hashed': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Hashed Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">A hashed index stores a <strong>hash of the field value</strong> rather than the value itself. The primary use case is supporting <strong>hashed shard keys</strong> for even data distribution across shards.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB applies a hashing function to the field value and indexes the hash. This means all values are distributed pseudo-randomly in the index, regardless of their original order.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Limitations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>No range queries</strong>: <code>$gt</code>, <code>$lt</code> on a hashed index results in a collection scan</li>
        <li><strong>No multi-key</strong>: cannot hash array fields</li>
        <li><strong>No sorting</strong>: the hash destroys order, so sorts cannot use the index</li>
        <li><strong>Equality only</strong>: only exact match queries benefit from hashed indexes</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sharding Use Case</h3>
      <p class="text-sm text-ink-secondary">Hashed indexes are primarily used as shard keys. A monotonically increasing field like <code>_id</code> (ObjectId) would route all new writes to one shard. Hashing the shard key distributes writes evenly.</p>
    `,
    syntax: `// Create hashed index
db.users.createIndex({ _id: "hashed" })

// Use as shard key
sh.shardCollection("mydb.users", { _id: "hashed" })

// Compound hashed index (MongoDB 4.4+)
db.orders.createIndex({ region: 1, _id: "hashed" })
// Only one hashed field allowed per compound index`,
    examples: [
      {
        title: 'Hashed vs B-tree index behavior',
        code: `// B-tree index: supports range + equality
db.users.createIndex({ age: 1 })
db.users.find({ age: { $gt: 25, $lt: 35 } })  // IXSCAN

// Hashed index: equality only
db.users.createIndex({ email: "hashed" })
db.users.find({ email: "alice@example.com" })  // IXSCAN
db.users.find({ email: { $gt: "a" } })         // COLLSCAN!`,
        result: `// Hashed = great for equality lookups and shard distribution
// Terrible for range queries or sorting`
      },
      {
        title: 'Even distribution for sharding',
        code: `// Without hashing: ObjectId is monotonically increasing
// All new inserts go to the "last" shard -> hotspot

// With hashing: ObjectId is hashed -> random distribution
sh.shardCollection("mydb.events", { _id: "hashed" })
// New inserts spread evenly across all shards`,
        result: `// Shard1: ~33% of data
// Shard2: ~33% of data
// Shard3: ~33% of data`
      }
    ],
    gotchas: [
      'Hashed indexes ONLY support equality queries. $gt, $lt, $in, sorts -- none of these benefit from a hashed index.',
      'Hashed indexes do not support multikey (array fields). Inserting an array into a hashed-indexed field errors.',
      'Floating-point numbers are truncated before hashing. 2.3 and 2.7 both hash as 2. Avoid hashing floats.',
      'A compound index can have at most ONE hashed field (MongoDB 4.4+). Pre-4.4, hashed indexes must be single-field.',
      'Hashed indexes use more space than B-tree indexes for the same data because hash values are fixed-size.',
    ],
    challenges: [
      { prompt: 'Find users by exact email', hint: 'db.users.find({ email: "alice@example.com" })' },
      { prompt: 'Count all products', hint: 'db.products.countDocuments({})' },
    ],
    starterCode: `// Hashed indexes\n// Good for equality lookups:\ndb.users.find({ email: "alice@example.com" })`,
  },

  'query-language.indexes.wildcard': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Wildcard Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">Wildcard indexes let you index <strong>all fields</strong> (or a subset) in a document without knowing the schema ahead of time. They are designed for collections with <strong>dynamic or unpredictable schemas</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">A wildcard index <code>{ "$**": 1 }</code> creates index entries for every field in every document, including nested fields. For a document with 20 fields, it creates 20+ index entries. MongoDB internally treats it as a set of single-field indexes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">wildcardProjection</h3>
      <p class="text-sm text-ink-secondary mb-4">Use <code>wildcardProjection</code> to include or exclude specific fields from the wildcard index. This controls index size by limiting which fields are indexed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>IoT/log data with varying schemas</li>
        <li>User-defined metadata/attributes</li>
        <li>You do not know which fields users will query</li>
      </ul>
    `,
    syntax: `// Index ALL fields in all documents
db.logs.createIndex({ "$**": 1 })

// Index only specific sub-path
db.products.createIndex({ "specs.$**": 1 })

// Wildcard with projection (include specific fields)
db.logs.createIndex(
  { "$**": 1 },
  { wildcardProjection: { meta: 1, service: 1 } }
)

// Wildcard with projection (exclude specific fields)
db.logs.createIndex(
  { "$**": 1 },
  { wildcardProjection: { message: 0 } }
)`,
    examples: [
      {
        title: 'Wildcard on dynamic metadata',
        code: `// logs have varying meta fields:
// { meta: { host: "db-primary", retries: 3 } }
// { meta: { collection: "orders", operation: "find" } }
// { meta: { userId: "507f..." } }

db.logs.createIndex({ "meta.$**": 1 })

// All of these now use the index:
db.logs.find({ "meta.host": "db-primary" })
db.logs.find({ "meta.collection": "orders" })
db.logs.find({ "meta.userId": "507f..." })`,
        result: `// One index covers ALL meta.* field queries`
      },
      {
        title: 'Wildcard with projection',
        code: `db.logs.createIndex(
  { "$**": 1 },
  { wildcardProjection: { service: 1, level: 1, "meta.host": 1 } }
)

// Indexed (fast):
db.logs.find({ service: "api" })
db.logs.find({ level: "error" })

// NOT indexed (COLLSCAN):
db.logs.find({ message: "Connection timeout" })`,
        result: `// wildcardProjection limits which fields are indexed`
      }
    ],
    gotchas: [
      'Wildcard indexes do NOT support compound queries across multiple fields. { a: 1, b: 2 } may only use the wildcard on ONE of those fields.',
      'Wildcard indexes cannot be used for sort operations.',
      'They are much larger than targeted indexes. Index every field = massive storage overhead.',
      'wildcardProjection cannot mix includes and excludes (same rule as query projection).',
      'Wildcard indexes do not replace compound indexes. For known query patterns, explicit compound indexes are always better.',
    ],
    challenges: [
      { prompt: 'Find error-level logs', hint: 'db.logs.find({ level: "error" })' },
      { prompt: 'Find logs from the api service', hint: 'db.logs.find({ service: "api" })' },
    ],
    starterCode: `// Wildcard indexes\n// Logs have dynamic meta fields:\ndb.logs.find({})`,
  },

  'query-language.indexes.partial': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Partial Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">A partial index only indexes documents that match a <strong>partialFilterExpression</strong>. This saves storage and improves write performance by indexing only the subset of documents you actually query.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <p class="text-sm text-ink-secondary mb-4">If you only ever query active users, indexing inactive users wastes space. A partial index on <code>{ active: true }</code> indexes only the active subset, which could be 10% of the collection -- a 90% space saving.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">partialFilterExpression</h3>
      <p class="text-sm text-ink-secondary mb-4">Supports these operators: <code>$eq</code>, <code>$exists</code>, <code>$gt</code>, <code>$gte</code>, <code>$lt</code>, <code>$lte</code>, <code>$type</code>, <code>$and</code>. Does NOT support <code>$or</code>, <code>$in</code>, <code>$ne</code>, <code>$regex</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Query Planner Requirement</h3>
      <p class="text-sm text-ink-secondary">For MongoDB to USE a partial index, the query filter must be a <strong>subset</strong> of (or match) the partialFilterExpression. If your query could return documents not covered by the partial index, MongoDB falls back to COLLSCAN.</p>
    `,
    syntax: `// Partial index: only index active users
db.users.createIndex(
  { email: 1 },
  { partialFilterExpression: { active: true } }
)

// Partial index: only index orders over $100
db.orders.createIndex(
  { userId: 1, createdAt: -1 },
  { partialFilterExpression: { total: { $gt: 100 } } }
)

// Partial + unique: unique emails among active users only
db.users.createIndex(
  { email: 1 },
  { unique: true, partialFilterExpression: { active: true } }
)`,
    examples: [
      {
        title: 'Index only error logs',
        code: `db.logs.createIndex(
  { timestamp: -1 },
  { partialFilterExpression: { level: "error" } }
)

// USES the partial index (query is subset of filter):
db.logs.find({ level: "error" }).sort({ timestamp: -1 })

// Does NOT use the partial index:
db.logs.find({ level: "warn" }).sort({ timestamp: -1 })
db.logs.find({}).sort({ timestamp: -1 })`,
        result: `// Only error logs are in the index
// Queries for warn/info cannot use it`
      },
      {
        title: 'Storage savings',
        code: `// 10M logs: 200K errors, 9.8M info/warn
// Full index:     ~400 MB
// Partial index:  ~8 MB  (only error logs)
// Savings: 98%`,
        result: `// Partial indexes are ideal when you only query a small
// well-defined subset of your data`
      }
    ],
    gotchas: [
      'Your query MUST logically match the partialFilterExpression for MongoDB to use the index. The query planner is strict about this.',
      'partialFilterExpression does not support $or, $in, $ne, $regex, or $not. Only $eq, $exists, $gt, $gte, $lt, $lte, $type, $and.',
      'Partial + unique: uniqueness is only enforced for documents matching the filter. Non-matching docs can have duplicate values.',
      'If you add partialFilterExpression: { field: { $exists: true } }, this is similar to a sparse index but more flexible.',
      'Combining partial indexes with TTL indexes is not supported in all versions. Check compatibility.',
    ],
    challenges: [
      { prompt: 'Find all error logs', hint: 'db.logs.find({ level: "error" })' },
      { prompt: 'Find active users', hint: 'db.users.find({ active: true })' },
    ],
    starterCode: `// Partial indexes\n// Only index what you need:\ndb.logs.find({ level: "error" })`,
  },

  'query-language.indexes.sparse': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Sparse Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">A sparse index <strong>only contains entries for documents that have the indexed field</strong>, even if the field value is null. Documents missing the field entirely are omitted from the index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sparse vs Normal Index</h3>
      <p class="text-sm text-ink-secondary mb-4">A normal (non-sparse) index includes entries for ALL documents, using <code>null</code> as the key for missing fields. A sparse index skips those documents entirely, resulting in a smaller index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sparse vs Partial</h3>
      <p class="text-sm text-ink-secondary mb-4">Sparse indexes predate partial indexes and are less flexible. A partial index with <code>partialFilterExpression: { field: { $exists: true } }</code> does the same thing as a sparse index but with more options. Partial indexes are generally preferred for new applications.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Behavior with Sorts</h3>
      <p class="text-sm text-ink-secondary">If MongoDB uses a sparse index for a sort, documents missing the indexed field are <strong>excluded from results</strong>. This can cause unexpected missing documents in query results.</p>
    `,
    syntax: `// Create sparse index
db.users.createIndex(
  { "phone": 1 },
  { sparse: true }
)

// Sparse + unique: allow multiple docs without the field
db.users.createIndex(
  { "socialSecurityNumber": 1 },
  { sparse: true, unique: true }
)`,
    examples: [
      {
        title: 'Sparse index on optional field',
        code: `// Only 3 of 8 users have a "phone" field
db.users.createIndex({ phone: 1 }, { sparse: true })

// Index has only 3 entries instead of 8
// Queries on phone use the smaller index:
db.users.find({ phone: "555-1234" })`,
        result: `// Sparse index skips docs without "phone" field`
      },
      {
        title: 'Danger: sparse index + sort',
        code: `// Sparse index on phone
db.users.createIndex({ phone: 1 }, { sparse: true })

// If MongoDB uses this index for sorting:
db.users.find({}).sort({ phone: 1 })

// Users WITHOUT phone field are MISSING from results!
// Use hint({}) to force COLLSCAN if you need all docs`,
        result: `// Only users WITH phone field appear in results
// This is a common surprise with sparse indexes`
      }
    ],
    gotchas: [
      'Sparse indexes can HIDE documents from sort results. If the query plan uses the sparse index for sorting, docs without the field are silently excluded.',
      'Sparse indexes store entries for null values. Only truly MISSING fields are excluded. { phone: null } IS in a sparse index.',
      'Prefer partial indexes over sparse indexes. partialFilterExpression: { field: { $exists: true } } is equivalent but more powerful.',
      'Sparse + unique allows multiple documents to lack the field (they are not in the index, so no uniqueness conflict).',
      'Compound sparse indexes: the index entry is omitted only if ALL indexed fields are missing. If any one field exists, the entry is included.',
    ],
    challenges: [
      { prompt: 'Find all users', hint: 'db.users.find({})' },
      { prompt: 'Find users with null age', hint: 'db.users.find({ age: null })' },
    ],
    starterCode: `// Sparse indexes\n// Notice Grace has age: null\ndb.users.find({})`,
  },

  'query-language.indexes.ttl': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">TTL Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">TTL (Time To Live) indexes automatically <strong>delete documents</strong> after a specified number of seconds. They are ideal for session data, logs, cache entries, and any data with a natural expiration.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB runs a background thread every <strong>60 seconds</strong> that checks TTL indexes and removes expired documents. The TTL field must hold a <code>Date</code> value. If the field is missing or not a date, the document never expires.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Constraints</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Must be a <strong>single-field</strong> index (not compound)</li>
        <li>The field must contain a <strong>Date</strong> type or an array of dates (earliest is used)</li>
        <li>Cannot be on the <code>_id</code> field</li>
        <li>Cannot be a compound index</li>
        <li>If the field holds an array of dates, the <strong>earliest</strong> date is used</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Deletion Lag</h3>
      <p class="text-sm text-ink-secondary">Documents may persist up to 60 seconds past expiration because the background thread runs on a fixed interval. Under heavy load, there may be additional lag.</p>
    `,
    syntax: `// TTL index: delete docs 3600 seconds (1 hour) after createdAt
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600 }
)

// TTL with 0 seconds: use a pre-computed "expiresAt" field
db.cache.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)
// Then set expiresAt per document:
// { data: "...", expiresAt: new Date("2024-03-01T12:00:00Z") }

// Modify TTL on existing index
db.runCommand({
  collMod: "sessions",
  index: { keyPattern: { createdAt: 1 }, expireAfterSeconds: 7200 }
})`,
    examples: [
      {
        title: 'Session expiration',
        code: `db.sessions.createIndex(
  { lastAccess: 1 },
  { expireAfterSeconds: 1800 }  // 30 minutes
)

// Sessions idle for 30+ minutes are auto-deleted
db.sessions.insertOne({
  userId: "u123",
  token: "abc...",
  lastAccess: new Date()
})`,
        result: `// MongoDB background thread checks every ~60 seconds
// Document deleted ~30 minutes after lastAccess date`
      },
      {
        title: 'Per-document expiration',
        code: `// Use expireAfterSeconds: 0 with a custom expiresAt
db.cache.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })

// Each document sets its own expiry:
db.cache.insertOne({
  key: "user:123:prefs",
  data: { theme: "dark" },
  expiresAt: new Date(Date.now() + 86400000) // 24 hours from now
})`,
        result: `// Document expires at exactly its expiresAt date
// Different documents can have different TTLs`
      }
    ],
    gotchas: [
      'TTL indexes must be SINGLE-FIELD. You cannot create a compound TTL index.',
      'The background deletion thread runs every 60 seconds. Documents may live up to 60 seconds past expiration.',
      'If the TTL field is not a Date type, the document NEVER expires. Strings, numbers, etc are ignored.',
      'TTL indexes are also regular indexes. They can be used for queries, not just expiration.',
      'On replica sets, TTL deletion happens only on the primary. Secondaries receive the deletes via oplog replication.',
      'Capped collections cannot have TTL indexes.',
    ],
    challenges: [
      { prompt: 'Explore the logs collection', hint: 'db.logs.find({})' },
      { prompt: 'Find recent logs by timestamp', hint: 'db.logs.find({})' },
    ],
    starterCode: `// TTL indexes\n// Logs have timestamps -- perfect for TTL:\ndb.logs.find({})`,
  },

  'query-language.indexes.unique': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Unique Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">A unique index ensures that no two documents have the same value for the indexed field(s). Attempting to insert a duplicate value results in a <strong>duplicate key error</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The _id Index</h3>
      <p class="text-sm text-ink-secondary mb-4">The <code>_id</code> field always has a unique index. You cannot drop it, and it is created automatically.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Compound Unique</h3>
      <p class="text-sm text-ink-secondary mb-4">A compound unique index enforces uniqueness on the <strong>combination</strong> of fields. <code>{ firstName: 1, lastName: 1 }</code> with unique allows two "John"s as long as their last names differ.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Null Handling</h3>
      <p class="text-sm text-ink-secondary">A unique index treats <code>null</code> and missing fields as a value. Only ONE document can have a missing/null value for the indexed field -- the second one causes a duplicate key error on <code>null</code>. Use sparse or partial indexes to work around this.</p>
    `,
    syntax: `// Unique index on email
db.users.createIndex({ email: 1 }, { unique: true })

// Compound unique
db.users.createIndex(
  { firstName: 1, lastName: 1 },
  { unique: true }
)

// Unique + sparse (allow multiple missing values)
db.users.createIndex(
  { phone: 1 },
  { unique: true, sparse: true }
)

// Unique + partial (more flexible)
db.users.createIndex(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $exists: true } } }
)`,
    examples: [
      {
        title: 'Duplicate key error',
        code: `db.users.createIndex({ email: 1 }, { unique: true })

// First insert: OK
db.users.insertOne({ email: "alice@example.com", name: "Alice" })

// Second insert with same email: ERROR
db.users.insertOne({ email: "alice@example.com", name: "Alicia" })`,
        result: `MongoServerError: E11000 duplicate key error collection:
mydb.users index: email_1 dup key: { email: "alice@example.com" }`
      },
      {
        title: 'Null uniqueness trap',
        code: `db.profiles.createIndex({ socialId: 1 }, { unique: true })

// First doc without socialId: OK
db.profiles.insertOne({ name: "User A" })

// Second doc without socialId: ERROR!
db.profiles.insertOne({ name: "User B" })`,
        result: `// E11000 duplicate key error: dup key: { socialId: null }
// Fix: use sparse:true or partialFilterExpression`
      }
    ],
    gotchas: [
      'Missing fields are treated as null in a unique index. Only ONE document can lack the field unless you use sparse or partial.',
      'Building a unique index on existing data with duplicates FAILS. You must clean up duplicates first.',
      'Compound unique { a: 1, b: 1 } enforces uniqueness on the PAIR (a, b), not on a or b individually.',
      'Unique indexes have the same performance as non-unique indexes for reads. The uniqueness check adds slight overhead to writes only.',
      'On sharded collections, unique indexes must include the shard key as a prefix or be the _id index.',
    ],
    challenges: [
      { prompt: 'Find all user emails', hint: 'db.users.find({})' },
      { prompt: 'Check for duplicate emails in users', hint: 'db.users.find({})' },
    ],
    starterCode: `// Unique indexes\n// Each user has a unique email:\ndb.users.find({})`,
  },

  'query-language.indexes.hidden': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Hidden Indexes</h2>
      <p class="text-sm text-ink-secondary mb-4">Hidden indexes are <strong>invisible to the query planner</strong> but still maintained by MongoDB. They let you evaluate the impact of dropping an index without actually dropping it -- a safe way to test index removal in production.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Use Hidden Indexes</h3>
      <p class="text-sm text-ink-secondary mb-4">Dropping and recreating an index on a large collection takes hours. If you drop an index and discover queries slow down, rebuilding it is expensive. Hidden indexes let you "soft-drop" the index: hide it, observe performance, then drop or unhide.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How They Work</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>The index is still <strong>updated on every write</strong> (insert/update/delete)</li>
        <li>The query planner <strong>ignores it</strong> for query execution</li>
        <li>You can unhide it instantly -- no rebuild required</li>
        <li>Available since MongoDB 4.4</li>
      </ul>
    `,
    syntax: `// Create a hidden index
db.users.createIndex(
  { loginCount: 1 },
  { hidden: true }
)

// Hide an existing index
db.runCommand({
  collMod: "users",
  index: { keyPattern: { loginCount: 1 }, hidden: true }
})

// Unhide an index
db.runCommand({
  collMod: "users",
  index: { keyPattern: { loginCount: 1 }, hidden: false }
})

// Check if an index is hidden
db.users.getIndexes()
// Look for "hidden": true in the output`,
    examples: [
      {
        title: 'Safe index removal workflow',
        code: `// Step 1: Hide the index
db.runCommand({
  collMod: "orders",
  index: { keyPattern: { status: 1, createdAt: -1 }, hidden: true }
})

// Step 2: Monitor query performance for 24-48 hours
// Check slow query log, profiler, Atlas metrics

// Step 3a: If no impact, drop it
db.orders.dropIndex({ status: 1, createdAt: -1 })

// Step 3b: If queries slowed down, unhide it
db.runCommand({
  collMod: "orders",
  index: { keyPattern: { status: 1, createdAt: -1 }, hidden: false }
})`,
        result: `// No downtime, no rebuild, safe experimentation`
      }
    ],
    gotchas: [
      'Hidden indexes still consume storage and are updated on every write. They are NOT free -- just invisible to the query planner.',
      'The _id index CANNOT be hidden.',
      'Hidden indexes can still be used with hint(). If you explicitly hint an index, hiding it has no effect on that query.',
      'Available since MongoDB 4.4. Earlier versions do not support this feature.',
      'Hidden indexes do not appear in explain() output as candidate indexes.',
    ],
    challenges: [
      { prompt: 'View all indexes on users', hint: 'db.users.getIndexes()' },
      { prompt: 'Find users sorted by loginCount', hint: 'db.users.find({})' },
    ],
    starterCode: `// Hidden indexes\n// Test removing indexes safely:\ndb.users.getIndexes()`,
  },

  'query-language.indexes.explain-mastery': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">explain() Mastery</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>explain()</code> is your most important diagnostic tool. It reveals how MongoDB executes a query: which index it chose, how many documents it examined, and how long it took.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Three Verbosity Levels</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>"queryPlanner"</code> (default): shows the winning plan without executing the query</li>
        <li><code>"executionStats"</code>: executes the query and shows timing, docs examined, keys examined</li>
        <li><code>"allPlansExecution"</code>: executes all candidate plans and compares them</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Metrics to Watch</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>totalDocsExamined</strong>: how many documents MongoDB read from disk/cache</li>
        <li><strong>totalKeysExamined</strong>: how many index keys were scanned</li>
        <li><strong>nReturned</strong>: how many documents were returned to the client</li>
        <li><strong>executionTimeMillis</strong>: total query time</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ideal Ratio</h3>
      <p class="text-sm text-ink-secondary">The ideal query has <code>nReturned == totalKeysExamined == totalDocsExamined</code>. If keysExamined >> nReturned, the index is scanning many entries to find few results. If docsExamined >> nReturned, too many documents are fetched and discarded.</p>
    `,
    syntax: `// Query planner only (no execution)
db.users.find({ role: "admin" }).explain("queryPlanner")

// With execution stats (recommended for analysis)
db.users.find({ role: "admin" }).explain("executionStats")

// All plans execution
db.users.find({ role: "admin" }).explain("allPlansExecution")

// Explain an aggregation
db.orders.explain("executionStats").aggregate([
  { $match: { status: "delivered" } },
  { $group: { _id: "$userId", total: { $sum: "$total" } } }
])`,
    examples: [
      {
        title: 'Reading executionStats',
        code: `db.users.find({ age: { $gt: 25 } }).explain("executionStats")`,
        result: `{
  "executionStats": {
    "executionSuccess": true,
    "nReturned": 5,
    "executionTimeMillis": 0,
    "totalKeysExamined": 5,      // 5 index keys scanned
    "totalDocsExamined": 5,      // 5 documents fetched
    // Ideal: all three numbers match!
  },
  "queryPlanner": {
    "winningPlan": {
      "stage": "IXSCAN",          // Used an index!
      "indexName": "age_1"
    }
  }
}`
      },
      {
        title: 'Detecting a collection scan (bad)',
        code: `db.users.find({ "address.zip": "94102" }).explain("executionStats")`,
        result: `{
  "queryPlanner": {
    "winningPlan": {
      "stage": "COLLSCAN"          // No index! Scanning all docs
    }
  },
  "executionStats": {
    "nReturned": 1,
    "totalDocsExamined": 8         // Read all 8 docs for 1 result
  }
}
// Fix: db.users.createIndex({ "address.zip": 1 })`
      },
      {
        title: 'winningPlan vs rejectedPlans',
        code: `db.users.find({ role: "admin", age: { $gt: 25 } })
  .explain("allPlansExecution")`,
        result: `{
  "queryPlanner": {
    "winningPlan": { "stage": "IXSCAN", "indexName": "role_1_age_1" },
    "rejectedPlans": [
      { "stage": "IXSCAN", "indexName": "age_1" },
      { "stage": "IXSCAN", "indexName": "role_1" }
    ]
  }
}
// MongoDB tested multiple indexes and picked the best one`
      }
    ],
    gotchas: [
      'COLLSCAN means no index was used. On large collections, this is almost always a problem.',
      'nReturned << totalDocsExamined means the index is not selective enough. Many docs are fetched and then filtered out.',
      'executionTimeMillis can be misleading. On warm cache it is 0ms; on cold cache it could be 100ms for the same query.',
      'An IXSCAN followed by a FETCH stage means the query is not covered -- MongoDB must read the full document after the index lookup.',
      'explain() does NOT use the query cache. The actual query may be faster due to plan caching.',
    ],
    challenges: [
      { prompt: 'Find admin users', hint: 'db.users.find({ role: "admin" })' },
      { prompt: 'Find users with age greater than 30', hint: 'db.users.find({ age: { $gt: 30 } })' },
    ],
    starterCode: `// explain() mastery\n// Understand how queries execute:\ndb.users.find({ role: "admin" })`,
  },

  'query-language.indexes.index-intersection': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Index Intersection</h2>
      <p class="text-sm text-ink-secondary mb-4">Index intersection is when MongoDB uses <strong>two or more indexes</strong> to satisfy a single query, then intersects the results. It is rare in practice and usually indicates a missing compound index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">If you have <code>{ role: 1 }</code> and <code>{ age: 1 }</code> as separate indexes and query <code>{ role: "admin", age: { $gt: 25 } }</code>, MongoDB MAY use both indexes, fetch the matching _ids from each, and compute their intersection. The result is documents that appear in both sets.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When MongoDB Uses It</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>When no single index covers the full query</li>
        <li>When each index is highly selective</li>
        <li>When the intersection is cheaper than a collection scan</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">In Practice</h3>
      <p class="text-sm text-ink-secondary">Index intersection is almost always slower than a proper compound index. If you see <code>AND_SORTED</code> or <code>AND_HASH</code> stages in explain(), consider creating a compound index instead.</p>
    `,
    syntax: `// Two separate indexes
db.users.createIndex({ role: 1 })
db.users.createIndex({ age: 1 })

// Query that MIGHT use index intersection
db.users.find({ role: "admin", age: { $gt: 25 } })

// explain() shows AND_SORTED or AND_HASH for intersection
db.users.find({ role: "admin", age: { $gt: 25 } })
  .explain("executionStats")

// Better solution: compound index
db.users.createIndex({ role: 1, age: 1 })`,
    examples: [
      {
        title: 'Index intersection in explain output',
        code: `// When intersection happens, you see:
// "stage": "AND_SORTED" or "AND_HASH"
// with two child IXSCAN stages

// Intersection plan:
{
  "stage": "AND_SORTED",
  "inputStages": [
    { "stage": "IXSCAN", "indexName": "role_1" },
    { "stage": "IXSCAN", "indexName": "age_1" }
  ]
}`,
        result: `// vs. Compound index plan (better):
{
  "stage": "IXSCAN",
  "indexName": "role_1_age_1"
}
// One index scan is almost always faster than two + intersection`
      }
    ],
    gotchas: [
      'Index intersection is rare. MongoDB usually picks one index and filters the rest in memory.',
      'A compound index is ALMOST ALWAYS better than relying on index intersection.',
      'AND_SORTED requires both indexes to return results in _id order. AND_HASH builds a hash table and is slower.',
      'The query planner may choose NOT to intersect even when two indexes exist, if it estimates one index alone is sufficient.',
      'Do not create many single-field indexes hoping for intersection. Create targeted compound indexes instead.',
    ],
    challenges: [
      { prompt: 'Find admin users over age 25', hint: 'db.users.find({ role: "admin", age: { $gt: 25 } })' },
      { prompt: 'Find electronics products in stock', hint: 'db.products.find({ category: "electronics", stock: { $gt: 0 } })' },
    ],
    starterCode: `// Index intersection\n// Compound indexes are almost always better:\ndb.users.find({ role: "admin", age: { $gt: 25 } })`,
  },

  'query-language.indexes.covered-queries': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Covered Queries</h2>
      <p class="text-sm text-ink-secondary mb-4">A covered query is one where <strong>all requested fields are in the index</strong>. MongoDB can answer the query entirely from the index without fetching the actual document. This is the fastest possible query execution.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Requirements for a Covered Query</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>All fields in the <strong>filter</strong> must be in the index</li>
        <li>All fields in the <strong>projection</strong> must be in the index</li>
        <li><code>_id</code> must be excluded from projection (unless _id is in the index)</li>
        <li>No fields outside the index can be requested</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How to Identify</h3>
      <p class="text-sm text-ink-secondary mb-4">In <code>explain()</code>, a covered query shows <code>IXSCAN</code> with <strong>no FETCH stage</strong>. The <code>totalDocsExamined</code> is <strong>0</strong> because no documents were read from the collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Impact</h3>
      <p class="text-sm text-ink-secondary">Covered queries can be 10-100x faster than non-covered queries on large collections because they avoid random disk I/O to fetch documents.</p>
    `,
    syntax: `// Index
db.users.createIndex({ role: 1, email: 1, name: 1 })

// Covered query: filter + projection all in index
db.users.find(
  { role: "admin" },                    // filter: in index
  { email: 1, name: 1, _id: 0 }        // projection: in index, _id excluded
)

// NOT covered (requesting age, which is not in the index):
db.users.find(
  { role: "admin" },
  { email: 1, name: 1, age: 1, _id: 0 }
)`,
    examples: [
      {
        title: 'Covered query in explain',
        code: `db.users.createIndex({ role: 1, email: 1 })

db.users.find(
  { role: "admin" },
  { email: 1, _id: 0 }
).explain("executionStats")`,
        result: `{
  "executionStats": {
    "totalDocsExamined": 0,   // No document fetch!
    "totalKeysExamined": 3,
    "nReturned": 3
  },
  "queryPlanner": {
    "winningPlan": {
      "stage": "PROJECTION_COVERED",
      "inputStage": {
        "stage": "IXSCAN"    // No FETCH stage!
      }
    }
  }
}`
      },
      {
        title: 'Non-covered query for comparison',
        code: `db.users.find(
  { role: "admin" },
  { email: 1, age: 1, _id: 0 }  // age is NOT in the index
).explain("executionStats")`,
        result: `{
  "executionStats": {
    "totalDocsExamined": 3,   // Had to fetch 3 documents
    "totalKeysExamined": 3
  },
  "winningPlan": {
    "stage": "PROJECTION_SIMPLE",
    "inputStage": {
      "stage": "FETCH",       // FETCH stage present!
      "inputStage": { "stage": "IXSCAN" }
    }
  }
}`
      }
    ],
    gotchas: [
      'You MUST exclude _id from the projection ({ _id: 0 }) unless _id is part of the index. _id is always included by default.',
      'Multikey indexes CANNOT support covered queries. If the index is multikey, MongoDB always fetches the document.',
      'Embedded document queries with dot notation CAN be covered if the dotted path is in the index.',
      'Covered queries return data from the index, which may be stale by microseconds on secondaries. Usually irrelevant but worth knowing.',
      'Count queries can also be covered: db.users.countDocuments({ role: "admin" }) with an index on { role: 1 } examines 0 documents.',
    ],
    challenges: [
      { prompt: 'Find admin user emails', hint: 'db.users.find({ role: "admin" })' },
      { prompt: 'Count admin users', hint: 'db.users.countDocuments({ role: "admin" })' },
    ],
    starterCode: `// Covered queries\n// The fastest query reads no documents:\ndb.users.find({ role: "admin" })`,
  },

  'query-language.indexes.index-builds': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Index Builds</h2>
      <p class="text-sm text-ink-secondary mb-4">Building an index on a large collection is an expensive operation. Understanding how index builds work helps you plan for production deployments without downtime.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Pre-4.2: Foreground vs Background</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Foreground</strong> (default pre-4.2): locks the collection for the entire build. Fast but blocks ALL reads and writes.</li>
        <li><strong>Background</strong>: allows reads and writes during build but is slower and uses more memory. Produces a less efficient index during build.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">4.2+: Optimized Index Builds</h3>
      <p class="text-sm text-ink-secondary mb-4">Starting in MongoDB 4.2, all index builds use an <strong>optimized process</strong> that holds an exclusive lock only at the start and end of the build. During the main build phase, reads and writes proceed normally. This replaced both foreground and background builds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Replica Set Considerations</h3>
      <p class="text-sm text-ink-secondary">On replica sets, index builds happen simultaneously on all data-bearing members. The primary waits for a quorum of members to complete before committing the index. If a secondary falls behind, it can cause replication lag.</p>
    `,
    syntax: `// Modern index build (4.2+) -- no background option needed
db.users.createIndex({ email: 1 })

// Monitor build progress
db.currentOp({ "command.createIndexes": { $exists: true } })

// Cancel an in-progress build (4.4+)
db.runCommand({ dropIndexes: "users", index: "email_1" })
// In 4.4+, this cancels the build if still in progress

// Build index with custom commit quorum (replica set)
db.users.createIndex(
  { email: 1 },
  { commitQuorum: "majority" }
)`,
    examples: [
      {
        title: 'Monitoring index build progress',
        code: `db.currentOp({ "command.createIndexes": { $exists: true } })`,
        result: `{
  "inprog": [{
    "msg": "Index Build: inserting keys from external sorter into index",
    "progress": { "done": 7500000, "total": 10000000 },
    "command": { "createIndexes": "users", "indexes": [{ "key": { "email": 1 } }] }
  }]
}
// 75% complete`
      },
      {
        title: 'Index build impact estimation',
        code: `// Rule of thumb for build time:
// - 10M documents: 1-5 minutes
// - 100M documents: 10-30 minutes
// - 1B documents: 1-4 hours
// Depends on: field size, server specs, current load

// Check collection size before building
db.users.stats().count
db.users.stats().avgObjSize
db.users.totalSize()`,
        result: `// Plan index builds during low-traffic windows
// Monitor replication lag during the build`
      }
    ],
    gotchas: [
      'MongoDB 4.2+ has only ONE build mode. The "background" option is ignored (silently accepted but has no effect).',
      'Index builds hold exclusive locks briefly at the START and END. Long-running transactions may conflict during these phases.',
      'On replica sets, a slow secondary can delay the entire index build commit. Monitor replication lag.',
      'Building an index temporarily uses additional disk space (~2x the final index size) for the external sort.',
      'If a mongod crashes during an index build, it resumes automatically on restart (4.2+). Pre-4.2 background builds did not survive restarts.',
      'The memory limit for index builds is 200MB by default (maxIndexBuildMemoryUsageMegabytes). Exceeding it spills to disk.',
    ],
    challenges: [
      { prompt: 'Check how many users exist', hint: 'db.users.countDocuments({})' },
      { prompt: 'View current indexes', hint: 'db.users.getIndexes()' },
    ],
    starterCode: `// Index builds\n// Plan builds for large collections:\ndb.users.countDocuments({})`,
  },

  // ============================================================
  // COURSE 2: MONGODB AT SCALE
  // ============================================================

  // --- Module: Schema Design Patterns ---

  'at-scale.schema-design.embed-vs-reference': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Embed vs Reference</h2>
      <p class="text-sm text-ink-secondary mb-4">The most fundamental schema design decision in MongoDB: should related data be <strong>embedded</strong> inside the parent document, or stored in a separate collection and <strong>referenced</strong> by ID?</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Embed (Denormalize)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>1:1 relationships</strong>: user profile + user settings</li>
        <li><strong>1:few</strong>: a blog post with a few comments</li>
        <li>Data is <strong>always accessed together</strong></li>
        <li>Child data does not make sense without the parent</li>
        <li>The embedded array will not grow unbounded</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Reference (Normalize)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>1:many</strong> or <strong>many:many</strong> with large cardinality</li>
        <li>Child data is <strong>accessed independently</strong></li>
        <li>Child data is <strong>shared</strong> across multiple parents</li>
        <li>The array would grow without bound (unbounded growth)</li>
        <li>Document would exceed 16MB limit</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Hybrid Approach</h3>
      <p class="text-sm text-ink-secondary">In practice, most schemas use a mix. Embed frequently accessed fields, reference rarely accessed or large data. Example: an order embeds item names/prices (needed for display) but references the full product documents.</p>
    `,
    syntax: `// EMBEDDED: order with items inside
{
  _id: "ord001",
  userId: "u123",
  items: [
    { productId: "p001", name: "Mouse", qty: 1, price: 29.99 },
    { productId: "p002", name: "Keyboard", qty: 1, price: 149.99 }
  ],
  total: 179.98
}

// REFERENCED: order with product IDs only
{
  _id: "ord001",
  userId: "u123",
  itemIds: ["p001", "p002"],
  total: 179.98
}
// Requires a second query: db.products.find({ _id: { $in: itemIds } })`,
    examples: [
      {
        title: 'Embedded: user with address (1:1)',
        code: `// Good: address is always needed with user
{
  _id: "u123",
  name: "Alice",
  address: {
    city: "San Francisco",
    state: "CA",
    zip: "94102"
  }
}
// One read gets everything. No joins.`,
        result: `// Single query, single document, sub-millisecond`
      },
      {
        title: 'Referenced: user with orders (1:many)',
        code: `// Users collection
{ _id: "u123", name: "Alice" }

// Orders collection (separate)
{ _id: "ord001", userId: "u123", total: 179.98 }
{ _id: "ord002", userId: "u123", total: 699.97 }

// Query: find user's orders
db.orders.find({ userId: "u123" })`,
        result: `// Separate collection avoids unbounded array growth
// An active user might have 10,000 orders`
      }
    ],
    gotchas: [
      'Unbounded arrays are the #1 MongoDB anti-pattern. If an array can grow without limit, use a reference instead.',
      'Embedding duplicates data. If the product price changes, you must update it in every order that embedded it (or accept stale data).',
      'MongoDB has a 16MB document size limit. Embedding too much data will hit this ceiling.',
      '$lookup (join) in the aggregation pipeline lets you join referenced data, but it is slower than reading embedded data.',
      'Embed for read performance (one query). Reference for write performance (update in one place).',
    ],
    challenges: [
      { prompt: 'View an order with embedded items', hint: 'db.orders.find({})' },
      { prompt: 'Find all orders for user Alice', hint: 'db.orders.find({ userId: "507f1f77bcf86cd799439011" })' },
    ],
    starterCode: `// Embed vs Reference\n// Orders embed item details:\ndb.orders.find({})`,
  },

  'at-scale.schema-design.subset-pattern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Subset Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The subset pattern embeds only the <strong>most frequently accessed data</strong> in the main document, while storing the full dataset in a separate collection. This keeps the working set small and hot in cache.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">A product might have 10,000 reviews, but the product page only shows the 10 most recent. Embedding all 10,000 reviews bloats the document, wastes cache space, and slows reads. The subset pattern embeds just the top 10.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Implementation</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Embed the <strong>N most recent/relevant</strong> items in the parent document</li>
        <li>Store ALL items in a dedicated collection with a reference back to the parent</li>
        <li>Use application logic or triggers to keep the embedded subset updated</li>
      </ul>
    `,
    syntax: `// Product with subset of reviews embedded
{
  _id: "p001",
  name: "Wireless Mouse",
  price: 29.99,
  recentReviews: [                    // Subset: last 5 only
    { user: "Alice", rating: 5, text: "Great mouse!", date: ISODate() },
    { user: "Bob", rating: 4, text: "Good value", date: ISODate() }
  ],
  reviewCount: 89,
  avgRating: 4.2
}

// All reviews in separate collection
// reviews: { productId: "p001", user: "...", rating: 5, ... }
db.reviews.find({ productId: "p001" }).sort({ date: -1 })`,
    examples: [
      {
        title: 'Product page: embedded subset',
        code: `// Main product document stays small (~1KB)
// Shows on product page without extra queries
db.products.findOne({ _id: "p001" })`,
        result: `// Returns product with 5 recent reviews embedded
// No second query needed for the product page`
      },
      {
        title: 'All reviews page: reference collection',
        code: `// When user clicks "See all 89 reviews"
db.reviews.find({ productId: "p001" })
  .sort({ date: -1 })
  .skip(0).limit(20)`,
        result: `// Paginated query to the full reviews collection
// Only needed when user explicitly requests it`
      }
    ],
    gotchas: [
      'The subset must be kept in sync with the full collection. New reviews need to update both the reviews collection and the embedded subset.',
      'Decide on a sensible subset size. Too large defeats the purpose. Too small may cause frequent secondary queries.',
      'Consider using change streams or application-level triggers to keep the subset updated.',
      'The subset pattern trades write complexity (two writes) for read performance (one read for common case).',
      'Works well with: reviews, comments, activity feeds, recent orders, top scores.',
    ],
    challenges: [
      { prompt: 'View products with their reviews count', hint: 'db.products.find({})' },
      { prompt: 'Find the highest-rated product', hint: 'db.products.find({})' },
    ],
    starterCode: `// Subset pattern\n// Products embed review count and rating:\ndb.products.find({})`,
  },

  'at-scale.schema-design.computed-pattern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Computed Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The computed pattern <strong>precomputes expensive calculations</strong> and stores the results directly in the document. This trades write-time computation for read-time speed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">If every page view requires calculating the average rating from 10,000 reviews, that aggregation runs thousands of times per second. Instead, compute the average once on write and store it.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Computed Fields</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Counts</strong>: reviewCount, followerCount, orderCount</li>
        <li><strong>Aggregates</strong>: avgRating, totalRevenue, maxScore</li>
        <li><strong>Derived</strong>: fullName (from first+last), age (from birthdate)</li>
        <li><strong>Running totals</strong>: lifetime spend, cumulative score</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Update Strategy</h3>
      <p class="text-sm text-ink-secondary">Use <code>$inc</code> for counters and running totals. For averages, store the sum and count separately, then compute the average: <code>avg = sum / count</code>.</p>
    `,
    syntax: `// Product with computed fields
{
  _id: "p001",
  name: "Wireless Mouse",
  price: 29.99,
  reviewCount: 89,        // computed: count of reviews
  avgRating: 4.2,         // computed: average of all ratings
  ratingSum: 373.8,       // stored for incremental avg calculation
  totalSold: 1250         // computed: sum of order quantities
}

// On new review: update count and sum atomically
db.products.updateOne(
  { _id: "p001" },
  {
    $inc: { reviewCount: 1, ratingSum: newRating },
    $set: { avgRating: (currentSum + newRating) / (currentCount + 1) }
  }
)`,
    examples: [
      {
        title: 'Incremental average with $inc',
        code: `// Better: store sum and count, compute avg on read
db.products.updateOne(
  { _id: "p001" },
  { $inc: { reviewCount: 1, ratingSum: 5 } }  // new 5-star review
)

// Read: compute avg in application
// avg = ratingSum / reviewCount
// Or use $divide in aggregation:
db.products.aggregate([
  { $addFields: {
    computedAvg: { $divide: ["$ratingSum", "$reviewCount"] }
  }}
])`,
        result: `// Atomic update, no race conditions
// Average is always accurate`
      },
      {
        title: 'User stats computed on write',
        code: `// On each order completion:
db.users.updateOne(
  { _id: "u123" },
  {
    $inc: { orderCount: 1, lifetimeSpend: 179.98 },
    $set: { lastOrderDate: new Date() },
    $max: { largestOrder: 179.98 }
  }
)`,
        result: `// All stats updated atomically in one write
// Reading user profile never needs to aggregate orders`
      }
    ],
    gotchas: [
      'Computed values can drift out of sync if updates fail partway. Periodic reconciliation (batch recalculation) is recommended.',
      'Use $inc for counters, not read-modify-write. $inc is atomic; read-modify-write has race conditions.',
      'For averages, store sum and count separately. Do not store just the average -- you cannot incrementally update it correctly.',
      'Computed fields increase document write size but dramatically reduce read latency.',
      'Consider whether the computation is read-heavy (compute on write) or write-heavy (compute on read).',
    ],
    challenges: [
      { prompt: 'View product ratings', hint: 'db.products.find({})' },
      { prompt: 'Find the most reviewed product', hint: 'db.products.find({})' },
    ],
    starterCode: `// Computed pattern\n// Products store precomputed rating and review count:\ndb.products.find({})`,
  },

  'at-scale.schema-design.bucket-pattern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Bucket Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The bucket pattern groups related data points into <strong>fixed-size "buckets"</strong> (documents), rather than storing one document per data point. It is particularly effective for <strong>time-series data</strong>, IoT sensor readings, and event logs.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">A sensor emitting readings every second produces 86,400 documents per day. With 1,000 sensors, that is 86.4 million documents daily. The bucket pattern groups readings into hourly (or minute/daily) buckets, reducing document count by 3,600x.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Structure</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Each bucket document represents a <strong>time window</strong> (e.g., 1 hour)</li>
        <li>An <strong>array</strong> inside holds the individual readings</li>
        <li><strong>Precomputed aggregates</strong> (min, max, avg, count) stored at bucket level</li>
        <li>A <strong>count</strong> field tracks the number of entries for bucket-full detection</li>
      </ul>
    `,
    syntax: `// Bucket document: 1 hour of sensor readings
{
  sensorId: "sensor-001",
  bucket: ISODate("2024-02-10T08:00:00Z"),  // start of hour
  count: 3600,
  readings: [
    { ts: ISODate("2024-02-10T08:00:00Z"), temp: 22.1, humidity: 45 },
    { ts: ISODate("2024-02-10T08:00:01Z"), temp: 22.2, humidity: 44 },
    // ... 3598 more entries
  ],
  stats: {
    tempMin: 21.5, tempMax: 23.8, tempAvg: 22.3,
    humidityMin: 42, humidityMax: 48
  }
}

// Insert new reading into current bucket
db.sensorData.updateOne(
  { sensorId: "sensor-001", count: { $lt: 3600 },
    bucket: currentHourStart },
  {
    $push: { readings: { ts: new Date(), temp: 22.5, humidity: 46 } },
    $inc: { count: 1 },
    $min: { "stats.tempMin": 22.5 },
    $max: { "stats.tempMax": 22.5 }
  },
  { upsert: true }
)`,
    examples: [
      {
        title: 'Document count comparison',
        code: `// Without buckets: 1 sensor, 1 year
// 86,400 readings/day x 365 days = 31,536,000 documents

// With hourly buckets:
// 24 buckets/day x 365 days = 8,760 documents
// 3,600x fewer documents!`,
        result: `// Fewer documents = smaller indexes = less memory
// Queries over time ranges scan far fewer documents`
      },
      {
        title: 'Query hourly stats without scanning readings',
        code: `// Get daily temperature range (24 bucket docs)
db.sensorData.aggregate([
  { $match: {
    sensorId: "sensor-001",
    bucket: {
      $gte: ISODate("2024-02-10"),
      $lt: ISODate("2024-02-11")
    }
  }},
  { $group: {
    _id: null,
    dayMin: { $min: "$stats.tempMin" },
    dayMax: { $max: "$stats.tempMax" }
  }}
])`,
        result: `// Reads only 24 documents instead of 86,400
// Stats are precomputed at bucket level`
      }
    ],
    gotchas: [
      'Choose bucket size carefully. Too small = too many documents. Too large = documents approach 16MB limit.',
      'The bucket array is ordered by time, so $push with $each and $position can maintain order.',
      'Precomputed stats (min/max/avg) at the bucket level avoid scanning the readings array.',
      'Use the count field to detect full buckets and create new ones.',
      'MongoDB 5.0+ has native time-series collections that implement bucketing automatically. Use those for new projects.',
    ],
    challenges: [
      { prompt: 'View the logs collection (similar to time-series)', hint: 'db.logs.find({})' },
      { prompt: 'Count logs by service', hint: 'db.logs.find({})' },
    ],
    starterCode: `// Bucket pattern\n// Group time-series data into buckets:\ndb.logs.find({})`,
  },

  'at-scale.schema-design.extended-reference': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Extended Reference Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The extended reference pattern embeds a <strong>partial copy</strong> of a referenced document -- just the fields you need for display, avoiding the need for a second query or $lookup in common read scenarios.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">An order references a user by <code>userId</code>. Every time you display the order, you need the user's name. With a plain reference, that requires a second query. The extended reference copies the user's name into the order document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">What to Copy</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Copy fields that are <strong>read frequently</strong> with the parent</li>
        <li>Copy fields that <strong>rarely change</strong> (name, not login count)</li>
        <li>Always keep the <strong>reference ID</strong> for when you need the full document</li>
        <li>Do NOT copy large or volatile fields</li>
      </ul>
    `,
    syntax: `// Plain reference (requires second query)
{ _id: "ord001", userId: "u123", total: 179.98 }

// Extended reference (no second query for display)
{
  _id: "ord001",
  userId: "u123",
  userName: "Alice Chen",         // copied from user doc
  userEmail: "alice@example.com", // copied from user doc
  total: 179.98
}

// When user name changes, update orders:
db.orders.updateMany(
  { userId: "u123" },
  { $set: { userName: "Alice Chen-Smith" } }
)`,
    examples: [
      {
        title: 'Order with extended product reference',
        code: `// Instead of just productId, embed key product info:
{
  _id: "ord001",
  items: [
    {
      productId: "p001",
      name: "Wireless Mouse",     // extended reference
      price: 29.99,               // price at time of purchase
      qty: 1
    }
  ]
}

// Product page needs full detail:
db.products.findOne({ _id: "p001" })

// Order display needs only name + price:
db.orders.findOne({ _id: "ord001" })  // no join needed!`,
        result: `// One query for order display
// Price is a snapshot at purchase time (intentional duplication)`
      }
    ],
    gotchas: [
      'Copied fields can become stale. Decide whether staleness is acceptable (price at time of order = good, username = update on change).',
      'Updating copied fields requires updating all documents that reference them. This can be expensive for many references.',
      'Do not copy fields that change frequently. loginCount, lastSeen, etc. would require constant updates.',
      'The pattern is essentially controlled denormalization. Document which fields are copied and set up update procedures.',
      'Product prices in orders are often intentionally stale -- they represent the price at purchase time, not current price.',
    ],
    challenges: [
      { prompt: 'View orders with embedded item details', hint: 'db.orders.find({})' },
      { prompt: 'Find orders for a specific user', hint: 'db.orders.find({ userId: "507f1f77bcf86cd799439011" })' },
    ],
    starterCode: `// Extended reference pattern\n// Orders embed product name and price:\ndb.orders.find({})`,
  },

  'at-scale.schema-design.approximation': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Approximation Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The approximation pattern trades <strong>perfect accuracy for performance</strong> by using probabilistic data structures or sampling. It is used when exact counts are too expensive to maintain at scale.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">Counting unique visitors to a page with billions of views requires storing every visitor ID. Exact unique counts need <code>O(n)</code> memory. The HyperLogLog algorithm provides ~98% accurate unique counts using only 12KB of memory, regardless of the number of unique elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Techniques</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Probabilistic counters</strong>: increment by 1 with probability 1/N, multiply count by N</li>
        <li><strong>Sampling</strong>: update on every Nth event, scale up results</li>
        <li><strong>Rolling averages</strong>: maintain exponentially weighted moving average</li>
        <li><strong>Write reduction</strong>: buffer counters in memory, flush periodically</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">MongoDB Implementation</h3>
      <p class="text-sm text-ink-secondary">The simplest MongoDB approximation: increment a pageView counter only on every 10th visit (using a random number). Multiply the stored count by 10 for display. Reduces write load by 90%.</p>
    `,
    syntax: `// Approximate page view counter
// Instead of incrementing on every view:
db.pages.updateOne({ url: "/home" }, { $inc: { views: 1 } })

// Approximate: only write 10% of the time
if (Math.random() < 0.1) {
  db.pages.updateOne(
    { url: "/home" },
    { $inc: { views: 10 } }  // increment by 10
  )
}

// Result: ~90% fewer writes, ~98% accurate count`,
    examples: [
      {
        title: 'Approximate unique counting',
        code: `// Exact: store every visitor ID (expensive)
db.pageViews.updateOne(
  { page: "/home" },
  { $addToSet: { visitors: userId } }  // array grows unbounded!
)

// Approximate: use a fixed-size bitmap or HLL
// Store in application layer, flush summary to MongoDB
{
  page: "/home",
  date: ISODate("2024-02-10"),
  approxUniqueVisitors: 45230,  // from HyperLogLog
  totalViews: 128500            // approximate counter
}`,
        result: `// HyperLogLog: 12KB memory for any number of unique elements
// 98% accuracy is sufficient for analytics dashboards`
      },
      {
        title: 'Write reduction with sampling',
        code: `// High-traffic endpoint: 10,000 requests/second
// Exact counter: 10,000 writes/second to MongoDB

// With 1% sampling:
if (Math.random() < 0.01) {
  db.metrics.updateOne(
    { endpoint: "/api/search", hour: currentHour },
    { $inc: { count: 100 } },
    { upsert: true }
  )
}
// Result: 100 writes/second (99% reduction)`,
        result: `// For analytics and monitoring, approximate counts are fine
// For billing or inventory, use exact counts`
      }
    ],
    gotchas: [
      'Only use approximation where inexact results are acceptable. Never approximate financial transactions, inventory, or billing.',
      'Document your approximation factor. If you sample at 10%, make sure the read path multiplies by 10.',
      'Random sampling can produce noisy results for low-traffic pages. Set a minimum traffic threshold before applying sampling.',
      'The approximation pattern is about reducing write load, not read load. Reads return the precomputed approximate value.',
      'HyperLogLog is not built into MongoDB. Implement it in your application layer (Redis has native HLL support).',
    ],
    challenges: [
      { prompt: 'View product review counts', hint: 'db.products.find({})' },
      { prompt: 'Count total orders', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Approximation pattern\n// Trade accuracy for performance:\ndb.products.find({})`,
  },

  'at-scale.schema-design.tree-patterns': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Tree Patterns</h2>
      <p class="text-sm text-ink-secondary mb-4">Hierarchical data (org charts, categories, file systems, threaded comments) requires special schema patterns in MongoDB. Each pattern optimizes for different query types.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">1. Parent Reference</h3>
      <p class="text-sm text-ink-secondary mb-4">Each node stores its parent's _id. Simple to implement. Fast parent lookup. Slow subtree queries (requires recursive lookups or $graphLookup).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2. Child Reference</h3>
      <p class="text-sm text-ink-secondary mb-4">Each node stores an array of children _ids. Fast child lookup. Slow ancestor queries. Array can grow large for nodes with many children.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">3. Materialized Path</h3>
      <p class="text-sm text-ink-secondary mb-4">Each node stores its full path from root: <code>"Electronics/Computers/Laptops"</code>. Fast subtree queries using regex: <code>/^Electronics/Computers/</code>. Fast ancestor extraction. Renaming a node requires updating all descendants.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">4. Nested Sets</h3>
      <p class="text-sm text-ink-secondary">Each node stores left and right numbers from a depth-first traversal. Very fast subtree and ancestor queries. Very slow updates (insertions require renumbering). Best for read-heavy, rarely-changing trees.</p>
    `,
    syntax: `// 1. Parent Reference
{ _id: "Laptops", parent: "Computers" }
{ _id: "Computers", parent: "Electronics" }
{ _id: "Electronics", parent: null }

// 2. Child Reference
{ _id: "Electronics", children: ["Computers", "Phones"] }
{ _id: "Computers", children: ["Laptops", "Desktops"] }

// 3. Materialized Path
{ _id: "Laptops", path: "Electronics/Computers/Laptops" }
// Find all under Computers:
db.categories.find({ path: /^Electronics\\/Computers/ })

// 4. Ancestors Array (hybrid, recommended)
{
  _id: "Laptops",
  parent: "Computers",
  ancestors: ["Electronics", "Computers"]
}`,
    examples: [
      {
        title: 'Parent reference with $graphLookup',
        code: `// Find entire subtree from "Electronics" downward
db.categories.aggregate([
  { $match: { _id: "Electronics" } },
  { $graphLookup: {
    from: "categories",
    startWith: "$_id",
    connectFromField: "_id",
    connectToField: "parent",
    as: "descendants"
  }}
])`,
        result: `// Returns Electronics with all descendants nested
// $graphLookup is recursive -- handles any depth`
      },
      {
        title: 'Materialized path: find all ancestors',
        code: `// Laptops path: "Electronics/Computers/Laptops"
const doc = db.categories.findOne({ _id: "Laptops" })
const ancestors = doc.path.split("/").slice(0, -1)
// ["Electronics", "Computers"]`,
        result: `// Ancestor extraction is just string splitting
// No additional queries needed`
      }
    ],
    gotchas: [
      'Parent reference is simplest but subtree queries require recursive $graphLookup (can be slow on deep trees).',
      'Materialized path requires updating ALL descendant paths when a node is renamed or moved.',
      'The ancestors array pattern is often the best compromise -- fast subtree, fast ancestor, moderate update cost.',
      'Nested sets are complex to implement and very slow for writes. Only use for static or rarely-changing hierarchies.',
      '$graphLookup has a default depth limit of 100 and a 100MB memory limit.',
    ],
    challenges: [
      { prompt: 'View products by category', hint: 'db.products.find({})' },
      { prompt: 'Find all electronics products', hint: 'db.products.find({ category: "electronics" })' },
    ],
    starterCode: `// Tree patterns\n// Products have categories (flat for now):\ndb.products.find({})`,
  },

  'at-scale.schema-design.polymorphic': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Polymorphic Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The polymorphic pattern stores documents with <strong>different shapes in the same collection</strong>. Each document may have different fields, but they share enough common fields to be queried together.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <p class="text-sm text-ink-secondary mb-4">A content management system stores blog posts, videos, and podcasts. They share <code>title</code>, <code>author</code>, <code>publishDate</code>, but differ in type-specific fields. Rather than three collections, store all content in one with a <code>type</code> discriminator field.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Benefits</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Single collection = single query for all content types</li>
        <li>Shared indexes on common fields</li>
        <li>Easier to add new content types (no schema migration)</li>
        <li>Natural fit for MongoDB's flexible schema</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Discriminator Field</h3>
      <p class="text-sm text-ink-secondary">Add a <code>type</code> field to distinguish shapes. Use partial indexes for type-specific fields to avoid indexing nulls on other types.</p>
    `,
    syntax: `// Blog post
{
  type: "blog",
  title: "MongoDB Schema Design",
  author: "Alice",
  body: "Long text...",
  wordCount: 2500,
  publishDate: ISODate()
}

// Video
{
  type: "video",
  title: "MongoDB Tutorial",
  author: "Bob",
  url: "https://example.com/video.mp4",
  duration: 1800,    // seconds
  resolution: "1080p",
  publishDate: ISODate()
}

// Podcast
{
  type: "podcast",
  title: "Database Deep Dive",
  author: "Carol",
  audioUrl: "https://example.com/ep1.mp3",
  duration: 3600,
  guests: ["Dave", "Eve"],
  publishDate: ISODate()
}`,
    examples: [
      {
        title: 'Query all content types',
        code: `// All content, sorted by date
db.content.find({}).sort({ publishDate: -1 })

// Only videos
db.content.find({ type: "video" })

// All content by author
db.content.find({ author: "Alice" })`,
        result: `// One collection, one index on { publishDate: -1 }
// Works across all content types`
      },
      {
        title: 'Type-specific partial index',
        code: `// Index duration only for videos and podcasts
db.content.createIndex(
  { duration: 1 },
  { partialFilterExpression: { type: { $in: ["video", "podcast"] } } }
)

// Blog posts do not waste space in this index`,
        result: `// Partial indexes pair perfectly with polymorphic pattern`
      }
    ],
    gotchas: [
      'Always include a discriminator field (type, kind, etc.) so you can distinguish document shapes.',
      'Validation is harder. Use JSON Schema validation with oneOf to enforce type-specific shapes.',
      'Wildcard indexes can be useful for polymorphic collections with unpredictable fields.',
      'Type-specific indexes should use partialFilterExpression to avoid indexing irrelevant documents.',
      'The polymorphic pattern is MongoDB at its most natural. Relational databases struggle with this (requiring JOINs across tables or nullable columns).',
    ],
    challenges: [
      { prompt: 'View products (different specs per category)', hint: 'db.products.find({})' },
      { prompt: 'Find all electronics', hint: 'db.products.find({ category: "electronics" })' },
    ],
    starterCode: `// Polymorphic pattern\n// Products have different specs per category:\ndb.products.find({})`,
  },

  'at-scale.schema-design.schema-versioning': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Schema Versioning</h2>
      <p class="text-sm text-ink-secondary mb-4">The schema versioning pattern adds a <strong>schema_version</strong> field to every document. This allows you to evolve your schema over time while maintaining backward compatibility with existing documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">In relational databases, ALTER TABLE changes all rows instantly. In MongoDB, you cannot change 100 million existing documents atomically. Schema versioning lets old and new formats coexist, migrating documents lazily.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Lazy Migration</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>When reading a document, check its <code>schema_version</code></li>
        <li>If it is an old version, transform it to the current format</li>
        <li>Optionally write the updated document back (migrate on read)</li>
        <li>New writes always use the latest schema version</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Application Layer</h3>
      <p class="text-sm text-ink-secondary">Your application must handle ALL active schema versions. Keep a version-to-transformer mapping in your code.</p>
    `,
    syntax: `// Version 1 (original)
{
  _id: "u001",
  schema_version: 1,
  name: "Alice Chen",
  email: "alice@example.com"
}

// Version 2 (split name into first/last)
{
  _id: "u002",
  schema_version: 2,
  firstName: "Bob",
  lastName: "Kumar",
  email: "bob@example.com"
}

// Application migration function
function migrateUser(doc) {
  if (doc.schema_version === 1) {
    const [firstName, ...rest] = doc.name.split(" ");
    return {
      ...doc,
      schema_version: 2,
      firstName,
      lastName: rest.join(" "),
      name: undefined
    };
  }
  return doc;
}`,
    examples: [
      {
        title: 'Lazy migration on read',
        code: `// Read and migrate
const user = db.users.findOne({ _id: "u001" })
if (user.schema_version < 2) {
  const migrated = migrateUser(user)
  db.users.replaceOne({ _id: user._id }, migrated)
  return migrated
}
return user`,
        result: `// Document is migrated when accessed
// Old documents that are never read stay in v1 (saves writes)`
      },
      {
        title: 'Background batch migration',
        code: `// Migrate all v1 documents in batches
db.users.find({ schema_version: 1 }).limit(1000).forEach(doc => {
  const migrated = migrateUser(doc)
  db.users.replaceOne({ _id: doc._id }, migrated)
})

// Run periodically until no v1 documents remain
db.users.countDocuments({ schema_version: 1 })`,
        result: `// Batch migration for when you want to fully phase out old versions
// Can run during off-peak hours`
      }
    ],
    gotchas: [
      'Your application must handle ALL active schema versions simultaneously. This adds code complexity.',
      'Lazy migration means old documents persist until accessed. Stale documents may never be migrated.',
      'Index on schema_version to quickly find documents needing migration.',
      'Test migration functions thoroughly. A bug can corrupt documents.',
      'Keep a migration registry: version 1->2, 2->3, etc. Chain migrations for documents multiple versions behind.',
    ],
    challenges: [
      { prompt: 'View users with different field structures', hint: 'db.users.find({})' },
      { prompt: 'Count total users', hint: 'db.users.countDocuments({})' },
    ],
    starterCode: `// Schema versioning\n// Evolve schemas without downtime:\ndb.users.find({})`,
  },

  'at-scale.schema-design.outlier-pattern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Outlier Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The outlier pattern handles documents that <strong>break the normal schema shape</strong> due to exceptional data. Most users have 10 orders, but one power buyer has 50,000. The outlier pattern avoids penalizing the common case.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">If you embed orders in the user document, the power buyer's document grows to 16MB and breaks. Splitting ALL users to a reference pattern hurts the 99.9% of normal users who benefit from embedding.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Solution</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Design for the <strong>typical case</strong> (embed orders)</li>
        <li>Add a boolean flag: <code>has_overflow: true</code></li>
        <li>When the embedded array exceeds a threshold, move overflow data to a separate collection</li>
        <li>Application checks the flag and queries the overflow collection when needed</li>
      </ul>
    `,
    syntax: `// Normal user (99.9%): orders embedded
{
  _id: "u001",
  name: "Alice",
  orders: [
    { orderId: "o1", total: 29.99 },
    { orderId: "o2", total: 49.99 }
  ],
  has_overflow: false
}

// Power buyer (0.1%): overflow flag set
{
  _id: "u999",
  name: "MegaCorp Purchasing",
  orders: [/* first 100 orders */],
  has_overflow: true
}

// Overflow collection
// order_overflow: { userId: "u999", orderId: "o101", total: ... }`,
    examples: [
      {
        title: 'Application logic for outlier handling',
        code: `function getUserOrders(userId) {
  const user = db.users.findOne({ _id: userId })
  let orders = user.orders || []

  if (user.has_overflow) {
    // Fetch overflow orders from separate collection
    const overflow = db.order_overflow
      .find({ userId })
      .toArray()
    orders = orders.concat(overflow)
  }

  return orders
}`,
        result: `// 99.9% of calls: one fast query (embedded)
// 0.1% of calls: two queries (embedded + overflow)
// The common case is NOT penalized`
      }
    ],
    gotchas: [
      'The outlier threshold should be based on the 16MB limit and your average document size. Leave headroom.',
      'The has_overflow flag must be maintained when adding/removing items from the overflow collection.',
      'Queries that aggregate ALL data must handle both embedded and overflow items.',
      'Consider whether outliers can be identified at insert time or must be detected after the fact.',
      'The outlier pattern adds application complexity. Only use it when the typical case strongly benefits from embedding.',
    ],
    challenges: [
      { prompt: 'Find users with many orders', hint: 'db.orders.find({})' },
      { prompt: 'Count orders per user', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Outlier pattern\n// Handle exceptional documents:\ndb.users.find({})`,
  },

  'at-scale.schema-design.attribute-pattern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Attribute Pattern</h2>
      <p class="text-sm text-ink-secondary mb-4">The attribute pattern restructures <strong>varied key-value attributes</strong> into an array of <code>{ key, value }</code> objects. This makes it possible to index and query any attribute efficiently with a single index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Problem It Solves</h3>
      <p class="text-sm text-ink-secondary mb-4">Products have different specs: a laptop has <code>ram</code>, <code>cpu</code>, <code>screenSize</code>; a shirt has <code>size</code>, <code>color</code>, <code>material</code>. You cannot index every possible spec field -- you would need hundreds of indexes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Solution</h3>
      <p class="text-sm text-ink-secondary mb-4">Store attributes as an array: <code>[{ k: "ram", v: "16GB" }, { k: "cpu", v: "M2" }]</code>. Then create one compound index on <code>{ "attrs.k": 1, "attrs.v": 1 }</code>. This single index supports queries on ANY attribute.</p>
    `,
    syntax: `// Instead of this (requires index per spec field):
{
  name: "MacBook Pro",
  specs: { ram: "16GB", cpu: "M2", screenSize: "14in" }
}

// Attribute pattern (one index covers all):
{
  name: "MacBook Pro",
  attrs: [
    { k: "ram", v: "16GB" },
    { k: "cpu", v: "M2" },
    { k: "screenSize", v: "14in" },
    { k: "weight", v: "1.6kg" }
  ]
}

// One index serves all attribute queries:
db.products.createIndex({ "attrs.k": 1, "attrs.v": 1 })

// Query any attribute:
db.products.find({ attrs: { $elemMatch: { k: "ram", v: "16GB" } } })`,
    examples: [
      {
        title: 'Query any product attribute',
        code: `db.products.createIndex({ "attrs.k": 1, "attrs.v": 1 })

// Find all products with 16GB RAM
db.products.find({
  attrs: { $elemMatch: { k: "ram", v: "16GB" } }
})

// Find all products with screen > 13"
db.products.find({
  attrs: { $elemMatch: { k: "screenSize", v: { $gt: "13" } } }
})`,
        result: `// One index handles every attribute query
// No need for separate indexes on ram, cpu, screenSize, etc.`
      },
      {
        title: 'Attribute pattern for multilingual content',
        code: `// Instead of { title_en, title_es, title_fr, title_de, ... }
{
  translations: [
    { lang: "en", title: "Wireless Mouse" },
    { lang: "es", title: "Raton Inalambrico" },
    { lang: "fr", title: "Souris Sans Fil" }
  ]
}

db.products.createIndex({ "translations.lang": 1 })`,
        result: `// Scales to any number of languages without schema changes`
      }
    ],
    gotchas: [
      'Use $elemMatch for multi-condition attribute queries. Without it, MongoDB may match k from one array element and v from another.',
      'Attribute values become strings, losing type information. "16" < "8" in string comparison. Consider storing typed values separately.',
      'The attribute array is a multikey index field, so covered queries are not possible.',
      'The attribute pattern makes documents less readable. Use it when the number of possible attributes is large and variable.',
      'This pattern is common in e-commerce, IoT, and any domain with heterogeneous product/device attributes.',
    ],
    challenges: [
      { prompt: 'View product specs', hint: 'db.products.find({})' },
      { prompt: 'Find electronics products', hint: 'db.products.find({ category: "electronics" })' },
    ],
    starterCode: `// Attribute pattern\n// Products have varied specs:\ndb.products.find({})`,
  },

  'at-scale.schema-design.doc-versioning': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Document Versioning</h2>
      <p class="text-sm text-ink-secondary mb-4">Document versioning maintains an <strong>audit trail</strong> of all changes to a document. This is essential for compliance, undo functionality, and change history.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Strategy 1: Current + History Collection</h3>
      <p class="text-sm text-ink-secondary mb-4">Keep the current version in the main collection for fast reads. On every update, copy the old version to a <code>_history</code> collection with a timestamp and version number.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Strategy 2: Version Array (Embedded)</h3>
      <p class="text-sm text-ink-secondary mb-4">Embed previous versions in an array within the document. Simpler but the document grows with every change. Best for documents with few updates.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Strategy 3: Event Sourcing</h3>
      <p class="text-sm text-ink-secondary">Store the sequence of changes (events/deltas) rather than full snapshots. Reconstruct any version by replaying events. Most storage-efficient but complex to implement.</p>
    `,
    syntax: `// Strategy 1: Separate history collection
// Main collection (current version)
{
  _id: "doc001",
  version: 3,
  title: "Schema Design Guide",
  body: "Updated content...",
  updatedAt: ISODate("2024-02-15")
}

// History collection (all previous versions)
{
  docId: "doc001",
  version: 1,
  data: { title: "Schema Guide", body: "Original..." },
  changedAt: ISODate("2024-02-10"),
  changedBy: "alice"
}
{
  docId: "doc001",
  version: 2,
  data: { title: "Schema Design Guide", body: "First edit..." },
  changedAt: ISODate("2024-02-12"),
  changedBy: "bob"
}`,
    examples: [
      {
        title: 'Save version before update',
        code: `function updateWithHistory(collection, docId, update, userId) {
  const current = db[collection].findOne({ _id: docId })

  // Save current version to history
  db[collection + "_history"].insertOne({
    docId: docId,
    version: current.version,
    data: current,
    changedAt: new Date(),
    changedBy: userId
  })

  // Update the document with incremented version
  db[collection].updateOne(
    { _id: docId },
    { ...update, $inc: { version: 1 }, $set: { updatedAt: new Date() } }
  )
}`,
        result: `// Every update creates a history record
// Current document always has the latest version`
      },
      {
        title: 'Retrieve document at a specific version',
        code: `// Get version 2 of doc001
db.docs_history.findOne({ docId: "doc001", version: 2 })

// Get full change history
db.docs_history.find({ docId: "doc001" })
  .sort({ version: 1 })`,
        result: `// Full audit trail with who changed what and when`
      }
    ],
    gotchas: [
      'Strategy 1 (separate collection) doubles your write load. Every update becomes two writes.',
      'Strategy 2 (embedded array) causes document growth. Each edit adds to the array, approaching the 16MB limit.',
      'Index the history collection on { docId: 1, version: -1 } for fast version lookups.',
      'Consider TTL indexes on the history collection to automatically purge old versions.',
      'For compliance (GDPR, HIPAA), you may need to purge history selectively. Plan for deletion.',
    ],
    challenges: [
      { prompt: 'View orders (each has a status trail)', hint: 'db.orders.find({})' },
      { prompt: 'Find all users', hint: 'db.users.find({})' },
    ],
    starterCode: `// Document versioning\n// Track changes over time:\ndb.orders.find({})`,
  },

  'at-scale.schema-design.anti-patterns': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Schema Anti-Patterns</h2>
      <p class="text-sm text-ink-secondary mb-4">These are common MongoDB schema mistakes that cause performance problems, data integrity issues, or operational headaches at scale.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">1. Massive Arrays (Unbounded Growth)</h3>
      <p class="text-sm text-ink-secondary mb-4">Embedding an array that grows without limit (followers, events, logs). As the array grows, updates become slower (MongoDB must rewrite the entire document), and eventually you hit the 16MB limit.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2. Unnecessary Indexes</h3>
      <p class="text-sm text-ink-secondary mb-4">Every index slows down writes and consumes RAM. Collections with 20+ indexes are common culprits. Each write must update ALL indexes. Unused indexes waste resources.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">3. Bloated Documents</h3>
      <p class="text-sm text-ink-secondary mb-4">Storing large blobs, base64 images, or full log texts in documents. These push working set out of RAM and slow all queries on the collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">4. Case-Sensitive Duplicate Keys</h3>
      <p class="text-sm text-ink-secondary mb-4">Unique index on <code>email</code> allows "Alice@ex.com" and "alice@ex.com" as separate entries. Use collation with <code>strength: 2</code> for case-insensitive uniqueness.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">5. Using $where and JavaScript Execution</h3>
      <p class="text-sm text-ink-secondary">$where runs JavaScript on every document. It cannot use indexes and is extremely slow. Use native query operators instead.</p>
    `,
    syntax: `// ANTI-PATTERN 1: Unbounded array
{
  _id: "u001",
  followers: ["u002", "u003", ... /* 5 million entries */]
}
// FIX: separate collection { followerId, followeeId }

// ANTI-PATTERN 2: Too many indexes
db.users.getIndexes()  // 25 indexes = 25x write amplification
// FIX: audit and drop unused indexes

// ANTI-PATTERN 3: $where (never use this)
db.users.find({ $where: "this.age > 25 && this.name.length > 5" })
// FIX: db.users.find({ age: { $gt: 25 } })

// ANTI-PATTERN 4: Storing large data inline
{ _id: "u001", avatar: "<base64 of 5MB image>" }
// FIX: Store in GridFS or external storage (S3), reference by URL`,
    examples: [
      {
        title: 'Detecting unused indexes',
        code: `// Check index usage stats
db.users.aggregate([{ $indexStats: {} }])`,
        result: `[
  { name: "_id_", accesses: { ops: 15234 } },
  { name: "email_1", accesses: { ops: 8912 } },
  { name: "role_1_tags_1", accesses: { ops: 0 } }  // UNUSED!
]
// Drop unused indexes to reduce write overhead`
      },
      {
        title: 'Case-insensitive unique index',
        code: `db.users.createIndex(
  { email: 1 },
  {
    unique: true,
    collation: { locale: "en", strength: 2 }
  }
)

// Now "Alice@ex.com" and "alice@ex.com" are treated as duplicates`,
        result: `// strength: 2 ignores case
// strength: 1 ignores case and diacritics`
      }
    ],
    gotchas: [
      'Arrays should have a practical upper bound. If it can grow past a few hundred elements, use a separate collection.',
      'Monitor index usage with $indexStats. Drop indexes with zero operations over 30+ days.',
      'Long field names waste storage. { emailAddress: "..." } vs { e: "..." } -- but readability usually wins.',
      'Storing dates as strings prevents proper sorting and range queries. Always use ISODate.',
      'Not using projection: fetching entire 10KB documents when you only need 2 fields wastes network bandwidth and RAM.',
    ],
    challenges: [
      { prompt: 'View the structure of user documents', hint: 'db.users.find({})' },
      { prompt: 'Check product document sizes', hint: 'db.products.find({})' },
    ],
    starterCode: `// Anti-patterns\n// Learn what NOT to do:\ndb.users.find({})`,
  },

  // --- Module: Replication ---

  'at-scale.replication.replica-set-arch': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Replica Set Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">A replica set is a group of <strong>mongod instances</strong> that maintain the same data set. It provides <strong>redundancy</strong> (data survives server failure) and <strong>high availability</strong> (automatic failover).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Member Types</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Primary</strong>: receives ALL write operations. Only one primary at a time.</li>
        <li><strong>Secondary</strong>: replicates data from the primary. Can serve reads (with read preference). Can be elected primary.</li>
        <li><strong>Arbiter</strong>: votes in elections but holds NO data. Used to break ties in even-numbered sets. Avoid in production.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Minimum Configuration</h3>
      <p class="text-sm text-ink-secondary mb-4">A replica set needs an odd number of voting members (typically 3, 5, or 7) to achieve majority for elections. Maximum: 50 members, but at most 7 can vote.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Automatic Failover</h3>
      <p class="text-sm text-ink-secondary">If the primary becomes unreachable, secondaries call an <strong>election</strong>. A secondary with the most recent data and highest priority is elected as the new primary. Failover typically completes within 10-12 seconds.</p>
    `,
    syntax: `// Initialize a replica set
rs.initiate({
  _id: "myReplicaSet",
  members: [
    { _id: 0, host: "mongo1:27017" },
    { _id: 1, host: "mongo2:27017" },
    { _id: 2, host: "mongo3:27017" }
  ]
})

// Check replica set status
rs.status()

// Add a member
rs.add("mongo4:27017")

// Add an arbiter (avoid in production)
rs.addArb("mongo5:27017")

// Step down the primary (trigger election)
rs.stepDown()`,
    examples: [
      {
        title: 'Checking replica set status',
        code: `rs.status()`,
        result: `{
  "set": "myReplicaSet",
  "members": [
    { "name": "mongo1:27017", "stateStr": "PRIMARY", "health": 1 },
    { "name": "mongo2:27017", "stateStr": "SECONDARY", "health": 1 },
    { "name": "mongo3:27017", "stateStr": "SECONDARY", "health": 1 }
  ]
}`
      },
      {
        title: 'Configure member priorities',
        code: `// Set priority to control election preference
cfg = rs.conf()
cfg.members[0].priority = 10  // strongly prefer as primary
cfg.members[1].priority = 5
cfg.members[2].priority = 1
rs.reconfig(cfg)`,
        result: `// Higher priority = more likely to be elected primary
// Priority 0 = can NEVER become primary (hidden, delayed, etc)`
      }
    ],
    gotchas: [
      'Arbiters are a legacy pattern. They vote but hold no data, so they cannot take over if both data-bearing members fail. Use 3 full data members instead.',
      'All members in a replica set must be able to reach each other over the network. Firewalls/security groups must allow mongod port.',
      'A replica set with an even number of voting members can have split-brain issues. Always use odd numbers.',
      'The maximum number of voting members is 7. Additional members (up to 50) can replicate but not vote.',
      'Failover is NOT instant. There is a 10-12 second window where no primary exists. Applications must handle this (retry writes).',
    ],
    challenges: [
      { prompt: 'Explore users collection', hint: 'db.users.find({})' },
      { prompt: 'Count total documents across collections', hint: 'db.users.countDocuments({})' },
    ],
    starterCode: `// Replica set architecture\n// High availability fundamentals:\ndb.users.find({})`,
  },

  'at-scale.replication.elections': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Replica Set Elections</h2>
      <p class="text-sm text-ink-secondary mb-4">When the primary becomes unavailable, the remaining members hold an <strong>election</strong> to choose a new primary. Understanding elections helps you design for minimal downtime.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Election Triggers</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Primary becomes unreachable (crash, network partition)</li>
        <li><code>rs.stepDown()</code> is called (maintenance)</li>
        <li>A higher-priority member becomes available</li>
        <li>Replica set reconfiguration</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Election Process</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>A secondary detects the primary is unreachable (heartbeat timeout: 10 seconds)</li>
        <li>It calls for an election (electionTimeoutMillis: 10 seconds default)</li>
        <li>Members vote based on: <strong>priority</strong>, <strong>data freshness</strong>, and <strong>connectivity</strong></li>
        <li>A candidate needs a <strong>majority of votes</strong> to win</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Priority</h3>
      <p class="text-sm text-ink-secondary">Members with higher priority are preferred. Priority 0 means the member can NEVER become primary (useful for reporting replicas or delayed members).</p>
    `,
    syntax: `// Configure election timeout
cfg = rs.conf()
cfg.settings.electionTimeoutMillis = 10000  // default: 10 seconds
rs.reconfig(cfg)

// Step down primary for maintenance
rs.stepDown(60)  // step down for 60 seconds

// Prevent a member from becoming primary
cfg.members[2].priority = 0
rs.reconfig(cfg)

// Force reconfiguration (dangerous, use in emergencies)
rs.reconfig(cfg, { force: true })`,
    examples: [
      {
        title: 'Election timeline',
        code: `// T+0s:   Primary crashes
// T+10s:  Secondaries detect heartbeat failure
// T+10-12s: Election called, votes exchanged
// T+12s:  New primary elected
// T+12s+: New primary accepts writes

// Total downtime: ~12 seconds`,
        result: `// Applications should use retryable writes
// to automatically retry during election windows`
      },
      {
        title: 'Checking who voted and why',
        code: `// Check the log for election events
db.adminCommand({ replSetGetStatus: 1 })

// Key fields:
// electionCandidateMetrics
// electionParticipantMetrics
// lastElectionDate
// electionTerm`,
        result: `// Each election increments the term number
// A member only votes once per term`
      }
    ],
    gotchas: [
      'During an election (10-12 seconds), there is NO primary. Writes will fail. Use retryable writes (retryWrites=true in connection string).',
      'If no member can achieve a majority vote, the replica set runs with NO primary indefinitely. All members become secondaries.',
      'Network partitions can cause a minority partition to lose its primary but be unable to elect a new one.',
      'Priority 0 members can still VOTE in elections, they just cannot be elected primary.',
      'Adjusting priority does not trigger an election immediately. The higher-priority member catches up first, then calls an election.',
    ],
    challenges: [
      { prompt: 'View the users collection', hint: 'db.users.find({})' },
      { prompt: 'Count active users', hint: 'db.users.countDocuments({ active: true })' },
    ],
    starterCode: `// Replica set elections\n// Automatic failover:\ndb.users.find({})`,
  },

  'at-scale.replication.oplog': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">The Oplog</h2>
      <p class="text-sm text-ink-secondary mb-4">The oplog (operation log) is a <strong>capped collection</strong> (<code>local.oplog.rs</code>) on the primary that records every write operation. Secondaries tail this collection to replicate data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Every insert, update, and delete on the primary is recorded as an oplog entry</li>
        <li>Oplog entries are <strong>idempotent</strong> -- applying them multiple times produces the same result</li>
        <li>Secondaries continuously pull new entries from the primary's oplog and apply them locally</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Oplog Window</h3>
      <p class="text-sm text-ink-secondary mb-4">The oplog is a capped collection with a fixed size. The "oplog window" is the time span between the oldest and newest entries. If a secondary falls behind more than the oplog window, it needs a full resync.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sizing the Oplog</h3>
      <p class="text-sm text-ink-secondary">Default oplog size: 5% of free disk space (at least 990MB, at most 50GB). Size it so the oplog window covers your longest expected maintenance window (typically 24-72 hours).</p>
    `,
    syntax: `// View oplog status
rs.printReplicationInfo()
// Shows: oplog size, first/last event, oplog window

// View oplog entries
use local
db.oplog.rs.find().sort({ ts: -1 }).limit(5)

// Resize oplog (4.0+)
db.adminCommand({
  replSetResizeOplog: 1,
  size: 16384  // MB (16 GB)
})

// Check replication lag
rs.printSecondaryReplicationInfo()`,
    examples: [
      {
        title: 'Oplog entry anatomy',
        code: `// An oplog entry for an insert:
{
  ts: Timestamp(1707552000, 1),  // operation timestamp
  t: NumberLong(1),               // election term
  h: NumberLong("..."),           // unique hash
  v: 2,                           // version
  op: "i",                        // operation: i=insert, u=update, d=delete
  ns: "mydb.users",               // namespace
  o: {                            // the document/operation
    _id: "u001",
    name: "Alice",
    email: "alice@example.com"
  }
}`,
        result: `// op types: i(insert), u(update), d(delete), c(command), n(noop)`
      },
      {
        title: 'Check oplog window',
        code: `rs.printReplicationInfo()`,
        result: `configured oplog size:   1024MB
log length start to end: 172800 secs (48.0 hrs)
oplog first event time:  Mon Feb 08 2024 00:00:00
oplog last event time:   Wed Feb 10 2024 00:00:00
// 48-hour window: a secondary can be down for 48hrs and still catch up`
      }
    ],
    gotchas: [
      'If a secondary falls behind the oplog window, it cannot catch up and requires a FULL RESYNC (copies all data from scratch).',
      'Bulk operations generate many oplog entries. An updateMany touching 1M docs creates 1M oplog entries.',
      'The oplog is a capped collection -- old entries are automatically overwritten. You cannot query historical oplog data once overwritten.',
      'Oplog entries are idempotent: $set replaces the value, not $inc. An $inc: { count: 1 } becomes $set: { count: newValue } in the oplog.',
      'Monitor oplog window size. If it shrinks below your maintenance window, resize the oplog.',
    ],
    challenges: [
      { prompt: 'Explore the orders collection', hint: 'db.orders.find({})' },
      { prompt: 'Count all logs', hint: 'db.logs.countDocuments({})' },
    ],
    starterCode: `// The oplog\n// Replication backbone:\ndb.orders.find({})`,
  },

  'at-scale.replication.read-preferences': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Read Preferences</h2>
      <p class="text-sm text-ink-secondary mb-4">Read preference controls which replica set member(s) receive read operations. By default, all reads go to the primary. Routing reads to secondaries can distribute load but introduces <strong>staleness</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Read Preference Modes</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>primary</strong> (default): all reads to primary. Strongest consistency.</li>
        <li><strong>primaryPreferred</strong>: read from primary if available, otherwise secondary.</li>
        <li><strong>secondary</strong>: all reads to secondaries. Primary only handles writes.</li>
        <li><strong>secondaryPreferred</strong>: prefer secondaries, fall back to primary.</li>
        <li><strong>nearest</strong>: lowest network latency member, regardless of role.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">maxStalenessSeconds</h3>
      <p class="text-sm text-ink-secondary mb-4">Limits how stale a secondary can be. If a secondary's replication lag exceeds this threshold, the driver will not route reads to it. Minimum value: 90 seconds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Tag Sets</h3>
      <p class="text-sm text-ink-secondary">Route reads to specific members using tags: <code>{ region: "us-east", type: "analytics" }</code>. Useful for geographic read locality or dedicated reporting replicas.</p>
    `,
    syntax: `// Connection string read preference
mongodb://host1,host2,host3/mydb?readPreference=secondaryPreferred

// In driver code
db.users.find({}).readPref("secondary")
db.users.find({}).readPref("secondary", [{ region: "us-east" }])

// With maxStalenessSeconds
db.users.find({}).readPref("secondary", [], { maxStalenessSeconds: 120 })

// Tag-based routing
// Member config:
// { _id: 0, host: "...", tags: { region: "us-east", role: "analytics" } }
db.users.find({}).readPref("secondary", [{ region: "us-east" }])`,
    examples: [
      {
        title: 'Analytics on secondary',
        code: `// Route heavy analytics queries to a secondary
// so they don't impact primary performance

db.orders.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } }
]).readPref("secondary")`,
        result: `// Analytics queries read from secondaries
// Primary handles only writes and real-time reads`
      },
      {
        title: 'Geographic read routing',
        code: `// Members tagged by region:
// mongo-east: { region: "us-east" }
// mongo-west: { region: "us-west" }
// mongo-eu:   { region: "eu-west" }

// App in US East reads from nearest US East member
db.users.find({}).readPref("nearest", [{ region: "us-east" }])`,
        result: `// Reduces cross-region latency
// Reads served from same datacenter`
      }
    ],
    gotchas: [
      'Reading from secondaries means reading potentially STALE data. Secondaries may be milliseconds to seconds behind.',
      'In a failover, primary read preference fails until a new primary is elected. primaryPreferred falls back to secondary.',
      'secondary read preference fails if NO secondaries are available (all crashed or removed).',
      'maxStalenessSeconds minimum is 90 seconds. You cannot set it lower.',
      'Never read from secondaries for data you just wrote. Use primary read preference for read-after-write consistency.',
    ],
    challenges: [
      { prompt: 'Find all active users', hint: 'db.users.find({ active: true })' },
      { prompt: 'Count orders by status', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Read preferences\n// Control where reads go:\ndb.users.find({ active: true })`,
  },

  'at-scale.replication.write-concern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Write Concern</h2>
      <p class="text-sm text-ink-secondary mb-4">Write concern specifies the level of <strong>acknowledgment</strong> requested from MongoDB for write operations. It controls the trade-off between write speed and data durability.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Write Concern Levels</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>w: 0</code> -- <strong>Fire and forget</strong>. No acknowledgment. Fastest but can lose data.</li>
        <li><code>w: 1</code> -- <strong>Primary acknowledged</strong> (default). Primary confirmed the write to memory.</li>
        <li><code>w: "majority"</code> -- <strong>Majority acknowledged</strong>. A majority of voting members confirmed. Survives primary failure.</li>
        <li><code>w: &lt;number&gt;</code> -- Acknowledged by exactly N members.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Journal (j option)</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>j: true</code> requires the write to be committed to the <strong>on-disk journal</strong> before acknowledgment. Without journaling, a crash between write and checkpoint (every 60 seconds) could lose data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">wtimeout</h3>
      <p class="text-sm text-ink-secondary">Limits how long the server waits for the write concern to be satisfied. A timeout does NOT roll back the write -- it may still complete on some members. It only means the client did not receive acknowledgment.</p>
    `,
    syntax: `// w: 0 -- fire and forget (dangerous)
db.logs.insertOne(
  { level: "info", msg: "ping" },
  { writeConcern: { w: 0 } }
)

// w: 1 -- primary acknowledged (default)
db.users.insertOne({ name: "Alice" })

// w: "majority" -- survives primary failure
db.users.insertOne(
  { name: "Alice" },
  { writeConcern: { w: "majority" } }
)

// w: "majority" + journal -- maximum durability
db.orders.insertOne(
  { userId: "u123", total: 99.99 },
  { writeConcern: { w: "majority", j: true, wtimeout: 5000 } }
)`,
    examples: [
      {
        title: 'Write concern trade-offs',
        code: `// w:0  -- Fastest.  Can lose ALL writes if primary crashes.
// w:1  -- Fast.     Can lose RECENT writes if primary crashes
//                    before replication.
// w:maj -- Slower.  Writes survive primary failure.
//                    Cannot be rolled back.
// w:maj + j:true -- Slowest. Writes survive primary crash
//                    AND power loss.`,
        result: `// Guideline:
// Logs, metrics -> w:1 (speed matters, loss is acceptable)
// User data -> w:"majority" (durability matters)
// Financial -> w:"majority", j:true (maximum safety)`
      },
      {
        title: 'wtimeout behavior',
        code: `db.users.insertOne(
  { name: "Alice" },
  { writeConcern: { w: "majority", wtimeout: 1000 } }
)

// If majority not achieved within 1 second:
// - Primary HAS the write
// - Some secondaries MAY have it
// - Client receives a WriteConcernError
// - The write is NOT rolled back`,
        result: `// wtimeout does NOT undo the write!
// It only tells the client "I could not confirm majority in time"`
      }
    ],
    gotchas: [
      'w:0 can lose data silently. Use only for non-critical data (debug logs, metrics).',
      'w:1 can lose data if the primary crashes before the write replicates to any secondary.',
      'w:"majority" writes cannot be rolled back, even if the primary fails. They are durable.',
      'wtimeout does NOT rollback the write. The write may still propagate; the client just did not get confirmation.',
      'Default write concern changed to w:"majority" in MongoDB 5.0. Previous versions defaulted to w:1.',
      'j:true without w:"majority" still has a window of vulnerability: journaled on primary but not replicated.',
    ],
    challenges: [
      { prompt: 'View the orders collection', hint: 'db.orders.find({})' },
      { prompt: 'Count all orders', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Write concern\n// Durability vs performance:\ndb.orders.find({})`,
  },

  'at-scale.replication.read-concern': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Read Concern</h2>
      <p class="text-sm text-ink-secondary mb-4">Read concern specifies the <strong>consistency and isolation</strong> level for read operations. It controls whether you might read data that could later be rolled back.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Read Concern Levels</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>"local"</code> (default): returns the node's most recent data. No guarantee it will not be rolled back.</li>
        <li><code>"available"</code>: like local, but for sharded clusters. Returns data available on the shard, even orphaned documents during chunk migration.</li>
        <li><code>"majority"</code>: returns data acknowledged by a majority. Will NOT be rolled back.</li>
        <li><code>"linearizable"</code>: returns data that reflects all successful majority-acknowledged writes before the read. Strongest. Slow. Only works on primary.</li>
        <li><code>"snapshot"</code>: used within multi-document transactions. Provides a consistent snapshot of data at a point in time.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Read Concern + Write Concern</h3>
      <p class="text-sm text-ink-secondary">For read-your-writes consistency, use <code>w: "majority"</code> for writes and <code>readConcern: "majority"</code> for reads. Without this pairing, you may write data and then fail to read it back immediately.</p>
    `,
    syntax: `// Read concern: local (default)
db.users.find({}).readConcern("local")

// Read concern: majority (no rollback risk)
db.users.find({}).readConcern("majority")

// Read concern: linearizable (strongest, slowest)
db.users.find({ _id: "u001" }).readConcern("linearizable")

// Read concern: snapshot (inside transaction)
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})`,
    examples: [
      {
        title: 'Read concern comparison',
        code: `// local: "Give me whatever you have"
// Fastest, but might read data that gets rolled back

// majority: "Give me only confirmed data"
// Slightly slower, but data is guaranteed durable

// linearizable: "Give me the absolute latest confirmed data"
// Slowest, waits for current primary to confirm majority`,
        result: `// For most applications: "majority" is the right choice
// For real-time trading/financial: "linearizable"
// For analytics on secondaries: "local" is fine`
      },
      {
        title: 'The safe combination',
        code: `// Write with majority + read with majority =
// guaranteed read-your-writes consistency

db.users.insertOne(
  { name: "Alice" },
  { writeConcern: { w: "majority" } }
)

db.users.findOne(
  { name: "Alice" },
  { readConcern: { level: "majority" } }
)`,
        result: `// Alice is guaranteed to appear in the read
// Without majority on both, Alice might not appear yet`
      }
    ],
    gotchas: [
      '"local" is the default. You may read data that gets rolled back if the primary fails before replicating.',
      '"linearizable" only works with queries on the primary that match at most one document. Avoid with range queries.',
      '"available" is dangerous on sharded clusters: it may return orphaned documents during chunk migration.',
      '"majority" requires the WiredTiger storage engine. MMAPv1 does not support it.',
      '"snapshot" is only available within a multi-document transaction.',
    ],
    challenges: [
      { prompt: 'Find all users', hint: 'db.users.find({})' },
      { prompt: 'Find a specific user by name', hint: 'db.users.findOne({ name: "Alice Chen" })' },
    ],
    starterCode: `// Read concern\n// Consistency guarantees:\ndb.users.find({})`,
  },

  'at-scale.replication.causal-consistency': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Causal Consistency</h2>
      <p class="text-sm text-ink-secondary mb-4">Causal consistency ensures that operations in a <strong>client session</strong> are observed in causal order. If operation A causally precedes operation B, then every node that sees B has also seen A.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Problem</h3>
      <p class="text-sm text-ink-secondary mb-4">Without causal consistency, a client might: (1) write to the primary, (2) read from a secondary that has not replicated yet, and (3) not see its own write. This is confusing and breaks application logic.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Causal Consistency Guarantees</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Read your writes</strong>: you always see data you wrote</li>
        <li><strong>Monotonic reads</strong>: you never see data go backward in time</li>
        <li><strong>Monotonic writes</strong>: your writes are applied in order</li>
        <li><strong>Writes follow reads</strong>: a write after a read is guaranteed to observe that read's data</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Implementation</h3>
      <p class="text-sm text-ink-secondary">Achieved through <strong>sessions</strong> and <strong>afterClusterTime</strong>. The driver tracks the cluster time of each operation and ensures subsequent reads wait until the secondary has caught up to that time.</p>
    `,
    syntax: `// Start a causally consistent session
const session = db.getMongo().startSession({ causalConsistency: true })
const usersCol = session.getDatabase("mydb").getCollection("users")

// Write to primary
usersCol.insertOne({ name: "Alice", role: "admin" })

// Read from secondary -- guaranteed to see Alice
usersCol.find({ name: "Alice" }).readPref("secondary")

// End session
session.endSession()`,
    examples: [
      {
        title: 'Without causal consistency (broken)',
        code: `// Step 1: write to primary
db.users.insertOne({ name: "NewUser" })

// Step 2: read from secondary (may not see NewUser!)
db.users.find({ name: "NewUser" }).readPref("secondary")

// Result: possibly empty! Secondary has not replicated yet.`,
        result: `// The write succeeded, but the read goes to a stale secondary
// This violates "read your writes"`
      },
      {
        title: 'With causal consistency (fixed)',
        code: `const session = db.getMongo().startSession({
  causalConsistency: true
})
const col = session.getDatabase("mydb").users

// Write to primary
col.insertOne({ name: "NewUser" })

// Read from secondary -- session ensures consistency
col.find({ name: "NewUser" }).readPref("secondary")

// Guaranteed to see NewUser!
session.endSession()`,
        result: `// The session tracks afterClusterTime
// Secondary waits until it has replicated past that time
// Then returns results`
      }
    ],
    gotchas: [
      'Causal consistency requires w:"majority" and readConcern:"majority" to be fully effective.',
      'It only applies WITHIN a single client session. Different sessions have no causal guarantees with each other.',
      'The secondary may need to wait for replication to catch up, adding latency to reads.',
      'Causal consistency does NOT provide linearizability. Two concurrent sessions may see different orders.',
      'Sessions expire after 30 minutes of inactivity by default.',
    ],
    challenges: [
      { prompt: 'View all users', hint: 'db.users.find({})' },
      { prompt: 'Find a specific order', hint: 'db.orders.findOne({})' },
    ],
    starterCode: `// Causal consistency\n// Read-your-writes guarantee:\ndb.users.find({})`,
  },

  // --- Module: Sharding ---

  'at-scale.sharding.why-shard': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Why Shard?</h2>
      <p class="text-sm text-ink-secondary mb-4">Sharding distributes data across multiple servers (<strong>horizontal scaling</strong>). It is MongoDB's solution when a single server cannot handle the data volume, throughput, or working set size.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Vertical vs Horizontal Scaling</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Vertical scaling</strong>: bigger server (more RAM, faster CPU, larger disks). Simple but has limits and gets expensive.</li>
        <li><strong>Horizontal scaling (sharding)</strong>: more servers, each holding a portion of the data. Scales nearly linearly but adds complexity.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Shard</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Working set exceeds available RAM (cache thrashing)</li>
        <li>Write throughput exceeds single server capacity</li>
        <li>Storage exceeds single server disk capacity</li>
        <li>Geographic distribution requirements</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When NOT to Shard</h3>
      <p class="text-sm text-ink-secondary">Sharding adds operational complexity. If you can solve your problem with better indexes, schema optimization, or a larger server, do that first. Most applications never need sharding.</p>
    `,
    syntax: `// Enable sharding on a database
sh.enableSharding("mydb")

// Shard a collection with a shard key
sh.shardCollection("mydb.orders", { userId: "hashed" })

// Check sharding status
sh.status()

// View shard distribution
db.orders.getShardDistribution()`,
    examples: [
      {
        title: 'Scaling comparison',
        code: `// Vertical scaling path:
// 16GB RAM -> 64GB -> 256GB -> 512GB -> ??? (limit)
// Cost: $200/mo -> $800 -> $3000 -> $8000

// Horizontal scaling (sharding):
// 3 x 16GB servers -> 6 x 16GB -> 12 x 16GB -> ...
// Cost: $600/mo -> $1200 -> $2400 (linear)`,
        result: `// Vertical scaling is cheaper and simpler at first
// But has diminishing returns and hard limits
// Horizontal scaling is more complex but scales further`
      },
      {
        title: 'Pre-sharding checklist',
        code: `// Before sharding, try these first:
// 1. Add/optimize indexes (explain() analysis)
// 2. Fix schema (embed vs reference, denormalize)
// 3. Add more RAM (fit working set in cache)
// 4. Use read replicas (secondary reads)
// 5. Archive old data (reduce collection size)

// Only shard when all above are exhausted`,
        result: `// Sharding should be the last resort, not the first
// It adds: mongos routers, config servers, operational overhead`
      }
    ],
    gotchas: [
      'Sharding is operationally complex. It adds mongos routers, config servers, and balancer management.',
      'Once you shard a collection, you cannot unshard it (pre-8.0). Choose your shard key carefully.',
      'Most MongoDB deployments never need sharding. A single replica set with good indexes handles millions of operations per second.',
      'Sharding does NOT automatically improve query performance. Without a good shard key, it can make queries slower.',
      'The shard key is THE most important decision. A bad shard key can make sharding worse than a single server.',
    ],
    challenges: [
      { prompt: 'View order data volume', hint: 'db.orders.find({})' },
      { prompt: 'Count total documents', hint: 'db.users.countDocuments({})' },
    ],
    starterCode: `// Why shard?\n// Horizontal scaling fundamentals:\ndb.orders.find({})`,
  },

  'at-scale.sharding.shard-architecture': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Shard Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">A sharded MongoDB cluster has three component types: <strong>shard servers</strong>, <strong>config servers</strong>, and <strong>mongos routers</strong>. Each plays a distinct role.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Shard Servers</h3>
      <p class="text-sm text-ink-secondary mb-4">Each shard holds a subset of the sharded data. A shard is itself a replica set (for redundancy). Shard servers store the actual documents and handle read/write operations routed to them.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Config Servers</h3>
      <p class="text-sm text-ink-secondary mb-4">Config servers store the cluster metadata: which chunks live on which shard, the shard key ranges, and cluster configuration. They run as a 3-member replica set (CSRS). Loss of config servers = cluster is read-only.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Mongos Routers</h3>
      <p class="text-sm text-ink-secondary mb-4">Mongos is a query router. Applications connect to mongos, not directly to shards. Mongos examines the query, determines which shard(s) hold the relevant data, routes the query, and merges results.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Chunks</h3>
      <p class="text-sm text-ink-secondary">Data is divided into <strong>chunks</strong> based on shard key ranges. Each chunk is a contiguous range of shard key values. Default chunk size: 128MB (was 64MB before 6.0). The balancer moves chunks between shards to maintain even distribution.</p>
    `,
    syntax: `// Typical sharded cluster:
// 3 mongos routers (stateless, behind load balancer)
// 3 config servers (CSRS replica set)
// 3+ shards (each a replica set)

// Application connects to mongos:
// mongodb://mongos1:27017,mongos2:27017,mongos3:27017/mydb

// Check cluster components
sh.status()

// View chunks for a collection
db.orders.getShardDistribution()
// or
use config
db.chunks.find({ ns: "mydb.orders" })`,
    examples: [
      {
        title: 'Sharded cluster components',
        code: `sh.status()`,
        result: `--- Sharding Status ---
  sharding version: { "clusterId": ObjectId("...") }

  shards:
    { "_id": "shard01", "host": "shard01/s1a:27017,s1b:27017,s1c:27017" }
    { "_id": "shard02", "host": "shard02/s2a:27017,s2b:27017,s2c:27017" }
    { "_id": "shard03", "host": "shard03/s3a:27017,s3b:27017,s3c:27017" }

  databases:
    { "_id": "mydb", "primary": "shard01", "partitioned": true }

  collections:
    mydb.orders:
      shard key: { "userId": "hashed" }
      chunks:
        shard01: 3
        shard02: 3
        shard03: 3`
      }
    ],
    gotchas: [
      'Applications MUST connect to mongos, never directly to shards. Direct shard connections bypass routing and can cause data inconsistencies.',
      'Mongos is stateless. You can run any number of mongos instances behind a load balancer.',
      'If all config servers go down, the cluster becomes read-only. You cannot add/move/split chunks.',
      'Each shard should be a replica set (minimum 3 members) for redundancy.',
      'Non-sharded collections live entirely on the "primary shard" for that database.',
    ],
    challenges: [
      { prompt: 'View all collections', hint: 'db.users.find({})' },
      { prompt: 'Explore the orders data', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Shard architecture\n// Components of a sharded cluster:\ndb.orders.find({})`,
  },

  'at-scale.sharding.shard-key-selection': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Shard Key Selection</h2>
      <p class="text-sm text-ink-secondary mb-4">The shard key is the <strong>most important decision</strong> in a sharded cluster. It determines how data is distributed across shards and which queries are efficient. A bad shard key can make sharding worse than no sharding.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Three Properties of a Good Shard Key</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>High cardinality</strong>: many distinct values (e.g., userId, not boolean status)</li>
        <li><strong>Low frequency</strong>: values are evenly distributed, no single value dominates</li>
        <li><strong>Non-monotonic</strong>: new values do not always increase (e.g., not ObjectId or timestamp alone)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Write Distribution</h3>
      <p class="text-sm text-ink-secondary mb-4">The shard key should distribute writes evenly. If all new documents go to one shard (hotspot), you lose the benefits of sharding.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Query Isolation</h3>
      <p class="text-sm text-ink-secondary">The shard key should be present in most queries. Queries that include the shard key are <strong>targeted</strong> (go to one shard). Queries without the shard key are <strong>scatter-gather</strong> (go to ALL shards).</p>
    `,
    syntax: `// Good shard keys:
sh.shardCollection("mydb.orders", { userId: 1 })
// High cardinality, queries filter by userId

sh.shardCollection("mydb.events", { tenantId: 1, _id: 1 })
// Compound: good distribution + targeted queries

sh.shardCollection("mydb.logs", { _id: "hashed" })
// Hashed: even distribution for write-heavy workloads

// Bad shard keys:
// { status: 1 }        -- low cardinality (3-4 values)
// { createdAt: 1 }     -- monotonic, all writes to one shard
// { country: 1 }       -- low cardinality + frequency skew (most in US)`,
    examples: [
      {
        title: 'Evaluating shard key candidates',
        code: `// Check cardinality
db.orders.distinct("userId").length    // 10,000 -- good
db.orders.distinct("status").length    // 4 -- bad

// Check frequency distribution
db.orders.aggregate([
  { $group: { _id: "$userId", count: { $sum: 1 } } },
  { $group: {
    _id: null,
    maxPerUser: { $max: "$count" },
    avgPerUser: { $avg: "$count" }
  }}
])`,
        result: `// Good: maxPerUser ~= avgPerUser (even distribution)
// Bad: maxPerUser >> avgPerUser (one user dominates)`
      },
      {
        title: 'Compound shard key for best of both worlds',
        code: `// tenantId gives targeted queries
// orderId gives cardinality within tenant
sh.shardCollection("mydb.orders", { tenantId: 1, orderId: 1 })

// Queries with tenantId -> targeted (fast)
db.orders.find({ tenantId: "acme" })

// Queries without tenantId -> scatter-gather (slow)
db.orders.find({ status: "pending" })`,
        result: `// Put your most-queried field first in the shard key`
      }
    ],
    gotchas: [
      'The shard key CANNOT be changed after sharding (pre-5.0). MongoDB 5.0+ supports resharding but it is expensive.',
      'The shard key value for a document CANNOT be updated (pre-4.2). 4.2+ allows updating if the full shard key is in the filter.',
      'A shard key with low cardinality creates "jumbo chunks" that cannot be split or migrated.',
      'Monotonically increasing shard keys (ObjectId, timestamp) create hotspots: all writes go to the max-range shard.',
      'Include the shard key in ALL frequent queries. Without it, every query becomes scatter-gather across all shards.',
    ],
    challenges: [
      { prompt: 'Check distinct values for order status', hint: 'db.orders.find({})' },
      { prompt: 'Find orders grouped by user', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Shard key selection\n// The most critical sharding decision:\ndb.orders.find({})`,
  },

  'at-scale.sharding.range-sharding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Range Sharding</h2>
      <p class="text-sm text-ink-secondary mb-4">Range sharding divides data into <strong>contiguous ranges</strong> based on shard key values. Each chunk covers a range like <code>[minKey, 100)</code>, <code>[100, 200)</code>, <code>[200, maxKey)</code>. Documents are routed to the chunk whose range contains their shard key value.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">When you shard with a standard (non-hashed) key, MongoDB uses range-based distribution. The config servers track chunk boundaries. Mongos routes each document to the shard holding the appropriate range.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Advantages</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Range queries</strong> on the shard key are targeted (go to adjacent chunks on one or few shards)</li>
        <li><strong>Sorted results</strong> on the shard key come naturally without an additional sort step</li>
        <li>Good for <strong>date-range queries</strong> when combined with a non-monotonic prefix</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Disadvantages</h3>
      <p class="text-sm text-ink-secondary">If the shard key is monotonically increasing (timestamps, auto-incrementing IDs), all new writes go to the shard holding the max range -- creating a <strong>hotspot</strong>.</p>
    `,
    syntax: `// Range shard on userId (string, high cardinality)
sh.shardCollection("mydb.users", { userId: 1 })

// Chunk ranges example:
// Chunk 1: { userId: MinKey } -> { userId: "g" }  -> Shard A
// Chunk 2: { userId: "g" }    -> { userId: "n" }  -> Shard B
// Chunk 3: { userId: "n" }    -> { userId: MaxKey } -> Shard C

// Range query -> targeted to specific shard(s)
db.users.find({ userId: { $gte: "alice", $lt: "bob" } })`,
    examples: [
      {
        title: 'Range sharding on compound key',
        code: `sh.shardCollection("mydb.orders", { region: 1, orderId: 1 })

// Chunks:
// { region: "east", orderId: MinKey } -> { region: "east", orderId: MaxKey }
// { region: "west", orderId: MinKey } -> { region: "west", orderId: MaxKey }

// Targeted query:
db.orders.find({ region: "east", orderId: { $gt: 1000 } })`,
        result: `// Range sharding on compound key gives both
// targeted reads (region) and range queries (orderId)`
      },
      {
        title: 'Hotspot with monotonic key',
        code: `// BAD: range shard on timestamp
sh.shardCollection("mydb.events", { createdAt: 1 })

// All new events have the latest timestamp
// They ALL route to the shard holding the max range
// That shard becomes a hotspot: 100% of writes, other shards idle`,
        result: `// Fix: hash the key, or use a compound key with
// a non-monotonic prefix: { region: 1, createdAt: 1 }`
      }
    ],
    gotchas: [
      'Monotonically increasing shard keys + range sharding = hotspot. All inserts go to one shard.',
      'Range sharding is excellent for range queries ON the shard key. Queries on other fields still scatter.',
      'Chunk splits happen automatically when a chunk exceeds 128MB. Splits are lightweight (metadata only).',
      'Chunk migration (balancing) moves data between shards. This uses network and disk I/O.',
      'Pre-splitting chunks before loading data prevents the initial hotspot problem.',
    ],
    challenges: [
      { prompt: 'View orders sorted by total', hint: 'db.orders.find({})' },
      { prompt: 'Find expensive orders', hint: 'db.orders.find({ total: { $gt: 100 } })' },
    ],
    starterCode: `// Range sharding\n// Contiguous ranges across shards:\ndb.orders.find({})`,
  },

  'at-scale.sharding.hashed-sharding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Hashed Sharding</h2>
      <p class="text-sm text-ink-secondary mb-4">Hashed sharding applies a <strong>hash function</strong> to the shard key value, then distributes chunks based on the hash ranges. This provides <strong>even write distribution</strong> at the cost of losing range query efficiency.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB hashes the shard key value, producing a pseudo-random 64-bit integer. The hash space is divided into ranges, one per chunk. Sequential values like ObjectId("...1"), ObjectId("...2") produce very different hashes, so they land on different shards.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Even Distribution</h3>
      <p class="text-sm text-ink-secondary mb-4">Hashed sharding eliminates hotspots from monotonic keys. Even <code>_id: ObjectId</code> distributes writes evenly because the hash randomizes the placement.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Trade-off</h3>
      <p class="text-sm text-ink-secondary">Range queries on the shard key become <strong>scatter-gather</strong>. Since adjacent shard key values are hashed to different chunks/shards, a range query must ask all shards.</p>
    `,
    syntax: `// Hashed sharding on _id
sh.shardCollection("mydb.events", { _id: "hashed" })

// Pre-split for initial data load
sh.shardCollection("mydb.events", { _id: "hashed" }, false, {
  numInitialChunks: 6  // 2 chunks per shard (3 shards)
})

// Equality query -> targeted (hash is deterministic)
db.events.find({ _id: ObjectId("...") })  // goes to one shard

// Range query -> scatter-gather (hashes are random)
db.events.find({ _id: { $gt: ObjectId("...") } })  // all shards`,
    examples: [
      {
        title: 'Hashed vs range distribution',
        code: `// Insert 1 million documents with sequential _ids
// Range sharding on _id:
//   Shard 1: 50 docs    (old data)
//   Shard 2: 50 docs    (medium data)
//   Shard 3: 999,900 docs (all new data!) -- HOTSPOT

// Hashed sharding on _id:
//   Shard 1: ~333,333 docs
//   Shard 2: ~333,333 docs
//   Shard 3: ~333,334 docs  -- EVEN!`,
        result: `// Hashed sharding solves the monotonic key problem
// But you lose range query targeting`
      },
      {
        title: 'When to use hashed sharding',
        code: `// Use hashed when:
// 1. Write throughput is your bottleneck
// 2. You mainly query by exact match on shard key
// 3. Your shard key is monotonically increasing

// Do NOT use when:
// 1. You need range queries on the shard key
// 2. You need sorted results from the shard key
// 3. You use zone sharding (hashed + zones = poor control)`,
        result: `// Hashed = even writes, no range queries
// Range = good range queries, risk of hotspots`
      }
    ],
    gotchas: [
      'Hashed sharding makes ALL range queries on the shard key scatter-gather. Only equality lookups are targeted.',
      'Floating-point values are truncated before hashing. 3.1 and 3.9 both hash as 3. Avoid floats as hashed shard keys.',
      'You cannot create a hashed compound shard key (pre-4.4). MongoDB 4.4+ allows one hashed field in a compound shard key.',
      'Pre-splitting chunks is recommended for hashed sharding to avoid initial balancing churn during data loads.',
      'Hashed shard keys do not support zone sharding well because you cannot predict which zone a value falls into.',
    ],
    challenges: [
      { prompt: 'View all orders', hint: 'db.orders.find({})' },
      { prompt: 'Find a specific order by ID', hint: 'db.orders.findOne({ _id: "ord001" })' },
    ],
    starterCode: `// Hashed sharding\n// Even distribution for write-heavy workloads:\ndb.orders.find({})`,
  },

  'at-scale.sharding.zone-sharding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Zone Sharding</h2>
      <p class="text-sm text-ink-secondary mb-4">Zone sharding (formerly "tag-aware sharding") lets you control <strong>which shards store which data</strong> based on shard key ranges. It is used for geographic data placement, tiered storage, and multi-region deployments.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Associate shards with <strong>zones</strong> (labels like "US-East", "EU-West")</li>
        <li>Define <strong>zone ranges</strong> on the shard key</li>
        <li>The balancer moves chunks to match zone assignments</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Data residency</strong>: EU user data stays on EU shards (GDPR compliance)</li>
        <li><strong>Tiered storage</strong>: hot data on fast SSD shards, cold data on HDD shards</li>
        <li><strong>Multi-region</strong>: route data to shards in the user's geographic region</li>
      </ul>
    `,
    syntax: `// Step 1: Tag shards with zones
sh.addShardTag("shard01", "US-East")
sh.addShardTag("shard02", "US-West")
sh.addShardTag("shard03", "EU-West")

// Step 2: Define zone ranges on shard key
// Shard key: { region: 1, userId: 1 }
sh.addTagRange(
  "mydb.users",
  { region: "us-east", userId: MinKey },
  { region: "us-east", userId: MaxKey },
  "US-East"
)
sh.addTagRange(
  "mydb.users",
  { region: "eu-west", userId: MinKey },
  { region: "eu-west", userId: MaxKey },
  "EU-West"
)

// Step 3: Balancer automatically moves chunks to match zones`,
    examples: [
      {
        title: 'GDPR data residency with zones',
        code: `// EU user data must stay in EU datacenters
sh.addShardTag("shard-eu-1", "EU")
sh.addShardTag("shard-eu-2", "EU")

sh.addTagRange("mydb.users",
  { region: "eu", _id: MinKey },
  { region: "eu", _id: MaxKey },
  "EU"
)

// All users with region: "eu" are stored on EU shards
// Complies with GDPR data residency requirements`,
        result: `// EU data never leaves EU shards
// US data can be on any non-EU shard`
      },
      {
        title: 'Tiered storage: hot vs cold data',
        code: `// Tag shards by storage tier
sh.addShardTag("shard-ssd-1", "hot")
sh.addShardTag("shard-hdd-1", "cold")

// Recent data on SSD shards
sh.addTagRange("mydb.events",
  { createdAt: ISODate("2024-01-01") },
  { createdAt: MaxKey },
  "hot"
)

// Old data on HDD shards
sh.addTagRange("mydb.events",
  { createdAt: MinKey },
  { createdAt: ISODate("2024-01-01") },
  "cold"
)`,
        result: `// Fast SSDs for recent/hot data
// Cheap HDDs for archival/cold data
// Adjust date boundary periodically`
      }
    ],
    gotchas: [
      'Zone ranges must align with chunk boundaries. If they do not, the balancer splits chunks to accommodate.',
      'Zone sharding works poorly with hashed shard keys because hash values are unpredictable.',
      'Overlapping zone ranges cause errors. Ensure ranges are contiguous and non-overlapping.',
      'The balancer may take time to move chunks to correct zones. It is not instant.',
      'Zone sharding adds operational overhead: you must maintain zone tags and ranges as shards are added/removed.',
    ],
    challenges: [
      { prompt: 'View user addresses (geographic data)', hint: 'db.users.find({})' },
      { prompt: 'Find users by state', hint: 'db.users.find({ "address.state": "CA" })' },
    ],
    starterCode: `// Zone sharding\n// Geographic data placement:\ndb.users.find({})`,
  },

  'at-scale.sharding.chunk-balancing': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Chunk Balancing</h2>
      <p class="text-sm text-ink-secondary mb-4">The <strong>balancer</strong> is a background process that monitors chunk distribution across shards and <strong>migrates chunks</strong> to maintain even distribution. It runs on the config server primary.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How Balancing Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>The balancer checks chunk counts per shard periodically</li>
        <li>If one shard has significantly more chunks than another (migration threshold), it initiates a migration</li>
        <li>A chunk migration copies data from the source shard to the destination, then updates metadata on the config servers</li>
        <li>The migration threshold is 2 chunks (for < 20 chunks) or 8 chunks (for >= 80 chunks)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Jumbo Chunks</h3>
      <p class="text-sm text-ink-secondary mb-4">A chunk where all documents share the same shard key value cannot be split. If it exceeds 128MB, it becomes a <strong>jumbo chunk</strong>. Jumbo chunks cannot be migrated and cause imbalance. This is why high cardinality shard keys matter.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Balancer Window</h3>
      <p class="text-sm text-ink-secondary">You can schedule the balancer to run only during off-peak hours to avoid migration impact on production queries.</p>
    `,
    syntax: `// Check balancer status
sh.isBalancerRunning()
sh.getBalancerState()

// Stop/start the balancer
sh.stopBalancer()
sh.startBalancer()

// Set balancer window (only run 2 AM - 6 AM)
db.settings.updateOne(
  { _id: "balancer" },
  { $set: {
    activeWindow: { start: "02:00", stop: "06:00" }
  }},
  { upsert: true }
)

// Check for jumbo chunks
use config
db.chunks.find({ jumbo: true })`,
    examples: [
      {
        title: 'Monitor chunk distribution',
        code: `db.orders.getShardDistribution()`,
        result: `Shard shard01 at shard01/s1:27017
  data: 2.4GB, docs: 1200000, chunks: 19
  estimated data per chunk: 126MB

Shard shard02 at shard02/s2:27017
  data: 2.3GB, docs: 1180000, chunks: 18
  estimated data per chunk: 127MB

Shard shard03 at shard03/s3:27017
  data: 2.5GB, docs: 1220000, chunks: 20
  estimated data per chunk: 125MB

// Well balanced: similar chunk counts and data sizes`
      },
      {
        title: 'Handling jumbo chunks',
        code: `// Find jumbo chunks
use config
db.chunks.find({ ns: "mydb.orders", jumbo: true })

// Jumbo chunks occur when too many docs share
// the same shard key value. Fix:
// 1. Choose a shard key with higher cardinality
// 2. Use a compound shard key
// 3. clearJumboFlag (if chunk was mislabeled)
db.adminCommand({
  clearJumboFlag: "mydb.orders",
  find: { userId: "power_user_001" }
})`,
        result: `// Prevention is better: choose high-cardinality shard keys
// A good shard key should never produce jumbo chunks`
      }
    ],
    gotchas: [
      'Chunk migrations use network bandwidth and disk I/O. Schedule balancing during off-peak hours for production clusters.',
      'Jumbo chunks cannot be migrated or split. They are the result of low-cardinality shard keys.',
      'The balancer migrates one chunk at a time per shard pair (by default). High imbalance takes time to resolve.',
      'During migration, reads/writes to the migrating chunk continue to work (routed to the source shard).',
      'Adding a new shard triggers aggressive balancing as chunks migrate to the new shard.',
    ],
    challenges: [
      { prompt: 'View all orders', hint: 'db.orders.find({})' },
      { prompt: 'Count orders per status', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Chunk balancing\n// Even distribution across shards:\ndb.orders.find({})`,
  },

  'at-scale.sharding.targeted-vs-scatter': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Targeted vs Scatter-Gather Queries</h2>
      <p class="text-sm text-ink-secondary mb-4">In a sharded cluster, query routing strategy determines performance. <strong>Targeted queries</strong> go to one shard; <strong>scatter-gather queries</strong> go to ALL shards. The difference can be 10x+ in latency.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Targeted Queries</h3>
      <p class="text-sm text-ink-secondary mb-4">When the shard key is in the query filter, mongos can determine which shard(s) hold the relevant data and route ONLY there. The query executes on one shard (or a few for range queries).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Scatter-Gather Queries</h3>
      <p class="text-sm text-ink-secondary mb-4">When the shard key is NOT in the query filter, mongos must send the query to ALL shards, wait for all responses, then merge. Response time = slowest shard. Network overhead scales with shard count.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Broadcast Operations</h3>
      <p class="text-sm text-ink-secondary">Some operations are always broadcast: <code>createIndex()</code>, <code>dropCollection()</code>, <code>updateMany({})</code> without shard key. These affect all shards.</p>
    `,
    syntax: `// Shard key: { userId: 1 }

// TARGETED: shard key in filter -> one shard
db.orders.find({ userId: "u123" })
db.orders.find({ userId: "u123", status: "active" })

// SCATTER-GATHER: no shard key in filter -> all shards
db.orders.find({ status: "active" })
db.orders.find({ total: { $gt: 100 } })

// TARGETED RANGE: shard key range -> few shards
db.orders.find({ userId: { $gte: "u100", $lt: "u200" } })

// Check with explain
db.orders.find({ userId: "u123" }).explain()
// Look for: "SINGLE_SHARD" vs "SHARD_MERGE"`,
    examples: [
      {
        title: 'Performance comparison',
        code: `// 10-shard cluster, 100M orders

// Targeted query (1 shard):
db.orders.find({ userId: "u123" })
// Latency: 2ms, reads 10M docs on 1 shard

// Scatter-gather (10 shards):
db.orders.find({ status: "active" })
// Latency: 20ms (10 network hops + merge)
// Each shard reads 10M docs`,
        result: `// Targeted: O(1) shards, fast
// Scatter: O(n) shards, slow, scales badly as you add shards`
      },
      {
        title: 'Explain output for targeted vs scatter',
        code: `// Targeted
db.orders.find({ userId: "u123" }).explain().queryPlanner`,
        result: `{
  "winningPlan": {
    "stage": "SINGLE_SHARD",       // Only one shard queried
    "shards": [{ "shardName": "shard02" }]
  }
}

// vs Scatter-Gather
{
  "winningPlan": {
    "stage": "SHARD_MERGE",        // All shards queried
    "shards": [
      { "shardName": "shard01" },
      { "shardName": "shard02" },
      { "shardName": "shard03" }
    ]
  }
}`
      }
    ],
    gotchas: [
      'Include the shard key in every query where possible. This is the primary reason shard key selection is so important.',
      'Scatter-gather latency = latency of the SLOWEST shard. One slow shard slows all scatter-gather queries.',
      'updateMany/deleteMany without shard key in the filter are broadcast to all shards.',
      'Aggregation pipelines: if $match with shard key is the first stage, the pipeline is targeted.',
      'Adding more shards makes targeted queries no faster (same shard) but makes scatter-gather SLOWER (more shards to query).',
    ],
    challenges: [
      { prompt: 'Find orders for a specific user', hint: 'db.orders.find({ userId: "507f1f77bcf86cd799439011" })' },
      { prompt: 'Find orders by status (would scatter)', hint: 'db.orders.find({ status: "delivered" })' },
    ],
    starterCode: `// Targeted vs scatter-gather\n// Include the shard key in queries:\ndb.orders.find({ userId: "507f1f77bcf86cd799439011" })`,
  },

  'at-scale.sharding.resharding': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Resharding</h2>
      <p class="text-sm text-ink-secondary mb-4">Resharding changes the shard key of an existing sharded collection. Before MongoDB 5.0, this required creating a new collection, migrating data, and renaming -- a multi-hour manual process. MongoDB 5.0+ supports <strong>online resharding</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Reshard</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>The original shard key is causing hotspots</li>
        <li>Query patterns changed and the old key causes scatter-gather</li>
        <li>Shard key has low cardinality causing jumbo chunks</li>
        <li>Transitioning from hashed to range (or vice versa)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Online Resharding Process (5.0+)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>MongoDB creates a temporary collection with the new shard key</li>
        <li>Data is copied in the background while reads/writes continue</li>
        <li>A brief cutover period switches the collection to the new layout</li>
        <li>The old data is cleaned up</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Impact</h3>
      <p class="text-sm text-ink-secondary">Resharding is resource-intensive. It requires significant disk space (temporarily doubles the data), increases I/O, and increases latency during the copy phase. Plan for off-peak execution.</p>
    `,
    syntax: `// Online resharding (MongoDB 5.0+)
db.adminCommand({
  reshardCollection: "mydb.orders",
  key: { region: 1, orderId: 1 }  // new shard key
})

// Monitor resharding progress
db.adminCommand({ currentOp: true, desc: "ReshardingCoordinator" })

// Abort resharding (if needed)
db.adminCommand({ abortReshardCollection: "mydb.orders" })

// Pre-5.0 manual resharding:
// 1. Create new collection with new shard key
// 2. Copy data with aggregation $merge
// 3. Rename collections (brief downtime)`,
    examples: [
      {
        title: 'Reshard from hashed to compound range',
        code: `// Original: hashed on _id (even writes, no targeted queries)
// sh.shardCollection("mydb.orders", { _id: "hashed" })

// New requirement: queries always filter by userId
// Reshard to compound key:
db.adminCommand({
  reshardCollection: "mydb.orders",
  key: { userId: 1, _id: 1 }  // targeted queries + cardinality
})`,
        result: `// Resharding runs in background
// Reads and writes continue during the process
// Brief latency spike during cutover`
      },
      {
        title: 'Monitoring resharding',
        code: `db.adminCommand({
  currentOp: true,
  desc: "ReshardingCoordinator"
})`,
        result: `{
  "desc": "ReshardingCoordinator",
  "state": "cloning",
  "approxBytesToCopy": 4294967296,
  "approxBytesCopied": 2147483648,
  "progress": 50
}
// States: initializing -> cloning -> applying -> done`
      }
    ],
    gotchas: [
      'Resharding temporarily doubles the disk space (old + new copy). Ensure sufficient free space.',
      'During resharding, write latency increases by ~50% due to dual writes.',
      'Resharding requires MongoDB 5.0+. Pre-5.0 requires manual migration with downtime.',
      'The new shard key must have an index that supports it. Create the index before resharding.',
      'Resharding a multi-terabyte collection can take hours to days. Plan accordingly.',
    ],
    challenges: [
      { prompt: 'View orders shard key candidates', hint: 'db.orders.find({})' },
      { prompt: 'Find orders by user', hint: 'db.orders.find({ userId: "507f1f77bcf86cd799439011" })' },
    ],
    starterCode: `// Resharding\n// Change the shard key online:\ndb.orders.find({})`,
  },

  'at-scale.sharding.shard-key-antipatterns': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Shard Key Anti-Patterns</h2>
      <p class="text-sm text-ink-secondary mb-4">Choosing the wrong shard key is the most common and costly mistake in MongoDB sharding. These anti-patterns cause hotspots, jumbo chunks, scatter-gather queries, and poor performance.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">1. Monotonically Increasing Key</h3>
      <p class="text-sm text-ink-secondary mb-4">Shard keys like <code>ObjectId</code>, <code>Date</code>, or auto-incrementing integers with range sharding cause ALL new writes to go to the shard holding the max range. Use hashed sharding or a compound key with a non-monotonic prefix.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2. Low Cardinality Key</h3>
      <p class="text-sm text-ink-secondary mb-4">Fields like <code>status</code> (3 values), <code>country</code> (200 values), or <code>boolean</code> create very few chunks. Data cannot be distributed evenly. Leads to jumbo chunks that cannot be split.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">3. High Frequency Key</h3>
      <p class="text-sm text-ink-secondary mb-4">If 80% of documents share one shard key value (e.g., most users are in "US"), one shard holds 80% of data. Even with high cardinality, skewed frequency causes imbalance.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">4. Shard Key Not in Queries</h3>
      <p class="text-sm text-ink-secondary">If your shard key is never in your query filters, ALL queries become scatter-gather. The shard key must align with your most common access patterns.</p>
    `,
    syntax: `// ANTI-PATTERN 1: Monotonic key + range sharding
sh.shardCollection("mydb.events", { createdAt: 1 })
// FIX: sh.shardCollection("mydb.events", { createdAt: "hashed" })
// or: sh.shardCollection("mydb.events", { type: 1, createdAt: 1 })

// ANTI-PATTERN 2: Low cardinality
sh.shardCollection("mydb.orders", { status: 1 })
// Only 4 values: pending, processing, shipped, delivered
// FIX: sh.shardCollection("mydb.orders", { status: 1, orderId: 1 })

// ANTI-PATTERN 3: High frequency
sh.shardCollection("mydb.users", { country: 1 })
// 60% of users in "US" -> one shard overwhelmed
// FIX: sh.shardCollection("mydb.users", { country: 1, _id: 1 })

// ANTI-PATTERN 4: Never queried
sh.shardCollection("mydb.orders", { internalBatchId: 1 })
// But all queries filter by userId -> scatter-gather
// FIX: sh.shardCollection("mydb.orders", { userId: 1 })`,
    examples: [
      {
        title: 'Evaluating a shard key',
        code: `// Checklist for every shard key candidate:
// 1. Cardinality: how many distinct values?
db.orders.distinct("userId").length  // 50,000 -- good
db.orders.distinct("status").length  // 4 -- bad

// 2. Frequency: how evenly distributed?
db.orders.aggregate([
  { $group: { _id: "$userId", c: { $sum: 1 } } },
  { $group: { _id: null, max: { $max: "$c" }, avg: { $avg: "$c" } } }
])
// max ~= avg -> good; max >> avg -> bad

// 3. Monotonicity: do new values always increase?
// ObjectId -> yes (monotonic) -> bad for range sharding
// userId -> no (random) -> good for range sharding

// 4. Query alignment: is it in your main queries?
// Most queries: db.orders.find({ userId: "..." }) -> yes -> good`,
        result: `// Score each candidate on all 4 criteria
// The best shard key scores well on ALL of them`
      }
    ],
    gotchas: [
      'You cannot change the shard key pre-5.0. In 5.0+ resharding is possible but expensive.',
      'A compound shard key (e.g., { userId: 1, _id: 1 }) often solves multiple anti-patterns at once.',
      'Test with representative data volumes. A shard key that works on 1M docs may fail at 1B docs.',
      'Hashed sharding solves monotonicity but loses range queries. It is a trade-off, not a universal fix.',
      'The shard key is immutable per document (pre-4.2). 4.2+ allows updates but only with the full shard key in the filter.',
    ],
    challenges: [
      { prompt: 'Check cardinality of order fields', hint: 'db.orders.find({})' },
      { prompt: 'Find orders grouped by userId', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Shard key anti-patterns\n// What NOT to do:\ndb.orders.find({})`,
  },

  // --- Module: Transactions & Consistency ---

  'at-scale.transactions.single-doc-atomicity': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Single-Document Atomicity</h2>
      <p class="text-sm text-ink-secondary mb-4">Every write operation on a <strong>single document</strong> in MongoDB is <strong>atomic</strong>. An update that modifies multiple fields in one document is all-or-nothing -- no other operation can see the document in a half-updated state.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">What This Means</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>An <code>updateOne</code> with <code>$set</code> on 5 fields updates ALL 5 or NONE</li>
        <li><code>$push</code> to an array + <code>$inc</code> of a counter happens atomically</li>
        <li>No other read or write sees a partial update</li>
        <li>This applies to embedded documents and arrays within the document</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Schema Design Implication</h3>
      <p class="text-sm text-ink-secondary mb-4">Because single-document operations are atomic, <strong>embedding related data in one document</strong> often eliminates the need for multi-document transactions. This is why MongoDB schema design favors denormalization.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Not Atomic: Multiple Documents</h3>
      <p class="text-sm text-ink-secondary">Updating two separate documents (even in the same collection) is NOT atomic without a multi-document transaction. Another reader may see one updated and one not.</p>
    `,
    syntax: `// Atomic: all changes to one document
db.accounts.updateOne(
  { _id: "acct001" },
  {
    $inc: { balance: -100, transactionCount: 1 },
    $push: { history: { type: "debit", amount: 100, date: new Date() } },
    $set: { lastActivity: new Date() }
  }
)
// $inc, $push, and $set ALL apply atomically

// NOT atomic: two separate documents
db.accounts.updateOne({ _id: "acct001" }, { $inc: { balance: -100 } })
db.accounts.updateOne({ _id: "acct002" }, { $inc: { balance: 100 } })
// Between these two operations, $100 has "disappeared"`,
    examples: [
      {
        title: 'Atomic counter + array update',
        code: `// Add a review and update stats atomically
db.products.updateOne(
  { _id: "p001" },
  {
    $push: { reviews: { user: "Alice", rating: 5, text: "Great!" } },
    $inc: { reviewCount: 1, ratingSum: 5 },
    $max: { highestRating: 5 },
    $set: { lastReviewDate: new Date() }
  }
)`,
        result: `// All changes apply together:
// - New review added to array
// - Counter incremented
// - Sum updated
// - Max checked and updated
// - Last review date set
// No partial state is visible to other readers`
      },
      {
        title: 'Designing for single-doc atomicity',
        code: `// Instead of two documents (non-atomic):
// { _id: "order001", items: [...], status: "pending" }
// { _id: "inventory-p001", stock: 50 }

// Embed the inventory reservation in the order (atomic):
{
  _id: "order001",
  items: [
    { productId: "p001", qty: 1, reserved: true, reservedStock: 49 }
  ],
  status: "pending"
}`,
        result: `// Embedding makes the state change atomic
// No transaction needed for a single document`
      }
    ],
    gotchas: [
      'Single-document atomicity is the foundation of MongoDB consistency. Design schemas to take advantage of it.',
      'An update modifying 10 fields in one document is atomic. An update modifying 1 field in each of 10 documents is NOT.',
      'findOneAndUpdate is also atomic: find + modify in a single operation.',
      'Bulk writes (bulkWrite) across multiple documents are NOT atomic as a whole. Each individual operation is atomic.',
      'The 16MB document size limit constrains how much you can embed for atomicity.',
    ],
    challenges: [
      { prompt: 'View a user document with multiple fields', hint: 'db.users.find({})' },
      { prompt: 'Find an order with embedded items', hint: 'db.orders.findOne({})' },
    ],
    starterCode: `// Single-document atomicity\n// All fields update together:\ndb.users.find({})`,
  },

  'at-scale.transactions.multi-doc-txn': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Multi-Document Transactions</h2>
      <p class="text-sm text-ink-secondary mb-4">Multi-document transactions provide <strong>ACID guarantees</strong> across multiple documents, collections, or databases. They were introduced in MongoDB 4.0 (replica sets) and 4.2 (sharded clusters).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">ACID Properties</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Atomicity</strong>: all operations succeed or all are rolled back</li>
        <li><strong>Consistency</strong>: data moves from one valid state to another</li>
        <li><strong>Isolation</strong>: concurrent transactions do not interfere</li>
        <li><strong>Durability</strong>: committed transactions survive crashes (with w:majority)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Transaction API</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Start a <strong>session</strong>: <code>db.getMongo().startSession()</code></li>
        <li>Begin a transaction: <code>session.startTransaction()</code></li>
        <li>Perform operations using session-bound collections</li>
        <li>Commit: <code>session.commitTransaction()</code></li>
        <li>Or abort: <code>session.abortTransaction()</code></li>
      </ul>
    `,
    syntax: `const session = db.getMongo().startSession()
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})

try {
  const accounts = session.getDatabase("bank").accounts

  // Transfer $100 from A to B
  accounts.updateOne(
    { _id: "acctA" },
    { $inc: { balance: -100 } }
  )
  accounts.updateOne(
    { _id: "acctB" },
    { $inc: { balance: 100 } }
  )

  session.commitTransaction()
} catch (e) {
  session.abortTransaction()
  throw e
} finally {
  session.endSession()
}`,
    examples: [
      {
        title: 'Bank transfer transaction',
        code: `const session = db.getMongo().startSession()
session.startTransaction()

try {
  const accounts = session.getDatabase("bank").accounts

  // Debit source account
  const result = accounts.updateOne(
    { _id: "acctA", balance: { $gte: 100 } },
    { $inc: { balance: -100 } }
  )

  if (result.modifiedCount === 0) {
    throw new Error("Insufficient funds")
  }

  // Credit destination account
  accounts.updateOne(
    { _id: "acctB" },
    { $inc: { balance: 100 } }
  )

  session.commitTransaction()
} catch (e) {
  session.abortTransaction()
}`,
        result: `// Both updates succeed or both are rolled back
// $100 never "disappears" between accounts`
      },
      {
        title: 'Transaction with callback API',
        code: `// Simpler API with automatic retry
session.withTransaction(() => {
  const orders = session.getDatabase("shop").orders
  const inventory = session.getDatabase("shop").inventory

  orders.insertOne({ _id: "o123", product: "p001", qty: 1 })
  inventory.updateOne(
    { _id: "p001", stock: { $gte: 1 } },
    { $inc: { stock: -1 } }
  )
})`,
        result: `// withTransaction handles commit, retry on transient errors,
// and abort on non-retryable errors`
      }
    ],
    gotchas: [
      'Transactions add overhead: locks, snapshots, and coordination. Only use when single-document atomicity is insufficient.',
      'Most MongoDB applications should rarely need transactions. Good schema design (embedding) handles most cases.',
      'Transactions time out after 60 seconds by default (transactionLifetimeLimitSeconds).',
      'Transactions acquire locks. Long-running transactions can block other operations.',
      'Use the callback API (withTransaction) for automatic retry on transient errors.',
    ],
    challenges: [
      { prompt: 'View order documents', hint: 'db.orders.find({})' },
      { prompt: 'Find products with their stock levels', hint: 'db.products.find({})' },
    ],
    starterCode: `// Multi-document transactions\n// ACID across documents:\ndb.orders.find({})`,
  },

  'at-scale.transactions.txn-limits': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Transaction Limits</h2>
      <p class="text-sm text-ink-secondary mb-4">Multi-document transactions in MongoDB have hard limits that you must understand to avoid runtime errors and performance degradation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Time Limit</h3>
      <p class="text-sm text-ink-secondary mb-4">Default: <strong>60 seconds</strong>. A transaction that does not commit within this window is automatically aborted. Configurable via <code>transactionLifetimeLimitSeconds</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Oplog Entry Size</h3>
      <p class="text-sm text-ink-secondary mb-4">All operations in a transaction must fit in a single oplog entry, which has a <strong>16MB limit</strong>. This limits how many documents you can modify in a single transaction.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Lock Contention</h3>
      <p class="text-sm text-ink-secondary mb-4">Transactions hold locks on modified documents. Long-running transactions can block other operations on the same documents, causing timeout cascades.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">WiredTiger Cache Pressure</h3>
      <p class="text-sm text-ink-secondary">Open transactions prevent WiredTiger from evicting the transaction's snapshot data from cache. Many concurrent long transactions can cause cache pressure and performance degradation.</p>
    `,
    syntax: `// Configure transaction timeout (server-level)
db.adminCommand({
  setParameter: 1,
  transactionLifetimeLimitSeconds: 120  // 2 minutes
})

// Set transaction-level timeout
session.startTransaction({
  maxTimeMS: 30000  // 30 seconds for this transaction
})

// Monitor active transactions
db.currentOp({ "transaction": { $exists: true } })

// Check for lock contention
db.currentOp({ "waitingForLock": true })`,
    examples: [
      {
        title: 'Transaction hitting oplog limit',
        code: `// BAD: updating 100,000 documents in one transaction
session.startTransaction()
db.logs.updateMany(
  { level: "debug" },
  { $set: { archived: true } }
)  // May exceed 16MB oplog limit!
session.commitTransaction()

// FIX: batch into smaller transactions
const batchSize = 1000
let processed = 0
while (true) {
  session.startTransaction()
  const result = db.logs.updateMany(
    { level: "debug", archived: { $ne: true } },
    { $set: { archived: true } },
    { limit: batchSize }
  )
  session.commitTransaction()
  if (result.modifiedCount === 0) break
}`,
        result: `// Small transactions avoid oplog and timeout limits`
      },
      {
        title: 'Detecting long-running transactions',
        code: `db.currentOp({
  "transaction": { $exists: true },
  "transaction.transaction.timeOpenMicros": { $gt: 30000000 }
})`,
        result: `// Finds transactions open longer than 30 seconds
// These are candidates for optimization or splitting`
      }
    ],
    gotchas: [
      'The 16MB oplog entry limit means you cannot modify more than ~16MB of data in a single transaction.',
      'Transactions hold WiredTiger snapshots. 1000 concurrent transactions can starve the cache.',
      'Long transactions increase replication lag because secondaries must apply the entire transaction at once.',
      'DDL operations (createCollection, createIndex) cannot run inside transactions.',
      'Retryable writes (retryWrites=true) are separate from transactions. They handle network errors on individual writes.',
    ],
    challenges: [
      { prompt: 'View order sizes', hint: 'db.orders.find({})' },
      { prompt: 'Count documents in all collections', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Transaction limits\n// Understand the boundaries:\ndb.orders.find({})`,
  },

  'at-scale.transactions.distributed-txn': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Distributed Transactions</h2>
      <p class="text-sm text-ink-secondary mb-4">Since MongoDB 4.2, transactions work across <strong>sharded clusters</strong> -- multiple shards, multiple replica sets. This is called a distributed transaction and uses a <strong>two-phase commit</strong> protocol internally.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two-Phase Commit</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Phase 1 (Prepare)</strong>: each participating shard prepares its portion and votes "commit" or "abort"</li>
        <li><strong>Phase 2 (Commit/Abort)</strong>: if all shards voted "commit," the coordinator tells all shards to finalize. If any voted "abort," all roll back.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Impact</h3>
      <p class="text-sm text-ink-secondary mb-4">Distributed transactions are significantly slower than single-shard transactions due to cross-shard coordination, network round trips, and lock holding across multiple nodes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Design Recommendation</h3>
      <p class="text-sm text-ink-secondary">Design your shard key so that most transactions are <strong>single-shard</strong>. If an order and its inventory are on the same shard (by userId or tenantId), the transaction stays local.</p>
    `,
    syntax: `// Distributed transaction across shards
// (Same API as single-shard transactions)
const session = db.getMongo().startSession()
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})

try {
  const orders = session.getDatabase("shop").orders    // shard A
  const inventory = session.getDatabase("shop").inventory  // shard B

  orders.insertOne({ userId: "u123", product: "p001", qty: 1 })
  inventory.updateOne({ _id: "p001" }, { $inc: { stock: -1 } })

  session.commitTransaction()  // two-phase commit across shards
} catch (e) {
  session.abortTransaction()
}`,
    examples: [
      {
        title: 'Single-shard vs distributed transaction',
        code: `// Single-shard (fast): both operations on same shard
// Shard key: { tenantId: 1 }
// Both orders and inventory sharded by tenantId
// Operations for tenantId="acme" stay on one shard

// Distributed (slow): operations span shards
// orders sharded by userId, inventory by productId
// A single order spans two different shards
// Requires two-phase commit`,
        result: `// Design shard keys so related data colocates on one shard
// This minimizes cross-shard transactions`
      }
    ],
    gotchas: [
      'Distributed transactions have higher latency due to cross-shard coordination (2-phase commit).',
      'If one shard is slow or down, the entire distributed transaction fails or times out.',
      'The transaction coordinator (the shard where the session started) must stay available through commit.',
      'Avoid distributed transactions in hot paths. Use them for rare, critical operations only.',
      'Same limits apply: 60-second timeout, 16MB oplog entry. Cross-shard transactions are more likely to hit these limits.',
    ],
    challenges: [
      { prompt: 'View orders and their items', hint: 'db.orders.find({})' },
      { prompt: 'View product stock levels', hint: 'db.products.find({})' },
    ],
    starterCode: `// Distributed transactions\n// Cross-shard ACID:\ndb.orders.find({})`,
  },

  'at-scale.transactions.snapshot-isolation': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Snapshot Isolation</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB transactions use <strong>snapshot isolation</strong> via WiredTiger's <strong>MVCC (Multi-Version Concurrency Control)</strong>. Each transaction sees a consistent snapshot of data as of the transaction's start time.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How MVCC Works</h3>
      <p class="text-sm text-ink-secondary mb-4">WiredTiger maintains <strong>multiple versions</strong> of each document. When a transaction starts, it gets a snapshot timestamp. All reads within the transaction see data as of that timestamp, regardless of concurrent writes by other transactions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Write Conflicts</h3>
      <p class="text-sm text-ink-secondary mb-4">If two concurrent transactions modify the same document, the second one to commit gets a <strong>WriteConflict</strong> error. The driver automatically retries (with retryable writes), or the application can handle it.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Read Concern "snapshot"</h3>
      <p class="text-sm text-ink-secondary">Inside a transaction with <code>readConcern: "snapshot"</code>, all reads see a consistent point-in-time view. Even if another transaction commits changes during your transaction, your reads still see the original snapshot.</p>
    `,
    syntax: `// Transaction with snapshot isolation
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
})

// All reads in this transaction see the same snapshot
const user = db.users.findOne({ _id: "u001" })   // snapshot view
const orders = db.orders.find({ userId: "u001" })  // same snapshot

// Even if another transaction modifies these docs,
// this transaction sees the original values

// WiredTiger MVCC keeps old versions until all
// transactions that need them are complete`,
    examples: [
      {
        title: 'Write conflict between transactions',
        code: `// Transaction A starts, reads balance = 100
// Transaction B starts, reads balance = 100
// Transaction A: sets balance = 50, commits
// Transaction B: sets balance = 80, tries to commit
// -> WriteConflict! B's snapshot is stale.`,
        result: `// Transaction B must retry:
// Read new balance (50), recalculate, try again
// This prevents lost updates`
      },
      {
        title: 'Consistent reads within a transaction',
        code: `session.startTransaction({ readConcern: { level: "snapshot" } })

// Read 1: user has 5 orders
const count1 = db.orders.countDocuments({ userId: "u001" })

// ... another session inserts an order for u001 here ...

// Read 2: still sees 5 orders (same snapshot!)
const count2 = db.orders.countDocuments({ userId: "u001" })

// count1 === count2 guaranteed
session.commitTransaction()`,
        result: `// Snapshot isolation prevents "phantom reads"
// where new documents appear mid-transaction`
      }
    ],
    gotchas: [
      'MVCC keeps old versions in memory. Long-running transactions prevent old versions from being cleaned up, increasing cache pressure.',
      'Write conflicts cause transaction retries. High contention on the same documents = many retries = poor performance.',
      'Snapshot isolation is NOT serializability. Two transactions can commit non-conflicting changes that together violate business rules.',
      'The snapshot timestamp is set at the first operation in the transaction, not at startTransaction().',
      'WiredTiger checkpoints (every 60 seconds) can be delayed by open transactions holding old snapshots.',
    ],
    challenges: [
      { prompt: 'View user data', hint: 'db.users.find({})' },
      { prompt: 'View orders data', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Snapshot isolation\n// Consistent point-in-time reads:\ndb.users.find({})`,
  },

  // --- Module: Performance & Operations ---

  'at-scale.performance.query-profiler': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Query Profiler</h2>
      <p class="text-sm text-ink-secondary mb-4">The MongoDB profiler captures <strong>slow operations</strong> and stores them in the <code>system.profile</code> capped collection. It is essential for identifying performance bottlenecks.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Profiling Levels</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Level 0</strong>: off (default). No profiling.</li>
        <li><strong>Level 1</strong>: profile slow operations only. Threshold: <code>slowms</code> (default 100ms).</li>
        <li><strong>Level 2</strong>: profile ALL operations. Use only for debugging -- high overhead.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">slowms Threshold</h3>
      <p class="text-sm text-ink-secondary mb-4">Operations taking longer than <code>slowms</code> are logged to the profiler and the mongod log. Default: 100ms. Lower it to catch more operations; raise it to reduce noise.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">system.profile Collection</h3>
      <p class="text-sm text-ink-secondary">Profiler output goes to <code>system.profile</code>, a capped collection. It stores the query, execution time, plan summary, and more. Query it like any collection.</p>
    `,
    syntax: `// Set profiling level
db.setProfilingLevel(1, { slowms: 50 })  // profile ops > 50ms
db.setProfilingLevel(2)                   // profile everything
db.setProfilingLevel(0)                   // off

// Check current level
db.getProfilingStatus()

// Query the profiler
db.system.profile.find().sort({ ts: -1 }).limit(5)

// Find slowest queries
db.system.profile.find().sort({ millis: -1 }).limit(10)

// Find slow queries on a specific collection
db.system.profile.find({
  ns: "mydb.orders",
  millis: { $gt: 100 }
}).sort({ ts: -1 })`,
    examples: [
      {
        title: 'Profiler entry anatomy',
        code: `db.system.profile.findOne({ millis: { $gt: 100 } })`,
        result: `{
  "op": "query",
  "ns": "mydb.orders",
  "command": {
    "find": "orders",
    "filter": { "status": "pending" }
  },
  "keysExamined": 0,
  "docsExamined": 1000000,
  "nreturned": 50,
  "millis": 2340,
  "planSummary": "COLLSCAN",    // No index!
  "ts": ISODate("2024-02-10T08:16:30Z")
}`
      },
      {
        title: 'Find the top 5 slowest query patterns',
        code: `db.system.profile.aggregate([
  { $group: {
    _id: "$command.filter",
    avgMs: { $avg: "$millis" },
    maxMs: { $max: "$millis" },
    count: { $sum: 1 }
  }},
  { $sort: { avgMs: -1 } },
  { $limit: 5 }
])`,
        result: `// Groups slow queries by filter pattern
// Shows which queries need indexes most`
      }
    ],
    gotchas: [
      'Level 2 profiling has significant overhead. Never use in production with high traffic.',
      'system.profile is a capped collection (default 1MB). Old entries are automatically overwritten.',
      'The profiler captures queries, updates, deletes, commands -- not just find().',
      'On replica sets, profiling is per-member. Set it on each member you want to profile.',
      'In Atlas, the profiler is available in the Performance Advisor without manual setup.',
    ],
    challenges: [
      { prompt: 'View the logs collection (simulates slow query log)', hint: 'db.logs.find({})' },
      { prompt: 'Find error logs', hint: 'db.logs.find({ level: "error" })' },
    ],
    starterCode: `// Query profiler\n// Find slow operations:\ndb.logs.find({})`,
  },

  'at-scale.performance.explain-depth': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">explain() In Depth</h2>
      <p class="text-sm text-ink-secondary mb-4">Beyond basic explain, understanding <strong>execution stages</strong>, <strong>plan selection</strong>, and <strong>allPlansExecution</strong> lets you diagnose complex query performance issues.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Execution Stages</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>COLLSCAN</strong>: full collection scan (no index used)</li>
        <li><strong>IXSCAN</strong>: index scan</li>
        <li><strong>FETCH</strong>: retrieve full documents after index scan</li>
        <li><strong>SORT</strong>: in-memory sort (no index-supported sort)</li>
        <li><strong>SORT_KEY_GENERATOR</strong>: computing sort keys</li>
        <li><strong>PROJECTION</strong>: applying field projection</li>
        <li><strong>LIMIT</strong>: limiting result count</li>
        <li><strong>SKIP</strong>: skipping documents</li>
        <li><strong>AND_SORTED</strong> / <strong>AND_HASH</strong>: index intersection</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Plan Selection</h3>
      <p class="text-sm text-ink-secondary mb-4">When multiple indexes are candidates, MongoDB runs them in a <strong>trial period</strong> (race). The index that returns results fastest wins. The plan is cached for future queries with the same shape.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">allPlansExecution</h3>
      <p class="text-sm text-ink-secondary">The most verbose explain level. Shows execution stats for ALL candidate plans, not just the winner. Use to understand why MongoDB chose one index over another.</p>
    `,
    syntax: `// See all candidate plans
db.users.find({ role: "admin", age: { $gt: 25 } })
  .explain("allPlansExecution")

// Explain an aggregation pipeline
db.orders.explain("executionStats").aggregate([
  { $match: { status: "delivered" } },
  { $group: { _id: "$userId", total: { $sum: "$total" } } }
])

// Key fields to examine:
// winningPlan.stage
// executionStats.nReturned
// executionStats.totalKeysExamined
// executionStats.totalDocsExamined
// executionStats.executionTimeMillis
// rejectedPlans[]`,
    examples: [
      {
        title: 'Inefficient query diagnosis',
        code: `// Query returns 10 docs but examines 100,000
db.orders.find({ total: { $gt: 500 } }).explain("executionStats")`,
        result: `{
  "executionStats": {
    "nReturned": 10,
    "totalKeysExamined": 100000,   // Scanned 100K index entries
    "totalDocsExamined": 100000,   // Fetched 100K documents
    "executionTimeMillis": 340
  }
}
// Ratio: nReturned/totalDocsExamined = 10/100000 = 0.01%
// Very inefficient! The index is not selective enough.
// Fix: compound index { status: 1, total: 1 } with $match on status`
      },
      {
        title: 'In-memory sort warning',
        code: `db.orders.find({ status: "pending" })
  .sort({ createdAt: -1 })
  .explain("executionStats")`,
        result: `{
  "winningPlan": {
    "stage": "SORT",              // In-memory sort!
    "memUsage": 8388608,          // 8MB
    "memLimit": 104857600,        // 100MB limit
    "inputStage": {
      "stage": "FETCH",
      "inputStage": { "stage": "IXSCAN", "indexName": "status_1" }
    }
  }
}
// Fix: compound index { status: 1, createdAt: -1 }
// This eliminates the SORT stage entirely`
      }
    ],
    gotchas: [
      'An IXSCAN is not always good. If totalKeysExamined >> nReturned, the index is poorly selective.',
      'A SORT stage means MongoDB is sorting in memory (100MB limit). Add the sort field to an index.',
      'Plan cache can serve stale plans. If data distribution changes dramatically, clear the cache: db.collection.getPlanCache().clear()',
      'On sharded clusters, explain() shows per-shard plans. Each shard may choose a different index.',
      'executionTimeMillis from explain may differ from real query time due to cache warming and plan evaluation overhead.',
    ],
    challenges: [
      { prompt: 'Find delivered orders', hint: 'db.orders.find({ status: "delivered" })' },
      { prompt: 'Find users sorted by loginCount', hint: 'db.users.find({})' },
    ],
    starterCode: `// explain() in depth\n// Diagnose query performance:\ndb.orders.find({ status: "delivered" })`,
  },

  'at-scale.performance.connection-pooling': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Connection Pooling</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB drivers maintain a <strong>pool of TCP connections</strong> to the server. Creating a new connection for every operation is expensive (TCP handshake, TLS negotiation, authentication). The pool reuses connections for efficiency.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Pool Settings</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>maxPoolSize</strong> (default 100): maximum number of connections per pool (per mongod/mongos)</li>
        <li><strong>minPoolSize</strong> (default 0): connections kept open even when idle</li>
        <li><strong>maxIdleTimeMS</strong> (default 0): close connections idle longer than this</li>
        <li><strong>waitQueueTimeoutMS</strong> (default 0): how long to wait for a connection from the pool</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Connection Lifecycle</h3>
      <p class="text-sm text-ink-secondary mb-4">When an operation needs a connection: (1) check the pool for an idle connection, (2) if none available and pool not at max, create a new one, (3) if pool is at max, wait in queue. This is transparent to the application.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sizing Guidelines</h3>
      <p class="text-sm text-ink-secondary">Total connections to a mongod = sum of maxPoolSize across all application instances. A mongod default limit is 65,536 connections. If 100 app servers each have maxPoolSize=100, that is 10,000 connections.</p>
    `,
    syntax: `// Connection string with pool settings
mongodb://host:27017/mydb?maxPoolSize=50&minPoolSize=5&maxIdleTimeMS=60000

// Node.js driver
const client = new MongoClient(uri, {
  maxPoolSize: 50,
  minPoolSize: 5,
  maxIdleTimeMS: 60000,
  waitQueueTimeoutMS: 5000
})

// Check server connection count
db.serverStatus().connections
// { current: 42, available: 65494, totalCreated: 1234 }

// Check connection pool stats (driver-side)
client.topology.s.pool  // internal, varies by driver`,
    examples: [
      {
        title: 'Connection exhaustion diagnosis',
        code: `db.serverStatus().connections`,
        result: `{
  "current": 480,        // active connections
  "available": 65056,    // remaining capacity
  "totalCreated": 15234, // lifetime connections
  "active": 45           // currently executing operations
}
// If current is high but active is low:
//   connections are idle -> reduce maxPoolSize
// If current is near limit:
//   connection leak or too many app instances`
      },
      {
        title: 'Connection pool sizing',
        code: `// Rule of thumb:
// maxPoolSize = max concurrent operations per app instance
// Usually 10-50 is sufficient for most applications

// 10 app servers x maxPoolSize=50 = 500 connections to mongod
// With 3-member replica set: 500 x 3 = 1500 total
// Well within the 65,536 limit

// DANGER: 200 serverless functions x maxPoolSize=100
// = 20,000 connections! Use connection pooling proxy.`,
        result: `// Serverless: use MongoDB Atlas connection pooling
// or a proxy like mongos with connection multiplexing`
      }
    ],
    gotchas: [
      'Connection leaks are the #1 connection pool problem. Always close cursors and sessions when done.',
      'Serverless functions (Lambda, Cloud Functions) can exhaust connections because each invocation may create a pool.',
      'maxPoolSize is per MongoClient instance, per mongod. A replica set client has separate pools for primary and each secondary.',
      'waitQueueTimeoutMS=0 means wait forever. In production, set a timeout to fail fast rather than queue indefinitely.',
      'Monitor db.serverStatus().connections regularly. If "current" grows steadily, you have a connection leak.',
    ],
    challenges: [
      { prompt: 'View connection-related log entries', hint: 'db.logs.find({ service: "database" })' },
      { prompt: 'Find high connection warnings', hint: 'db.logs.find({ level: "warn" })' },
    ],
    starterCode: `// Connection pooling\n// Manage server connections:\ndb.logs.find({ service: "database" })`,
  },

  'at-scale.performance.wiredtiger': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">WiredTiger Storage Engine</h2>
      <p class="text-sm text-ink-secondary mb-4">WiredTiger is MongoDB's default storage engine since 3.2. Understanding its internals helps you tune performance for your workload.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Architecture</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>B-tree indexes</strong>: the default index structure for general workloads</li>
        <li><strong>Document-level locking</strong>: concurrent writes to different documents do not block each other</li>
        <li><strong>MVCC</strong>: readers do not block writers and vice versa</li>
        <li><strong>Compression</strong>: data and indexes are compressed on disk</li>
        <li><strong>Journaling</strong>: write-ahead log for crash recovery</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Internal Cache</h3>
      <p class="text-sm text-ink-secondary mb-4">WiredTiger has its own internal cache, separate from the OS filesystem cache. Default size: <strong>50% of (RAM - 1GB)</strong>. Data is stored uncompressed in cache for fast access, compressed on disk for space savings.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Checkpoints</h3>
      <p class="text-sm text-ink-secondary">WiredTiger writes data to disk at <strong>checkpoints</strong> (every 60 seconds or after 2GB of journal). Between checkpoints, the journal (write-ahead log) provides durability.</p>
    `,
    syntax: `// Check WiredTiger cache stats
db.serverStatus().wiredTiger.cache

// Key metrics:
// "bytes currently in the cache"
// "maximum bytes configured"
// "tracked dirty bytes in the cache"
// "pages read into cache"
// "pages written from cache"

// Configure cache size (mongod startup)
// mongod --wiredTigerCacheSizeGB 4

// Check compression
db.users.stats().wiredTiger.creationString
// Look for: block_compressor=snappy`,
    examples: [
      {
        title: 'WiredTiger cache analysis',
        code: `const cache = db.serverStatus().wiredTiger.cache
const used = cache["bytes currently in the cache"]
const max = cache["maximum bytes configured"]
const dirty = cache["tracked dirty bytes in the cache"]`,
        result: `// used/max > 80%: cache pressure, consider adding RAM
// dirty/used > 20%: write-heavy, checkpoints may be slow
// Page evictions increasing: working set exceeds cache`
      },
      {
        title: 'Understanding compression ratios',
        code: `const stats = db.users.stats()
// stats.size = uncompressed data size in memory
// stats.storageSize = compressed on-disk size

const ratio = stats.size / stats.storageSize`,
        result: `// Typical ratios:
// snappy: 2-4x compression (default for data)
// zlib: 4-8x compression (slower, better ratio)
// zstd: 3-6x compression (good balance)
// Indexes use prefix compression by default`
      }
    ],
    gotchas: [
      'The WiredTiger cache is NOT the same as the OS filesystem cache. Both are used; WiredTiger cache stores uncompressed pages.',
      'Never set WiredTiger cache to more than 80% of RAM. The OS needs memory for filesystem cache, connections, and aggregation pipelines.',
      'Frequent cache evictions indicate the working set exceeds cache. Add RAM or reduce the working set.',
      'Dirty pages in cache increase write amplification during checkpoints. Monitor dirty page ratio.',
      'WiredTiger uses document-level locking for writes, not collection-level. This is much more concurrent than the older MMAPv1 engine.',
    ],
    challenges: [
      { prompt: 'View logs about WiredTiger cache', hint: 'db.logs.find({ message: /cache/i })' },
      { prompt: 'Check database-level logs', hint: 'db.logs.find({ service: "database" })' },
    ],
    starterCode: `// WiredTiger storage engine\n// MongoDB's internal engine:\ndb.logs.find({ service: "database" })`,
  },

  'at-scale.performance.compression': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Compression</h2>
      <p class="text-sm text-ink-secondary mb-4">WiredTiger compresses data and indexes on disk, significantly reducing storage requirements and I/O. Different algorithms trade compression ratio for CPU overhead.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Compression Algorithms</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>snappy</strong> (default for data): fast compression/decompression, moderate ratio (~2-4x)</li>
        <li><strong>zlib</strong>: slower but better compression (~4-8x). Good for archival/cold data.</li>
        <li><strong>zstd</strong> (MongoDB 4.2+): best balance of speed and ratio (~3-6x). Recommended for most workloads.</li>
        <li><strong>none</strong>: no compression. Use for data that is already compressed (images, encrypted data).</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Index Compression</h3>
      <p class="text-sm text-ink-secondary mb-4">Indexes use <strong>prefix compression</strong> by default. Adjacent keys with common prefixes are stored efficiently. Index compression typically achieves 50-70% reduction.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Network Compression</h3>
      <p class="text-sm text-ink-secondary">MongoDB 3.6+ supports wire protocol compression (snappy, zlib, zstd) for data between driver and server. Enable with <code>compressors=snappy</code> in the connection string.</p>
    `,
    syntax: `// Set compression for a collection
db.createCollection("logs", {
  storageEngine: {
    wiredTiger: {
      configString: "block_compressor=zstd"
    }
  }
})

// Check current compression
db.logs.stats().wiredTiger.creationString

// Global default (mongod startup)
// mongod --wiredTigerCollectionBlockCompressor zstd

// Network compression (connection string)
// mongodb://host:27017/db?compressors=snappy,zstd

// Check compression savings
const stats = db.orders.stats()
const ratio = stats.size / stats.storageSize`,
    examples: [
      {
        title: 'Compression comparison',
        code: `// 1GB uncompressed collection:
// snappy:  ~350MB on disk  (2.8x ratio, fast)
// zlib:    ~180MB on disk  (5.5x ratio, slower)
// zstd:    ~220MB on disk  (4.5x ratio, balanced)
// none:    ~1GB on disk    (1x, no CPU overhead)`,
        result: `// For most workloads: zstd is the best choice
// For cold/archival data: zlib saves the most space
// For CPU-constrained systems: snappy or none`
      },
      {
        title: 'Checking actual compression ratios',
        code: `const stats = db.orders.stats()
console.log("Logical size:", stats.size)
console.log("On-disk size:", stats.storageSize)
console.log("Compression ratio:", (stats.size / stats.storageSize).toFixed(2) + "x")`,
        result: `Logical size: 4294967296 (4GB)
On-disk size: 1073741824 (1GB)
Compression ratio: 4.00x`
      }
    ],
    gotchas: [
      'Compression algorithm is set per collection. Different collections can use different algorithms.',
      'Compression happens at the page level, not document level. Small documents may not compress well.',
      'Compressed data is decompressed into cache. Cache holds uncompressed data; disk holds compressed.',
      'Changing compression on an existing collection requires a compact operation or initial sync.',
      'Network compression reduces bandwidth but adds CPU overhead. Best for WAN connections.',
    ],
    challenges: [
      { prompt: 'View product data', hint: 'db.products.find({})' },
      { prompt: 'Count all orders', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Compression\n// Reduce storage and I/O:\ndb.products.find({})`,
  },

  'at-scale.performance.change-streams': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Change Streams</h2>
      <p class="text-sm text-ink-secondary mb-4">Change streams allow applications to <strong>watch for real-time data changes</strong> without polling. They use the oplog internally to stream insert, update, replace, delete, and invalidate events.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Open a change stream on a collection, database, or entire deployment</li>
        <li>The driver tails the oplog and pushes events as they happen</li>
        <li>Each event has a <strong>resumeToken</strong> for reliable resumption after disconnect</li>
        <li>Requires a replica set or sharded cluster (not standalone)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Pre-Image and Post-Image</h3>
      <p class="text-sm text-ink-secondary mb-4">By default, update events show only changed fields. Enable <strong>pre-image</strong> and <strong>post-image</strong> to see the full document before and after the change (MongoDB 6.0+).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Real-time notifications, event-driven architectures, cache invalidation, data synchronization, audit logging, CDC (Change Data Capture) to data warehouses.</p>
    `,
    syntax: `// Watch a collection
const changeStream = db.orders.watch()
changeStream.on("change", (event) => {
  console.log(event.operationType, event.fullDocument)
})

// Watch with filter (only inserts)
db.orders.watch([
  { $match: { operationType: "insert" } }
])

// Watch with resume token
db.orders.watch([], {
  resumeAfter: savedResumeToken,
  fullDocument: "updateLookup"     // include full doc on updates
})

// Pre and post images (6.0+)
db.orders.watch([], {
  fullDocument: "whenAvailable",
  fullDocumentBeforeChange: "whenAvailable"
})

// Watch entire database
db.watch()`,
    examples: [
      {
        title: 'Change event structure',
        code: `// Insert event:
{
  operationType: "insert",
  fullDocument: { _id: "ord007", userId: "u123", total: 99.99 },
  ns: { db: "mydb", coll: "orders" },
  documentKey: { _id: "ord007" },
  clusterTime: Timestamp(1707552000, 1),
  _id: { _data: "826..." }   // resumeToken
}`,
        result: `// Update event:
{
  operationType: "update",
  updateDescription: {
    updatedFields: { status: "shipped" },
    removedFields: []
  },
  documentKey: { _id: "ord001" }
}`
      },
      {
        title: 'Reliable resume after disconnect',
        code: `let resumeToken = loadSavedToken()

const stream = db.orders.watch([], {
  resumeAfter: resumeToken
})

stream.on("change", (event) => {
  processEvent(event)
  resumeToken = event._id  // save for next restart
  saveToken(resumeToken)
})`,
        result: `// On application restart, resume from last saved token
// No events are missed (as long as oplog has the data)`
      }
    ],
    gotchas: [
      'Change streams require a replica set or sharded cluster. They do not work on standalone mongod.',
      'The resume token is valid only as long as the oplog contains the event. If the oplog rolls over, the token is invalid.',
      'fullDocument: "updateLookup" performs an additional read on every update event. This adds latency.',
      'Change streams on sharded collections merge events from all shards. Ordering is by cluster time.',
      'Pre/post images require MongoDB 6.0+ and must be enabled per collection (changeStreamPreAndPostImages).',
    ],
    challenges: [
      { prompt: 'View orders (change stream targets)', hint: 'db.orders.find({})' },
      { prompt: 'Find recent logs', hint: 'db.logs.find({})' },
    ],
    starterCode: `// Change streams\n// Real-time data change notifications:\ndb.orders.find({})`,
  },

  'at-scale.performance.time-series': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Time Series Collections</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB 5.0 introduced native <strong>time series collections</strong> optimized for storing and querying time-stamped data. They automatically bucket data, compress storage, and optimize queries by time range.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Configuration</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>timeField</strong> (required): the field containing the timestamp</li>
        <li><strong>metaField</strong> (optional): field(s) identifying the data source (e.g., sensorId, deviceId)</li>
        <li><strong>granularity</strong>: "seconds", "minutes", or "hours" -- controls bucket size</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works Internally</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB automatically groups documents with the same <code>metaField</code> value and close timestamps into internal "buckets." This is similar to the manual bucket pattern but handled by the engine. Storage savings of 10-40x are common.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Queries</h3>
      <p class="text-sm text-ink-secondary">Query time series collections like any other collection. The engine optimizes internally. Time-range filters on timeField and equality filters on metaField are particularly efficient.</p>
    `,
    syntax: `// Create time series collection
db.createCollection("sensorData", {
  timeseries: {
    timeField: "timestamp",
    metaField: "sensorId",
    granularity: "minutes"
  },
  expireAfterSeconds: 2592000  // auto-delete after 30 days
})

// Insert data (same as normal collection)
db.sensorData.insertOne({
  sensorId: "sensor-001",
  timestamp: new Date(),
  temperature: 22.5,
  humidity: 45
})

// Query by time range + sensor
db.sensorData.find({
  sensorId: "sensor-001",
  timestamp: {
    $gte: ISODate("2024-02-10T00:00:00Z"),
    $lt: ISODate("2024-02-11T00:00:00Z")
  }
})`,
    examples: [
      {
        title: 'Time series aggregation',
        code: `// Average temperature per hour
db.sensorData.aggregate([
  { $match: {
    sensorId: "sensor-001",
    timestamp: { $gte: ISODate("2024-02-10") }
  }},
  { $group: {
    _id: {
      $dateTrunc: { date: "$timestamp", unit: "hour" }
    },
    avgTemp: { $avg: "$temperature" },
    minTemp: { $min: "$temperature" },
    maxTemp: { $max: "$temperature" },
    readings: { $sum: 1 }
  }},
  { $sort: { _id: 1 } }
])`,
        result: `[
  { _id: ISODate("2024-02-10T00:00:00Z"), avgTemp: 21.5, readings: 60 },
  { _id: ISODate("2024-02-10T01:00:00Z"), avgTemp: 21.8, readings: 60 },
  ...
]`
      },
      {
        title: 'Storage savings',
        code: `// Regular collection: 1M sensor readings
// Size: ~200MB, indexes: ~50MB

// Time series collection: same 1M readings
// Size: ~15MB, internal indexes: ~5MB
// Savings: ~90%!`,
        result: `// Automatic columnar compression within buckets
// metaField deduplication across readings
// Time-sorted storage eliminates fragmentation`
      }
    ],
    gotchas: [
      'Time series collections are append-mostly. Updates and deletes have restrictions (delete by metaField only in some versions).',
      'The metaField should have low-to-medium cardinality. One metaField value per sensor/device is ideal.',
      'granularity affects bucket size. "seconds" creates more small buckets; "hours" creates fewer large buckets.',
      'Secondary indexes on time series collections are supported but work differently internally (on buckets).',
      'Time series collections cannot be sharded in early versions. MongoDB 5.1+ supports sharding on metaField.',
    ],
    challenges: [
      { prompt: 'View logs (time-stamped data)', hint: 'db.logs.find({})' },
      { prompt: 'Find logs sorted by timestamp', hint: 'db.logs.find({})' },
    ],
    starterCode: `// Time series collections\n// Optimized for time-stamped data:\ndb.logs.find({})`,
  },

  'at-scale.performance.capped-collections': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Capped Collections</h2>
      <p class="text-sm text-ink-secondary mb-4">Capped collections are <strong>fixed-size</strong> collections that automatically overwrite the oldest documents when the size limit is reached. They maintain <strong>insertion order</strong> and support high-throughput, append-only workloads.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Properties</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Fixed size (in bytes) defined at creation time</li>
        <li>Optionally limited by document count</li>
        <li>Insertion order guaranteed (natural order = insertion order)</li>
        <li>Cannot delete individual documents (only drop the entire collection)</li>
        <li>Updates cannot increase document size</li>
        <li>No sharding support</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Tailable Cursors</h3>
      <p class="text-sm text-ink-secondary mb-4">Capped collections support <strong>tailable cursors</strong> -- cursors that remain open and continue to return new documents as they are inserted. Similar to <code>tail -f</code> on a Unix file. The oplog itself is a capped collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Log files, event queues, circular buffers, the MongoDB oplog. For most new use cases, consider time series collections instead.</p>
    `,
    syntax: `// Create capped collection (1MB, max 1000 docs)
db.createCollection("recentLogs", {
  capped: true,
  size: 1048576,     // 1MB in bytes (required)
  max: 1000          // optional max document count
})

// Check if collection is capped
db.recentLogs.isCapped()

// Convert existing collection to capped
db.runCommand({ convertToCapped: "myCollection", size: 10485760 })

// Tailable cursor
const cursor = db.recentLogs.find().tailable().awaitData()
while (cursor.hasNext()) {
  console.log(cursor.next())  // blocks until new doc arrives
}`,
    examples: [
      {
        title: 'Circular log buffer',
        code: `db.createCollection("appLogs", { capped: true, size: 52428800 })
// 50MB circular buffer

// Insert logs (oldest auto-deleted when full)
db.appLogs.insertOne({
  level: "info",
  message: "Request processed",
  timestamp: new Date()
})

// Always returns most recent logs (insertion order)
db.appLogs.find().sort({ $natural: -1 }).limit(10)`,
        result: `// When the 50MB limit is reached:
// New inserts overwrite the oldest documents
// No manual cleanup needed`
      },
      {
        title: 'Tailable cursor for real-time monitoring',
        code: `// Like "tail -f" for MongoDB
const cursor = db.appLogs
  .find({}, { tailable: true, awaitData: true })

// This cursor stays open and waits for new documents
// Perfect for real-time log viewers`,
        result: `// Tailable cursors only work on capped collections
// They block until a new document is inserted
// Much more efficient than polling with find()`
      }
    ],
    gotchas: [
      'You CANNOT delete individual documents from a capped collection. You can only drop the entire collection.',
      'Updates that increase document size are rejected. In-place updates of the same size are fine.',
      'Capped collections cannot be sharded.',
      'The size parameter is in bytes and is required. MongoDB rounds up to the nearest 256-byte multiple.',
      'For most new applications, use time series collections (5.0+) instead of capped collections for time-stamped data.',
    ],
    challenges: [
      { prompt: 'View logs collection', hint: 'db.logs.find({})' },
      { prompt: 'Find most recent logs', hint: 'db.logs.find({})' },
    ],
    starterCode: `// Capped collections\n// Fixed-size circular buffers:\ndb.logs.find({})`,
  },

  'at-scale.performance.gridfs': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">GridFS</h2>
      <p class="text-sm text-ink-secondary mb-4">GridFS is MongoDB's specification for storing files <strong>larger than 16MB</strong>. It splits files into chunks (default 255KB each) and stores them across two collections: <code>fs.files</code> (metadata) and <code>fs.chunks</code> (data).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>fs.files</code>: stores file metadata (filename, size, upload date, content type, MD5 hash)</li>
        <li><code>fs.chunks</code>: stores the binary data in 255KB chunks, with file_id and sequence number</li>
        <li>Files are reassembled by reading chunks in order</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use GridFS</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Files > 16MB that must be stored in MongoDB</li>
        <li>Need to access parts of a file without loading the whole thing</li>
        <li>Want file metadata alongside MongoDB documents</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When NOT to Use</h3>
      <p class="text-sm text-ink-secondary">For most file storage, use S3/GCS/Azure Blob and store the URL in MongoDB. GridFS adds complexity and MongoDB is not optimized as a file server. Use GridFS only when files must live in MongoDB.</p>
    `,
    syntax: `// Using mongofiles CLI
// mongofiles put myfile.pdf
// mongofiles get myfile.pdf
// mongofiles list

// Using Node.js driver
const bucket = new GridFSBucket(db)

// Upload
const uploadStream = bucket.openUploadStream("report.pdf", {
  metadata: { author: "Alice", department: "Engineering" }
})
fs.createReadStream("./report.pdf").pipe(uploadStream)

// Download
const downloadStream = bucket.openDownloadStreamByName("report.pdf")
downloadStream.pipe(fs.createWriteStream("./downloaded.pdf"))

// List files
db.fs.files.find()

// Delete file
bucket.delete(fileId)`,
    examples: [
      {
        title: 'fs.files metadata document',
        code: `db.fs.files.findOne()`,
        result: `{
  _id: ObjectId("..."),
  length: 52428800,          // 50MB file
  chunkSize: 261120,         // 255KB per chunk
  uploadDate: ISODate("2024-02-10"),
  filename: "large-dataset.csv",
  metadata: { author: "Alice", type: "export" }
}`
      },
      {
        title: 'fs.chunks data document',
        code: `db.fs.chunks.findOne({ files_id: fileId })`,
        result: `{
  _id: ObjectId("..."),
  files_id: ObjectId("..."),  // reference to fs.files
  n: 0,                       // chunk sequence number (0-indexed)
  data: BinData(0, "...")     // binary chunk data (255KB)
}
// A 50MB file = ~200 chunks`
      }
    ],
    gotchas: [
      'GridFS is NOT a file system. It is a spec for splitting large files across MongoDB documents.',
      'For files < 16MB, store them directly as Binary/BinData fields in regular documents. GridFS is unnecessary.',
      'GridFS has no file locking. Concurrent writes to the same filename create duplicates.',
      'GridFS does not support partial updates. To modify a file, you must delete and re-upload.',
      'For most production systems, object storage (S3, GCS) is better than GridFS. Store the URL in MongoDB.',
    ],
    challenges: [
      { prompt: 'View large product data', hint: 'db.products.find({})' },
      { prompt: 'Check order sizes', hint: 'db.orders.find({})' },
    ],
    starterCode: `// GridFS\n// Store files larger than 16MB:\ndb.products.find({})`,
  },

  'at-scale.performance.backup': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Backup Strategies</h2>
      <p class="text-sm text-ink-secondary mb-4">Regular backups are critical. MongoDB offers several backup methods, each with different trade-offs for speed, consistency, and operational impact.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">1. mongodump / mongorestore</h3>
      <p class="text-sm text-ink-secondary mb-4">Logical backup: reads documents and writes BSON files. Works on any deployment. Slow for large databases. Does NOT capture indexes (they are rebuilt on restore).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2. Filesystem Snapshots</h3>
      <p class="text-sm text-ink-secondary mb-4">Take a point-in-time snapshot of the data directory (LVM, EBS, etc.). Fast, consistent (with journaling), and captures everything. Requires storage-level support.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">3. Cloud Backup (Atlas)</h3>
      <p class="text-sm text-ink-secondary mb-4">Atlas provides automated continuous backup with <strong>point-in-time recovery (PITR)</strong>. Snapshots taken every 6 hours with oplog-based recovery to any second in between.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">4. Backup from Secondary</h3>
      <p class="text-sm text-ink-secondary">Always take backups from a <strong>secondary</strong> to avoid impacting primary performance. The secondary can be a hidden member dedicated to backups.</p>
    `,
    syntax: `// mongodump: full database backup
mongodump --uri="mongodb://host:27017/mydb" --out=/backup/2024-02-10

// mongodump: single collection
mongodump --db mydb --collection orders --out=/backup/

// mongorestore: restore from backup
mongorestore --uri="mongodb://host:27017" /backup/2024-02-10/

// Filesystem snapshot (Linux LVM)
// 1. Lock writes: db.fsyncLock()
// 2. Take snapshot: lvcreate --snapshot
// 3. Unlock: db.fsyncUnlock()

// Point-in-time recovery (Atlas)
// Restore to any second within the PITR window (24h-7d)`,
    examples: [
      {
        title: 'Backup strategy comparison',
        code: `// Method        Speed    Size    PITR    Consistent
// mongodump     Slow     Large   No      Snapshot only
// FS Snapshot   Fast     Full    No      With journal
// Atlas Backup  Auto     Full    Yes     Yes
// Ops Manager   Auto     Full    Yes     Yes`,
        result: `// For production: use Atlas or Ops Manager for continuous backup
// For dev/small: mongodump is sufficient
// For self-hosted: filesystem snapshots with journaling`
      },
      {
        title: 'mongodump best practices',
        code: `// Backup from secondary (avoid primary load)
mongodump --host secondary:27017 \\
  --readPreference secondaryPreferred \\
  --oplog \\
  --out /backup/$(date +%Y-%m-%d)

// --oplog captures operations during the dump
// This provides a consistent snapshot`,
        result: `// Always test restores! A backup you cannot restore is worthless.
// Schedule: daily full + continuous oplog for PITR`
      }
    ],
    gotchas: [
      'mongodump does NOT lock the database. Without --oplog, the backup may be inconsistent (documents changing during dump).',
      'mongodump on a large database is slow and I/O-intensive. Use a secondary.',
      'Filesystem snapshots require journaling to be enabled (default in WiredTiger).',
      'mongorestore drops and recreates indexes, which can take hours on large collections.',
      'Test your restore process regularly. A backup is only as good as your ability to restore it.',
      'Atlas PITR uses oplog and snapshots together for second-level granularity.',
    ],
    challenges: [
      { prompt: 'View backup-related logs', hint: 'db.logs.find({ message: /backup/i })' },
      { prompt: 'Check ops-related logs', hint: 'db.logs.find({ service: "ops" })' },
    ],
    starterCode: `// Backup strategies\n// Protect your data:\ndb.logs.find({ service: "ops" })`,
  },

  'at-scale.performance.monitoring': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Monitoring</h2>
      <p class="text-sm text-ink-secondary mb-4">Monitoring is essential for maintaining a healthy MongoDB deployment. Key commands and metrics help you detect issues before they become outages.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Commands</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>db.serverStatus()</code>: comprehensive server metrics (connections, ops, memory, replication)</li>
        <li><code>db.stats()</code>: database-level storage statistics</li>
        <li><code>db.collection.stats()</code>: collection-level statistics</li>
        <li><code>db.currentOp()</code>: currently running operations</li>
        <li><code>db.adminCommand({ replSetGetStatus: 1 })</code>: replication lag and member status</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Critical Metrics</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>opcounters</strong>: operations per second (insert, query, update, delete)</li>
        <li><strong>connections.current</strong>: active connections vs available</li>
        <li><strong>mem.resident</strong>: physical RAM used by mongod</li>
        <li><strong>wiredTiger.cache</strong>: cache hit ratio, evictions, dirty pages</li>
        <li><strong>replication lag</strong>: time behind primary for each secondary</li>
      </ul>
    `,
    syntax: `// Server-wide metrics
db.serverStatus()

// Operation counters
db.serverStatus().opcounters

// Connection info
db.serverStatus().connections

// Memory usage
db.serverStatus().mem

// WiredTiger cache
db.serverStatus().wiredTiger.cache

// Currently running operations
db.currentOp()

// Kill a long-running operation
db.killOp(opId)

// Collection stats
db.orders.stats()

// Database stats
db.stats()`,
    examples: [
      {
        title: 'Quick health check',
        code: `const status = db.serverStatus()
console.log("Connections:", status.connections.current,
  "/", status.connections.available)
console.log("Ops/sec:", status.opcounters)
console.log("RAM (MB):", status.mem.resident)`,
        result: `Connections: 42 / 65494
Ops/sec: { insert: 120, query: 3400, update: 890, delete: 10 }
RAM (MB): 4096`
      },
      {
        title: 'Find long-running operations',
        code: `db.currentOp({
  "secs_running": { $gt: 10 },
  "op": { $ne: "none" }
})`,
        result: `{
  "inprog": [{
    "opid": 12345,
    "op": "query",
    "ns": "mydb.orders",
    "secs_running": 45,
    "command": { "find": "orders", "filter": { "total": { "$gt": 0 } } }
  }]
}
// Kill it: db.killOp(12345)`
      }
    ],
    gotchas: [
      'db.serverStatus() is lightweight and safe to call frequently (every 10-60 seconds).',
      'db.currentOp() can return a large result on busy servers. Use filters to narrow down.',
      'Replication lag > 0 is normal. Lag > 10 seconds may indicate a secondary is struggling.',
      'Watch for cache evictions in WiredTiger. Rising evictions mean the working set exceeds cache.',
      'In Atlas, most monitoring is built into the dashboard. For self-hosted, use Prometheus + Grafana with the MongoDB exporter.',
    ],
    challenges: [
      { prompt: 'View log warning messages', hint: 'db.logs.find({ level: "warn" })' },
      { prompt: 'Find database service logs', hint: 'db.logs.find({ service: "database" })' },
    ],
    starterCode: `// Monitoring\n// Keep your database healthy:\ndb.logs.find({ level: "warn" })`,
  },

  'at-scale.performance.capacity-planning': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Capacity Planning</h2>
      <p class="text-sm text-ink-secondary mb-4">Capacity planning ensures your MongoDB deployment has sufficient <strong>RAM</strong>, <strong>storage</strong>, <strong>CPU</strong>, and <strong>IOPS</strong> to handle current and projected workloads. Getting this wrong leads to performance cliffs.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Working Set</h3>
      <p class="text-sm text-ink-secondary mb-4">The working set is the data and indexes <strong>frequently accessed</strong> by your application. Ideally, the entire working set fits in RAM (WiredTiger cache). When it does not, MongoDB reads from disk -- 100-1000x slower than cache.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Key Calculations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>RAM</strong>: WiredTiger cache should hold the working set. Cache = 50% of (RAM - 1GB).</li>
        <li><strong>Storage</strong>: data size / compression ratio + indexes + oplog + growth buffer (2x current).</li>
        <li><strong>IOPS</strong>: write-heavy workloads need fast disks (SSD/NVMe). Read-heavy with good cache need fewer IOPS.</li>
        <li><strong>CPU</strong>: aggregation pipelines, index builds, and compression are CPU-bound.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Growth Planning</h3>
      <p class="text-sm text-ink-secondary">Plan for 12-18 months ahead. If data grows 10% monthly, a 100GB database today is 314GB in a year. Provision for 2x projected size as a safety margin.</p>
    `,
    syntax: `// Measure working set size
db.serverStatus().wiredTiger.cache["bytes currently in the cache"]
db.serverStatus().wiredTiger.cache["maximum bytes configured"]

// Measure data + index sizes
db.stats()   // database level
// dataSize, storageSize, indexSize

db.orders.stats()  // collection level
// size (uncompressed), storageSize (compressed), totalIndexSize

// Measure IOPS
db.serverStatus().wiredTiger.cache["pages read into cache"]
db.serverStatus().wiredTiger.cache["pages written from cache"]

// Estimate RAM needed
// Total index size + hot data size = minimum RAM
db.orders.totalIndexSize()  // index RAM
db.orders.stats().size      // data size (uncompressed)`,
    examples: [
      {
        title: 'RAM sizing calculation',
        code: `// Total index size: 2GB
// Active data (last 90 days): 10GB uncompressed
// Working set: ~12GB

// WiredTiger cache = 50% * (RAM - 1GB)
// Need: 12GB cache
// 12 = 0.5 * (RAM - 1)
// RAM = 25GB

// With safety margin: 32GB RAM`,
        result: `// If working set exceeds cache:
// Cache hit ratio drops
// Page faults increase
// Query latency spikes from <1ms to >10ms`
      },
      {
        title: 'Storage sizing calculation',
        code: `// Current data: 100GB uncompressed
// Compression ratio: 4x -> 25GB on disk
// Indexes: 10GB
// Oplog: 5GB
// Growth: 10% monthly for 12 months -> 314GB -> 79GB compressed

// Total needed:
// 79GB (data) + 30GB (indexes) + 5GB (oplog) + 30% buffer
// = ~150GB storage per replica set member`,
        result: `// Always provision for growth
// Running out of disk space causes mongod to shut down`
      }
    ],
    gotchas: [
      'The #1 performance killer is working set exceeding RAM. Monitor cache evictions and page faults.',
      'Index sizes often surprise teams. A 10GB collection can have 5GB of indexes. Monitor totalIndexSize.',
      'SSDs are nearly mandatory for production MongoDB. HDDs cause unacceptable latency for random reads.',
      'NEVER fill disk past 80%. MongoDB needs space for compaction, index builds, and temporary files.',
      'Plan for replica set members: each member stores a full copy of data + indexes + oplog.',
    ],
    challenges: [
      { prompt: 'Check collection sizes', hint: 'db.products.find({})' },
      { prompt: 'Count documents across collections', hint: 'db.orders.countDocuments({})' },
    ],
    starterCode: `// Capacity planning\n// Size your deployment correctly:\ndb.users.countDocuments({})`,
  },

  // --- Module: Real-World Architectures ---

  'at-scale.architectures.social-feed': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Social Feed Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">Building a social media feed (like Twitter, Instagram, or LinkedIn) requires solving the <strong>fan-out problem</strong>: when a user posts, how do their followers see it?</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Fan-Out on Write</h3>
      <p class="text-sm text-ink-secondary mb-4">When a user posts, immediately write the post to every follower's feed (inbox). Reading the feed is a simple query. Expensive on write (1 post = N writes for N followers), but reads are fast. Works well when followers < 10,000.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Fan-Out on Read</h3>
      <p class="text-sm text-ink-secondary mb-4">When a user reads their feed, query the posts collection for all followed users and merge. Expensive on read (1 feed load = M queries for M followed users), but writes are simple. Works when most users have few followers.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Hybrid Approach</h3>
      <p class="text-sm text-ink-secondary">Use fan-out on write for regular users and fan-out on read for celebrity accounts (millions of followers). This is what Twitter uses.</p>
    `,
    syntax: `// Fan-out on Write schema:
// activities collection (master copy)
{
  _id: "post001",
  authorId: "u123",
  content: "Hello world!",
  createdAt: ISODate(),
  likes: 0
}

// feed collection (per-user inbox)
{
  userId: "u456",       // the follower
  postId: "post001",
  authorId: "u123",
  content: "Hello world!",  // denormalized for fast read
  createdAt: ISODate()
}

// Reading the feed (fast):
db.feed.find({ userId: "u456" }).sort({ createdAt: -1 }).limit(20)

// Fan-out on Read:
db.activities.find({
  authorId: { $in: followedUserIds }
}).sort({ createdAt: -1 }).limit(20)`,
    examples: [
      {
        title: 'Fan-out on write implementation',
        code: `function createPost(authorId, content) {
  const post = {
    _id: new ObjectId(),
    authorId, content,
    createdAt: new Date(), likes: 0
  }
  db.activities.insertOne(post)

  // Fan out to all followers
  const followers = db.follows
    .find({ followee: authorId })
    .toArray()

  const feedEntries = followers.map(f => ({
    userId: f.follower,
    postId: post._id,
    authorId, content,
    createdAt: post.createdAt
  }))

  if (feedEntries.length > 0) {
    db.feed.insertMany(feedEntries, { ordered: false })
  }
}`,
        result: `// 1 post by user with 5000 followers = 5001 writes
// But reading feed = 1 fast query`
      },
      {
        title: 'Feed collection indexes',
        code: `// Primary query: get my feed sorted by time
db.feed.createIndex({ userId: 1, createdAt: -1 })

// Shard key for scaling:
sh.shardCollection("social.feed", { userId: "hashed" })

// TTL: auto-delete old feed entries (30 days)
db.feed.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 2592000 }
)`,
        result: `// userId + createdAt compound index for feed reads
// Hashed shard key distributes writes evenly
// TTL keeps the collection from growing unbounded`
      }
    ],
    gotchas: [
      'Fan-out on write is expensive for users with millions of followers. Use hybrid approach for celebrities.',
      'Denormalized content in feed entries becomes stale if the original post is edited. Decide if staleness is acceptable.',
      'Use TTL indexes to automatically purge old feed entries and prevent unbounded growth.',
      'The feed collection can be very large. Shard by userId for horizontal scaling.',
      'Deleting a post requires removing it from all followers feeds (another fan-out operation).',
    ],
    challenges: [
      { prompt: 'View user data', hint: 'db.users.find({})' },
      { prompt: 'View orders as activity-like data', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Social feed architecture\n// Fan-out strategies:\ndb.users.find({})`,
  },

  'at-scale.architectures.ecommerce-catalog': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">E-Commerce Catalog</h2>
      <p class="text-sm text-ink-secondary mb-4">E-commerce product catalogs are a natural fit for MongoDB due to <strong>varied product attributes</strong>, <strong>flexible schemas</strong>, and <strong>complex queries</strong> (faceted search, category browsing, full-text search).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Product Schema Design</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Polymorphic pattern</strong>: different product types have different attributes</li>
        <li><strong>Attribute pattern</strong>: varied specs stored as key-value pairs for unified indexing</li>
        <li><strong>Computed pattern</strong>: precomputed avgRating, reviewCount, salesCount</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Variant Modeling</h3>
      <p class="text-sm text-ink-secondary mb-4">Products with variants (size, color) can be modeled as embedded variants (fewer documents, atomic updates) or separate SKU documents (independent inventory tracking).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Inventory</h3>
      <p class="text-sm text-ink-secondary">Inventory should be a separate field or collection for high-frequency updates. Use <code>$inc</code> for atomic stock changes. Consider optimistic locking for cart reservation.</p>
    `,
    syntax: `// Product with variants (embedded)
{
  _id: "prod001",
  name: "Classic T-Shirt",
  category: ["Clothing", "T-Shirts"],
  brand: "BasicWear",
  basePrice: 24.99,
  variants: [
    { sku: "TS-BLK-S", color: "Black", size: "S", stock: 50, price: 24.99 },
    { sku: "TS-BLK-M", color: "Black", size: "M", stock: 75, price: 24.99 },
    { sku: "TS-WHT-L", color: "White", size: "L", stock: 30, price: 26.99 }
  ],
  attrs: [
    { k: "material", v: "Cotton" },
    { k: "fit", v: "Regular" }
  ],
  avgRating: 4.3,
  reviewCount: 156,
  images: ["img1.jpg", "img2.jpg"]
}

// Indexes for catalog queries
db.products.createIndex({ category: 1, avgRating: -1 })
db.products.createIndex({ "attrs.k": 1, "attrs.v": 1 })
db.products.createIndex({ name: "text", brand: "text" })`,
    examples: [
      {
        title: 'Category browsing with faceted counts',
        code: `db.products.aggregate([
  { $match: { category: "electronics" } },
  { $facet: {
    byBrand: [
      { $group: { _id: "$brand", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ],
    byPriceRange: [
      { $bucket: {
        groupBy: "$basePrice",
        boundaries: [0, 25, 50, 100, 500, Infinity],
        output: { count: { $sum: 1 } }
      }}
    ],
    results: [
      { $sort: { avgRating: -1 } },
      { $limit: 20 }
    ]
  }}
])`,
        result: `// Returns products, brand counts, and price range facets
// in a single aggregation query`
      },
      {
        title: 'Atomic inventory decrement',
        code: `// Reserve stock when adding to cart
db.products.updateOne(
  {
    _id: "prod001",
    "variants.sku": "TS-BLK-M",
    "variants.stock": { $gte: 1 }   // only if in stock
  },
  { $inc: { "variants.$.stock": -1 } }
)`,
        result: `// Atomic: stock check + decrement in one operation
// If stock is 0, the update matches 0 docs (no overselling)`
      }
    ],
    gotchas: [
      'Variant arrays can grow large for products with many combinations (size x color x material). Consider a separate SKU collection.',
      'Full-text search with $text is limited. For production, use Atlas Search (based on Lucene) for autocomplete, fuzzy matching, etc.',
      'Category hierarchies: use the materialized path or ancestors array pattern for efficient category tree navigation.',
      'Precompute and cache facet counts for common filters. Running $facet on every request is expensive.',
      'Price changes in active carts: decide whether the cart shows the price at add-time or current price.',
    ],
    challenges: [
      { prompt: 'View products with their specs', hint: 'db.products.find({})' },
      { prompt: 'Find products by category', hint: 'db.products.find({ category: "electronics" })' },
    ],
    starterCode: `// E-commerce catalog\n// Product modeling:\ndb.products.find({})`,
  },

  'at-scale.architectures.iot-platform': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">IoT Platform Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">IoT platforms ingest massive volumes of <strong>time-series sensor data</strong> -- thousands to millions of data points per second. MongoDB handles this with time series collections, the bucket pattern, and downsampling.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Data Tiers</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Raw data</strong>: every sensor reading (high volume, short retention)</li>
        <li><strong>Aggregated data</strong>: hourly/daily summaries (medium volume, longer retention)</li>
        <li><strong>Device metadata</strong>: device info, configuration (low volume, permanent)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ingestion Pipeline</h3>
      <p class="text-sm text-ink-secondary mb-4">Buffer incoming data with a message queue (Kafka, MQTT broker). Batch inserts to MongoDB using <code>insertMany</code> with <code>ordered: false</code>. Use time series collections (5.0+) for automatic bucketing and compression.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Downsampling</h3>
      <p class="text-sm text-ink-secondary">Keep raw data for 7-30 days, then aggregate into hourly/daily summaries. Use TTL indexes to auto-delete raw data and aggregation pipelines with <code>$merge</code> to create summaries.</p>
    `,
    syntax: `// Device metadata collection
{
  _id: "sensor-001",
  type: "temperature",
  location: { type: "Point", coordinates: [-73.97, 40.77] },
  firmware: "2.3.1",
  lastSeen: ISODate()
}

// Time series collection for readings (5.0+)
db.createCollection("readings", {
  timeseries: {
    timeField: "ts",
    metaField: "deviceId",
    granularity: "seconds"
  },
  expireAfterSeconds: 604800  // 7 days TTL
})

// Insert reading
db.readings.insertOne({
  deviceId: "sensor-001",
  ts: new Date(),
  temp: 22.5,
  humidity: 45,
  battery: 87
})

// Downsample: hourly aggregates
db.readings.aggregate([
  { $match: { ts: { $gte: hourAgo, $lt: now } } },
  { $group: {
    _id: { deviceId: "$deviceId", hour: { $dateTrunc: { date: "$ts", unit: "hour" } } },
    avgTemp: { $avg: "$temp" },
    minTemp: { $min: "$temp" },
    maxTemp: { $max: "$temp" },
    readings: { $sum: 1 }
  }},
  { $merge: { into: "hourly_summaries" } }
])`,
    examples: [
      {
        title: 'Batch ingestion',
        code: `// Buffer readings, insert in batches of 1000
db.readings.insertMany(batch, { ordered: false })

// ordered: false for maximum insert throughput
// Individual failures don't stop the batch`,
        result: `// 1000 sensors x 1 reading/sec = 1000 inserts/sec
// Batched into insertMany: ~10 calls/sec of 100 docs each
// Time series compression: ~90% storage savings`
      },
      {
        title: 'Alert on threshold breach',
        code: `// Real-time alerting with change streams
const stream = db.readings.watch([
  { $match: {
    "fullDocument.temp": { $gt: 50 },
    operationType: "insert"
  }}
])

stream.on("change", (event) => {
  sendAlert(event.fullDocument.deviceId, event.fullDocument.temp)
})`,
        result: `// Immediate alert when temperature exceeds 50 degrees
// Change streams provide real-time event processing`
      }
    ],
    gotchas: [
      'High write throughput is the primary challenge. Use insertMany with ordered:false, connection pooling, and write concern w:1.',
      'Raw data grows fast. 1000 sensors x 1 reading/sec = 86.4M docs/day. TTL indexes are essential.',
      'Time series collections (5.0+) provide 10-40x storage savings over regular collections.',
      'Downsampling should run during off-peak hours to avoid competing with real-time ingestion.',
      'Sharding: shard by deviceId (hashed) for write distribution. Range sharding on time causes hotspots.',
    ],
    challenges: [
      { prompt: 'View logs as simulated sensor data', hint: 'db.logs.find({})' },
      { prompt: 'Find error-level readings', hint: 'db.logs.find({ level: "error" })' },
    ],
    starterCode: `// IoT platform architecture\n// Time-series data at scale:\ndb.logs.find({})`,
  },

  'at-scale.architectures.realtime-analytics': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Real-Time Analytics</h2>
      <p class="text-sm text-ink-secondary mb-4">Real-time analytics requires serving dashboards with <strong>up-to-the-second data</strong>. MongoDB supports this through precomputed aggregations, materialized views, and the aggregation pipeline.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Precomputed Aggregations</h3>
      <p class="text-sm text-ink-secondary mb-4">Instead of running expensive aggregation queries on every dashboard load, precompute results on write. Use <code>$inc</code> and <code>$set</code> to maintain running totals, counts, and averages in summary documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Materialized Views with $merge</h3>
      <p class="text-sm text-ink-secondary mb-4">Use aggregation pipelines with <code>$merge</code> to periodically compute and store results in a separate collection. Dashboards read from this materialized view instead of the raw data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">On-Demand Materialized Views</h3>
      <p class="text-sm text-ink-secondary">MongoDB 4.2+ supports <code>$merge</code> with "whenMatched" and "whenNotMatched" options for incremental updates to materialized views, avoiding full recomputation.</p>
    `,
    syntax: `// Precomputed: update on every event
db.dailyStats.updateOne(
  { date: today, metric: "pageViews" },
  {
    $inc: { total: 1 },
    $max: { peakPerMinute: currentMinuteCount }
  },
  { upsert: true }
)

// Materialized view with $merge (run periodically)
db.orders.aggregate([
  { $match: { createdAt: { $gte: startOfDay } } },
  { $group: {
    _id: { status: "$status", hour: { $hour: "$createdAt" } },
    count: { $sum: 1 },
    revenue: { $sum: "$total" }
  }},
  { $merge: {
    into: "orderDashboard",
    whenMatched: "replace",
    whenNotMatched: "insert"
  }}
])

// Dashboard reads from materialized view (fast!)
db.orderDashboard.find({})`,
    examples: [
      {
        title: 'Real-time dashboard with precomputed stats',
        code: `// On each order creation, update stats atomically:
db.dashboardStats.updateOne(
  { _id: "2024-02-10" },
  {
    $inc: {
      orderCount: 1,
      revenue: order.total,
      itemsSold: order.items.length
    },
    $max: { largestOrder: order.total },
    $min: { smallestOrder: order.total }
  },
  { upsert: true }
)

// Dashboard query: instant read
db.dashboardStats.findOne({ _id: "2024-02-10" })`,
        result: `{
  _id: "2024-02-10",
  orderCount: 234,
  revenue: 45678.90,
  itemsSold: 567,
  largestOrder: 599.99,
  smallestOrder: 9.99
}
// One document, one read, sub-millisecond`
      },
      {
        title: 'Periodic $merge for complex analytics',
        code: `// Run every 5 minutes
db.orders.aggregate([
  { $match: { createdAt: { $gte: new Date(Date.now() - 300000) } } },
  { $group: {
    _id: "$status",
    count: { $sum: 1 },
    avgTotal: { $avg: "$total" }
  }},
  { $merge: {
    into: "statusSummary",
    whenMatched: "merge",
    whenNotMatched: "insert"
  }}
])`,
        result: `// statusSummary is always < 5 minutes stale
// Dashboard reads from statusSummary: fast + consistent`
      }
    ],
    gotchas: [
      'Precomputed stats can drift from reality if update operations fail. Run periodic reconciliation.',
      '$merge replaces or merges documents in the target collection. Be careful with "replace" mode on shared collections.',
      'Real-time does not mean instant. Choose an acceptable staleness: 1 second, 1 minute, or 5 minutes.',
      'Materialized views using $merge require an index on _id in the target collection (always present).',
      'For true real-time streaming analytics, combine change streams with an in-memory processing layer.',
    ],
    challenges: [
      { prompt: 'View order data for analytics', hint: 'db.orders.find({})' },
      { prompt: 'Count orders by status', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Real-time analytics\n// Precomputed dashboards:\ndb.orders.find({})`,
  },

  'at-scale.architectures.content-management': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Content Management System</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB excels at CMS backends because content types vary widely: articles, videos, pages, widgets, templates. The <strong>polymorphic pattern</strong> and <strong>flexible schema</strong> handle this naturally.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Content Schema</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Store all content types in one collection with a <code>type</code> discriminator</li>
        <li>Common fields: title, slug, author, publishDate, status, tags</li>
        <li>Type-specific fields: body (articles), videoUrl (videos), children (pages)</li>
        <li>Use document versioning for revision history</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Versioning for CMS</h3>
      <p class="text-sm text-ink-secondary mb-4">CMS content needs revision history: draft, review, published states. Store the current version in the main collection and previous versions in a history collection.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">URL Routing</h3>
      <p class="text-sm text-ink-secondary">Use a unique index on <code>slug</code> for URL routing. <code>/blog/mongodb-schema-design</code> maps directly to <code>db.content.findOne({ slug: "mongodb-schema-design" })</code>.</p>
    `,
    syntax: `// Content collection (polymorphic)
{
  _id: ObjectId("..."),
  type: "article",
  title: "MongoDB Schema Design",
  slug: "mongodb-schema-design",
  author: { _id: "u001", name: "Alice Chen" },
  status: "published",
  version: 3,
  body: "<h1>Schema Design</h1><p>...</p>",
  tags: ["mongodb", "database", "tutorial"],
  publishDate: ISODate("2024-02-10"),
  seo: { metaTitle: "...", metaDescription: "..." }
}

// Indexes
db.content.createIndex({ slug: 1 }, { unique: true })
db.content.createIndex({ type: 1, status: 1, publishDate: -1 })
db.content.createIndex({ tags: 1 })
db.content.createIndex({ "author._id": 1 })`,
    examples: [
      {
        title: 'CMS publishing workflow',
        code: `// Draft -> Review -> Published -> Archived
db.content.updateOne(
  { _id: contentId, status: "review" },
  {
    $set: {
      status: "published",
      publishDate: new Date()
    },
    $inc: { version: 1 }
  }
)

// Before publishing, save to history:
const current = db.content.findOne({ _id: contentId })
db.content_history.insertOne({
  contentId,
  version: current.version,
  data: current,
  action: "published",
  by: editorId,
  at: new Date()
})`,
        result: `// Full audit trail: who published what, when
// Can revert to any previous version`
      },
      {
        title: 'Content listing with facets',
        code: `db.content.aggregate([
  { $match: { status: "published" } },
  { $facet: {
    byType: [
      { $group: { _id: "$type", count: { $sum: 1 } } }
    ],
    byTag: [
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ],
    recent: [
      { $sort: { publishDate: -1 } },
      { $limit: 10 },
      { $project: { title: 1, slug: 1, type: 1, publishDate: 1 } }
    ]
  }}
])`,
        result: `// One query returns: type counts, popular tags, recent content`
      }
    ],
    gotchas: [
      'Use a unique index on slug for URL routing. Handle slug collisions (append numbers: "post-title-2").',
      'Rich text content (HTML/markdown) can be large. Consider storing body separately for collection scans that only need metadata.',
      'Content hierarchy (parent pages, child pages) uses tree patterns (materialized path or ancestors array).',
      'Full-text search on content body: use Atlas Search for production, $text index for simple cases.',
      'Cache published content aggressively. Most CMS reads are for published content that changes infrequently.',
    ],
    challenges: [
      { prompt: 'View products as content items', hint: 'db.products.find({})' },
      { prompt: 'Search products by name', hint: 'db.products.find({ name: /mouse/i })' },
    ],
    starterCode: `// Content management system\n// Flexible content modeling:\ndb.products.find({})`,
  },

  'at-scale.architectures.chat-messaging': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Chat & Messaging Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">Building a chat system in MongoDB requires modeling <strong>conversations</strong>, <strong>messages</strong>, <strong>participants</strong>, and <strong>read receipts</strong> efficiently for high write throughput and fast retrieval.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Schema Design</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Conversations</strong>: metadata, participant list, last message preview</li>
        <li><strong>Messages</strong>: separate collection, referenced by conversationId</li>
        <li><strong>Read state</strong>: per-user last-read timestamp or message ID</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Separate Messages</h3>
      <p class="text-sm text-ink-secondary mb-4">Embedding messages in conversations leads to unbounded growth (anti-pattern). A 2-year conversation could have 100,000+ messages. Store messages in a separate collection indexed by conversationId and sentAt.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Real-Time Delivery</h3>
      <p class="text-sm text-ink-secondary">Use change streams on the messages collection to push new messages to connected clients. Combined with WebSocket connections, this provides near-instant message delivery.</p>
    `,
    syntax: `// Conversations collection
{
  _id: "conv001",
  participants: ["u001", "u002"],
  type: "direct",  // or "group"
  lastMessage: {
    text: "See you tomorrow!",
    senderId: "u002",
    sentAt: ISODate()
  },
  readState: {
    "u001": ISODate("2024-02-10T15:30:00Z"),
    "u002": ISODate("2024-02-10T15:35:00Z")
  }
}

// Messages collection
{
  _id: ObjectId("..."),
  conversationId: "conv001",
  senderId: "u001",
  text: "Hey, are you free tomorrow?",
  sentAt: ISODate("2024-02-10T15:28:00Z"),
  type: "text",  // text, image, file, system
  readBy: ["u001"]
}

// Indexes
db.messages.createIndex({ conversationId: 1, sentAt: -1 })
db.conversations.createIndex({ participants: 1, "lastMessage.sentAt": -1 })`,
    examples: [
      {
        title: 'Send a message',
        code: `function sendMessage(convId, senderId, text) {
  const msg = {
    conversationId: convId,
    senderId,
    text,
    sentAt: new Date(),
    type: "text",
    readBy: [senderId]
  }
  db.messages.insertOne(msg)

  // Update conversation with last message preview
  db.conversations.updateOne(
    { _id: convId },
    {
      $set: {
        lastMessage: { text, senderId, sentAt: msg.sentAt },
        ["readState." + senderId]: msg.sentAt
      }
    }
  )
}`,
        result: `// Two writes per message:
// 1. Insert message to messages collection
// 2. Update conversation with last message preview`
      },
      {
        title: 'Load conversation list (inbox)',
        code: `// Get user's conversations sorted by recent activity
db.conversations.find(
  { participants: "u001" },
  { lastMessage: 1, participants: 1, readState: 1 }
).sort({ "lastMessage.sentAt": -1 }).limit(20)`,
        result: `// Returns conversations with last message preview
// Client compares readState vs lastMessage.sentAt
// to show unread indicators`
      }
    ],
    gotchas: [
      'Never embed messages in conversations. A chat with 100K messages would exceed 16MB and be unreadable.',
      'The readState map grows with group size. For very large groups (1000+ members), use a separate collection.',
      'Message ordering: use sentAt timestamp. For guaranteed order, use a sequence counter per conversation.',
      'Sharding messages: shard by conversationId so all messages in a conversation are on one shard.',
      'Change streams + WebSockets for real-time delivery. Poll as a fallback for reconnecting clients.',
    ],
    challenges: [
      { prompt: 'View user data (chat participants)', hint: 'db.users.find({})' },
      { prompt: 'View orders as message-like data', hint: 'db.orders.find({})' },
    ],
    starterCode: `// Chat & messaging\n// Conversation and message modeling:\ndb.users.find({})`,
  },

  'at-scale.architectures.geospatial-app': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Geospatial Application</h2>
      <p class="text-sm text-ink-secondary mb-4">Location-based applications (ride-sharing, delivery, store finders, geofencing) leverage MongoDB's native <strong>geospatial indexes</strong> and <strong>GeoJSON support</strong> for proximity queries, containment checks, and geographic routing.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Core Queries</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><strong>Nearby</strong>: <code>$near</code> / <code>$nearSphere</code> -- find points near a location, sorted by distance</li>
        <li><strong>Within area</strong>: <code>$geoWithin</code> -- find all points inside a polygon (delivery zones, geofences)</li>
        <li><strong>Intersection</strong>: <code>$geoIntersects</code> -- find geometries that overlap with a shape</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Geofencing</h3>
      <p class="text-sm text-ink-secondary mb-4">Define zones as GeoJSON Polygons. Check if a user's location falls within a zone. Use change streams on location updates for real-time geofence enter/exit events.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Real-Time Location Tracking</h3>
      <p class="text-sm text-ink-secondary">For ride-sharing or delivery tracking, update driver/courier location frequently (every 5-30 seconds). Use a separate collection for live locations with TTL to auto-expire stale positions.</p>
    `,
    syntax: `// Location document with GeoJSON
{
  _id: "store001",
  name: "Downtown Branch",
  location: {
    type: "Point",
    coordinates: [-73.9857, 40.7484]  // [lng, lat]
  },
  deliveryZone: {
    type: "Polygon",
    coordinates: [[
      [-74.0, 40.74], [-73.97, 40.74],
      [-73.97, 40.76], [-74.0, 40.76],
      [-74.0, 40.74]  // closed ring
    ]]
  }
}

// Indexes
db.stores.createIndex({ location: "2dsphere" })
db.stores.createIndex({ deliveryZone: "2dsphere" })

// Find nearest stores
db.stores.find({
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [-73.98, 40.75] },
      $maxDistance: 2000  // 2km
    }
  }
})

// Check if point is in delivery zone
db.stores.find({
  deliveryZone: {
    $geoIntersects: {
      $geometry: { type: "Point", coordinates: [-73.985, 40.75] }
    }
  }
})`,
    examples: [
      {
        title: 'Find nearest drivers (ride-sharing)',
        code: `// Live locations collection (updated every 5 seconds)
db.driverLocations.createIndex({ location: "2dsphere" })
db.driverLocations.createIndex(
  { updatedAt: 1 },
  { expireAfterSeconds: 60 }  // stale locations auto-expire
)

// Find 5 nearest available drivers
db.driverLocations.find({
  status: "available",
  location: {
    $near: {
      $geometry: { type: "Point", coordinates: [userLng, userLat] },
      $maxDistance: 5000  // 5km radius
    }
  }
}).limit(5)`,
        result: `// Returns nearest available drivers
// Sorted by distance (closest first)
// Stale positions auto-expire via TTL`
      },
      {
        title: 'Geofence check',
        code: `// Is the user inside any delivery zone?
db.zones.find({
  boundary: {
    $geoIntersects: {
      $geometry: {
        type: "Point",
        coordinates: [userLng, userLat]
      }
    }
  }
})`,
        result: `// Returns all zones containing the user's location
// Use for: delivery availability, pricing zones, alerts`
      }
    ],
    gotchas: [
      'GeoJSON coordinates are [longitude, latitude]. Swapping them places you on the wrong side of the planet.',
      '$near sorts by distance but $geoWithin does NOT. Use $near when order matters.',
      'Polygons must be closed (first and last point identical) and follow the right-hand rule for winding order.',
      'For high-frequency location updates (ride-sharing), use a dedicated collection with TTL, not the main user collection.',
      '2dsphere indexes can be compound: { location: "2dsphere", status: 1 } for filtering + proximity.',
    ],
    challenges: [
      { prompt: 'View user locations (addresses)', hint: 'db.users.find({})' },
      { prompt: 'Find users in California', hint: 'db.users.find({ "address.state": "CA" })' },
    ],
    starterCode: `// Geospatial application\n// Location-based queries:\ndb.users.find({})`,
  },

  'at-scale.architectures.multi-tenant': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Multi-Tenant Architecture</h2>
      <p class="text-sm text-ink-secondary mb-4">Multi-tenant applications serve multiple customers (tenants) from a single deployment. MongoDB supports three main tenancy models, each with different trade-offs for isolation, performance, and cost.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">1. Database-per-Tenant</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Each tenant gets their own database</li>
        <li><strong>Pro</strong>: strong isolation, easy per-tenant backup/restore, simple security</li>
        <li><strong>Con</strong>: operational overhead scales with tenant count (1000 tenants = 1000 databases)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">2. Collection-per-Tenant</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Each tenant gets their own collection(s) in a shared database</li>
        <li><strong>Pro</strong>: good isolation, can have per-tenant indexes</li>
        <li><strong>Con</strong>: many collections degrade namespace management. MongoDB has no hard limit but performance suffers past ~10,000 collections.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">3. Shared Collection (Discriminator Field)</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>All tenants share the same collection(s) with a <code>tenantId</code> field</li>
        <li><strong>Pro</strong>: simplest operations, best resource utilization, scales to millions of tenants</li>
        <li><strong>Con</strong>: no physical isolation, noisy neighbor risk, must include tenantId in every query</li>
      </ul>
    `,
    syntax: `// Model 3: Shared collection with tenantId
{
  _id: ObjectId("..."),
  tenantId: "acme-corp",
  name: "Alice",
  email: "alice@acme.com",
  role: "admin"
}

// Every index must include tenantId as prefix
db.users.createIndex({ tenantId: 1, email: 1 }, { unique: true })
db.users.createIndex({ tenantId: 1, role: 1 })

// Every query must include tenantId
db.users.find({ tenantId: "acme-corp", role: "admin" })

// Shard key: tenantId for data locality
sh.shardCollection("saas.users", { tenantId: 1, _id: 1 })`,
    examples: [
      {
        title: 'Shared collection with tenant isolation',
        code: `// Application middleware: inject tenantId into every query
function findUsers(tenantId, filter) {
  return db.users.find({
    ...filter,
    tenantId  // ALWAYS include tenantId
  })
}

// Never run: db.users.find({ role: "admin" })
// This returns admins from ALL tenants!

// Always run: db.users.find({ tenantId: "acme", role: "admin" })`,
        result: `// tenantId acts as a security boundary
// Forgetting it = cross-tenant data leak!`
      },
      {
        title: 'Choosing the right model',
        code: `// < 100 tenants with strict isolation needs:
//   -> Database-per-tenant

// 100-10,000 tenants with moderate isolation:
//   -> Collection-per-tenant or shared

// > 10,000 tenants (SaaS at scale):
//   -> Shared collection with tenantId

// Enterprise customers needing regulatory isolation:
//   -> Dedicated cluster (separate from shared)`,
        result: `// Most SaaS companies use shared collections
// with optional dedicated clusters for enterprise tier`
      }
    ],
    gotchas: [
      'Shared collection: EVERY query and EVERY index must include tenantId. Forgetting it causes cross-tenant data leaks or full collection scans.',
      'Database-per-tenant: MongoDB opens file handles per collection. 1000 databases x 10 collections x 10 indexes = 100,000 file handles.',
      'Unique indexes in shared collections must include tenantId: { tenantId: 1, email: 1 } is unique per tenant, not globally.',
      'Noisy neighbor problem: one tenant with huge data or query volume can impact others in shared collections.',
      'Zone sharding with tenantId can colocate large tenants on dedicated shards for isolation.',
    ],
    challenges: [
      { prompt: 'View users (imagine as multi-tenant data)', hint: 'db.users.find({})' },
      { prompt: 'Find users by role (simulate tenant query)', hint: 'db.users.find({ role: "admin" })' },
    ],
    starterCode: `// Multi-tenant architecture\n// Isolation vs efficiency:\ndb.users.find({})`,
  },

}

export default batch4
