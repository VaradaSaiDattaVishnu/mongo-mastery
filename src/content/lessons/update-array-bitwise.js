// Lesson content for Update Array Operators and Bitwise Operators
// Keys: "courseId.moduleId.lessonId"

const updateArrayBitwiseOps = {

  // ============================================================
  // UPDATE ARRAY OPERATORS
  // ============================================================

  'query-language.update-array-ops.positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$ (Positional) -- Update the First Matching Array Element</h2>
      <p class="text-sm text-ink-secondary mb-4">The positional operator <code>$</code> identifies the <strong>first element</strong> in an array that matches the query condition, so you can update it without knowing its index. When you write <code>{ $set: { "scores.$": 95 } }</code>, MongoDB replaces the <em>first</em> element that matched the query filter. This is the most fundamental array update operator and the foundation for understanding the more advanced positional variants.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary mb-3">The query filter <strong>must</strong> include a condition on the array field you want to update. MongoDB uses that condition to determine which element matched, then stores its index internally. The <code>$</code> placeholder in the update expression is replaced with that stored index. For example, if the third element matched, <code>scores.$</code> becomes <code>scores.2</code> behind the scenes.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Only the First Match</h3>
      <p class="text-sm text-ink-secondary mb-3">A critical limitation: <code>$</code> updates <strong>only the first</strong> element that matches. If your array is <code>[70, 60, 65]</code> and your query is <code>{ scores: { $lt: 70 } }</code>, only the element at index 1 (value 60) is updated, not index 2 (value 65). To update all matching elements, you need <code>$[]</code> with <code>arrayFilters</code> or the <code>$[identifier]</code> operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Upsert Restriction</h3>
      <p class="text-sm text-ink-secondary mb-3">You <strong>cannot</strong> use the positional <code>$</code> operator with upsert operations. If the document does not exist and an upsert would insert it, MongoDB does not know which array position to use. This restriction applies to <code>updateOne</code>, <code>updateMany</code>, and <code>findOneAndUpdate</code> when <code>upsert: true</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Arrays</h3>
      <p class="text-sm text-ink-secondary">The positional <code>$</code> operator does <strong>not</strong> work with nested arrays (arrays of arrays). It can only traverse one level of array nesting. For nested array updates, use <code>$[identifier]</code> with <code>arrayFilters</code> or restructure your schema to avoid deeply nested arrays.</p>
    `,
    syntax: `// Basic: update first matching element
db.collection.updateOne(
  { <array field>: <query condition> },
  { $set: { "<array field>.$": <new value> } }
)

// Update field within first matching embedded document
db.collection.updateOne(
  { "items.productId": ObjectId("...") },
  { $set: { "items.$.qty": 5 } }
)

// With $elemMatch for compound conditions
db.collection.updateOne(
  { items: { $elemMatch: { productId: "p1", qty: { $gt: 2 } } } },
  { $set: { "items.$.price": 19.99 } }
)`,
    examples: [
      {
        title: 'Update first matching score',
        description: 'Replace the first score below 70 with a new value of 75',
        code: `// User doc: { name: "Alice", scores: [85, 60, 65, 90] }
db.users.updateOne(
  { name: "Alice", scores: { $lt: 70 } },
  { $set: { "scores.$": 75 } }
)`,
        result: `// Result: { name: "Alice", scores: [85, 75, 65, 90] }
// Only the FIRST match (60) was updated to 75
// The 65 at index 2 was NOT touched`
      },
      {
        title: 'Update field in embedded document array',
        description: 'Change the quantity of a specific item in an order',
        code: `// Order: { items: [{ productId: "p1", name: "Mouse", qty: 1, price: 25 },
//                  { productId: "p2", name: "Keyboard", qty: 1, price: 75 }] }
db.orders.updateOne(
  { "items.productId": "p1" },
  { $set: { "items.$.qty": 3 } }
)`,
        result: `// Result: items[0].qty changed from 1 to 3
// { items: [{ productId: "p1", name: "Mouse", qty: 3, price: 25 },
//           { productId: "p2", name: "Keyboard", qty: 1, price: 75 }] }`
      },
      {
        title: 'Positional with $elemMatch for compound conditions',
        description: 'Update price only for the item matching BOTH productId and qty conditions',
        code: `db.orders.updateOne(
  {
    items: {
      $elemMatch: { productId: "p2", qty: { $gte: 1 } }
    }
  },
  { $set: { "items.$.price": 69.99 } }
)`,
        result: `// Only updates the item where productId is "p2" AND qty >= 1
// Without $elemMatch, separate conditions might match different elements`
      }
    ],
    gotchas: [
      'The query MUST include a condition on the array field. Writing { name: "Alice" } without a scores condition means $ has no matched position -- MongoDB throws an error.',
      'Only the FIRST matching element is updated. If scores is [60, 55, 40] and you match $lt: 70, only 60 (index 0) is changed. The 55 and 40 are untouched.',
      'Cannot use $ with upsert: true. MongoDB raises an error because on insert there is no matched array position.',
      'The $ operator does not work with nested arrays (arrays within arrays). Use $[identifier] with arrayFilters for multi-level nesting.',
      'When using multiple array conditions without $elemMatch, MongoDB might match different elements for different conditions, causing $ to reference an unpredictable position.'
    ],
    challenges: [
      { prompt: 'Update the first score equal to 85 in Alice\'s scores array to 90', hint: 'db.users.updateOne({ name: "Alice", scores: 85 }, { $set: { "scores.$": 90 } })' },
      { prompt: 'Change the quantity to 5 for the order item with productId "p1"', hint: 'db.orders.updateOne({ "items.productId": "p1" }, { $set: { "items.$.qty": 5 } })' },
      { prompt: 'Update the price to 29.99 for the first item in an order where qty > 2 and productId is "p2" (use $elemMatch)', hint: 'db.orders.updateOne({ items: { $elemMatch: { productId: "p2", qty: { $gt: 2 } } } }, { $set: { "items.$.price": 29.99 } })' }
    ],
    starterCode: `// $ (positional) -- updates the FIRST matching array element\n// The query MUST include a condition on the array field\n// Try updating the first score below 70:\ndb.users.updateOne(\n  { name: "Alice", scores: { $lt: 70 } },\n  { $set: { "scores.$": 75 } }\n)`,
  },

  'query-language.update-array-ops.all-positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$[] (All Positional) -- Update Every Array Element</h2>
      <p class="text-sm text-ink-secondary mb-4">The all positional operator <code>$[]</code> updates <strong>every element</strong> in an array. Unlike the basic <code>$</code> operator which targets only the first match, <code>$[]</code> applies the update expression to all elements. This is useful when you need a blanket update across the entire array -- for example, applying a 10% discount to every item price or incrementing all scores by a bonus.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Without arrayFilters -- Update All</h3>
      <p class="text-sm text-ink-secondary mb-3">When used alone, <code>$[]</code> touches <strong>every single element</strong>. There is no filtering or selection -- it is truly a broadcast operation. The query filter determines <em>which documents</em> to update, but within those documents, <code>$[]</code> updates every array element unconditionally. This is a powerful but potentially dangerous operator if used carelessly.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">With arrayFilters -- Conditional Updates</h3>
      <p class="text-sm text-ink-secondary mb-3">While <code>$[]</code> itself is unconditional, you can combine it with <code>arrayFilters</code> for conditional behavior. However, the idiomatic way to do conditional array updates is with <code>$[identifier]</code> (the filtered positional operator). The <code>$[]</code> operator is best reserved for true "update all" scenarios.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Works with Nested Fields</h3>
      <p class="text-sm text-ink-secondary">You can access nested fields within each array element using dot notation: <code>"items.$[].price"</code> updates the <code>price</code> field inside every embedded document in the <code>items</code> array. This works for any depth of nesting within the elements themselves.</p>
    `,
    syntax: `// Update ALL elements in an array
