// Batch 2a: Update Field Operators, Update Array Operators, Bitwise
// Keyed by "courseId.moduleId.lessonId"

const batch2a = {

  // ============================================================
  // UPDATE FIELD OPERATORS
  // ============================================================

  'query-language.update-field-ops.set': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$set -- Set Field Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$set</code> replaces the value of a field. If the field does not exist, <code>$set</code> creates it. This is the most common update operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Dot-Notation Paths</h3>
      <p class="text-sm text-ink-secondary mb-4">You can set deeply nested fields using dot notation: <code>"address.city"</code>. MongoDB will traverse the path and set the target field. If intermediate embedded documents do not exist, MongoDB creates them automatically.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple Fields at Once</h3>
      <p class="text-sm text-ink-secondary mb-4">A single <code>$set</code> can update multiple fields atomically. All fields in the <code>$set</code> document are applied in one operation -- there is no partial update if the operation succeeds.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Array Elements via Dot Notation</h3>
      <p class="text-sm text-ink-secondary">You can target specific array elements by index: <code>"scores.0"</code> sets the first element. Combine with positional operators for dynamic matching.</p>
    `,
    syntax: `// Set a single field
db.collection.updateOne(
  { filter },
  { $set: { field: value } }
)

// Set multiple fields
db.collection.updateOne(
  { _id: "u001" },
  { $set: { status: "active", role: "admin", "profile.verified": true } }
)

// Set nested field (creates intermediates)
db.collection.updateOne(
  { _id: "u001" },
  { $set: { "address.geo.lat": 37.77 } }
)`,
    examples: [
      {
        title: 'Set a top-level field',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { role: "lead" } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// Alice's role is now "lead"`
      },
      {
        title: 'Set nested field with dot notation',
        description: 'Intermediate documents are created if missing',
        code: `db.users.updateOne(
  { name: "Bob Smith" },
  { $set: { "address.zip": "60602", "address.country": "US" } }
)`,
        result: `// Bob's address now has zip and country fields
// If address didn't exist, MongoDB creates { zip: "60602", country: "US" }`
      },
      {
        title: 'Set an array element by index',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "scores.1": 95 } }
)`,
        result: `// Alice's scores array: [88, 95, 76]
// The second element (index 1) changed from 92 to 95`
      }
    ],
    gotchas: [
      '$set on a field that already has the same value results in matchedCount: 1 but modifiedCount: 0. The write still goes to the oplog in older versions.',
      'Setting "a.b.c" when "a" is an array (not a document) throws an error. Dot notation expects embedded documents at each level.',
      'If you $set a field to a different BSON type (e.g., string to number), MongoDB allows it. There is no schema enforcement unless you use JSON Schema validation.',
      '$set replaces the entire value. If you $set an embedded document, the old embedded document is fully replaced, not merged.'
    ],
    challenges: [
      { prompt: 'Set the role of user "Bob Smith" to "manager"', hint: 'db.users.updateOne({ name: "Bob Smith" }, { $set: { role: "manager" } })' },
      { prompt: 'Set a nested field "address.country" to "US" for all users', hint: 'db.users.updateMany({}, { $set: { "address.country": "US" } })' },
    ],
    starterCode: `// $set operator\n// Try setting a field:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $set: { role: "lead" } }\n)`,
  },

  'query-language.update-field-ops.unset': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$unset -- Remove Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$unset</code> removes a field from a document entirely. The value you pass to <code>$unset</code> does not matter -- convention is to use <code>""</code> or <code>1</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Behavior on Arrays</h3>
      <p class="text-sm text-ink-secondary mb-4">When you <code>$unset</code> an array element by index (e.g., <code>"tags.1"</code>), it does NOT remove the element and shift others down. Instead, it replaces that element with <code>null</code>. The array length stays the same. Use <code>$pull</code> to actually remove elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Fields</h3>
      <p class="text-sm text-ink-secondary mb-4">You can <code>$unset</code> nested fields with dot notation. The parent document remains even if you remove its last field -- it becomes an empty object <code>{}</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Non-Existent Fields</h3>
      <p class="text-sm text-ink-secondary">If the field doesn't exist, <code>$unset</code> does nothing. No error is thrown.</p>
    `,
    syntax: `// Remove a field
db.collection.updateOne(
  { filter },
  { $unset: { fieldToRemove: "" } }
)

// Remove multiple fields
db.collection.updateMany(
  {},
  { $unset: { tempField: "", "meta.debug": "" } }
)`,
    examples: [
      {
        title: 'Remove a top-level field',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { age: "" } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// The "age" field is completely removed from Alice's document`
      },
      {
        title: '$unset on an array element leaves null',
        description: 'Does not shift elements -- leaves a hole',
        code: `// Before: tags: ["developer", "lead", "admin"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $unset: { "tags.1": "" } }
)
// After: tags: ["developer", null, "admin"]`,
        result: `// Array length is still 3
// Index 1 is now null, not removed
// Use $pull to actually remove elements`
      },
      {
        title: 'Remove a nested field',
        code: `db.users.updateOne(
  { name: "Bob Smith" },
  { $unset: { "address.zip": "" } }
)`,
        result: `// Only the "zip" field inside address is removed
// The address object itself remains with other fields intact`
      }
    ],
    gotchas: [
      'The value passed to $unset is ignored. { $unset: { field: "" } } and { $unset: { field: 1 } } and { $unset: { field: false } } all behave identically.',
      '$unset on an array element sets it to null instead of removing it. This is the most common surprise. Use $pull or $pop to actually remove array elements.',
      '$unset on a non-existent field silently succeeds with modifiedCount: 0. This can mask bugs where you misspell the field name.',
      'Removing the last field of an embedded document leaves an empty {} object, not a removed key. You may need to $unset the parent too.'
    ],
    challenges: [
      { prompt: 'Remove the "age" field from all users', hint: 'db.users.updateMany({}, { $unset: { age: "" } })' },
      { prompt: 'Check what happens when you $unset a field on a user that does not have it', hint: 'Try $unset on a field you know does not exist and check modifiedCount' },
    ],
    starterCode: `// $unset operator\n// Remove a field:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $unset: { age: "" } }\n)`,
  },

  'query-language.update-field-ops.inc': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$inc -- Atomic Increment</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$inc</code> atomically increments (or decrements) a numeric field by a given value. This is <strong>atomic</strong> -- safe for concurrent updates without race conditions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Non-Existent Fields</h3>
      <p class="text-sm text-ink-secondary mb-4">If the field does not exist, <code>$inc</code> creates it and sets it to the increment value (effectively starting from 0). So <code>$inc: { views: 1 }</code> on a missing field sets <code>views</code> to 1.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Negative Values</h3>
      <p class="text-sm text-ink-secondary mb-4">Pass a negative number to decrement: <code>$inc: { stock: -1 }</code>. There is no separate <code>$dec</code> operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Not $set?</h3>
      <p class="text-sm text-ink-secondary">Using <code>$set</code> for counters requires a read-then-write pattern that creates race conditions. Two concurrent <code>$set: { views: 101 }</code> calls both read 100, both write 101. With <code>$inc: { views: 1 }</code>, the final value is correctly 102.</p>
    `,
    syntax: `// Increment by positive value