db.collection.updateMany(
  { <query> },
  { $set: { "<array>.$[]": <value> } }
)

// Update a field in ALL embedded documents
db.collection.updateMany(
  { <query> },
  { $inc: { "<array>.$[].field": <amount> } }
)

// $mul every element in a numeric array
db.collection.updateMany(
  {},
  { $mul: { "<array>.$[]": 1.1 } }
)`,
    examples: [
      {
        title: 'Add bonus points to all scores',
        description: 'Increment every element in the scores array by 5',
        code: `// Before: { name: "Alice", scores: [80, 65, 90, 72] }
db.users.updateOne(
  { name: "Alice" },
  { $inc: { "scores.$[]": 5 } }
)`,
        result: `// After: { name: "Alice", scores: [85, 70, 95, 77] }
// Every element was incremented by 5`
      },
      {
        title: 'Apply discount to all items in orders',
        description: 'Multiply every item price by 0.9 (10% discount) across all pending orders',
        code: `db.orders.updateMany(
  { status: "pending" },
  { $mul: { "items.$[].price": 0.9 } }
)`,
        result: `// Every item.price in every matching order is multiplied by 0.9
// Order 1 items: [{ price: 22.50 }, { price: 67.50 }]  (was 25, 75)
// Order 2 items: [{ price: 45.00 }]  (was 50)`
      },
      {
        title: 'Set a default field on all array elements',
        description: 'Add a "reviewed" field set to false on every item in every order',
        code: `db.orders.updateMany(
  {},
  { $set: { "items.$[].reviewed": false } }
)`,
        result: `// Every item in every order now has reviewed: false
// { items: [
//   { productId: "p1", qty: 2, price: 25, reviewed: false },
//   { productId: "p2", qty: 1, price: 75, reviewed: false }
// ] }`
      }
    ],
    gotchas: [
      '$[] updates EVERY element unconditionally. If you only want to update elements matching a condition, use $[identifier] with arrayFilters instead.',
      'There is no way to limit $[] to a subset without arrayFilters. It is an all-or-nothing operator on the array.',
      '$[] requires MongoDB 3.6+. Older versions do not support this operator.',
      'Using $[] with $unset removes the field from every embedded document in the array, but does not remove the elements themselves. The array length stays the same.',
      'Be careful with $mul and $[] on arrays containing mixed types. If an element is not numeric, the operation fails for that document.'
    ],
    challenges: [
      { prompt: 'Increment all scores in Bob\'s document by 10', hint: 'db.users.updateOne({ name: "Bob" }, { $inc: { "scores.$[]": 10 } })' },
      { prompt: 'Set all item prices to 0 in orders with status "cancelled"', hint: 'db.orders.updateMany({ status: "cancelled" }, { $set: { "items.$[].price": 0 } })' },
      { prompt: 'Add a "shipped" field set to false on every item across all orders', hint: 'db.orders.updateMany({}, { $set: { "items.$[].shipped": false } })' }
    ],
    starterCode: `// $[] -- updates EVERY element in the array\n// No filtering -- truly a broadcast operation\n// Try adding 5 bonus points to all scores:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $inc: { "scores.$[]": 5 } }\n)`,
  },

  'query-language.update-array-ops.filtered-positional': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$[identifier] (Filtered Positional) -- Conditional Array Updates</h2>
      <p class="text-sm text-ink-secondary mb-4">The filtered positional operator <code>$[identifier]</code> updates array elements that match a condition defined in the <code>arrayFilters</code> option. This is the most powerful and flexible of the three positional operators. You define a placeholder name (the identifier), then specify what that identifier must match in <code>arrayFilters</code>. Only elements satisfying the filter are updated.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The arrayFilters Option</h3>
      <p class="text-sm text-ink-secondary mb-3">The <code>arrayFilters</code> option is an array of filter documents. Each filter document defines conditions for one identifier. The identifier name in the update expression (e.g., <code>$[elem]</code>) must match the prefix used in the filter (e.g., <code>{ "elem.score": { $lt: 70 } }</code>). MongoDB iterates through the array, tests each element against the filter, and updates only those that pass.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Multiple Identifiers</h3>
      <p class="text-sm text-ink-secondary mb-3">You can use multiple identifiers in a single update to target different subsets of elements with different updates. Each identifier gets its own entry in <code>arrayFilters</code>. For example, you might use <code>$[high]</code> and <code>$[low]</code> to apply different multipliers to high-value and low-value items in a single operation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Nested Array Support</h3>
      <p class="text-sm text-ink-secondary">Unlike the basic <code>$</code> operator, <code>$[identifier]</code> works with nested arrays. You can chain identifiers to drill into multi-level arrays: <code>"outer.$[o].inner.$[i].value"</code> with separate array filters for <code>o</code> and <code>i</code>. This makes it the go-to tool for complex embedded document structures.</p>
    `,
    syntax: `// Basic filtered positional update
db.collection.updateOne(
  { <query> },
  { $set: { "<array>.$[elem].field": <value> } },
  { arrayFilters: [{ "elem.condition": <match> }] }
)

// Multiple identifiers
db.collection.updateOne(
  { <query> },
  {
    $set: {
      "<array>.$[high].bonus": 100,
      "<array>.$[low].bonus": 50
    }
  },
  {
    arrayFilters: [
      { "high.score": { $gte: 90 } },
      { "low.score": { $lt: 90 } }
    ]
  }
)

// Nested arrays with chained identifiers
db.collection.updateOne(
  { _id: 1 },
  { $set: { "outer.$[o].inner.$[i].val": 99 } },
  {
    arrayFilters: [
      { "o.type": "target" },
      { "i.status": "pending" }
    ]
  }
)`,
    examples: [
      {
        title: 'Update scores below a threshold',
        description: 'Set all scores below 70 to exactly 70 (grade floor)',
        code: `// Before: { name: "Alice", scores: [85, 60, 92, 55, 78] }
db.users.updateOne(
  { name: "Alice" },
  { $set: { "scores.$[low]": 70 } },
  { arrayFilters: [{ "low": { $lt: 70 } }] }
)`,
        result: `// After: { name: "Alice", scores: [85, 70, 92, 70, 78] }
// Both 60 and 55 were updated to 70
// 85, 92, and 78 were untouched`
      },
      {
        title: 'Update items matching compound condition',
        description: 'Apply a discount only to items with qty >= 3 in a specific order',
        code: `db.orders.updateOne(
  { _id: ObjectId("order123") },
  { $mul: { "items.$[bulk].price": 0.85 } },
  { arrayFilters: [{ "bulk.qty": { $gte: 3 } }] }
)`,
        result: `// Only items where qty >= 3 get the 15% discount
// { items: [
//   { name: "Mouse", qty: 5, price: 21.25 },   // was 25, updated
//   { name: "Keyboard", qty: 1, price: 75 }     // untouched
// ] }`
      },
      {
        title: 'Multiple identifiers in one update',
        description: 'Tag items as "bulk" or "single" based on quantity in a single operation',
        code: `db.orders.updateOne(
  { _id: ObjectId("order123") },
  {
    $set: {
      "items.$[bulk].category": "bulk-order",
      "items.$[single].category": "single-unit"
    }
  },
  {
    arrayFilters: [
      { "bulk.qty": { $gte: 3 } },
      { "single.qty": { $lt: 3 } }
    ]
  }
)`,
        result: `// Items categorized in one atomic operation:
// { items: [
//   { name: "Mouse", qty: 5, category: "bulk-order" },
//   { name: "Keyboard", qty: 1, category: "single-unit" },
//   { name: "Cable", qty: 10, category: "bulk-order" }
// ] }`
      }
    ],
    gotchas: [
      'The identifier name in the update path (e.g., $[elem]) MUST match the prefix in arrayFilters (e.g., "elem.field"). A mismatch causes a silent no-op or error.',
      'arrayFilters is an array of objects. Each object defines conditions for ONE identifier. Putting multiple identifier conditions in a single object is invalid.',
      'For primitive arrays (not embedded documents), the filter references the element directly: { "elem": { $gte: 70 } }, not { "elem.value": ... }.',
      'Identifier names must begin with a lowercase letter and contain only alphanumeric characters. No underscores, no hyphens, no special characters.',
      'arrayFilters requires MongoDB 3.6+. Earlier versions will reject the option entirely, even in updateOne.'
    ],
    challenges: [
      { prompt: 'Update all scores >= 90 to 100 for user "Bob" using arrayFilters', hint: 'db.users.updateOne({ name: "Bob" }, { $set: { "scores.$[high]": 100 } }, { arrayFilters: [{ "high": { $gte: 90 } }] })' },
      { prompt: 'Set the price to 0 for all items with qty of 0 in a specific order', hint: 'db.orders.updateOne({ _id: ObjectId("order123") }, { $set: { "items.$[zero].price": 0 } }, { arrayFilters: [{ "zero.qty": 0 }] })' },
      { prompt: 'Increment the price by 5 for all order items named "Mouse"', hint: 'db.orders.updateMany({}, { $inc: { "items.$[m].price": 5 } }, { arrayFilters: [{ "m.name": "Mouse" }] })' }
    ],
    starterCode: `// $[identifier] -- filtered positional with arrayFilters\n// Updates only elements matching the filter condition\n// Try updating scores below 70 to 70:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $set: { "scores.$[low]": 70 } },\n  { arrayFilters: [{ "low": { $lt: 70 } }] }\n)`,
  },

  'query-language.update-array-ops.push': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$push -- Add Elements to an Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$push</code> appends a value to an array field. In its simplest form, it adds a single element to the end of the array. But its true power comes from <strong>modifiers</strong> -- <code>$each</code>, <code>$sort</code>, <code>$slice</code>, and <code>$position</code> -- which turn it into a sophisticated array manipulation tool capable of maintaining sorted, capped arrays in a single atomic operation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Modifiers</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$each</code> -- Push multiple values at once. Without <code>$each</code>, the entire array you pass is added as a single nested element.</li>
        <li><code>$position</code> -- Insert at a specific index instead of the end. <code>0</code> pushes to the front. Requires <code>$each</code>.</li>
        <li><code>$sort</code> -- Sort the entire array after pushing. Use <code>1</code> for ascending, <code>-1</code> for descending, or <code>{ field: 1 }</code> for embedded docs. Requires <code>$each</code>.</li>
        <li><code>$slice</code> -- Truncate the array to a maximum length after pushing (and sorting). Positive keeps from the front, negative keeps from the end. Requires <code>$each</code>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Capped Array Pattern</h3>
      <p class="text-sm text-ink-secondary mb-3">Combining <code>$push</code> + <code>$each</code> + <code>$sort</code> + <code>$slice</code> creates a <strong>capped array</strong> -- an array that never grows beyond a fixed size and always contains the most relevant elements (e.g., top 10 scores, last 50 log entries). This is a common pattern for leaderboards, recent activity feeds, and rolling windows.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Order of Operations</h3>
      <p class="text-sm text-ink-secondary">When modifiers are combined, MongoDB applies them in this fixed order regardless of how you write them: (1) append the new elements at <code>$position</code>, (2) <code>$sort</code> the entire array, (3) <code>$slice</code> to the desired length. Understanding this order is essential for predictable results.</p>
    `,
    syntax: `// Simple push -- add one element to end