db.collection.updateOne(
  { _id: "p001" },
  { $inc: { views: 1 } }
)

// Decrement (negative value)
db.collection.updateOne(
  { _id: "p001" },
  { $inc: { stock: -1, "stats.sold": 1 } }
)`,
    examples: [
      {
        title: 'Increment a counter',
        code: `db.products.updateOne(
  { name: "Laptop" },
  { $inc: { views: 1 } }
)`,
        result: `{ matchedCount: 1, modifiedCount: 1 }
// views was 120, now 121`
      },
      {
        title: 'Decrement stock and increment sold',
        description: 'Multiple $inc fields in one atomic operation',
        code: `db.products.updateOne(
  { name: "Laptop" },
  { $inc: { stock: -1, "stats.sold": 1 } }
)`,
        result: `// stock: 50 -> 49
// stats.sold: 10 -> 11
// Both happen atomically`
      },
      {
        title: '$inc on a non-existent field',
        code: `// Document has no "likes" field
db.products.updateOne(
  { name: "Laptop" },
  { $inc: { likes: 5 } }
)`,
        result: `// "likes" field is created with value 5
// Equivalent to starting from 0 and adding 5`
      }
    ],
    gotchas: [
      '$inc on a non-numeric field (e.g., a string) throws an error: "Cannot apply $inc to a value of non-numeric type."',
      'You cannot $inc and $set the same field in one update. Use separate operations or combine differently.',
      '$inc with a value of 0 is valid but results in modifiedCount: 0 (the value did not change).',
      'Floating-point $inc can cause precision issues. $inc: { balance: 0.1 } ten times may not equal 1.0 exactly. Use Decimal128 for financial data.'
    ],
    challenges: [
      { prompt: 'Increment the "views" field on the Laptop product by 1', hint: 'db.products.updateOne({ name: "Laptop" }, { $inc: { views: 1 } })' },
      { prompt: 'Decrement stock by 3 on any product', hint: 'Use $inc with a negative value: { $inc: { stock: -3 } }' },
    ],
    starterCode: `// $inc operator\n// Atomic increment:\ndb.products.updateOne(\n  { name: "Laptop" },\n  { $inc: { views: 1 } }\n)`,
  },

  'query-language.update-field-ops.mul': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mul -- Multiply Field Value</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mul</code> multiplies the value of a field by a specified number. Like <code>$inc</code>, this is atomic and safe for concurrent operations.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Non-Existent Fields</h3>
      <p class="text-sm text-ink-secondary mb-4">If the field does not exist, <code>$mul</code> creates it and sets it to <strong>0</strong> (zero times the multiplier). This is different from <code>$inc</code>, which starts at the increment value.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Decimal Precision</h3>
      <p class="text-sm text-ink-secondary mb-4">Multiplying with floating-point numbers can produce precision artifacts. <code>$mul: { price: 1.1 }</code> on a value of 10 may produce 11.000000000000002. Use <code>Decimal128</code> for exact arithmetic.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Percentage-based price adjustments (10% off = multiply by 0.9)</li>
        <li>Currency conversions</li>
        <li>Scaling metrics</li>
      </ul>
    `,
    syntax: `// Multiply a field
db.collection.updateOne(
  { _id: "p001" },
  { $mul: { price: 1.1 } }        // 10% price increase
)

// Multiply to apply discount
db.collection.updateMany(
  { category: "clearance" },
  { $mul: { price: 0.5 } }        // 50% off
)`,
    examples: [
      {
        title: 'Apply a 10% price increase',
        code: `db.products.updateOne(
  { name: "Laptop" },
  { $mul: { price: 1.1 } }
)`,
        result: `// price was 999.99, now 1099.989
// Note the floating-point result`
      },
      {
        title: '$mul on a non-existent field',
        description: 'Creates the field with value 0',
        code: `// Document has no "bonus" field
db.users.updateOne(
  { name: "Alice Chen" },
  { $mul: { bonus: 5 } }
)`,
        result: `// "bonus" is created with value 0 (not 5!)
// 0 * 5 = 0 -- the field did not exist, so it starts at 0`
      },
      {
        title: 'Half-off clearance sale',
        code: `db.products.updateMany(
  { category: "clearance" },
  { $mul: { price: 0.5 } }
)`,
        result: `// All clearance products have their price halved`
      }
    ],
    gotchas: [
      '$mul on a non-existent field sets it to 0, NOT the multiplier value. This is the opposite of $inc, which uses the increment value.',
      'Floating-point multiplication can introduce precision errors. 10 * 1.1 = 11.000000000000002 in IEEE 754. Use Decimal128 for money.',
      '$mul only works on numeric fields. Applying it to a string throws an error.',
      'You cannot $mul and $inc the same field in one update document. They conflict.'
    ],
    challenges: [
      { prompt: 'Apply a 20% discount to all products (multiply price by 0.8)', hint: 'db.products.updateMany({}, { $mul: { price: 0.8 } })' },
      { prompt: 'Check what happens when you $mul a field that does not exist', hint: 'Try $mul: { newField: 10 } and observe the result is 0' },
    ],
    starterCode: `// $mul operator\n// Multiply a price by 1.1 (10% increase):\ndb.products.updateOne(\n  { name: "Laptop" },\n  { $mul: { price: 1.1 } }\n)`,
  },

  'query-language.update-field-ops.rename': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$rename -- Rename Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$rename</code> changes the name of a field. The value specifies the new name. Internally, MongoDB does an <code>$unset</code> of the old name and a <code>$set</code> of the new name.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Cross-Document Renaming</h3>
      <p class="text-sm text-ink-secondary mb-4">You can move a field between top-level and nested positions: renaming <code>"nmae"</code> to <code>"name"</code> (fixing a typo), or <code>"city"</code> to <code>"address.city"</code>. However, you <strong>cannot rename across array elements</strong>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Restrictions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Cannot rename to or from an array element (e.g., <code>"tags.0"</code>)</li>
        <li>If the new name already exists, <code>$rename</code> replaces it</li>
        <li>If the source field does not exist, nothing happens</li>
      </ul>
    `,
    syntax: `// Rename a field
db.collection.updateOne(
  { _id: "u001" },
  { $rename: { "oldName": "newName" } }
)

// Fix a typo across all documents
db.collection.updateMany(
  {},
  { $rename: { "nmae": "name" } }
)

// Move to nested path
db.collection.updateOne(
  { _id: "u001" },
  { $rename: { "city": "address.city" } }
)`,
    examples: [
      {
        title: 'Fix a field name typo',
        code: `db.users.updateMany(
  {},
  { $rename: { "emial": "email" } }
)`,
        result: `// All documents with "emial" now have "email" instead