db.collection.updateOne(
  { <query> },
  { $push: { <array field>: <value> } }
)

// Push multiple values with $each
db.collection.updateOne(
  { <query> },
  { $push: { <array field>: { $each: [val1, val2, val3] } } }
)

// Push with all modifiers (capped sorted array)
db.collection.updateOne(
  { <query> },
  {
    $push: {
      <array field>: {
        $each: [<new elements>],
        $sort: <sort spec>,
        $slice: <max length>,
        $position: <index>
      }
    }
  }
)`,
    examples: [
      {
        title: 'Simple push to tags array',
        description: 'Add a new tag to a product',
        code: `// Before: { name: "Mouse", tags: ["wireless", "computer"] }
db.products.updateOne(
  { name: "Mouse" },
  { $push: { tags: "ergonomic" } }
)`,
        result: `// After: { name: "Mouse", tags: ["wireless", "computer", "ergonomic"] }
// New element appended at the end`
      },
      {
        title: 'Push multiple with $each and $position',
        description: 'Add multiple scores at the beginning of the array',
        code: `// Before: { name: "Alice", scores: [80, 90] }
db.users.updateOne(
  { name: "Alice" },
  {
    $push: {
      scores: {
        $each: [95, 88],
        $position: 0
      }
    }
  }
)`,
        result: `// After: { name: "Alice", scores: [95, 88, 80, 90] }
// New elements inserted at index 0, existing elements shifted right`
      },
      {
        title: 'Capped array -- keep top 3 scores only',
        description: 'Push new scores, sort descending, keep only the top 3',
        code: `// Before: { name: "Alice", scores: [85, 92, 78] }
db.users.updateOne(
  { name: "Alice" },
  {
    $push: {
      scores: {
        $each: [95, 60],
        $sort: -1,
        $slice: 3
      }
    }
  }
)`,
        result: `// Step 1 - append: [85, 92, 78, 95, 60]
// Step 2 - sort descending: [95, 92, 85, 78, 60]
// Step 3 - slice to 3: [95, 92, 85]
// Final: { name: "Alice", scores: [95, 92, 85] }`
      }
    ],
    gotchas: [
      'Without $each, pushing an array adds it as a NESTED element: $push: { tags: ["a","b"] } results in tags: [..., ["a","b"]], not tags: [..., "a", "b"]. Always use $each for multiple values.',
      '$sort, $slice, and $position all REQUIRE $each. Even if you want to sort without adding elements, you must write { $each: [], $sort: 1 } with an empty $each array.',
      '$slice with a positive number keeps elements from the FRONT. $slice with a negative number keeps from the END. $slice: 3 keeps first 3; $slice: -3 keeps last 3.',
      'The modifier execution order is always: $position, then $sort, then $slice -- regardless of the order you write them in the document.',
      '$push creates the array field if it does not exist. The first push to a nonexistent field creates the field as an array with the pushed element.'
    ],
    challenges: [
      { prompt: 'Push the tag "sale" to the product named "Keyboard"', hint: 'db.products.updateOne({ name: "Keyboard" }, { $push: { tags: "sale" } })' },
      { prompt: 'Push scores 95, 88, and 72 to Alice\'s document using $each', hint: 'db.users.updateOne({ name: "Alice" }, { $push: { scores: { $each: [95, 88, 72] } } })' },
      { prompt: 'Maintain a capped array of the last 5 scores (most recent at end), sorted ascending', hint: 'db.users.updateOne({ name: "Alice" }, { $push: { scores: { $each: [99], $sort: 1, $slice: -5 } } })' }
    ],
    starterCode: `// $push -- add elements to an array\n// Use $each for multiple, $sort + $slice for capped arrays\n// Try pushing a new tag:\ndb.products.updateOne(\n  { name: "Mouse" },\n  { $push: { tags: "ergonomic" } }\n)`,
  },

  'query-language.update-array-ops.pull': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pull -- Remove Elements by Condition</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pull</code> removes <strong>all elements</strong> from an array that match a specified condition. Unlike <code>$pop</code> which removes from the ends, or <code>$pullAll</code> which requires exact values, <code>$pull</code> accepts query operators so you can express conditions like "remove all scores below 70" or "remove all items where quantity is zero."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Removes ALL Matches</h3>
      <p class="text-sm text-ink-secondary mb-3">A critical distinction: <code>$pull</code> removes <strong>every</strong> element that matches the condition, not just the first one. If your array has five elements below 70, all five are removed in a single operation. This is different from the positional <code>$</code> operator which targets only the first match.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Works with Embedded Documents</h3>
      <p class="text-sm text-ink-secondary mb-3">For arrays of embedded documents, <code>$pull</code> treats each condition as matching against the entire embedded document. You can specify field conditions directly: <code>{ $pull: { items: { qty: 0 } } }</code> removes all items where <code>qty</code> equals 0. You can also combine multiple field conditions for compound matching.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Query Operators Inside $pull</h3>
      <p class="text-sm text-ink-secondary">You can use standard query operators inside <code>$pull</code>: <code>$gt</code>, <code>$lt</code>, <code>$in</code>, <code>$regex</code>, and more. For embedded documents, you can even use <code>$elemMatch</code> for compound conditions. This makes <code>$pull</code> the most expressive removal operator for arrays.</p>
    `,
    syntax: `// Remove all elements matching a condition (primitive array)
db.collection.updateOne(
  { <query> },
  { $pull: { <array field>: { <condition> } } }
)

// Remove exact value match
db.collection.updateOne(
  { <query> },
  { $pull: { <array field>: <value> } }
)

// Remove embedded documents matching field conditions
db.collection.updateOne(
  { <query> },
  { $pull: { <array field>: { field1: val1, field2: { $gt: val2 } } } }
)`,
    examples: [
      {
        title: 'Remove all scores below 70',
        description: 'Pull every element from scores that is less than 70',
        code: `// Before: { name: "Alice", scores: [85, 60, 92, 55, 78, 40] }
db.users.updateOne(
  { name: "Alice" },
  { $pull: { scores: { $lt: 70 } } }
)`,
        result: `// After: { name: "Alice", scores: [85, 92, 78] }
// ALL three elements below 70 (60, 55, 40) were removed`
      },
      {
        title: 'Remove specific tags using $in',
        description: 'Pull multiple specific values from the tags array',
        code: `// Before: { name: "Mouse", tags: ["wireless", "computer", "sale", "clearance"] }
db.products.updateOne(
  { name: "Mouse" },
  { $pull: { tags: { $in: ["sale", "clearance"] } } }
)`,
        result: `// After: { name: "Mouse", tags: ["wireless", "computer"] }
// Both "sale" and "clearance" were removed`
      },
      {
        title: 'Remove embedded documents by field condition',
        description: 'Remove all items from an order where quantity is 0',
        code: `// Before: { items: [
//   { productId: "p1", name: "Mouse", qty: 2, price: 25 },
//   { productId: "p2", name: "Keyboard", qty: 0, price: 75 },
//   { productId: "p3", name: "Cable", qty: 0, price: 10 }
// ] }
db.orders.updateOne(
  { _id: ObjectId("order123") },
  { $pull: { items: { qty: 0 } } }
)`,
        result: `// After: { items: [
//   { productId: "p1", name: "Mouse", qty: 2, price: 25 }
// ] }
// Both items with qty: 0 were removed`
      }
    ],
    gotchas: [
      '$pull removes ALL matching elements, not just the first. There is no way to limit $pull to removing only N matches -- it is all or nothing.',
      'When pulling from an array of embedded documents, the condition matches the WHOLE embedded doc. { $pull: { items: { qty: 0 } } } removes docs where qty IS 0, not docs that HAVE a qty field.',
      '$pull with an exact value uses strict equality. Pulling "5" (string) will NOT remove 5 (number). Types must match.',
      'If the array field does not exist on the document, $pull silently does nothing -- no error is thrown.',
      '$pull conditions are evaluated against each element independently. For embedded documents, { $pull: { items: { price: { $gt: 50 }, qty: { $lt: 2 } } } } removes items matching BOTH conditions (implicit AND).'
    ],
    challenges: [
      { prompt: 'Remove all scores greater than 95 from Alice\'s document', hint: 'db.users.updateOne({ name: "Alice" }, { $pull: { scores: { $gt: 95 } } })' },
      { prompt: 'Remove the tags "deprecated" and "old" from all products', hint: 'db.products.updateMany({}, { $pull: { tags: { $in: ["deprecated", "old"] } } })' },
      { prompt: 'Remove all items with price less than 10 from a specific order', hint: 'db.orders.updateOne({ _id: ObjectId("order123") }, { $pull: { items: { price: { $lt: 10 } } } })' }
    ],
    starterCode: `// $pull -- remove ALL elements matching a condition\n// Works with query operators ($lt, $gt, $in, etc.)\n// Try removing all scores below 70:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $pull: { scores: { $lt: 70 } } }\n)`,
  },

  'query-language.update-array-ops.pull-all': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pullAll -- Remove Exact Values from an Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pullAll</code> removes all occurrences of the specified values from an array. Unlike <code>$pull</code>, which accepts query operators and conditions, <code>$pullAll</code> is strictly an <strong>exact-match</strong> operation. You provide a list of values, and every element that exactly matches any of those values is removed. No operators, no conditions -- just precise value matching.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use $pullAll vs $pull</h3>
      <p class="text-sm text-ink-secondary mb-3">Use <code>$pullAll</code> when you know the exact values you want to remove and don't need any conditional logic. It is simpler and more readable for this case. Use <code>$pull</code> with <code>$in</code> if you need the same behavior but might later add conditions, or use <code>$pull</code> with operators for range-based or pattern-based removal.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Strict Equality Matching</h3>
      <p class="text-sm text-ink-secondary mb-3">The matching is strict. Type matters: <code>$pullAll: { scores: [85] }</code> will not remove the string <code>"85"</code>. For embedded documents, the match must be exact in both field values <strong>and field order</strong>. This makes <code>$pullAll</code> predictable but inflexible -- you always know exactly what will be removed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">No Operators Allowed</h3>
      <p class="text-sm text-ink-secondary">The value list in <code>$pullAll</code> must contain plain values. You cannot use <code>$gt</code>, <code>$regex</code>, or any other query operators inside the value array. If you need conditional removal, use <code>$pull</code> instead. Attempting to use operators inside <code>$pullAll</code> treats them as literal field names, not as operators.</p>
    `,
    syntax: `// Remove exact values from an array
db.collection.updateOne(
  { <query> },
  { $pullAll: { <array field>: [value1, value2, value3] } }
)

// Remove specific scores
db.users.updateOne(
  { name: "Alice" },
  { $pullAll: { scores: [60, 55, 40] } }
)

// Remove specific tags
db.products.updateOne(
  { name: "Mouse" },
  { $pullAll: { tags: ["sale", "clearance", "old"] } }
)`,
    examples: [
      {
        title: 'Remove specific scores by exact value',
        description: 'Remove the scores 60, 55, and 40 from Alice\'s scores array',
        code: `// Before: { name: "Alice", scores: [85, 60, 92, 55, 78, 40] }
db.users.updateOne(
  { name: "Alice" },
  { $pullAll: { scores: [60, 55, 40] } }
)`,
        result: `// After: { name: "Alice", scores: [85, 92, 78] }