// Documents without "emial" are unaffected`
      },
      {
        title: 'Move a top-level field into a nested document',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $rename: { "city": "address.city" } }
)`,
        result: `// Before: { name: "Alice", city: "SF", address: { state: "CA" } }
// After:  { name: "Alice", address: { state: "CA", city: "SF" } }`
      },
      {
        title: '$rename replaces existing field at target',
        code: `// If "nickname" already exists:
db.users.updateOne(
  { name: "Alice Chen" },
  { $rename: { "alias": "nickname" } }
)`,
        result: `// The old "nickname" value is REPLACED by the value from "alias"
// "alias" is removed`
      }
    ],
    gotchas: [
      '$rename cannot operate on array elements. { $rename: { "tags.0": "firstTag" } } throws an error.',
      'If the target field name already exists, $rename OVERWRITES it silently. The old target value is lost.',
      'If the source field does not exist, $rename does nothing -- no error, modifiedCount: 0.',
      '$rename uses $unset + $set internally, so it may trigger different validation rules than you expect.'
    ],
    challenges: [
      { prompt: 'Rename the "role" field to "jobTitle" for all users', hint: 'db.users.updateMany({}, { $rename: { "role": "jobTitle" } })' },
      { prompt: 'Check what happens when you rename a non-existent field', hint: 'Try renaming a field that does not exist and observe modifiedCount' },
    ],
    starterCode: `// $rename operator\n// Rename a field:\ndb.users.updateMany(\n  {},\n  { $rename: { "role": "jobTitle" } }\n)`,
  },

  'query-language.update-field-ops.min-max': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$min and $max -- Conditional Updates</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$min</code> updates the field only if the specified value is <strong>less than</strong> the current value. <code>$max</code> updates only if the specified value is <strong>greater than</strong> the current value. If the field does not exist, both operators set the field to the specified value.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$min -- Keep the Lowest</h3>
      <p class="text-sm text-ink-secondary mb-4">Think of <code>$min</code> as "set this field to the new value ONLY if it would lower the current value." Perfect for tracking minimum scores, lowest prices, earliest dates.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$max -- Keep the Highest</h3>
      <p class="text-sm text-ink-secondary mb-4">Think of <code>$max</code> as "set this field to the new value ONLY if it would raise the current value." Perfect for tracking high scores, latest login, peak values.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">BSON Comparison Order</h3>
      <p class="text-sm text-ink-secondary">MongoDB compares across types using BSON comparison order: MinKey < Null < Numbers < Symbol < String < Object < Array < BinData < ObjectId < Boolean < Date < Timestamp < RegExp < MaxKey.</p>
    `,
    syntax: `// $min -- only update if new value is lower
db.collection.updateOne(
  { _id: "u001" },
  { $min: { lowScore: 65 } }
)

// $max -- only update if new value is higher
db.collection.updateOne(
  { _id: "u001" },
  { $max: { highScore: 98 } }
)

// Both in one update
db.collection.updateOne(
  { _id: "u001" },
  { $min: { firstLogin: new Date() }, $max: { lastLogin: new Date() } }
)`,
    examples: [
      {
        title: '$min -- track lowest price',
        code: `// Current: { name: "Laptop", lowestPrice: 899 }
db.products.updateOne(
  { name: "Laptop" },
  { $min: { lowestPrice: 849 } }
)`,
        result: `// lowestPrice is now 849 (lower than 899, so it updated)

// If we try again with 900:
// $min: { lowestPrice: 900 }
// lowestPrice stays 849 (900 is not lower)`
      },
      {
        title: '$max -- track last login',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $max: { lastLogin: new Date("2025-03-15") } }
)`,
        result: `// If lastLogin was 2025-01-10, it updates to 2025-03-15
// If lastLogin was 2025-05-01, it stays (March is not later)`
      },
      {
        title: '$min/$max on non-existent field',
        code: `// Document has no "bestTime" field
db.users.updateOne(
  { name: "Bob Smith" },
  { $min: { bestTime: 120 } }
)`,
        result: `// "bestTime" is created with value 120
// Non-existent fields always get set by both $min and $max`
      }
    ],
    gotchas: [
      'If the field does not exist, both $min and $max create it with the given value. They do NOT compare against 0 or null.',
      '$min and $max work on Dates too. Use them to track "earliest event" and "latest event" without read-before-write.',
      'Cross-type comparison follows BSON order. $min on a number field with a string value will not behave as you expect.',
      'Using $min and $max on the SAME field in one update is not allowed. Use them on different fields.'
    ],
    challenges: [
      { prompt: 'Use $max to track the highest score for a user', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $max: { highScore: 99 } })' },
      { prompt: 'Use $min to set a "firstSeen" date only if earlier than the current value', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $min: { firstSeen: new Date("2020-01-01") } })' },
    ],
    starterCode: `// $min and $max operators\n// Track high score:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $max: { highScore: 99 } }\n)`,
  },

  'query-language.update-field-ops.set-on-insert': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$setOnInsert -- Upsert-Only Fields</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$setOnInsert</code> sets field values <strong>only when an upsert results in a new document being inserted</strong>. If the upsert matches an existing document (and updates it), <code>$setOnInsert</code> fields are completely ignored.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Upsert Pattern</h3>
      <p class="text-sm text-ink-secondary mb-4">Upsert (<code>{ upsert: true }</code>) creates a document if none matches the filter. Combine <code>$set</code> (fields that always update) with <code>$setOnInsert</code> (fields only set on creation) for a powerful "create or update" pattern.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Typical Use Cases</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>createdAt</code> -- set once on insert, never overwritten on update</li>
        <li>Default values -- initial status, starting counters</li>
        <li>Immutable fields -- values that should never change after creation</li>
      </ul>
    `,
    syntax: `// $setOnInsert only applies during insert (upsert: true required)
db.collection.updateOne(
  { email: "new@example.com" },
  {
    $set: { lastLogin: new Date(), name: "Alice" },
    $setOnInsert: { createdAt: new Date(), role: "user", loginCount: 0 }
  },
  { upsert: true }
)`,
    examples: [
      {
        title: 'Create-or-update user pattern',
        description: '$set runs always; $setOnInsert only on insert',
        code: `db.users.updateOne(
  { email: "alice@example.com" },
  {
    $set: { lastLogin: new Date(), name: "Alice Chen" },
    $setOnInsert: { createdAt: new Date(), role: "user" }
  },
  { upsert: true }
)`,
        result: `// If alice@example.com EXISTS:
//   lastLogin and name are updated; createdAt and role are NOT touched
// If alice@example.com DOES NOT EXIST:
//   New doc created with email, lastLogin, name, createdAt, and role`
      },
      {
        title: '$setOnInsert without upsert is useless',
        code: `// upsert defaults to false -- $setOnInsert never fires
db.users.updateOne(
  { email: "new@example.com" },
  { $setOnInsert: { role: "user" } }
  // no { upsert: true }!
)`,
        result: `// If no match: nothing happens (no insert, no $setOnInsert)
// If match: $setOnInsert is ignored (only runs on insert)
// Either way, $setOnInsert does nothing without upsert: true`
      }
    ],
    gotchas: [
      '$setOnInsert is completely ignored unless upsert: true is set. Without upsert, it is a no-op in all cases.',
      '$setOnInsert and $set can both appear in the same update. $set applies on both insert and update; $setOnInsert only on insert.',
      'You cannot $set and $setOnInsert the same field. This throws an error: "Updating the path \'x\' would create a conflict."',
      'The filter fields are also included in the inserted document during an upsert. If your filter is { email: "a@b.com" }, the new doc has that email automatically.'
    ],
    challenges: [
      { prompt: 'Write an upsert that sets "lastSeen" always but "createdAt" only on insert', hint: 'Combine $set and $setOnInsert with { upsert: true }' },
      { prompt: 'Verify that $setOnInsert does nothing when the document already exists', hint: 'Run the upsert twice and check if createdAt changes the second time' },
    ],
    starterCode: `// $setOnInsert operator\n// Create-or-update pattern:\ndb.users.updateOne(\n  { email: "test@example.com" },\n  {\n    $set: { lastLogin: new Date() },\n    $setOnInsert: { createdAt: new Date(), role: "user" }\n  },\n  { upsert: true }\n)`,
  },

  'query-language.update-field-ops.current-date': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$currentDate -- Server-Side Timestamps</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$currentDate</code> sets a field to the current date/time as determined by the <strong>server</strong>, not the client. This avoids clock-skew issues when multiple application servers write to the same database.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Two Types</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>true</code> or <code>{ $type: "date" }</code> -- sets the field to a BSON Date (millisecond precision)</li>
        <li><code>{ $type: "timestamp" }</code> -- sets the field to a BSON Timestamp (used internally by replication, second precision + ordinal)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Date vs Timestamp</h3>
      <p class="text-sm text-ink-secondary mb-4">BSON Date is a 64-bit integer representing milliseconds since Unix epoch. BSON Timestamp is a 64-bit value with seconds + increment (ordinal). Timestamps are mainly used by the oplog. For application use, Date is almost always what you want.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Not new Date()?</h3>
      <p class="text-sm text-ink-secondary">Using <code>$set: { updatedAt: new Date() }</code> uses the client's clock. If your app servers have drifted clocks, timestamps will be inconsistent. <code>$currentDate</code> guarantees the server's clock is used.</p>
    `,
    syntax: `// Set to current Date (boolean shorthand)
db.collection.updateOne(
  { _id: "u001" },
  { $currentDate: { updatedAt: true } }
)

// Explicit type specification
db.collection.updateOne(
  { _id: "u001" },
  { $currentDate: {
    updatedAt: { $type: "date" },
    lastModified: { $type: "timestamp" }
  }}
)`,
    examples: [
      {
        title: 'Set updatedAt to server time',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  {
    $set: { role: "admin" },
    $currentDate: { updatedAt: true }
  }
)`,
        result: `// role is set to "admin"
// updatedAt is set to the server's current time
// e.g., ISODate("2025-03-15T14:30:00.000Z")`
      },
      {
        title: 'Date vs Timestamp type',
        code: `db.users.updateOne(
  { name: "Bob Smith" },
  { $currentDate: {
    modifiedDate: { $type: "date" },
    modifiedTs: { $type: "timestamp" }
  }}
)`,
        result: `// modifiedDate: ISODate("2025-03-15T14:30:00.123Z")  -- milliseconds
// modifiedTs: Timestamp(1710510600, 1)                 -- seconds + ordinal`
      },
      {
        title: 'Combine with other operators',
        code: `db.products.updateOne(
  { name: "Laptop" },
  {
    $inc: { views: 1 },
    $currentDate: { lastViewed: true }
  }
)`,
        result: `// views incremented atomically
// lastViewed set to server's current time
// Both happen in one atomic operation`
      }
    ],
    gotchas: [
      '$currentDate uses the SERVER clock, not the client clock. This is the entire point -- but it means your local dev timestamps come from your local mongod, not your app.',
      'BSON Timestamp type is NOT meant for general application use. It is primarily for MongoDB internal replication. Use { $type: "date" } for application timestamps.',
      'You cannot $set and $currentDate the same field. They conflict: "Updating the path \'x\' would create a conflict."',
      '$currentDate: true is shorthand for $currentDate: { $type: "date" }. Both produce a BSON Date.'
    ],
    challenges: [
      { prompt: 'Update a user and set "updatedAt" to the server timestamp', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $currentDate: { updatedAt: true } })' },
      { prompt: 'Combine $inc and $currentDate in one atomic update', hint: 'Use both operators in the same update document' },
    ],
    starterCode: `// $currentDate operator\n// Server-side timestamp:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  {\n    $set: { role: "admin" },\n    $currentDate: { updatedAt: true }\n  }\n)`,
  },

  // ============================================================
  // UPDATE ARRAY OPERATORS
  // ============================================================

  'query-language.update-array-ops.positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$ -- Positional Operator</h2>
      <p class="text-sm text-ink-secondary mb-4">The positional operator <code>$</code> identifies the <strong>first element in an array</strong> that matches the query condition. It acts as a placeholder for the matched index.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-4">When your query filter matches an array element, MongoDB remembers which index matched. The <code>$</code> in the update path refers to that index. This lets you update a specific array element without knowing its position beforehand.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Requirement: Array in Query</h3>
      <p class="text-sm text-ink-secondary mb-4">The <code>$</code> operator <strong>requires</strong> the array field to appear in the query filter. Without a query condition on the array, MongoDB doesn't know which element matched, and you get an error.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Only First Match</h3>
      <p class="text-sm text-ink-secondary">The <code>$</code> operator updates only the <strong>first</strong> matching element. If multiple elements match, only the first one is updated. Use <code>$[]</code> or <code>$[&lt;identifier&gt;]</code> for multiple elements.</p>
    `,
    syntax: `// Update first matching array element
db.collection.updateOne(
  { _id: "u001", "scores": 88 },
  { $set: { "scores.$": 90 } }
)

// With embedded documents in arrays
db.collection.updateOne(
  { _id: "o001", "items.productId": "p001" },
  { $set: { "items.$.quantity": 5 } }
)`,
    examples: [
      {
        title: 'Update first matching score',
        code: `// scores: [88, 92, 76, 88]
db.users.updateOne(
  { name: "Alice Chen", scores: 88 },
  { $set: { "scores.$": 90 } }
)`,
        result: `// scores: [90, 92, 76, 88]