// Exactly those three values were removed`
      },
      {
        title: 'Remove specific tags from a product',
        description: 'Clean up outdated tags by removing exact string matches',
        code: `// Before: { name: "Keyboard", tags: ["mechanical", "rgb", "sale", "featured", "sale"] }
db.products.updateOne(
  { name: "Keyboard" },
  { $pullAll: { tags: ["sale", "featured"] } }
)`,
        result: `// After: { name: "Keyboard", tags: ["mechanical", "rgb"] }
// BOTH occurrences of "sale" were removed, plus "featured"`
      },
      {
        title: 'Type-strict matching demonstration',
        description: 'Show that $pullAll requires exact type matches',
        code: `// Document: { name: "Test", values: [1, "1", 2, "2", 3] }
db.users.updateOne(
  { name: "Test" },
  { $pullAll: { values: [1, 2] } }
)`,
        result: `// After: { name: "Test", values: ["1", "2", 3] }
// Only numeric 1 and 2 were removed
// String "1" and "2" remain because types don't match`
      }
    ],
    gotchas: [
      'No query operators are allowed in the values array. { $pullAll: { scores: [{ $gt: 90 }] } } does NOT remove scores > 90 -- it tries to match the literal object { $gt: 90 }.',
      'Type matching is strict. $pullAll: { scores: ["85"] } will not remove the integer 85. The string "85" and integer 85 are different values.',
      'For embedded documents, field ORDER matters in $pullAll. { a: 1, b: 2 } does NOT match { b: 2, a: 1 } even though the fields and values are identical.',
      '$pullAll removes ALL occurrences of each matching value. If "sale" appears three times, all three are removed.',
      'If none of the specified values exist in the array, $pullAll silently does nothing. No error, no modification, modifiedCount will be 0.'
    ],
    challenges: [
      { prompt: 'Remove the scores 100 and 0 from all users using $pullAll', hint: 'db.users.updateMany({}, { $pullAll: { scores: [100, 0] } })' },
      { prompt: 'Remove the tags "test" and "draft" from the product named "Mouse"', hint: 'db.products.updateOne({ name: "Mouse" }, { $pullAll: { tags: ["test", "draft"] } })' },
      { prompt: 'Remove specific role values "temp" and "guest" from a user\'s tags array', hint: 'db.users.updateOne({ name: "Alice" }, { $pullAll: { tags: ["temp", "guest"] } })' }
    ],
    starterCode: `// $pullAll -- remove exact values from an array\n// No operators allowed -- strict equality only\n// Try removing specific scores:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $pullAll: { scores: [60, 55] } }\n)`,
  },

  'query-language.update-array-ops.pop': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$pop -- Remove First or Last Array Element</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$pop</code> removes either the <strong>first</strong> or <strong>last</strong> element from an array. Pass <code>-1</code> to remove the first element (index 0) or <code>1</code> to remove the last element. It is the simplest removal operator -- no conditions, no matching, just positional removal from either end of the array.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Stack and Queue Patterns</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$pop</code> with value <code>1</code> (remove last) paired with <code>$push</code> creates a <strong>stack</strong> (LIFO). <code>$pop</code> with value <code>-1</code> (remove first) paired with <code>$push</code> creates a <strong>queue</strong> (FIFO). These patterns are useful for simple task queues, undo stacks, and bounded buffers stored within a document.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">No Return Value</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$pop</code> does <strong>not</strong> return the removed element. The update result tells you if a document was modified, but not what was removed. If you need to know the removed value, use <code>findOneAndUpdate</code> which returns the document in its pre-update or post-update state, and compare to determine what was popped.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Empty Array Behavior</h3>
      <p class="text-sm text-ink-secondary">If the array is already empty, <code>$pop</code> does nothing -- no error, no modification. The <code>modifiedCount</code> will be 0. The empty array remains as an empty array; <code>$pop</code> does not remove the field itself.</p>
    `,
    syntax: `// Remove the LAST element (index -1 from end)
db.collection.updateOne(
  { <query> },
  { $pop: { <array field>: 1 } }
)

// Remove the FIRST element (index 0)
db.collection.updateOne(
  { <query> },
  { $pop: { <array field>: -1 } }
)

// Pop from multiple arrays in one operation
db.collection.updateOne(
  { <query> },
  { $pop: { arrayA: 1, arrayB: -1 } }
)`,
    examples: [
      {
        title: 'Remove the last score',
        description: 'Pop the most recently added score from the end of the array',
        code: `// Before: { name: "Alice", scores: [85, 92, 78, 60] }
db.users.updateOne(
  { name: "Alice" },
  { $pop: { scores: 1 } }
)`,
        result: `// After: { name: "Alice", scores: [85, 92, 78] }
// Last element (60) was removed
// We do NOT know what was removed from the update result`
      },
      {
        title: 'Remove the first element (queue dequeue)',
        description: 'Remove the oldest element from the front of the array',
        code: `// Before: { name: "Bob", tags: ["admin", "editor", "viewer", "tester"] }
db.users.updateOne(
  { name: "Bob" },
  { $pop: { tags: -1 } }
)`,
        result: `// After: { name: "Bob", tags: ["editor", "viewer", "tester"] }
// First element ("admin") was removed, others shifted left`
      },
      {
        title: 'Using findOneAndUpdate to see what was popped',
        description: 'Return the document BEFORE the pop to know what was removed',
        code: `const before = db.users.findOneAndUpdate(
  { name: "Alice" },
  { $pop: { scores: 1 } },
  { returnDocument: "before" }
)

// before.scores is the array BEFORE popping
const removedElement = before.scores[before.scores.length - 1]
print("Popped:", removedElement)`,
        result: `// If scores was [85, 92, 78], removedElement = 78
// The document now has scores: [85, 92]
// This is the only way to know what $pop removed`
      }
    ],
    gotchas: [
      '$pop ONLY accepts 1 (last) or -1 (first). Any other value like 0 or 2 is treated as "remove last" (same as 1). There is no way to pop from the middle.',
      '$pop does NOT return the removed element. The update result only contains modifiedCount and matchedCount. Use findOneAndUpdate with returnDocument: "before" if you need the removed value.',
      'On an empty array, $pop silently does nothing. modifiedCount is 0 but matchedCount may be 1 (document exists but array is empty).',
      '$pop does not remove the array field when the last element is removed. You get an empty array [], not a missing field.',
      'You cannot $pop and $push the same array field in a single update operation. MongoDB disallows conflicting modifications to the same path.'
    ],
    challenges: [
      { prompt: 'Remove the last score from Alice\'s scores array', hint: 'db.users.updateOne({ name: "Alice" }, { $pop: { scores: 1 } })' },
      { prompt: 'Remove the first tag from the product named "Mouse"', hint: 'db.products.updateOne({ name: "Mouse" }, { $pop: { tags: -1 } })' },
      { prompt: 'Use findOneAndUpdate to pop the last score and return the document before the change', hint: 'db.users.findOneAndUpdate({ name: "Alice" }, { $pop: { scores: 1 } }, { returnDocument: "before" })' }
    ],
    starterCode: `// $pop -- remove first (-1) or last (1) element\n// Does NOT return the removed element\n// Try removing the last score:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $pop: { scores: 1 } }\n)`,
  },

  'query-language.update-array-ops.add-to-set': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$addToSet -- Unique Append to Array</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$addToSet</code> adds a value to an array <strong>only if it is not already present</strong>. It enforces uniqueness at the element level. If the value already exists in the array, the operation is a no-op -- the document is not modified. This makes it ideal for maintaining sets of tags, categories, roles, or any collection where duplicates are unwanted.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$each Modifier</h3>
      <p class="text-sm text-ink-secondary mb-3">Like <code>$push</code>, <code>$addToSet</code> supports the <code>$each</code> modifier to add multiple values in one operation. Each value is independently checked for uniqueness: <code>{ $addToSet: { tags: { $each: ["wireless", "new", "sale"] } } }</code> adds only the values not already in the array. Already-present values are silently skipped.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Object Equality is Order-Sensitive</h3>
      <p class="text-sm text-ink-secondary mb-3">For embedded documents, <code>$addToSet</code> uses <strong>exact binary comparison</strong> including field order. The object <code>{ a: 1, b: 2 }</code> is considered <strong>different</strong> from <code>{ b: 2, a: 1 }</code> even though they have the same fields and values. This is a frequent source of duplicate entries when using <code>$addToSet</code> with embedded documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">No Other Modifiers</h3>
      <p class="text-sm text-ink-secondary"><code>$addToSet</code> only supports <code>$each</code>. Unlike <code>$push</code>, it does <strong>not</strong> support <code>$sort</code>, <code>$slice</code>, or <code>$position</code>. If you need a sorted unique array, use <code>$addToSet</code> to add, then a separate update with <code>$push: { field: { $each: [], $sort: 1 } }</code> to sort.</p>
    `,
    syntax: `// Add a single value if not present
db.collection.updateOne(
  { <query> },
  { $addToSet: { <array field>: <value> } }
)

// Add multiple values, each checked for uniqueness
db.collection.updateOne(
  { <query> },
  { $addToSet: { <array field>: { $each: [val1, val2, val3] } } }
)

// Add embedded document (field order matters!)
db.collection.updateOne(
  { <query> },
  { $addToSet: { items: { name: "Mouse", qty: 1 } } }
)`,
    examples: [
      {
        title: 'Add unique tag to product',
        description: 'Add "wireless" only if it is not already in the tags array',
        code: `// Before: { name: "Mouse", tags: ["computer", "wireless", "ergonomic"] }
db.products.updateOne(
  { name: "Mouse" },
  { $addToSet: { tags: "wireless" } }
)`,
        result: `// After: { name: "Mouse", tags: ["computer", "wireless", "ergonomic"] }
// No change -- "wireless" already exists
// modifiedCount: 0, matchedCount: 1`
      },
      {
        title: 'Add multiple unique values with $each',
        description: 'Add several tags, skipping any that already exist',
        code: `// Before: { name: "Keyboard", tags: ["mechanical", "rgb"] }
db.products.updateOne(
  { name: "Keyboard" },
  { $addToSet: { tags: { $each: ["rgb", "wireless", "bluetooth"] } } }
)`,
        result: `// After: { name: "Keyboard", tags: ["mechanical", "rgb", "wireless", "bluetooth"] }
// "rgb" was already present -- skipped
// "wireless" and "bluetooth" were added`
      },
      {
        title: 'Object equality pitfall -- field order matters',
        description: 'Demonstrate how field order creates "duplicates" with $addToSet',
        code: `// Before: { tags: [{ color: "red", size: "L" }] }

// This adds a "duplicate" because field order differs!
db.products.updateOne(
  { _id: 1 },
  { $addToSet: { tags: { size: "L", color: "red" } } }
)`,
        result: `// After: { tags: [
//   { color: "red", size: "L" },
//   { size: "L", color: "red" }    // <-- "duplicate" added!
// ] }
// MongoDB sees these as DIFFERENT objects due to field order`
      }
    ],
    gotchas: [
      'Object equality is field-order-sensitive. { a: 1, b: 2 } and { b: 2, a: 1 } are treated as different values. This is the #1 source of unexpected duplicates with $addToSet.',
      '$addToSet only supports $each as a modifier. Unlike $push, you cannot use $sort, $slice, or $position.',
      'Without $each, passing an array adds the entire array as a single element: $addToSet: { tags: ["a","b"] } adds the array ["a","b"] as one element, not "a" and "b" separately.',
      '$addToSet comparison for numbers does not distinguish between numeric types. The integer 1 and the double 1.0 are considered equal and will not create duplicates.',
      'If the field does not exist, $addToSet creates it as a new array containing the value. If the field exists but is not an array, MongoDB throws an error.'
    ],
    challenges: [
      { prompt: 'Add the tag "premium" to the product "Mouse" only if it doesn\'t already exist', hint: 'db.products.updateOne({ name: "Mouse" }, { $addToSet: { tags: "premium" } })' },
      { prompt: 'Add multiple tags "sale", "featured", and "new" to a product, skipping duplicates', hint: 'db.products.updateOne({ name: "Mouse" }, { $addToSet: { tags: { $each: ["sale", "featured", "new"] } } })' },
      { prompt: 'Add the role "admin" to a user\'s tags array only if not already present', hint: 'db.users.updateOne({ name: "Alice" }, { $addToSet: { tags: "admin" } })' }
    ],
    starterCode: `// $addToSet -- add only if not already present\n// Enforces uniqueness in the array\n// Try adding a unique tag:\ndb.products.updateOne(\n  { name: "Mouse" },\n  { $addToSet: { tags: "premium" } }\n)`,
  },

  // ============================================================
  // BITWISE OPERATORS
  // ============================================================

  'query-language.update-bitwise.bit': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$bit -- Bitwise AND, OR, and XOR Updates</h2>
      <p class="text-sm text-ink-secondary mb-4">The <code>$bit</code> operator performs bitwise operations on integer fields. It supports three operations: <code>and</code>, <code>or</code>, and <code>xor</code>. These operate directly on the binary representation of the stored integer value, making them essential for working with permission flags, feature toggles, bitmask-based state management, and any system that encodes multiple boolean states into a single integer field.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Three Operations</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>and</code> -- Bitwise AND. Sets bits to 0 where the mask has 0. Used to <strong>clear (turn off)</strong> specific flags. <code>0b1111 AND 0b1010 = 0b1010</code>.</li>
        <li><code>or</code> -- Bitwise OR. Sets bits to 1 where the mask has 1. Used to <strong>set (turn on)</strong> specific flags. <code>0b0000 OR 0b1010 = 0b1010</code>.</li>
        <li><code>xor</code> -- Bitwise XOR. Flips bits where the mask has 1. Used to <strong>toggle</strong> specific flags. <code>0b1111 XOR 0b1010 = 0b0101</code>.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Permission Flags Pattern</h3>
      <p class="text-sm text-ink-secondary mb-3">A common pattern stores user permissions as a bitmask: bit 0 = read (1), bit 1 = write (2), bit 2 = execute (4), bit 3 = admin (8). A user with read+write has permissions = 3 (binary 0011). To grant execute, use <code>$bit: { permissions: { or: 4 } }</code>. To revoke write, use <code>$bit: { permissions: { and: ~2 } }</code> (bitwise NOT of 2 = clear the write bit).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Integer Only</h3>
      <p class="text-sm text-ink-secondary">The <code>$bit</code> operator works <strong>only on integer values</strong> (32-bit or 64-bit). It does not work on floating-point numbers, strings, or any other type. If the field does not exist, <code>$bit</code> treats it as 0 and applies the operation. Both the stored value and the operand must be integers.</p>
    `,
    syntax: `// Bitwise AND -- clear bits (turn off flags)