// Only the FIRST 88 was changed to 90
// The second 88 at index 3 is untouched`
      },
      {
        title: 'Update embedded document in array',
        description: 'Match on a sub-field and update another sub-field',
        code: `db.orders.updateOne(
  { _id: "o001", "items.productId": "p001" },
  { $set: { "items.$.quantity": 10 } }
)`,
        result: `// Finds the first item with productId "p001"
// Sets its quantity to 10
// Other items in the array are untouched`
      },
      {
        title: 'Positional with $inc',
        code: `db.orders.updateOne(
  { _id: "o001", "items.productId": "p002" },
  { $inc: { "items.$.quantity": 1 } }
)`,
        result: `// Increments quantity of the matched item by 1`
      }
    ],
    gotchas: [
      'You MUST include the array field in the query filter. Without it, MongoDB cannot determine the matched position and throws "The positional operator did not find the match needed."',
      'The $ operator only updates the FIRST matched element. If your array has [88, 88, 88] and you match 88, only index 0 is updated.',
      'You cannot use $ in an upsert that results in an insert. The positional operator cannot determine a position for a newly created document.',
      'Nested positional operators ("items.$.variants.$") are not supported. Use arrayFilters for nested arrays.'
    ],
    challenges: [
      { prompt: 'Update the score 76 to 80 in Alice\'s scores array', hint: 'db.users.updateOne({ name: "Alice Chen", scores: 76 }, { $set: { "scores.$": 80 } })' },
      { prompt: 'Find an order with items and try updating one item\'s quantity', hint: 'First find orders: db.orders.find({}), then use the positional operator on items' },
    ],
    starterCode: `// $ positional operator\n// Update first matching array element:\ndb.users.updateOne(\n  { name: "Alice Chen", scores: 88 },\n  { $set: { "scores.$": 90 } }\n)`,
  },

  'query-language.update-array-ops.all-positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$[] -- All Positional Operator</h2>
      <p class="text-sm text-ink-secondary mb-4">The all positional operator <code>$[]</code> updates <strong>ALL elements</strong> in an array. Unlike <code>$</code> which targets the first match, <code>$[]</code> applies the update to every element in the array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">No Query Condition Needed</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$[]</code> does not require the array field in the query filter. It blindly updates all elements. The query filter is only used to match the document(s), not the array elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Works with Nested Arrays</h3>
      <p class="text-sm text-ink-secondary mb-4">You can use <code>$[]</code> on fields within embedded documents in an array: <code>"items.$[].discount"</code> sets the discount field on every item in the items array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Applying a blanket change to all array elements</li>
        <li>Adding a new field to all embedded documents in an array</li>
        <li>Incrementing all values in a numeric array</li>
      </ul>
    `,
    syntax: `// Update ALL array elements
db.collection.updateOne(
  { _id: "u001" },
  { $inc: { "scores.$[]": 5 } }     // add 5 to every score
)

// Set a field on all embedded docs in array
db.collection.updateOne(
  { _id: "o001" },
  { $set: { "items.$[].taxed": true } }
)`,
    examples: [
      {
        title: 'Add bonus points to all scores',
        code: `// scores: [88, 92, 76]
db.users.updateOne(
  { name: "Alice Chen" },
  { $inc: { "scores.$[]": 5 } }
)`,
        result: `// scores: [93, 97, 81]
// Every element incremented by 5`
      },
      {
        title: 'Set a field on all embedded documents',
        code: `db.orders.updateOne(
  { _id: "o001" },
  { $set: { "items.$[].fulfilled": false } }
)`,
        result: `// Every item in the items array now has fulfilled: false
// Even items that already had fulfilled: true are overwritten`
      },
      {
        title: 'Multiply all prices by tax rate',
        code: `db.orders.updateMany(
  { status: "pending" },
  { $mul: { "items.$[].price": 1.08 } }
)`,
        result: `// Every item price in every pending order is multiplied by 1.08`
      }
    ],
    gotchas: [
      '$[] updates ALL elements unconditionally. If you only want to update elements matching a condition, use $[<identifier>] with arrayFilters.',
      '$[] on an empty array does nothing -- no error, modifiedCount may be 0 if the array was empty.',
      'If the array contains mixed types (numbers and strings), $inc with $[] will fail on non-numeric elements.',
      '$[] can be chained for nested arrays: "outer.$[].inner.$[]" updates every element in every inner array.'
    ],
    challenges: [
      { prompt: 'Add 10 points to every score in Alice\'s scores array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $inc: { "scores.$[]": 10 } })' },
      { prompt: 'Set "reviewed: true" on all items in an order', hint: 'db.orders.updateOne({ _id: "o001" }, { $set: { "items.$[].reviewed": true } })' },
    ],
    starterCode: `// $[] all positional operator\n// Update ALL array elements:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $inc: { "scores.$[]": 5 } }\n)`,
  },

  'query-language.update-array-ops.filtered-positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$[&lt;identifier&gt;] -- Filtered Positional Operator</h2>
      <p class="text-sm text-ink-secondary mb-4">The filtered positional operator <code>$[&lt;identifier&gt;]</code> updates array elements that match a condition defined in <code>arrayFilters</code>. This is the most powerful array update mechanism -- it lets you selectively update only certain elements.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">arrayFilters</h3>
      <p class="text-sm text-ink-secondary mb-4">The <code>arrayFilters</code> option is an array of filter documents. Each filter defines conditions for a named identifier. The identifier is used in the update path as <code>$[identifier]</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Naming Convention</h3>
      <p class="text-sm text-ink-secondary mb-4">The identifier can be any string (e.g., <code>elem</code>, <code>item</code>, <code>x</code>). It acts as a variable representing each array element during evaluation. The filter <code>{ "elem.score": { $gte: 90 } }</code> matches elements where the <code>score</code> sub-field is 90 or above.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple Filters</h3>
      <p class="text-sm text-ink-secondary">You can define multiple identifiers for different arrays or different conditions on the same array.</p>
    `,
    syntax: `// Update elements matching a filter
db.collection.updateOne(
  { _id: "u001" },
  { $set: { "scores.$[elem]": 100 } },
  { arrayFilters: [{ "elem": { $gte: 90 } }] }
)

// With embedded documents
db.collection.updateOne(
  { _id: "o001" },
  { $set: { "items.$[item].discount": 0.1 } },
  { arrayFilters: [{ "item.price": { $gte: 100 } }] }
)`,
    examples: [
      {
        title: 'Cap all scores above 95 to 100',
        code: `// scores: [88, 97, 76, 99]
db.users.updateOne(
  { name: "Alice Chen" },
  { $set: { "scores.$[high]": 100 } },
  { arrayFilters: [{ "high": { $gte: 95 } }] }
)`,
        result: `// scores: [88, 100, 76, 100]
// Only elements >= 95 were changed to 100`
      },
      {
        title: 'Apply discount to expensive items',
        description: 'Update sub-fields of matching embedded documents',
        code: `db.orders.updateOne(
  { _id: "o001" },
  { $set: { "items.$[item].discount": 0.15 } },
  { arrayFilters: [{ "item.price": { $gte: 500 } }] }
)`,
        result: `// Only items with price >= 500 get a 15% discount field
// Items under 500 are untouched`
      },
      {
        title: 'Multiple arrayFilters',
        code: `db.students.updateOne(
  { _id: "s001" },
  {
    $set: {
      "grades.$[passing].status": "pass",
      "grades.$[failing].status": "fail"
    }
  },
  { arrayFilters: [
    { "passing.score": { $gte: 60 } },
    { "failing.score": { $lt: 60 } }
  ]}
)`,
        result: `// Grades with score >= 60 get status: "pass"
// Grades with score < 60 get status: "fail"
// Applied in one atomic operation`
      }
    ],
    gotchas: [
      'The identifier in $[identifier] must match the prefix in arrayFilters. { "elem.x": 1 } matches $[elem], not $[element].',
      'arrayFilters is an ARRAY of filter objects, even if you only have one filter: [{ "elem": { $gte: 90 } }].',
      'The identifier must start with a lowercase letter and contain only alphanumeric characters. No special characters or leading underscores.',
      'If no array elements match the filter, the update succeeds with modifiedCount: 0. It is not an error.'
    ],
    challenges: [
      { prompt: 'Set all scores below 80 to 80 (a minimum passing grade)', hint: 'Use $[elem] with arrayFilters: [{ "elem": { $lt: 80 } }]' },
      { prompt: 'Try using arrayFilters on embedded documents in an orders array', hint: 'db.orders.updateOne({ _id: "o001" }, { $set: { "items.$[i].flagged": true } }, { arrayFilters: [{ "i.quantity": { $gte: 5 } }] })' },
    ],
    starterCode: `// $[<identifier>] filtered positional operator\n// Update only matching elements:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $set: { "scores.$[low]": 80 } },\n  { arrayFilters: [{ "low": { $lt: 80 } }] }\n)`,
  },

  'query-language.update-array-ops.push': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$push -- Add Elements to Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$push</code> appends a value to an array. If the field doesn't exist, <code>$push</code> creates the array with the value as its sole element. If the field exists but is not an array, the operation fails.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Modifiers</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$push</code> supports powerful modifiers that combine to create sorted, capped arrays in a single atomic operation:</p>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$each</code> -- push multiple values at once (required for other modifiers)</li>
        <li><code>$sort</code> -- sort the array after pushing (1 = asc, -1 = desc)</li>
        <li><code>$slice</code> -- cap the array length after pushing (negative = keep last N)</li>
        <li><code>$position</code> -- insert at a specific index instead of the end</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Order of Operations</h3>
      <p class="text-sm text-ink-secondary">Regardless of the order you write them, MongoDB applies modifiers in this order: <code>$each</code> (add values) -> <code>$position</code> (reposition) -> <code>$sort</code> (sort) -> <code>$slice</code> (trim).</p>
    `,
    syntax: `// Push a single value
db.collection.updateOne(
  { _id: "u001" },
  { $push: { tags: "admin" } }
)

// Push with modifiers
db.collection.updateOne(
  { _id: "u001" },
  { $push: {
    scores: {
      $each: [95, 88, 72],
      $sort: -1,
      $slice: 5,
      $position: 0
    }
  }}
)`,
    examples: [
      {
        title: 'Push a single value',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $push: { tags: "mentor" } }
)`,
        result: `// tags: ["developer", "lead", "mentor"]
// "mentor" appended to the end`
      },
      {
        title: 'Push multiple values with $each',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $push: { scores: { $each: [95, 88] } } }
)`,
        result: `// scores: [88, 92, 76, 95, 88]
// Both values appended`
      },
      {
        title: 'Sorted, capped leaderboard',
        description: 'Keep only the top 5 scores, sorted descending',
        code: `db.users.updateOne(
  { name: "Alice Chen" },
  { $push: {
    topScores: {
      $each: [{ game: "A", score: 97 }, { game: "B", score: 82 }],
      $sort: { score: -1 },
      $slice: 5
    }
  }}
)`,
        result: `// Adds two entries, sorts all by score descending, keeps top 5
// Perfect for maintaining a fixed-size leaderboard`
      }
    ],
    gotchas: [
      '$push always adds to the array, even if the value already exists. Use $addToSet to prevent duplicates.',
      '$each is REQUIRED to use $sort, $slice, or $position. Without $each, those modifiers are ignored or cause errors.',
      '$slice with a positive number keeps the first N elements. Negative keeps the last N. Zero empties the array.',
      'If the field exists but is not an array, $push throws: "The field \'x\' must be an array but is of type string."'
    ],
    challenges: [
      { prompt: 'Push a new tag "senior" to Alice\'s tags array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $push: { tags: "senior" } })' },
      { prompt: 'Push multiple scores [99, 85] using $each', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $push: { scores: { $each: [99, 85] } } })' },
    ],
    starterCode: `// $push operator\n// Add an element to an array:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $push: { tags: "mentor" } }\n)`,
  },

  'query-language.update-array-ops.pull': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pull -- Remove Matching Elements</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pull</code> removes <strong>all elements</strong> from an array that match a specified condition. Unlike <code>$pop</code> which removes by position, <code>$pull</code> removes by value or query expression.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Simple Value Match</h3>
      <p class="text-sm text-ink-secondary mb-4">Pass a value directly to remove all occurrences: <code>$pull: { tags: "admin" }</code> removes every <code>"admin"</code> from the <code>tags</code> array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Condition Match</h3>
      <p class="text-sm text-ink-secondary mb-4">Pass a query expression to remove elements matching complex conditions: <code>$pull: { scores: { $lt: 60 } }</code> removes all scores below 60.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Embedded Documents</h3>
      <p class="text-sm text-ink-secondary">For arrays of embedded documents, the condition is matched against each embedded document: <code>$pull: { items: { status: "cancelled" } }</code>.</p>
    `,
    syntax: `// Remove by exact value
db.collection.updateOne(
  { _id: "u001" },
  { $pull: { tags: "inactive" } }
)

// Remove by condition
db.collection.updateOne(
  { _id: "u001" },
  { $pull: { scores: { $lt: 60 } } }
)

// Remove embedded documents matching condition
db.collection.updateOne(
  { _id: "o001" },
  { $pull: { items: { quantity: 0 } } }
)`,
    examples: [
      {
        title: 'Remove a specific value',
        code: `// tags: ["developer", "lead", "admin", "lead"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pull: { tags: "lead" } }
)`,
        result: `// tags: ["developer", "admin"]