db.collection.updateOne(
  { <query> },
  { $bit: { <field>: { and: <integer mask> } } }
)

// Bitwise OR -- set bits (turn on flags)
db.collection.updateOne(
  { <query> },
  { $bit: { <field>: { or: <integer mask> } } }
)

// Bitwise XOR -- toggle bits (flip flags)
db.collection.updateOne(
  { <query> },
  { $bit: { <field>: { xor: <integer mask> } } }
)

// Multiple operations on the same field
db.collection.updateOne(
  { <query> },
  { $bit: { <field>: { and: <mask1>, or: <mask2> } } }
)`,
    examples: [
      {
        title: 'Grant execute permission with bitwise OR',
        description: 'Turn on the execute bit (4) in a user\'s permission flags',
        code: `// Permission bits: read=1, write=2, execute=4, admin=8
// Before: { name: "Alice", loginCount: 3 }
// Suppose loginCount is repurposed or we use a permissions field:
// { name: "Alice", permissions: 3 }  // binary: 0011 (read + write)

db.users.updateOne(
  { name: "Alice" },
  { $bit: { loginCount: { or: 4 } } }
)`,
        result: `// Before: loginCount = 3   (binary: 0011)
// OR mask:                  (binary: 0100) = 4
// Result: loginCount = 7    (binary: 0111)
// The execute bit (4) is now set`
      },
      {
        title: 'Revoke a permission with bitwise AND',
        description: 'Clear the write bit (2) using AND with the inverse mask',
        code: `// Before: { name: "Bob", loginCount: 7 }  // binary: 0111

db.users.updateOne(
  { name: "Bob" },
  { $bit: { loginCount: { and: NumberInt(~2) } } }
)
// ~2 in 32-bit = 0xFFFFFFFD = all bits set EXCEPT bit 1`,
        result: `// Before: loginCount = 7    (binary: ...0111)
// AND mask: ~2 =             (binary: ...1101)
// Result: loginCount = 5     (binary: ...0101)
// The write bit (2) is now cleared, read and execute remain`
      },
      {
        title: 'Toggle feature flags with XOR',
        description: 'Flip specific bits to toggle features on/off',
        code: `// Before: { name: "Alice", loginCount: 5 }  // binary: 0101

db.users.updateOne(
  { name: "Alice" },
  { $bit: { loginCount: { xor: NumberInt(6) } } }
)
// XOR with 6 (binary 0110) flips bits 1 and 2`,
        result: `// Before: loginCount = 5    (binary: 0101)
// XOR mask: 6 =              (binary: 0110)
// Result: loginCount = 3     (binary: 0011)
// Bit 2 was on, now off. Bit 1 was off, now on.`
      }
    ],
    gotchas: [
      '$bit only works on integer values (NumberInt or NumberLong). Using it on a float, string, or any non-integer type causes an error.',
      'If the field does not exist, $bit treats its value as 0. OR with a mask sets those bits; AND with a mask stays 0; XOR with a mask sets those bits.',
      'JavaScript numbers are 64-bit floats. When working in the shell, wrap values with NumberInt() or NumberLong() to ensure integer behavior with $bit.',
      'Bitwise AND to clear a flag requires the INVERSE mask (~n). To clear bit 2 (value 4), AND with ~4, not with 4. ANDing with 4 would clear every bit EXCEPT bit 2.',
      'When combining multiple bitwise operations on the same field in one $bit expression (e.g., { and: X, or: Y }), the operations are applied sequentially -- AND first, then OR. The order matters for the final result.'
    ],
    challenges: [
      { prompt: 'Set bit 3 (value 8) on Alice\'s loginCount field using bitwise OR', hint: 'db.users.updateOne({ name: "Alice" }, { $bit: { loginCount: { or: NumberInt(8) } } })' },
      { prompt: 'Clear bit 0 (value 1) on Bob\'s loginCount field using bitwise AND', hint: 'db.users.updateOne({ name: "Bob" }, { $bit: { loginCount: { and: NumberInt(~1) } } })' },
      { prompt: 'Toggle bits 0 and 1 (value 3) on Alice\'s loginCount using XOR', hint: 'db.users.updateOne({ name: "Alice" }, { $bit: { loginCount: { xor: NumberInt(3) } } })' }
    ],
    starterCode: `// $bit -- bitwise AND, OR, XOR on integer fields\n// OR sets bits, AND clears bits, XOR toggles bits\n// Permission flags: read=1, write=2, execute=4, admin=8\n// Try granting execute (4) with OR:\ndb.users.updateOne(\n  { name: "Alice" },\n  { $bit: { loginCount: { or: NumberInt(4) } } }\n)`,
  },

}

export default updateArrayBitwiseOps