// ALL occurrences of "lead" are removed`
      },
      {
        title: 'Remove scores below threshold',
        description: 'Uses a query condition instead of exact value',
        code: `// scores: [88, 92, 45, 76, 55]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pull: { scores: { $lt: 60 } } }
)`,
        result: `// scores: [88, 92, 76]
// Both 45 and 55 are removed (all elements < 60)`
      },
      {
        title: 'Remove embedded documents by condition',
        code: `db.orders.updateOne(
  { _id: "o001" },
  { $pull: { items: { status: "cancelled" } } }
)`,
        result: `// All items with status "cancelled" are removed from the array
// Items with other statuses are untouched`
      }
    ],
    gotchas: [
      '$pull removes ALL matching elements, not just the first one. There is no way to limit it to one element using $pull alone.',
      'When pulling from an array of embedded documents, the condition must match the embedded document structure. { $pull: { items: { "status": "x" } } } checks each element.',
      '$pull on an exact embedded document match requires ALL fields to match. Partial matches use query operators.',
      'You cannot use $pull and $push on the same array field in the same update. Split them into two operations.'
    ],
    challenges: [
      { prompt: 'Remove the tag "lead" from a user\'s tags array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $pull: { tags: "lead" } })' },
      { prompt: 'Remove all scores below 70 from a user', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $pull: { scores: { $lt: 70 } } })' },
    ],
    starterCode: `// $pull operator\n// Remove matching elements:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $pull: { tags: "lead" } }\n)`,
  },

  'query-language.update-array-ops.pull-all': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pullAll -- Remove Listed Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pullAll</code> removes all occurrences of specified values from an array. You provide an array of values to remove. Unlike <code>$pull</code>, it only does <strong>exact value matching</strong> -- no query operators allowed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$pullAll vs $pull</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$pull: { scores: { $lt: 60 } }</code> -- uses query conditions (remove elements less than 60)</li>
        <li><code>$pullAll: { scores: [45, 55, 60] }</code> -- removes exact values only (remove 45, 55, and 60)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Exact Matching</h3>
      <p class="text-sm text-ink-secondary mb-4">Values must match exactly by type and value. <code>$pullAll: { scores: [88] }</code> will not remove the string <code>"88"</code>. For embedded documents, the entire document must match exactly including field order.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">All Occurrences</h3>
      <p class="text-sm text-ink-secondary">If a value appears multiple times in the array, all occurrences are removed.</p>
    `,
    syntax: `// Remove specific values from array
db.collection.updateOne(
  { _id: "u001" },
  { $pullAll: { tags: ["admin", "temp", "test"] } }
)

// Remove specific scores
db.collection.updateOne(
  { _id: "u001" },
  { $pullAll: { scores: [88, 76] } }
)`,
    examples: [
      {
        title: 'Remove multiple tags at once',
        code: `// tags: ["developer", "lead", "admin", "temp", "test"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pullAll: { tags: ["admin", "temp", "test"] } }
)`,
        result: `// tags: ["developer", "lead"]
// All three specified values removed in one operation`
      },
      {
        title: 'Remove specific scores',
        code: `// scores: [88, 92, 76, 88, 65]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pullAll: { scores: [88, 65] } }
)`,
        result: `// scores: [92, 76]
// Both occurrences of 88 removed, plus 65`
      },
      {
        title: 'No-op when value not present',
        code: `// tags: ["developer", "lead"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pullAll: { tags: ["nonexistent"] } }
)`,
        result: `// tags: ["developer", "lead"]  -- unchanged
// modifiedCount: 0, no error`
      }
    ],
    gotchas: [
      '$pullAll does NOT support query operators. You cannot use { $pullAll: { scores: { $lt: 60 } } }. Use $pull for condition-based removal.',
      '$pullAll uses exact BSON comparison. 88 (int) does not match "88" (string). Type matters.',
      'For arrays of embedded documents, field ORDER matters in the match. { a: 1, b: 2 } does not match { b: 2, a: 1 }.',
      'If none of the specified values exist in the array, the operation is a no-op with modifiedCount: 0. No error is thrown.'
    ],
    challenges: [
      { prompt: 'Remove the values 88 and 76 from Alice\'s scores array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $pullAll: { scores: [88, 76] } })' },
      { prompt: 'Try $pullAll with a value that does not exist in the array', hint: 'Use a value you know is not in the array and check modifiedCount' },
    ],
    starterCode: `// $pullAll operator\n// Remove listed values:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $pullAll: { scores: [88, 76] } }\n)`,
  },

  'query-language.update-array-ops.pop': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pop -- Remove First or Last Element</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pop</code> removes either the <strong>first</strong> or <strong>last</strong> element of an array. Pass <code>-1</code> to remove the first element, or <code>1</code> to remove the last element.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Values</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$pop: { field: -1 }</code> -- remove the <strong>first</strong> element (shift)</li>
        <li><code>$pop: { field: 1 }</code> -- remove the <strong>last</strong> element (pop)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Queue / Stack Patterns</h3>
      <p class="text-sm text-ink-secondary mb-4">Use <code>$push</code> + <code>$pop: -1</code> for a FIFO queue (push to end, remove from front). Use <code>$push</code> + <code>$pop: 1</code> for a LIFO stack (push to end, remove from end).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Empty Arrays</h3>
      <p class="text-sm text-ink-secondary">If the array is empty, <code>$pop</code> does nothing. No error is thrown and modifiedCount is 0.</p>
    `,
    syntax: `// Remove last element
db.collection.updateOne(
  { _id: "u001" },
  { $pop: { scores: 1 } }
)

// Remove first element
db.collection.updateOne(
  { _id: "u001" },
  { $pop: { scores: -1 } }
)`,
    examples: [
      {
        title: 'Remove the last element',
        code: `// scores: [88, 92, 76]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pop: { scores: 1 } }
)`,
        result: `// scores: [88, 92]
// 76 (the last element) was removed`
      },
      {
        title: 'Remove the first element',
        code: `// scores: [88, 92, 76]
db.users.updateOne(
  { name: "Alice Chen" },
  { $pop: { scores: -1 } }
)`,
        result: `// scores: [92, 76]
// 88 (the first element) was removed`
      },
      {
        title: '$pop on empty array',
        code: `// scores: []
db.users.updateOne(
  { name: "Alice Chen" },
  { $pop: { scores: 1 } }
)`,
        result: `// scores: []  -- still empty
// matchedCount: 1, modifiedCount: 0
// No error thrown`
      }
    ],
    gotchas: [
      'The values are -1 (first) and 1 (last). This is counterintuitive -- -1 does not mean "last" like array indexing.',
      '$pop does not return the removed element. If you need the value, use findOneAndUpdate with $pop instead.',
      '$pop can only remove ONE element per operation. To remove multiple elements by position, use multiple operations or $pull.',
      'On an empty array, $pop is a silent no-op. On a non-existent field, it is also a no-op.'
    ],
    challenges: [
      { prompt: 'Remove the last score from Alice\'s scores array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $pop: { scores: 1 } })' },
      { prompt: 'Remove the first tag from Alice\'s tags array', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $pop: { tags: -1 } })' },
    ],
    starterCode: `// $pop operator\n// Remove last element:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $pop: { scores: 1 } }\n)`,
  },

  'query-language.update-array-ops.add-to-set': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$addToSet -- Add If Not Present</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$addToSet</code> adds a value to an array <strong>only if the value is not already present</strong>. This ensures uniqueness without needing a read-before-write check.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Duplicate Detection</h3>
      <p class="text-sm text-ink-secondary mb-4">MongoDB checks for exact value equality. For embedded documents, ALL fields and their order must match for it to be considered a duplicate. <code>{ a: 1, b: 2 }</code> and <code>{ b: 2, a: 1 }</code> are considered different.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$each Modifier</h3>
      <p class="text-sm text-ink-secondary mb-4">Use <code>$each</code> to add multiple values, each checked individually for duplicates: <code>$addToSet: { tags: { $each: ["a", "b", "c"] } }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$addToSet vs $push</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$push</code> -- always adds (allows duplicates)</li>
        <li><code>$addToSet</code> -- only adds if not present (no duplicates)</li>
      </ul>
    `,
    syntax: `// Add single value if not present
db.collection.updateOne(
  { _id: "u001" },
  { $addToSet: { tags: "admin" } }
)

// Add multiple values with $each
db.collection.updateOne(
  { _id: "u001" },
  { $addToSet: { tags: { $each: ["admin", "lead", "mentor"] } } }
)`,
    examples: [
      {
        title: 'Add a tag (no duplicate)',
        code: `// tags: ["developer", "lead"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $addToSet: { tags: "admin" } }
)`,
        result: `// tags: ["developer", "lead", "admin"]
// "admin" was added because it was not present`
      },
      {
        title: 'Attempt to add duplicate (no-op)',
        code: `// tags: ["developer", "lead", "admin"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $addToSet: { tags: "developer" } }
)`,
        result: `// tags: ["developer", "lead", "admin"]  -- unchanged
// "developer" already exists, so nothing is added
// modifiedCount: 0`
      },
      {
        title: 'Add multiple with $each',
        description: 'Each value is checked individually',
        code: `// tags: ["developer", "lead"]
db.users.updateOne(
  { name: "Alice Chen" },
  { $addToSet: { tags: { $each: ["lead", "admin", "mentor"] } } }
)`,
        result: `// tags: ["developer", "lead", "admin", "mentor"]
// "lead" was skipped (duplicate), "admin" and "mentor" were added`
      }
    ],
    gotchas: [
      'Without $each, adding an array value adds the array AS A SINGLE ELEMENT. { $addToSet: { tags: ["a", "b"] } } creates tags: ["developer", ["a", "b"]] -- a nested array!',
      'For embedded documents, field order matters. { a: 1, b: 2 } is NOT a duplicate of { b: 2, a: 1 }.',
      '$addToSet does not support $sort or $slice modifiers. If you need sorted unique arrays, combine $addToSet with a separate $push + $sort operation.',
      'Type matters: 1 (integer) and 1.0 (double) may or may not be considered equal depending on BSON type. In most drivers, they are treated as equal.'
    ],
    challenges: [
      { prompt: 'Add the tag "senior" to Alice only if she does not already have it', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $addToSet: { tags: "senior" } })' },
      { prompt: 'Try adding "developer" (which already exists) and check modifiedCount', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $addToSet: { tags: "developer" } })' },
    ],
    starterCode: `// $addToSet operator\n// Add only if not present:\ndb.users.updateOne(\n  { name: "Alice Chen" },\n  { $addToSet: { tags: "admin" } }\n)`,
  },

  // ============================================================
  // BITWISE OPERATORS
  // ============================================================

  'query-language.bitwise-ops.bit': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bit -- Bitwise Update Operations</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$bit</code> performs bitwise <strong>AND</strong>, <strong>OR</strong>, and <strong>XOR</strong> operations on integer fields. This is primarily used for permission flags, feature toggles, and compact state representation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Operations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>and</code> -- bitwise AND. Clears bits: turns bits OFF where the mask has 0.</li>
        <li><code>or</code> -- bitwise OR. Sets bits: turns bits ON where the mask has 1.</li>
        <li><code>xor</code> -- bitwise XOR. Toggles bits: flips bits where the mask has 1.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Permission Flags Use Case</h3>
      <p class="text-sm text-ink-secondary mb-4">Represent permissions as a bitmask: bit 0 = read (1), bit 1 = write (2), bit 2 = execute (4), bit 3 = admin (8). A user with read + write has permissions = 3 (binary: 0011). Grant execute with OR 4, revoke write with AND ~2.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Integer Only</h3>
      <p class="text-sm text-ink-secondary"><code>$bit</code> only works on integer values (Int32 or Int64). It does not work on doubles, strings, or other types.</p>
    `,
    syntax: `// Bitwise OR -- set bits (grant permission)
db.collection.updateOne(
  { _id: "u001" },
  { $bit: { permissions: { or: 4 } } }    // grant execute (bit 2)
)

// Bitwise AND -- clear bits (revoke permission)
db.collection.updateOne(
  { _id: "u001" },
  { $bit: { permissions: { and: ~2 } } }  // revoke write (bit 1)
)

// Bitwise XOR -- toggle bits
db.collection.updateOne(
  { _id: "u001" },
  { $bit: { flags: { xor: 1 } } }         // toggle bit 0
)`,
    examples: [
      {
        title: 'Grant permission with OR',
        description: 'permissions: read(1) + write(2) = 3 (binary 0011)',
        code: `// Current permissions: 3 (binary: 0011 = read + write)
db.users.updateOne(
  { name: "Alice Chen" },
  { $bit: { permissions: { or: 4 } } }
)`,
        result: `// 3 OR 4 = 7 (binary: 0111 = read + write + execute)
// Bit 2 (execute) is now ON`
      },
      {
        title: 'Revoke permission with AND',
        description: 'Use bitwise AND with the complement to clear a bit',
        code: `// Current permissions: 7 (binary: 0111 = read + write + execute)
// To revoke write (bit 1, value 2), AND with ~2
// ~2 in 32-bit = 0xFFFFFFFD = ...11111101
db.users.updateOne(
  { name: "Alice Chen" },
  { $bit: { permissions: { and: NumberInt(~2) } } }
)`,
        result: `// 7 AND ~2 = 5 (binary: 0101 = read + execute)
// Bit 1 (write) is now OFF, others unchanged`
      },
      {
        title: 'Toggle a feature flag with XOR',
        code: `// flags: 5 (binary: 0101)
db.users.updateOne(
  { name: "Alice Chen" },
  { $bit: { flags: { xor: 1 } } }
)`,
        result: `// 5 XOR 1 = 4 (binary: 0100)
// Bit 0 was ON, now OFF (toggled)
// Run again: 4 XOR 1 = 5 (toggled back ON)`
      }
    ],
    gotchas: [
      '$bit only works on integer fields (Int32 / Int64). Applying it to a double or string throws an error.',
      'JavaScript numbers are doubles. Use NumberInt() or NumberLong() in the shell to ensure integer types.',
      '$bit does not create the field if it does not exist. Unlike $inc, which initializes to 0, $bit requires the field to already be present.',
      'You can only apply one bitwise operation (and/or/xor) per field per update. Multiple operations on the same field require separate updates.'
    ],
    challenges: [
      { prompt: 'Check what integer fields exist in the users collection', hint: 'db.users.find({}) and look for numeric fields' },
      { prompt: 'Try using $bit with OR to set bit flags on a numeric field', hint: 'db.users.updateOne({ name: "Alice Chen" }, { $bit: { loginCount: { or: NumberInt(1) } } })' },
    ],
    starterCode: `// $bit operator\n// Bitwise operations for permission flags:\n// First, explore the data:\ndb.users.find({})`,
  },

}

export default batch2a
