// Batch 3b: Expression Operators -- Date (6), Array (6), Conditional & Accumulator (6), Object & Literal (4)
// Each lesson keyed by "courseId.moduleId.lessonId"

const batch3b = {

  // ============================================================
  // EXPRESSIONS -- DATE (6 lessons)
  // ============================================================

  'query-language.expr-date.date-parts': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateToParts & $dateFromParts</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$dateToParts</code> decomposes a Date into its constituent components (year, month, day, hour, minute, second, millisecond). <code>$dateFromParts</code> does the reverse -- it rebuilds a Date from those components. Together, they let you surgically transform dates in aggregation pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateToParts</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns an object with fields: <code>year</code>, <code>month</code>, <code>day</code>, <code>hour</code>, <code>minute</code>, <code>second</code>, <code>millisecond</code>. You can optionally specify a <code>timezone</code> and request <code>iso8601: true</code> for ISO week-date components instead.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateFromParts</h3>
      <p class="text-sm text-ink-secondary mb-4">Constructs a Date from individual parts. You must provide at least <code>year</code>. Missing lower-order fields default to their minimums (month=1, day=1, hour=0, etc.).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Overflow Handling</h3>
      <p class="text-sm text-ink-secondary">$dateFromParts handles overflow: month 13 rolls into the next year, day 32 rolls into the next month. This is useful for date arithmetic by parts.</p>
    `,
    syntax: `// $dateToParts
{ $dateToParts: { date: <dateExpression>, timezone: <tz>, iso8601: <bool> } }

// $dateFromParts (calendar)
{ $dateFromParts: {
    year: <expr>, month: <expr>, day: <expr>,
    hour: <expr>, minute: <expr>, second: <expr>, millisecond: <expr>,
    timezone: <tz>
} }

// $dateFromParts (ISO week)
{ $dateFromParts: {
    isoWeekYear: <expr>, isoWeek: <expr>, isoDayOfWeek: <expr>,
    hour: <expr>, minute: <expr>, second: <expr>, millisecond: <expr>,
    timezone: <tz>
} }`,
    examples: [
      {
        title: 'Decompose an order date',
        description: 'Break a date into year, month, day',
        code: `db.orders.aggregate([
  { $project: {
      parts: { $dateToParts: { date: "$createdAt" } }
  } }
])`,
        result: `{
  parts: {
    year: 2024, month: 3, day: 15,
    hour: 14, minute: 30, second: 0, millisecond: 0
  }
}`
      },
      {
        title: 'Build first-of-month date',
        description: 'Reconstruct a date with day forced to 1',
        code: `db.orders.aggregate([
  { $project: {
      monthStart: {
        $dateFromParts: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
          day: 1
        }
      }
  } }
])`,
        result: `{ monthStart: ISODate("2024-03-01T00:00:00Z") }`
      },
      {
        title: 'Overflow rolls forward',
        description: 'Month 13 becomes January of the next year',
        code: `db.orders.aggregate([
  { $project: {
      rolled: {
        $dateFromParts: { year: 2024, month: 13, day: 1 }
      }
  } }
])`,
        result: `{ rolled: ISODate("2025-01-01T00:00:00Z") }`
      }
    ],
    gotchas: [
      '$dateToParts returns month as 1-12 (not 0-11 like JavaScript). $dateFromParts expects the same 1-12 range.',
      'The timezone parameter shifts the decomposition. The same UTC instant produces different parts in "America/New_York" vs "Asia/Tokyo".',
      '$dateFromParts with iso8601 fields (isoWeekYear, isoWeek, isoDayOfWeek) cannot be mixed with calendar fields (year, month, day) in the same call.',
      'Overflow is silent -- month: 0 rolls back to December of the previous year, day: 0 rolls back to the last day of the previous month.',
    ],
    challenges: [
      { prompt: 'Decompose order dates into year, month, day parts', hint: 'db.orders.aggregate([{ $project: { parts: { $dateToParts: { date: "$createdAt" } } } }])' },
      { prompt: 'Build the first day of each order\'s month', hint: 'Use $dateFromParts with $year and $month from the order date, day: 1' },
    ],
    starterCode: `// $dateToParts and $dateFromParts\n// Decompose a date into parts:\ndb.orders.aggregate([\n  { $project: {\n      parts: { $dateToParts: { date: "$createdAt" } }\n  } }\n])`,
  },

  'query-language.expr-date.date-string': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateToString & $dateFromString</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$dateToString</code> formats a Date into a string using a format specifier. <code>$dateFromString</code> parses a string into a Date. Both support timezone conversion.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Format Specifiers</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>%Y</code> -- 4-digit year, <code>%m</code> -- month (01-12), <code>%d</code> -- day (01-31)</li>
        <li><code>%H</code> -- hour (00-23), <code>%M</code> -- minute (00-59), <code>%S</code> -- second (00-59)</li>
        <li><code>%L</code> -- millisecond (000-999), <code>%z</code> -- UTC offset (+/-HHmm)</li>
        <li><code>%Z</code> -- minutes offset from UTC</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone Support</h3>
      <p class="text-sm text-ink-secondary mb-4">Both operators accept a <code>timezone</code> parameter as an Olson ID (<code>"America/New_York"</code>) or a UTC offset (<code>"+05:30"</code>).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Null Handling</h3>
      <p class="text-sm text-ink-secondary">Use <code>onNull</code> in $dateToString and <code>onError</code>/<code>onNull</code> in $dateFromString to handle missing or malformed values gracefully.</p>
    `,
    syntax: `// $dateToString
{ $dateToString: {
    date: <dateExpr>,
    format: <formatString>,    // optional, default: "%Y-%m-%dT%H:%M:%S.%LZ"
    timezone: <tz>,            // optional
    onNull: <expr>             // optional fallback
} }

// $dateFromString
{ $dateFromString: {
    dateString: <stringExpr>,
    format: <formatString>,    // optional
    timezone: <tz>,            // optional
    onError: <expr>,           // optional fallback on parse failure
    onNull: <expr>             // optional fallback on null input
} }`,
    examples: [
      {
        title: 'Format order dates as "YYYY-MM-DD"',
        code: `db.orders.aggregate([
  { $project: {
      dateLabel: {
        $dateToString: {
          date: "$createdAt",
          format: "%Y-%m-%d"
        }
      }
  } }
])`,
        result: `{ dateLabel: "2024-03-15" }`
      },
      {
        title: 'Parse a date string with timezone',
        code: `db.events.aggregate([
  { $project: {
      parsed: {
        $dateFromString: {
          dateString: "2024-03-15 14:30",
          format: "%Y-%m-%d %H:%M",
          timezone: "America/New_York"
        }
      }
  } }
])`,
        result: `// Stored as UTC: ISODate("2024-03-15T18:30:00Z")
// 14:30 EST = 18:30 UTC`
      },
      {
        title: 'Graceful error handling',
        code: `db.logs.aggregate([
  { $project: {
      ts: {
        $dateFromString: {
          dateString: "$rawTimestamp",
          onError: null,
          onNull: ISODate("1970-01-01")
        }
      }
  } }
])`,
        result: `// Malformed strings -> null
// Missing fields -> ISODate("1970-01-01")`
      }
    ],
    gotchas: [
      '$dateToString without a format returns full ISO format "%Y-%m-%dT%H:%M:%S.%LZ". This is usually what you want for machine consumption.',
      '$dateFromString without a format tries ISO 8601 parsing. Non-ISO strings (like "March 15, 2024") will fail unless you provide an explicit format.',
      'The timezone parameter converts during formatting/parsing. The underlying Date is always stored in UTC.',
      'format specifier %G is ISO week year (not calendar year). Mixing %G with %m/%d produces wrong results -- use %G with %V and %u only.',
    ],
    challenges: [
      { prompt: 'Format order dates as "YYYY-MM-DD"', hint: 'Use $dateToString with format: "%Y-%m-%d"' },
      { prompt: 'Group orders by month string label', hint: 'Use $dateToString to produce "2024-03" format, then $group by that field' },
    ],
    starterCode: `// $dateToString and $dateFromString\ndb.orders.aggregate([\n  { $project: {\n      label: {\n        $dateToString: { date: "$createdAt", format: "%Y-%m-%d" }\n      }\n  } }\n])`,
  },

  'query-language.expr-date.date-extract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$year, $month, $dayOfMonth, $dayOfWeek, $dayOfYear</h2>
      <p class="text-sm text-ink-secondary mb-4">These shorthand operators extract a single numeric component from a Date. They are simpler than $dateToParts when you only need one field.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Calendar Extractors</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$year</code> -- 4-digit year (e.g. 2024)</li>
        <li><code>$month</code> -- 1 to 12</li>
        <li><code>$dayOfMonth</code> -- 1 to 31</li>
        <li><code>$dayOfWeek</code> -- 1 (Sunday) to 7 (Saturday)</li>
        <li><code>$dayOfYear</code> -- 1 to 366</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone Awareness</h3>
      <p class="text-sm text-ink-secondary mb-4">Each extractor accepts an optional <code>timezone</code> via the object form: <code>{ $year: { date: "$d", timezone: "America/Chicago" } }</code>. Without it, extraction uses UTC.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Use Case</h3>
      <p class="text-sm text-ink-secondary">These are ideal for grouping by time period: group by $year and $month for monthly reports, or by $dayOfWeek for weekday patterns.</p>
    `,
    syntax: `// Shorthand form (UTC)
{ $year: "$dateField" }
{ $month: "$dateField" }
{ $dayOfMonth: "$dateField" }
{ $dayOfWeek: "$dateField" }
{ $dayOfYear: "$dateField" }

// Object form (with timezone)
{ $year: { date: "$dateField", timezone: "America/New_York" } }`,
    examples: [
      {
        title: 'Monthly order aggregation',
        description: 'Group orders by year and month',
        code: `db.orders.aggregate([
  { $group: {
      _id: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" }
      },
      total: { $sum: "$total" },
      count: { $sum: 1 }
  } },
  { $sort: { "_id.year": 1, "_id.month": 1 } }
])`,
        result: `{ _id: { year: 2024, month: 1 }, total: 4520.50, count: 42 }
{ _id: { year: 2024, month: 2 }, total: 3890.25, count: 38 }
{ _id: { year: 2024, month: 3 }, total: 5100.00, count: 51 }`
      },
      {
        title: 'Weekday traffic analysis',
        code: `db.logs.aggregate([
  { $group: {
      _id: { $dayOfWeek: "$timestamp" },
      requests: { $sum: 1 }
  } },
  { $sort: { _id: 1 } }
])`,
        result: `// 1=Sunday, 2=Monday, ..., 7=Saturday
{ _id: 1, requests: 1200 }
{ _id: 2, requests: 5400 }
{ _id: 6, requests: 4800 }
{ _id: 7, requests: 1500 }`
      }
    ],
    gotchas: [
      '$dayOfWeek returns 1 for Sunday, 7 for Saturday. This is NOT the ISO standard (where Monday=1). Use $isoDayOfWeek for ISO numbering.',
      '$month returns 1-12. JavaScript\'s getMonth() returns 0-11. Off-by-one bugs are common when mixing MongoDB and JS date logic.',
      'Without a timezone, extraction uses UTC. An order placed at 11 PM EST on March 15 appears as March 16 in UTC.',
      'These operators only work on Date types. If your field is a string or number, convert it first with $toDate or $dateFromString.',
    ],
    challenges: [
      { prompt: 'Group orders by month and count them', hint: 'db.orders.aggregate([{ $group: { _id: { $month: "$createdAt" }, count: { $sum: 1 } } }])' },
      { prompt: 'Find orders placed on weekends (Saturday or Sunday)', hint: 'Use $dayOfWeek in $match: Sunday is 1, Saturday is 7' },
    ],
    starterCode: `// Date extraction operators\ndb.orders.aggregate([\n  { $group: {\n      _id: { $month: "$createdAt" },\n      count: { $sum: 1 }\n  } }\n])`,
  },

  'query-language.expr-date.time-extract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$hour, $minute, $second, $millisecond</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators extract time-of-day components from a Date value. They complement the date extractors ($year, $month, etc.) for fine-grained temporal analysis.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Ranges</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$hour</code> -- 0 to 23 (24-hour clock)</li>
        <li><code>$minute</code> -- 0 to 59</li>
        <li><code>$second</code> -- 0 to 59</li>
        <li><code>$millisecond</code> -- 0 to 999</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone Impact</h3>
      <p class="text-sm text-ink-secondary mb-4">Time extraction is especially sensitive to timezones. An event at 23:30 UTC is 18:30 in New York (EST). Always specify timezone when analyzing user-facing time-of-day patterns.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Use Cases</h3>
      <p class="text-sm text-ink-secondary">Peak hour analysis, identifying slow periods, detecting unusual activity at odd hours, and time-bucketed metrics.</p>
    `,
    syntax: `// Shorthand (UTC)
{ $hour: "$timestamp" }
{ $minute: "$timestamp" }
{ $second: "$timestamp" }
{ $millisecond: "$timestamp" }

// Object form (with timezone)
{ $hour: { date: "$timestamp", timezone: "+05:30" } }`,
    examples: [
      {
        title: 'Peak hour analysis',
        description: 'Find the busiest hours for log entries',
        code: `db.logs.aggregate([
  { $group: {
      _id: { $hour: "$timestamp" },
      count: { $sum: 1 }
  } },
  { $sort: { count: -1 } },
  { $limit: 5 }
])`,
        result: `{ _id: 14, count: 12500 }   // 2 PM
{ _id: 10, count: 11800 }   // 10 AM
{ _id: 15, count: 11200 }   // 3 PM
{ _id: 11, count: 10900 }   // 11 AM
{ _id: 9,  count: 10100 }   // 9 AM`
      },
      {
        title: 'Bucket requests by 15-minute intervals',
        code: `db.logs.aggregate([
  { $project: {
      hourBucket: { $hour: "$timestamp" },
      minuteBucket: {
        $multiply: [
          { $floor: { $divide: [{ $minute: "$timestamp" }, 15] } },
          15
        ]
      }
  } },
  { $group: {
      _id: { h: "$hourBucket", m: "$minuteBucket" },
      count: { $sum: 1 }
  } }
])`,
        result: `{ _id: { h: 14, m: 0 },  count: 320 }  // 14:00-14:14
{ _id: { h: 14, m: 15 }, count: 285 }  // 14:15-14:29
{ _id: { h: 14, m: 30 }, count: 310 }  // 14:30-14:44
{ _id: { h: 14, m: 45 }, count: 295 }  // 14:45-14:59`
      }
    ],
    gotchas: [
      '$hour uses a 24-hour clock (0-23). There is no built-in AM/PM formatting -- use $cond to convert if needed.',
      'MongoDB stores millisecond precision. If you need microsecond or nanosecond precision, store those as separate numeric fields.',
      'Timezone offsets that are not whole hours (e.g., India "+05:30", Nepal "+05:45") shift both $hour AND $minute.',
      'Extracting $second from a Date created by $dateFromParts with no second specified always returns 0.',
    ],
    challenges: [
      { prompt: 'Find the busiest hour across all log entries', hint: 'Group by $hour of timestamp, sort by count descending, limit 1' },
      { prompt: 'Calculate average orders per hour of day', hint: 'Group by $hour of createdAt, use $sum for count' },
    ],
    starterCode: `// Time extraction\n// Find the busiest hours:\ndb.logs.aggregate([\n  { $group: {\n      _id: { $hour: "$timestamp" },\n      count: { $sum: 1 }\n  } },\n  { $sort: { count: -1 } }\n])`,
  },

  'query-language.expr-date.iso-calendar': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$isoWeek, $isoWeekYear, $isoDayOfWeek</h2>
      <p class="text-sm text-ink-secondary mb-4">The ISO 8601 week-date calendar assigns every day to a week number (1-53) within an ISO week year. This system is widely used in business reporting, especially in Europe.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">ISO Week Rules</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$isoDayOfWeek</code> -- 1 (Monday) to 7 (Sunday). Weeks start on Monday.</li>
        <li><code>$isoWeek</code> -- 1 to 53. Week 1 contains the first Thursday of the calendar year.</li>
        <li><code>$isoWeekYear</code> -- the year to which the ISO week belongs. Can differ from $year near year boundaries.</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Year Boundary Edge Case</h3>
      <p class="text-sm text-ink-secondary mb-4">Dec 31 might belong to ISO week 1 of the <em>next</em> year, and Jan 1-3 might belong to ISO week 52 or 53 of the <em>previous</em> year. Always use <code>$isoWeekYear</code> (not $year) when grouping by ISO week.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">vs Standard Calendar</h3>
      <p class="text-sm text-ink-secondary">$dayOfWeek: 1=Sunday, 7=Saturday. $isoDayOfWeek: 1=Monday, 7=Sunday. These are NOT interchangeable.</p>
    `,
    syntax: `// ISO week date extractors
{ $isoWeek: "$dateField" }          // 1-53
{ $isoWeekYear: "$dateField" }      // ISO year
{ $isoDayOfWeek: "$dateField" }     // 1 (Mon) - 7 (Sun)

// Object form with timezone
{ $isoWeek: { date: "$dateField", timezone: "Europe/Berlin" } }`,
    examples: [
      {
        title: 'Weekly sales report (ISO weeks)',
        code: `db.orders.aggregate([
  { $group: {
      _id: {
        isoYear: { $isoWeekYear: "$createdAt" },
        isoWeek: { $isoWeek: "$createdAt" }
      },
      revenue: { $sum: "$total" },
      orders: { $sum: 1 }
  } },
  { $sort: { "_id.isoYear": 1, "_id.isoWeek": 1 } }
])`,
        result: `{ _id: { isoYear: 2024, isoWeek: 10 }, revenue: 4250, orders: 42 }
{ _id: { isoYear: 2024, isoWeek: 11 }, revenue: 3890, orders: 38 }`
      },
      {
        title: 'Year boundary demonstration',
        description: 'Dec 31, 2024 is a Tuesday in ISO week 1 of 2025',
        code: `db.test.aggregate([
  { $project: {
      date: ISODate("2024-12-31"),
      calendarYear: { $year: ISODate("2024-12-31") },
      isoYear: { $isoWeekYear: ISODate("2024-12-31") },
      isoWeek: { $isoWeek: ISODate("2024-12-31") },
      isoDow: { $isoDayOfWeek: ISODate("2024-12-31") }
  } }
])`,
        result: `{
  calendarYear: 2024,  // calendar says 2024
  isoYear: 2025,       // ISO says 2025!
  isoWeek: 1,          // First week of ISO-2025
  isoDow: 2            // Tuesday
}`
      }
    ],
    gotchas: [
      '$isoWeekYear can differ from $year by 1 near year boundaries. ALWAYS pair $isoWeek with $isoWeekYear, never with $year.',
      '$isoDayOfWeek starts Monday=1, but $dayOfWeek starts Sunday=1. Mixing them in the same pipeline is a common bug.',
      'Some years have 53 ISO weeks (e.g., 2020). Do not assume max is 52.',
      '$dateToParts with iso8601: true returns isoWeekYear, isoWeek, isoDayOfWeek instead of year, month, day.',
    ],
    challenges: [
      { prompt: 'Group orders by ISO week number', hint: 'Use $isoWeekYear and $isoWeek in $group _id' },
      { prompt: 'Find which ISO day of the week has the most orders', hint: 'Group by $isoDayOfWeek, sort by count. 1=Monday.' },
    ],
    starterCode: `// ISO week calendar\ndb.orders.aggregate([\n  { $group: {\n      _id: {\n        isoYear: { $isoWeekYear: "$createdAt" },\n        week: { $isoWeek: "$createdAt" }\n      },\n      count: { $sum: 1 }\n  } },\n  { $sort: { "_id.isoYear": 1, "_id.week": 1 } }\n])`,
  },

  'query-language.expr-date.date-arithmetic': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateAdd, $dateSubtract, $dateDiff</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators perform date arithmetic directly in the aggregation pipeline. <code>$dateAdd</code> and <code>$dateSubtract</code> shift a date by a specified amount. <code>$dateDiff</code> calculates the difference between two dates in a chosen unit.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Supported Units</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>year</code>, <code>quarter</code>, <code>month</code>, <code>week</code>, <code>day</code></li>
        <li><code>hour</code>, <code>minute</code>, <code>second</code>, <code>millisecond</code></li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateDiff Behavior</h3>
      <p class="text-sm text-ink-secondary mb-4">$dateDiff truncates the result to whole units. The difference between March 1 and March 30 in "month" units is 0, not 0.97. It counts how many complete boundaries are crossed.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone and DST</h3>
      <p class="text-sm text-ink-secondary">The optional <code>timezone</code> parameter affects how month/day boundaries are calculated. During DST transitions, a "day" might be 23 or 25 hours. The <code>startOfWeek</code> parameter (in $dateDiff) controls which day starts a week.</p>
    `,
    syntax: `// $dateAdd
{ $dateAdd: {
    startDate: <dateExpr>,
    unit: <string>,
    amount: <numberExpr>,
    timezone: <tz>         // optional
} }

// $dateSubtract
{ $dateSubtract: {
    startDate: <dateExpr>,
    unit: <string>,
    amount: <numberExpr>,
    timezone: <tz>
} }

// $dateDiff
{ $dateDiff: {
    startDate: <dateExpr>,
    endDate: <dateExpr>,
    unit: <string>,
    timezone: <tz>,
    startOfWeek: <string>  // optional, for unit "week"
} }`,
    examples: [
      {
        title: 'Calculate account age in days',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      accountAgeDays: {
        $dateDiff: {
          startDate: "$joinedAt",
          endDate: "$$NOW",
          unit: "day"
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", accountAgeDays: 495 }
{ name: "Bob Kim", accountAgeDays: 220 }`
      },
      {
        title: 'Find orders placed in the last 30 days',
        code: `db.orders.aggregate([
  { $match: {
      $expr: {
        $gte: [
          "$createdAt",
          { $dateSubtract: {
              startDate: "$$NOW",
              unit: "day",
              amount: 30
          } }
        ]
      }
  } }
])`,
        result: `// Returns all orders from the last 30 days`
      },
      {
        title: 'Add 90-day warranty expiration',
        code: `db.orders.aggregate([
  { $project: {
      orderId: 1,
      warrantyExpires: {
        $dateAdd: {
          startDate: "$createdAt",
          unit: "day",
          amount: 90
        }
      }
  } }
])`,
        result: `{ orderId: "ORD-001", warrantyExpires: ISODate("2024-06-13T00:00:00Z") }`
      }
    ],
    gotchas: [
      '$dateDiff truncates to integers. 29 days difference in "month" unit returns 0, not 1. It counts completed boundary crossings.',
      '$dateAdd with unit "month" handles end-of-month by clamping: adding 1 month to Jan 31 gives Feb 28 (or 29 in leap years), not March 2.',
      '$$NOW returns the current timestamp at the start of pipeline execution. It is consistent within a single pipeline run.',
      'Negative amounts in $dateAdd work (equivalent to $dateSubtract) but harm readability. Prefer the explicit operator.',
    ],
    challenges: [
      { prompt: 'Find how many days ago each user joined', hint: 'Use $dateDiff with startDate: "$joinedAt", endDate: "$$NOW", unit: "day"' },
      { prompt: 'Find orders placed in the last 7 days', hint: 'Use $dateSubtract from $$NOW in a $match with $expr' },
    ],
    starterCode: `// Date arithmetic\n// How many days since each user joined?\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      daysAgo: {\n        $dateDiff: {\n          startDate: "$joinedAt",\n          endDate: "$$NOW",\n          unit: "day"\n        }\n      }\n  } }\n])`,
  },

  // ============================================================
  // EXPRESSIONS -- ARRAY (6 lessons)
  // ============================================================

  'query-language.expr-array.array-access': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$arrayElemAt, $first, $last, $slice</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators access specific elements or ranges within arrays in aggregation expressions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$arrayElemAt</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns the element at a specific index. Supports negative indexes: <code>-1</code> is the last element, <code>-2</code> is second-to-last.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$first & $last</h3>
      <p class="text-sm text-ink-secondary mb-4">Shorthand for the first and last elements. <code>$first</code> is equivalent to <code>{ $arrayElemAt: [arr, 0] }</code> and <code>$last</code> is <code>{ $arrayElemAt: [arr, -1] }</code>. Available as array expression operators since MongoDB 5.0.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$slice</h3>
      <p class="text-sm text-ink-secondary">Returns a subset of an array. Takes 2 or 3 arguments: the array, an optional position to start from, and the number of elements to return.</p>
    `,
    syntax: `// $arrayElemAt -- get element by index
{ $arrayElemAt: [ <array>, <index> ] }

// $first / $last -- first or last element
{ $first: <arrayExpr> }
{ $last: <arrayExpr> }

// $slice -- subarray
{ $slice: [ <array>, <n> ] }                // first n elements
{ $slice: [ <array>, <position>, <n> ] }    // n elements from position`,
    examples: [
      {
        title: 'Get the first and last tag',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      firstTag: { $arrayElemAt: ["$tags", 0] },
      lastTag: { $arrayElemAt: ["$tags", -1] }
  } }
])`,
        result: `{ name: "Alice Chen", firstTag: "developer", lastTag: "lead" }`
      },
      {
        title: 'Using $first and $last (5.0+)',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      firstTag: { $first: "$tags" },
      lastTag: { $last: "$tags" }
  } }
])`,
        result: `{ name: "Alice Chen", firstTag: "developer", lastTag: "lead" }`
      },
      {
        title: 'Slice the first 2 scores',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      topTwo: { $slice: ["$scores", 2] },
      lastTwo: { $slice: ["$scores", -2] }
  } }
])`,
        result: `{ name: "Alice Chen", topTwo: [88, 92], lastTwo: [92, 76] }`
      }
    ],
    gotchas: [
      '$arrayElemAt returns null (not an error) if the index is out of bounds. This can silently hide bugs.',
      '$first and $last as array expression operators (MongoDB 5.0+) are different from $first/$last as accumulator operators in $group. Context matters.',
      '$slice with a negative position counts from the end: $slice: [arr, -3, 2] starts 3 from the end and takes 2 elements.',
      'All these operators return null if the input is not an array or is missing. They do NOT throw errors.',
    ],
    challenges: [
      { prompt: 'Get the second score for each user', hint: 'Use $arrayElemAt with index 1 on the scores array' },
      { prompt: 'Get the last 2 tags for each user', hint: 'Use $slice with a negative count: { $slice: ["$tags", -2] }' },
    ],
    starterCode: `// Array access operators\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      firstTag: { $arrayElemAt: ["$tags", 0] },\n      lastTag: { $arrayElemAt: ["$tags", -1] }\n  } }\n])`,
  },

  'query-language.expr-array.array-object-convert': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$arrayToObject & $objectToArray</h2>
      <p class="text-sm text-ink-secondary mb-4">These operators convert between arrays and objects, enabling dynamic field manipulation that is otherwise impossible in MongoDB aggregation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$objectToArray</h3>
      <p class="text-sm text-ink-secondary mb-4">Converts an object into an array of <code>{ k: "fieldName", v: fieldValue }</code> pairs. This is the only way to iterate over an object's keys dynamically in aggregation.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$arrayToObject</h3>
      <p class="text-sm text-ink-secondary mb-4">Converts an array of key-value pairs back into an object. Accepts two formats: <code>[{ k: "key", v: "value" }]</code> or <code>[["key", "value"]]</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Power Pattern</h3>
      <p class="text-sm text-ink-secondary">$objectToArray -> $filter/$map -> $arrayToObject lets you dynamically rename, filter, or transform fields without knowing field names at pipeline-write time.</p>
    `,
    syntax: `// Object -> Array of {k, v} pairs
{ $objectToArray: <objectExpr> }

// Array of {k,v} or [[k,v]] -> Object
{ $arrayToObject: <arrayExpr> }`,
    examples: [
      {
        title: 'List all fields in a document dynamically',
        code: `db.users.aggregate([
  { $project: {
      fields: { $objectToArray: "$$ROOT" }
  } },
  { $project: {
      fieldNames: "$fields.k"
  } }
])`,
        result: `{ fieldNames: ["_id", "name", "age", "email", "tags", "address", "scores", "joinedAt", "active"] }`
      },
      {
        title: 'Build an object from key-value pairs',
        code: `db.settings.aggregate([
  { $project: {
      config: {
        $arrayToObject: [
          ["theme", "dark"],
          ["lang", "en"],
          ["notifications", true]
        ]
      }
  } }
])`,
        result: `{ config: { theme: "dark", lang: "en", notifications: true } }`
      },
      {
        title: 'Remove null-valued fields dynamically',
        code: `db.users.aggregate([
  { $project: {
      cleaned: {
        $arrayToObject: {
          $filter: {
            input: { $objectToArray: "$$ROOT" },
            cond: { $ne: ["$$this.v", null] }
          }
        }
      }
  } }
])`,
        result: `// Original: { name: "Alice", phone: null, email: "a@b.com" }
// Cleaned:  { name: "Alice", email: "a@b.com" }`
      }
    ],
    gotchas: [
      '$arrayToObject requires either [{k,v}] or [[k,v]] format. Mixing formats or using wrong key names (e.g., "key"/"value" instead of "k"/"v") returns an error.',
      'If multiple entries share the same key in $arrayToObject, the last one wins. No duplicate-key error is thrown.',
      '$objectToArray on $$ROOT includes _id. Filter it out if you do not want it: { $ne: ["$$this.k", "_id"] }.',
      'These are aggregation-only operators. There is no query-language equivalent for find().',
    ],
    challenges: [
      { prompt: 'List all field names in user documents', hint: 'Use $objectToArray on $$ROOT, then project the "k" field' },
      { prompt: 'Count the number of fields each user has', hint: 'Use $objectToArray then $size on the result' },
    ],
    starterCode: `// $objectToArray and $arrayToObject\n// See all fields in a document:\ndb.users.aggregate([\n  { $project: {\n      fields: { $objectToArray: "$$ROOT" }\n  } },\n  { $limit: 1 }\n])`,
  },

  'query-language.expr-array.set-operations': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Set Operations</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides set operators that treat arrays as mathematical sets (ignoring duplicates and order). These are powerful for comparing and combining tag lists, permission arrays, and similar data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Combination Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$setUnion</code> -- merges arrays, removing duplicates</li>
        <li><code>$setIntersection</code> -- elements present in ALL input arrays</li>
        <li><code>$setDifference</code> -- elements in the first array but not the second</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Comparison Operators</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$setEquals</code> -- true if arrays contain the same elements (order-independent)</li>
        <li><code>$setIsSubset</code> -- true if all elements of the first array are in the second</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Boolean Operators on Arrays</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$anyElementTrue</code> -- true if any element is truthy</li>
        <li><code>$allElementsTrue</code> -- true if every element is truthy</li>
      </ul>
    `,
    syntax: `// Combination
{ $setUnion: [ <array1>, <array2>, ... ] }
{ $setIntersection: [ <array1>, <array2>, ... ] }
{ $setDifference: [ <array1>, <array2> ] }    // only 2 arrays

// Comparison
{ $setEquals: [ <array1>, <array2>, ... ] }
{ $setIsSubset: [ <array1>, <array2> ] }

// Boolean
{ $anyElementTrue: [ <arrayExpr> ] }
{ $allElementsTrue: [ <arrayExpr> ] }`,
    examples: [
      {
        title: 'Find common tags between users',
        code: `db.users.aggregate([
  { $match: { name: { $in: ["Alice Chen", "Bob Kim"] } } },
  { $group: {
      _id: null,
      allTags: { $push: "$tags" }
  } },
  { $project: {
      common: {
        $setIntersection: [
          { $arrayElemAt: ["$allTags", 0] },
          { $arrayElemAt: ["$allTags", 1] }
        ]
      }
  } }
])`,
        result: `{ common: ["developer"] }`
      },
      {
        title: 'Merge and deduplicate tags',
        code: `db.users.aggregate([
  { $project: {
      combined: {
        $setUnion: [
          "$tags",
          ["reviewer", "developer"]
        ]
      }
  } }
])`,
        result: `// tags: ["developer", "lead"]
// combined: ["developer", "lead", "reviewer"]  // no duplicate "developer"`
      },
      {
        title: 'Find tags unique to user vs required set',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      missingRequired: {
        $setDifference: [
          ["admin", "developer", "reviewer"],
          "$tags"
        ]
      }
  } }
])`,
        result: `{ name: "Alice Chen", missingRequired: ["admin", "reviewer"] }`
      }
    ],
    gotchas: [
      '$setDifference takes exactly 2 arrays and is NOT commutative: A - B !== B - A.',
      'Set operators flatten nested arrays only one level. [[1,2], [3]] is treated as two elements, not three.',
      'Duplicate values within a single array are collapsed: $setUnion of [1,1,2] and [2,3] returns [1,2,3].',
      '$setEquals compares content regardless of order: [1,2,3] $setEquals [3,1,2] is true.',
    ],
    challenges: [
      { prompt: 'Find the union of all user tags with ["tester", "reviewer"]', hint: 'Use $setUnion: ["$tags", ["tester", "reviewer"]]' },
      { prompt: 'Check which users have tags that are a subset of ["developer", "admin", "lead"]', hint: 'Use $setIsSubset: ["$tags", ["developer", "admin", "lead"]]' },
    ],
    starterCode: `// Set operations on arrays\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      tags: 1,\n      merged: { $setUnion: ["$tags", ["reviewer", "tester"]] }\n  } }\n])`,
  },

  'query-language.expr-array.filter-map-reduce': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$filter, $map, $reduce</h2>
      <p class="text-sm text-ink-secondary mb-4">These are the core array transformation operators. They give you functional-programming-style iteration over arrays directly in aggregation pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$filter</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns a subset of elements that match a condition. The <code>as</code> variable (default <code>"this"</code>) represents each element during evaluation. Optionally <code>limit</code> caps the number of results.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$map</h3>
      <p class="text-sm text-ink-secondary mb-4">Transforms every element, returning a new array of the same length. The <code>in</code> expression defines the transformation applied to each element (referenced by <code>$$this</code> or a custom <code>as</code> variable).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$reduce</h3>
      <p class="text-sm text-ink-secondary">Iterates over an array and accumulates a single result. You define <code>initialValue</code> and an <code>in</code> expression that combines <code>$$value</code> (accumulator) and <code>$$this</code> (current element).</p>
    `,
    syntax: `// $filter
{ $filter: {
    input: <arrayExpr>,
    as: <string>,         // optional, default "this"
    cond: <boolExpr>,
    limit: <numberExpr>   // optional, MongoDB 5.0+
} }

// $map
{ $map: {
    input: <arrayExpr>,
    as: <string>,         // optional, default "this"
    in: <expr>            // transformation per element
} }

// $reduce
{ $reduce: {
    input: <arrayExpr>,
    initialValue: <expr>,
    in: <expr>            // uses $$value and $$this
} }`,
    examples: [
      {
        title: 'Filter scores above 80',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      highScores: {
        $filter: {
          input: "$scores",
          as: "s",
          cond: { $gte: ["$$s", 80] }
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", highScores: [88, 92] }
// Original scores: [88, 92, 76] -- 76 was filtered out`
      },
      {
        title: 'Map scores to letter grades',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      grades: {
        $map: {
          input: "$scores",
          as: "s",
          in: {
            $switch: {
              branches: [
                { case: { $gte: ["$$s", 90] }, then: "A" },
                { case: { $gte: ["$$s", 80] }, then: "B" },
                { case: { $gte: ["$$s", 70] }, then: "C" }
              ],
              default: "F"
            }
          }
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", grades: ["B", "A", "C"] }`
      },
      {
        title: 'Reduce to calculate total',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      totalScore: {
        $reduce: {
          input: "$scores",
          initialValue: 0,
          in: { $add: ["$$value", "$$this"] }
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", totalScore: 256 }
// 88 + 92 + 76 = 256`
      }
    ],
    gotchas: [
      '$filter returns an empty array [] (not null) when no elements match. Check with $size or $gt: [{ $size: ... }, 0].',
      '$map always returns an array of the same length as the input. To both transform and filter, apply $filter first, then $map.',
      '$reduce\'s $$value is the accumulator (starts as initialValue), $$this is the current element. Mixing them up produces wrong results.',
      'Deeply nested $filter/$map/$reduce can be hard to read. Consider using $unwind -> transform -> $group as an alternative for complex cases.',
    ],
    challenges: [
      { prompt: 'Filter user scores to only keep those above 85', hint: 'Use $filter with cond: { $gt: ["$$this", 85] }' },
      { prompt: 'Use $reduce to sum all scores for each user', hint: 'initialValue: 0, in: { $add: ["$$value", "$$this"] }' },
    ],
    starterCode: `// $filter, $map, $reduce\n// Filter scores above 80:\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      highScores: {\n        $filter: {\n          input: "$scores",\n          as: "s",\n          cond: { $gte: ["$$s", 80] }\n        }\n      }\n  } }\n])`,
  },

  'query-language.expr-array.array-utils': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$concatArrays, $in, $isArray, $size, $reverseArray, $zip</h2>
      <p class="text-sm text-ink-secondary mb-4">These utility operators handle common array tasks: concatenation, membership testing, type checking, sizing, reversing, and parallel zipping.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Concatenation & Membership</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$concatArrays</code> -- joins two or more arrays end-to-end (preserves duplicates, unlike $setUnion)</li>
        <li><code>$in</code> -- tests if a value exists in an array (aggregation version of $in query operator)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Inspection</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$isArray</code> -- returns true if the expression resolves to an array</li>
        <li><code>$size</code> -- returns the number of elements in an array</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Transformation</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>$reverseArray</code> -- reverses element order</li>
        <li><code>$zip</code> -- transposes multiple arrays into an array of paired sub-arrays</li>
      </ul>
    `,
    syntax: `{ $concatArrays: [ <array1>, <array2>, ... ] }
{ $in: [ <value>, <arrayExpr> ] }
{ $isArray: <expr> }
{ $size: <arrayExpr> }
{ $reverseArray: <arrayExpr> }
{ $zip: {
    inputs: [ <array1>, <array2>, ... ],
    useLongestLength: <bool>,      // optional, default false
    defaults: [ <default1>, ... ]  // optional, fill values
} }`,
    examples: [
      {
        title: 'Concatenate tags with extra labels',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      allLabels: {
        $concatArrays: ["$tags", ["verified", "active"]]
      }
  } }
])`,
        result: `{ name: "Alice Chen", allLabels: ["developer", "lead", "verified", "active"] }`
      },
      {
        title: 'Check membership and count',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      isDeveloper: { $in: ["developer", "$tags"] },
      tagCount: { $size: "$tags" },
      isTagsArray: { $isArray: "$tags" }
  } }
])`,
        result: `{ name: "Alice Chen", isDeveloper: true, tagCount: 2, isTagsArray: true }`
      },
      {
        title: 'Zip parallel arrays together',
        code: `db.surveys.aggregate([
  { $project: {
      paired: {
        $zip: {
          inputs: [
            ["Q1", "Q2", "Q3"],
            "$answers"
          ]
        }
      }
  } }
])`,
        result: `// answers: [5, 3, 4]
{ paired: [["Q1", 5], ["Q2", 3], ["Q3", 4]] }`
      }
    ],
    gotchas: [
      '$concatArrays preserves duplicates. Use $setUnion if you need deduplication.',
      '$size in aggregation ($size: "$arr") is different from the $size query operator ({ field: { $size: 2 } }). The aggregation version returns a number; the query version matches exact length.',
      '$in in aggregation is { $in: [value, array] }. The query operator $in is { field: { $in: [val1, val2] } }. Argument order is different.',
      '$zip with useLongestLength:false (default) truncates to the shortest array. Elements from longer arrays are silently dropped.',
    ],
    challenges: [
      { prompt: 'Find users who have "admin" in their tags', hint: 'Use $in: ["admin", "$tags"] in a $match with $expr' },
      { prompt: 'Get the number of tags each user has', hint: 'Use $size: "$tags" in a $project' },
    ],
    starterCode: `// Array utilities\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      tagCount: { $size: "$tags" },\n      isDeveloper: { $in: ["developer", "$tags"] }\n  } }\n])`,
  },

  'query-language.expr-array.array-advanced': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$range, $indexOfArray, $sortArray</h2>
      <p class="text-sm text-ink-secondary mb-4">Advanced array operators for generating sequences, searching for element positions, and sorting arrays in place.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$range</h3>
      <p class="text-sm text-ink-secondary mb-4">Generates an array of integers from <code>start</code> (inclusive) to <code>end</code> (exclusive) with an optional <code>step</code>. Useful for creating index sequences or numeric ranges without external data.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$indexOfArray</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns the index of the first occurrence of a value in an array, or <code>-1</code> if not found. Optionally search within a specific range using <code>start</code> and <code>end</code> parameters.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$sortArray (MongoDB 5.2+)</h3>
      <p class="text-sm text-ink-secondary">Sorts an array in place. For arrays of simple values, sort by the value itself. For arrays of objects, sort by a field within each object. Supports ascending (1) and descending (-1) order.</p>
    `,
    syntax: `// $range -- generate integer sequence
{ $range: [ <start>, <end>, <step> ] }    // step is optional, default 1

// $indexOfArray -- find element position
{ $indexOfArray: [ <array>, <value>, <start>, <end> ] }
// start and end are optional

// $sortArray (5.2+) -- sort in place
{ $sortArray: {
    input: <arrayExpr>,
    sortBy: <sortSpec>     // 1 for asc, -1 for desc, or { field: 1 }
} }`,
    examples: [
      {
        title: 'Generate a range of numbers',
        code: `db.test.aggregate([
  { $project: {
      sequence: { $range: [0, 10, 2] }
  } }
])`,
        result: `{ sequence: [0, 2, 4, 6, 8] }
// Start 0 (inclusive), end 10 (exclusive), step 2`
      },
      {
        title: 'Find position of a tag',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      devIndex: {
        $indexOfArray: ["$tags", "developer"]
      },
      adminIndex: {
        $indexOfArray: ["$tags", "admin"]
      }
  } }
])`,
        result: `{ name: "Alice Chen", devIndex: 0, adminIndex: -1 }
// "developer" is at index 0, "admin" not found`
      },
      {
        title: 'Sort scores descending',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      sortedScores: {
        $sortArray: { input: "$scores", sortBy: -1 }
      }
  } }
])`,
        result: `{ name: "Alice Chen", sortedScores: [92, 88, 76] }`
      }
    ],
    gotchas: [
      '$range only generates integers. For float sequences, use $map on an integer range with $divide.',
      '$range end is exclusive: $range: [1, 5] returns [1,2,3,4], not [1,2,3,4,5].',
      '$indexOfArray returns -1 for not found, but returns null if the array argument itself is null or missing. Check for both.',
      '$sortArray does not modify the original document. It returns a new sorted array in the pipeline output only.',
    ],
    challenges: [
      { prompt: 'Sort each user\'s scores in ascending order', hint: 'Use $sortArray: { input: "$scores", sortBy: 1 }' },
      { prompt: 'Find the index of "lead" in each user\'s tags', hint: 'Use $indexOfArray: ["$tags", "lead"]' },
    ],
    starterCode: `// Advanced array operators\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      sortedScores: {\n        $sortArray: { input: "$scores", sortBy: -1 }\n      }\n  } }\n])`,
  },

  // ============================================================
  // EXPRESSIONS -- CONDITIONAL & ACCUMULATOR (6 lessons)
  // ============================================================

  'query-language.expr-conditional.branching': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$cond, $ifNull, $switch</h2>
      <p class="text-sm text-ink-secondary mb-4">Conditional operators let you add if/else logic directly in aggregation expressions, choosing different output values based on conditions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$cond</h3>
      <p class="text-sm text-ink-secondary mb-4">A ternary operator (if/then/else). Evaluates the <code>if</code> expression; if truthy, returns <code>then</code>; otherwise returns <code>else</code>. Both branches must be provided.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$ifNull</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns the first non-null, non-missing expression from a list. Think of it as a coalesce function. In its simplest form, it provides a default value for missing or null fields.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$switch</h3>
      <p class="text-sm text-ink-secondary">A multi-branch conditional (like switch/case). Evaluates each <code>case</code> in order and returns the <code>then</code> of the first match. An optional <code>default</code> handles the fall-through case.</p>
    `,
    syntax: `// $cond (ternary)
{ $cond: { if: <boolExpr>, then: <trueExpr>, else: <falseExpr> } }
// or shorthand array form:
{ $cond: [ <boolExpr>, <trueExpr>, <falseExpr> ] }

// $ifNull (coalesce)
{ $ifNull: [ <expr1>, <expr2>, ..., <fallback> ] }

// $switch (multi-branch)
{ $switch: {
    branches: [
      { case: <boolExpr>, then: <expr> },
      { case: <boolExpr>, then: <expr> }
    ],
    default: <expr>    // optional
} }`,
    examples: [
      {
        title: 'Classify users as active or inactive',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      status: {
        $cond: {
          if: "$active",
          then: "Active",
          else: "Inactive"
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", status: "Active" }
{ name: "Frank Lee", status: "Inactive" }`
      },
      {
        title: 'Provide default for missing field',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      displayName: { $ifNull: ["$nickname", "$name", "Anonymous"] }
  } }
])`,
        result: `// If nickname exists, use it; else name; else "Anonymous"
{ name: "Alice Chen", displayName: "Alice Chen" }`
      },
      {
        title: 'Categorize by age range',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      ageGroup: {
        $switch: {
          branches: [
            { case: { $lt: ["$age", 25] }, then: "Young" },
            { case: { $lt: ["$age", 35] }, then: "Mid" },
            { case: { $lt: ["$age", 50] }, then: "Senior" }
          ],
          default: "Veteran"
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", ageGroup: "Mid" }      // age 28
{ name: "Ivan Petrov", ageGroup: "Senior" }  // age 42`
      }
    ],
    gotchas: [
      '$cond requires BOTH then and else. There is no "if without else" -- you must provide a value for the false case (use null or "$$REMOVE" to drop the field).',
      '$switch without a default throws an error if no case matches. Always include a default unless you are certain one case will always match.',
      '$ifNull treats both null values AND missing fields as null. It does NOT treat false, 0, or "" as null.',
      'Nested $cond is possible but hard to read. Prefer $switch for more than two branches.',
    ],
    challenges: [
      { prompt: 'Label each user as "Active" or "Inactive" based on their active field', hint: 'Use $cond: { if: "$active", then: "Active", else: "Inactive" }' },
      { prompt: 'Create age categories: under 30 = "Junior", 30-39 = "Mid", 40+ = "Senior"', hint: 'Use $switch with $lt comparisons on "$age"' },
    ],
    starterCode: `// Conditional operators\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      status: {\n        $cond: {\n          if: "$active",\n          then: "Active",\n          else: "Inactive"\n        }\n      }\n  } }\n])`,
  },

  'query-language.expr-conditional.basic-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$sum, $avg, $count in $group</h2>
      <p class="text-sm text-ink-secondary mb-4">Accumulators are operators that process multiple documents within a <code>$group</code> stage, producing a single aggregated value per group. These three are the most commonly used.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$sum</h3>
      <p class="text-sm text-ink-secondary mb-4">Adds numeric values. Use <code>{ $sum: 1 }</code> to count documents in each group. Use <code>{ $sum: "$field" }</code> to total a numeric field. Non-numeric values are ignored.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$avg</h3>
      <p class="text-sm text-ink-secondary mb-4">Calculates the arithmetic mean. Non-numeric values and missing fields are excluded from both the numerator and denominator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$count</h3>
      <p class="text-sm text-ink-secondary">MongoDB 5.0+ introduced <code>$count: {}</code> as a cleaner alternative to <code>{ $sum: 1 }</code>. It simply counts the documents in each group.</p>
    `,
    syntax: `// In $group stage
{ $group: {
    _id: <groupByExpr>,
    totalAmount: { $sum: "$amount" },      // sum a field
    docCount: { $sum: 1 },                 // count docs
    avgAge: { $avg: "$age" },              // average
    n: { $count: {} }                      // count (5.0+)
} }

// In $setWindowFields (5.0+)
{ $setWindowFields: {
    sortBy: { date: 1 },
    output: {
      runningTotal: { $sum: "$amount", window: { documents: ["unbounded", "current"] } }
    }
} }`,
    examples: [
      {
        title: 'Revenue by status',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$status",
      totalRevenue: { $sum: "$total" },
      orderCount: { $sum: 1 },
      avgOrderValue: { $avg: "$total" }
  } }
])`,
        result: `{ _id: "shipped", totalRevenue: 12500, orderCount: 45, avgOrderValue: 277.78 }
{ _id: "pending", totalRevenue: 3200, orderCount: 12, avgOrderValue: 266.67 }
{ _id: "delivered", totalRevenue: 28900, orderCount: 103, avgOrderValue: 280.58 }`
      },
      {
        title: 'Count users per role',
        code: `db.users.aggregate([
  { $group: {
      _id: "$role",
      count: { $count: {} }
  } },
  { $sort: { count: -1 } }
])`,
        result: `{ _id: "user", count: 5 }
{ _id: "admin", count: 3 }
{ _id: "developer", count: 2 }`
      },
      {
        title: 'Conditional sum',
        description: 'Sum only orders above $100',
        code: `db.orders.aggregate([
  { $group: {
      _id: null,
      bigOrderTotal: {
        $sum: {
          $cond: [{ $gte: ["$total", 100] }, "$total", 0]
        }
      }
  } }
])`,
        result: `{ _id: null, bigOrderTotal: 38200 }`
      }
    ],
    gotchas: [
      '$sum ignores non-numeric values silently. If "$total" is a string on some documents, those documents contribute 0 to the sum without any error.',
      '$avg also ignores non-numeric values but adjusts the count accordingly. 3 docs with values [10, "n/a", 20] gives avg = 15 (not 10).',
      '$count: {} takes no arguments. Writing $count: "$field" is invalid and will error.',
      'In MongoDB 5.0+, $sum, $avg, and $count can also be used as window function accumulators in $setWindowFields.',
    ],
    challenges: [
      { prompt: 'Calculate total revenue across all orders', hint: 'db.orders.aggregate([{ $group: { _id: null, total: { $sum: "$total" } } }])' },
      { prompt: 'Find the average age of users grouped by role', hint: 'Group by "$role", use $avg: "$age"' },
    ],
    starterCode: `// Basic accumulators: $sum, $avg, $count\ndb.orders.aggregate([\n  { $group: {\n      _id: "$status",\n      totalRevenue: { $sum: "$total" },\n      count: { $sum: 1 },\n      avgValue: { $avg: "$total" }\n  } }\n])`,
  },

  'query-language.expr-conditional.group-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$first, $last, $push, $addToSet in $group</h2>
      <p class="text-sm text-ink-secondary mb-4">These accumulators collect or select values from documents within each group. They are essential for building arrays from grouped data and picking representative documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$first & $last</h3>
      <p class="text-sm text-ink-secondary mb-4">Return the first or last value encountered in each group. Their behavior depends on document order -- use a preceding <code>$sort</code> stage to make these deterministic.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$push</h3>
      <p class="text-sm text-ink-secondary mb-4">Appends each value to an array, including duplicates. The result array preserves insertion order. This can produce very large arrays if the group has many documents.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$addToSet</h3>
      <p class="text-sm text-ink-secondary">Like $push but deduplicates values. Order is not guaranteed. Good for collecting unique tags, categories, or IDs.</p>
    `,
    syntax: `{ $group: {
    _id: <groupByExpr>,
    firstItem: { $first: "$field" },      // first value in group
    lastItem: { $last: "$field" },        // last value in group
    allValues: { $push: "$field" },       // array with dupes
    uniqueValues: { $addToSet: "$field" } // array without dupes
} }`,
    examples: [
      {
        title: 'Most recent order per user',
        description: 'Sort by date first, then $first picks the latest',
        code: `db.orders.aggregate([
  { $sort: { createdAt: -1 } },
  { $group: {
      _id: "$userId",
      latestOrder: { $first: "$total" },
      latestDate: { $first: "$createdAt" }
  } }
])`,
        result: `{ _id: "u001", latestOrder: 129.99, latestDate: ISODate("2024-03-15") }
{ _id: "u002", latestOrder: 59.99, latestDate: ISODate("2024-03-14") }`
      },
      {
        title: 'Collect all order totals per user',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$userId",
      orderTotals: { $push: "$total" },
      statuses: { $addToSet: "$status" }
  } }
])`,
        result: `{
  _id: "u001",
  orderTotals: [49.99, 129.99, 49.99],   // duplicates kept
  statuses: ["pending", "shipped"]         // duplicates removed
}`
      },
      {
        title: 'Build subdocuments with $push',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$userId",
      orders: {
        $push: {
          total: "$total",
          status: "$status",
          date: "$createdAt"
        }
      }
  } }
])`,
        result: `{
  _id: "u001",
  orders: [
    { total: 49.99, status: "pending", date: ISODate("2024-03-10") },
    { total: 129.99, status: "shipped", date: ISODate("2024-03-15") }
  ]
}`
      }
    ],
    gotchas: [
      '$first and $last without a preceding $sort give arbitrary results because MongoDB does not guarantee document order within a group.',
      '$push with $$ROOT pushes entire documents into an array. On large groups this can exceed the 16MB document size limit.',
      '$addToSet compares values using strict equality. { a: 1 } and { a: 1 } are considered equal, but { a: 1, b: 2 } and { b: 2, a: 1 } are NOT (field order matters for BSON comparison).',
      '$push preserves order but $addToSet does not. If you need unique values in a specific order, use $push then $setUnion or a manual dedup.',
    ],
    challenges: [
      { prompt: 'Collect all unique order statuses across the entire collection', hint: 'Group with _id: null, use $addToSet: "$status"' },
      { prompt: 'Get each user\'s first and last order total (sort by createdAt first)', hint: 'Sort by createdAt ascending, then $group with $first and $last on "$total"' },
    ],
    starterCode: `// Group accumulators\ndb.orders.aggregate([\n  { $sort: { createdAt: 1 } },\n  { $group: {\n      _id: "$userId",\n      first: { $first: "$total" },\n      last: { $last: "$total" },\n      all: { $push: "$total" }\n  } }\n])`,
  },

  'query-language.expr-conditional.statistical': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$stdDevPop, $stdDevSamp, $min, $max in $group</h2>
      <p class="text-sm text-ink-secondary mb-4">These accumulators compute statistical measures within each group: extremes ($min, $max) and variability ($stdDevPop, $stdDevSamp).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$min & $max</h3>
      <p class="text-sm text-ink-secondary mb-4">Return the minimum and maximum values in each group. They work on numbers, strings, dates, and other comparable types using BSON comparison order.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$stdDevPop</h3>
      <p class="text-sm text-ink-secondary mb-4">Population standard deviation. Use when you have ALL the data (the entire population). Divides by N.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$stdDevSamp</h3>
      <p class="text-sm text-ink-secondary">Sample standard deviation. Use when your group is a sample from a larger population. Divides by N-1 (Bessel's correction). Returns null for groups with fewer than 2 values.</p>
    `,
    syntax: `{ $group: {
    _id: <groupByExpr>,
    minVal: { $min: "$field" },
    maxVal: { $max: "$field" },
    popStdDev: { $stdDevPop: "$field" },
    sampleStdDev: { $stdDevSamp: "$field" }
} }`,
    examples: [
      {
        title: 'Order value statistics by status',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$status",
      minOrder: { $min: "$total" },
      maxOrder: { $max: "$total" },
      avgOrder: { $avg: "$total" },
      stdDev: { $stdDevPop: "$total" }
  } }
])`,
        result: `{
  _id: "shipped",
  minOrder: 19.99,
  maxOrder: 599.99,
  avgOrder: 277.78,
  stdDev: 145.32
}`
      },
      {
        title: '$min/$max with dates',
        description: 'Find earliest and latest order per user',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$userId",
      firstOrder: { $min: "$createdAt" },
      lastOrder: { $max: "$createdAt" }
  } }
])`,
        result: `{
  _id: "u001",
  firstOrder: ISODate("2024-01-10"),
  lastOrder: ISODate("2024-03-15")
}`
      },
      {
        title: 'Population vs sample standard deviation',
        code: `db.users.aggregate([
  { $group: {
      _id: "$role",
      count: { $sum: 1 },
      popSD: { $stdDevPop: "$age" },
      sampSD: { $stdDevSamp: "$age" }
  } }
])`,
        result: `// For a group of size 3 with ages [25, 30, 35]:
// popSD:  4.08  (divide by 3)
// sampSD: 5.00  (divide by 2 = N-1)`
      }
    ],
    gotchas: [
      '$stdDevSamp returns null for groups with only 1 document (cannot compute sample variance from a single value).',
      '$min and $max use BSON comparison order. Strings compare lexicographically: "9" > "10" because "9" > "1". Be careful with stringified numbers.',
      '$min and $max ignore null and missing values. A group where all values are null returns null.',
      'For $stdDevPop and $stdDevSamp, non-numeric values are silently ignored. A group with mixed types may produce a misleading standard deviation.',
    ],
    challenges: [
      { prompt: 'Find the min and max order total across all orders', hint: 'Group with _id: null, use $min and $max on "$total"' },
      { prompt: 'Calculate the standard deviation of user ages by role', hint: 'Group by "$role", use $stdDevPop: "$age"' },
    ],
    starterCode: `// Statistical accumulators\ndb.orders.aggregate([\n  { $group: {\n      _id: "$status",\n      min: { $min: "$total" },\n      max: { $max: "$total" },\n      stddev: { $stdDevPop: "$total" }\n  } }\n])`,
  },

  'query-language.expr-conditional.custom-accumulators': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$accumulator -- Custom JavaScript Accumulators</h2>
      <p class="text-sm text-ink-secondary mb-4">When built-in accumulators ($sum, $avg, etc.) are not enough, <code>$accumulator</code> lets you write custom aggregation logic in JavaScript. It runs server-side and supports distributed execution across shards.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Four Functions</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li><code>init</code> -- initializes the accumulator state (runs once per group)</li>
        <li><code>accumulate</code> -- processes each document, updating the state</li>
        <li><code>merge</code> -- combines partial results from different shards or batches</li>
        <li><code>finalize</code> -- (optional) transforms the final state into the output value</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When to Use</h3>
      <p class="text-sm text-ink-secondary mb-4">Weighted averages, custom percentile calculations, mode (most frequent value), or any accumulation pattern not covered by built-in operators.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Performance Warning</h3>
      <p class="text-sm text-ink-secondary">JavaScript execution is significantly slower than native operators. Use $accumulator only when no combination of built-in accumulators can achieve the result.</p>
    `,
    syntax: `{ $accumulator: {
    init: <codeString>,           // function() { return initialState; }
    initArgs: <arrayExpr>,        // optional args passed to init
    accumulate: <codeString>,     // function(state, val1, val2, ...) { ... return newState; }
    accumulateArgs: [ <expr> ],   // fields passed to accumulate
    merge: <codeString>,          // function(state1, state2) { ... return mergedState; }
    finalize: <codeString>,       // optional: function(state) { return result; }
    lang: "js"                    // always "js"
} }`,
    examples: [
      {
        title: 'Weighted average (custom)',
        description: 'Calculate weighted average score where weight is the order total',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$userId",
      weightedAvg: {
        $accumulator: {
          init: function() { return { sum: 0, weight: 0 }; },
          accumulate: function(state, score, weight) {
            return {
              sum: state.sum + (score * weight),
              weight: state.weight + weight
            };
          },
          accumulateArgs: ["$rating", "$total"],
          merge: function(s1, s2) {
            return {
              sum: s1.sum + s2.sum,
              weight: s1.weight + s2.weight
            };
          },
          finalize: function(state) {
            return state.weight > 0
              ? state.sum / state.weight
              : 0;
          },
          lang: "js"
        }
      }
  } }
])`,
        result: `{ _id: "u001", weightedAvg: 4.2 }`
      },
      {
        title: 'Find the mode (most frequent value)',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$userId",
      modeStatus: {
        $accumulator: {
          init: function() { return {}; },
          accumulate: function(state, val) {
            state[val] = (state[val] || 0) + 1;
            return state;
          },
          accumulateArgs: ["$status"],
          merge: function(s1, s2) {
            for (var k in s2) s1[k] = (s1[k] || 0) + s2[k];
            return s1;
          },
          finalize: function(state) {
            var max = 0, mode = null;
            for (var k in state) {
              if (state[k] > max) { max = state[k]; mode = k; }
            }
            return mode;
          },
          lang: "js"
        }
      }
  } }
])`,
        result: `{ _id: "u001", modeStatus: "shipped" }`
      }
    ],
    gotchas: [
      'The merge function is REQUIRED even on non-sharded deployments. MongoDB may split group processing into batches internally.',
      'JavaScript accumulators run in the SpiderMonkey engine, not V8. Some modern JS syntax may not be available.',
      '$accumulator is 5-10x slower than native accumulators. Always check if a combination of $cond, $sum, $push, and $reduce can solve it first.',
      'init, accumulate, merge, and finalize are strings of JS code (or function references). The state must be serializable -- no closures or external references.',
    ],
    challenges: [
      { prompt: 'Count documents per status using a custom $accumulator (practice exercise)', hint: 'init: return 0, accumulate: return state + 1, merge: return s1 + s2' },
      { prompt: 'Find the total order value per user using built-in $sum (compare speed)', hint: 'db.orders.aggregate([{ $group: { _id: "$userId", total: { $sum: "$total" } } }])' },
    ],
    starterCode: `// Custom accumulator\n// Compare built-in vs custom:\ndb.orders.aggregate([\n  { $group: {\n      _id: "$status",\n      count: { $sum: 1 }\n  } }\n])`,
  },

  'query-language.expr-conditional.merge-objects': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$mergeObjects</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$mergeObjects</code> combines multiple documents into one. Later documents overwrite fields from earlier ones. It works as both an expression operator (in $project) and an accumulator (in $group).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">As an Expression</h3>
      <p class="text-sm text-ink-secondary mb-4">Merge two or more objects: <code>{ $mergeObjects: [obj1, obj2, ...] }</code>. Later objects win on field conflicts. This is like JavaScript's <code>Object.assign()</code> or the spread operator <code>{ ...obj1, ...obj2 }</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">As an Accumulator</h3>
      <p class="text-sm text-ink-secondary mb-4">In $group, <code>$mergeObjects</code> merges documents across the group. The last document's values win for conflicting fields. Useful for collapsing partial documents into a complete one.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Common Pattern</h3>
      <p class="text-sm text-ink-secondary">Apply default values: <code>{ $mergeObjects: [{ status: "unknown", role: "user" }, "$$ROOT"] }</code>. The defaults come first, document values override them.</p>
    `,
    syntax: `// As expression (in $project, $addFields, etc.)
{ $mergeObjects: [ <obj1>, <obj2>, ... ] }

// As accumulator (in $group)
{ $group: {
    _id: <expr>,
    merged: { $mergeObjects: "$subdocField" }
} }`,
    examples: [
      {
        title: 'Apply default values',
        code: `db.users.aggregate([
  { $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          { role: "user", active: true, plan: "free" },
          "$$ROOT"
        ]
      }
  } }
])`,
        result: `// User without role/plan fields gets defaults applied
// User WITH role/plan keeps their existing values`
      },
      {
        title: 'Merge address with overrides',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      fullAddress: {
        $mergeObjects: [
          { country: "US", zip: "00000" },
          "$address"
        ]
      }
  } }
])`,
        result: `{
  name: "Alice Chen",
  fullAddress: {
    country: "US",       // default kept (address has no country)
    zip: "94102",        // overridden by $address.zip
    city: "San Francisco",
    state: "CA"
  }
}`
      },
      {
        title: 'Accumulator: merge settings per user',
        description: 'Combine partial setting documents into one per user',
        code: `db.userSettings.aggregate([
  { $group: {
      _id: "$userId",
      settings: { $mergeObjects: "$prefs" }
  } }
])`,
        result: `// Multiple prefs docs merged into one:
{ _id: "u001", settings: { theme: "dark", lang: "en", notifications: true } }`
      }
    ],
    gotchas: [
      '$mergeObjects is a shallow merge. Nested objects are overwritten entirely, not recursively merged. { a: { x: 1, y: 2 } } merged with { a: { x: 3 } } gives { a: { x: 3 } }, losing y.',
      'When used as an accumulator in $group, the last document wins on conflicts. Document order is not guaranteed unless you $sort first.',
      'Null or missing inputs are ignored. $mergeObjects: [null, { a: 1 }] returns { a: 1 }.',
      '$mergeObjects cannot merge arrays -- it replaces them. To combine arrays, use $concatArrays or $setUnion.',
    ],
    challenges: [
      { prompt: 'Apply default values { role: "user", active: true } to all users', hint: 'Use $mergeObjects with defaults first, then $$ROOT, in $replaceRoot' },
      { prompt: 'Merge each user\'s address with { country: "US" } defaults', hint: 'Use $mergeObjects: [{ country: "US" }, "$address"] in $project' },
    ],
    starterCode: `// $mergeObjects\n// Apply defaults to user documents:\ndb.users.aggregate([\n  { $replaceRoot: {\n      newRoot: {\n        $mergeObjects: [\n          { role: "user", active: true },\n          "$$ROOT"\n        ]\n      }\n  } },\n  { $limit: 3 }\n])`,
  },

  // ============================================================
  // EXPRESSIONS -- OBJECT & LITERAL (4 lessons)
  // ============================================================

  'query-language.expr-object.dynamic-fields': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">Dynamic Field Names with $objectToArray & $arrayToObject</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB field names are normally static -- you hardcode them in queries. The $objectToArray / $arrayToObject pattern is the workaround: convert fields to data, manipulate them, then convert back.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Dynamic Fields?</h3>
      <p class="text-sm text-ink-secondary mb-4">Some schemas store data as dynamic keys: <code>{ "2024-01": 100, "2024-02": 200 }</code> instead of arrays. To aggregate across these, you must convert keys into values you can iterate.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">The Pattern</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>1. <code>$objectToArray</code> -- convert object to [{k, v}] pairs</li>
        <li>2. <code>$unwind</code> or <code>$filter</code>/<code>$map</code> -- process the pairs</li>
        <li>3. <code>$arrayToObject</code> -- convert back to an object</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Building Objects with Computed Keys</h3>
      <p class="text-sm text-ink-secondary">To create an object where the key itself is a variable, build a [{k, v}] array with the key from a field, then convert: <code>$arrayToObject: [[{ k: "$category", v: "$total" }]]</code>.</p>
    `,
    syntax: `// Dynamic field to data
{ $objectToArray: "$dynamicObj" }
// Result: [{ k: "fieldName", v: fieldValue }, ...]

// Data back to dynamic field
{ $arrayToObject: [ [{ k: <keyExpr>, v: <valueExpr> }] ] }

// Rename fields dynamically
{ $arrayToObject: {
    $map: {
      input: { $objectToArray: "$obj" },
      in: { k: { $concat: ["prefix_", "$$this.k"] }, v: "$$this.v" }
    }
} }`,
    examples: [
      {
        title: 'Pivot dynamic month keys into rows',
        description: 'Schema: { metrics: { "2024-01": 100, "2024-02": 200 } }',
        code: `db.reports.aggregate([
  { $project: { pairs: { $objectToArray: "$metrics" } } },
  { $unwind: "$pairs" },
  { $project: {
      month: "$pairs.k",
      value: "$pairs.v"
  } }
])`,
        result: `{ month: "2024-01", value: 100 }
{ month: "2024-02", value: 200 }`
      },
      {
        title: 'Build category-total lookup object',
        code: `db.orders.aggregate([
  { $group: {
      _id: "$category",
      total: { $sum: "$total" }
  } },
  { $group: {
      _id: null,
      pairs: { $push: { k: "$_id", v: "$total" } }
  } },
  { $project: {
      lookup: { $arrayToObject: "$pairs" }
  } }
])`,
        result: `{
  lookup: {
    electronics: 15000,
    clothing: 8500,
    books: 3200
  }
}`
      },
      {
        title: 'Prefix all field names',
        code: `db.users.aggregate([
  { $replaceRoot: {
      newRoot: {
        $arrayToObject: {
          $map: {
            input: { $objectToArray: "$$ROOT" },
            in: {
              k: { $concat: ["user_", "$$this.k"] },
              v: "$$this.v"
            }
          }
        }
      }
  } },
  { $limit: 1 }
])`,
        result: `{ user__id: "...", user_name: "Alice Chen", user_age: 28, ... }`
      }
    ],
    gotchas: [
      'Dynamic key patterns are a workaround for a schema design issue. If possible, redesign as an array of { key, value } documents instead.',
      '$objectToArray on $$ROOT includes _id and all fields. Filter or map carefully to avoid unintended keys.',
      'Key names in MongoDB cannot contain dots or start with $. If $arrayToObject receives such keys, the resulting document may be invalid.',
      'This pattern is aggregation-only. You cannot use dynamic field names in find() filters without $expr.',
    ],
    challenges: [
      { prompt: 'Convert user address subdocument into an array of {k, v} pairs', hint: 'Use $objectToArray: "$address" in a $project' },
      { prompt: 'Count the number of fields in each user\'s address', hint: 'Use $size on $objectToArray: "$address"' },
    ],
    starterCode: `// Dynamic field names\n// Convert address to key-value pairs:\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      addressPairs: { $objectToArray: "$address" }\n  } },\n  { $limit: 2 }\n])`,
  },

  'query-language.expr-object.literal': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$literal -- Escaping Operator-Like Values</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$literal</code> returns a value without parsing it as an aggregation expression. This is necessary when your data value looks like a MongoDB operator (starts with <code>$</code>) or could be misinterpreted.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">When You Need It</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>A string value starts with <code>$</code>: <code>"$price"</code> would be interpreted as a field path without $literal</li>
        <li>You want to project a literal object that looks like an operator: <code>{ $gt: 5 }</code></li>
        <li>You want to return the number <code>1</code> as a value, not as a projection inclusion flag</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">How It Works</h3>
      <p class="text-sm text-ink-secondary">$literal wraps a value and tells the aggregation engine: "this is a raw value, not an expression." Without it, <code>"$name"</code> means "the value of the name field." With it, <code>{ $literal: "$name" }</code> means "the string '$name' literally."</p>
    `,
    syntax: `{ $literal: <value> }

// value can be anything:
{ $literal: "$notAFieldPath" }     // literal string "$notAFieldPath"
{ $literal: 1 }                    // literal number 1 (not include)
{ $literal: { $gt: 5 } }          // literal object { $gt: 5 }`,
    examples: [
      {
        title: 'Return a dollar-sign string',
        code: `db.products.aggregate([
  { $project: {
      name: 1,
      priceLabel: {
        $concat: [{ $literal: "$" }, { $toString: "$price" }]
      }
  } }
])`,
        result: `{ name: "Widget", priceLabel: "$29.99" }
// Without $literal, "$" would be interpreted as a field path`
      },
      {
        title: 'Project a literal number without inclusion semantics',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      defaultScore: { $literal: 1 }
  } }
])`,
        result: `{ name: "Alice Chen", defaultScore: 1 }
// Without $literal, { defaultScore: 1 } means "include defaultScore field"`
      },
      {
        title: 'Embed a literal operator-like object',
        code: `db.rules.aggregate([
  { $project: {
      name: 1,
      condition: { $literal: { $gt: 100 } }
  } }
])`,
        result: `{ name: "Rule A", condition: { $gt: 100 } }
// Stored as data, not evaluated as an expression`
      }
    ],
    gotchas: [
      'In $project, { field: 1 } means "include field." To set a field to the literal value 1, use { field: { $literal: 1 } }.',
      '$literal is only needed when there is ambiguity. Most strings, numbers, and objects do not need it.',
      'You cannot use $literal in query filters (find). It is an aggregation expression operator only.',
      '$literal does not recursively protect nested expressions. { $literal: { a: "$field" } } returns { a: "$field" } as a literal string, which is usually what you want.',
    ],
    challenges: [
      { prompt: 'Project a field called "tag" with the literal string value "$special"', hint: 'Use { tag: { $literal: "$special" } } in $project' },
      { prompt: 'Set a field to the literal number 0 (not exclusion)', hint: 'Use { $literal: 0 } -- plain 0 in $project means exclude' },
    ],
    starterCode: `// $literal\n// Create a price label with a dollar sign:\ndb.products.aggregate([\n  { $project: {\n      name: 1,\n      label: {\n        $concat: [{ $literal: "$" }, { $toString: "$price" }]\n      }\n  } }\n])`,
  },

  'query-language.expr-object.let-variables': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$let -- Temporary Variables in Expressions</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$let</code> binds values to named variables, then evaluates an expression using those variables. It reduces repetition and improves readability when the same sub-expression appears multiple times.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Structure</h3>
      <p class="text-sm text-ink-secondary mb-4"><code>$let</code> has two parts: <code>vars</code> (variable definitions) and <code>in</code> (the expression that uses them). Variables are referenced with the <code>$$</code> prefix.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Why Use $let?</h3>
      <ul class="text-sm text-ink-secondary space-y-1 mb-4">
        <li>Avoid computing the same expression multiple times</li>
        <li>Make complex expressions more readable with named intermediates</li>
        <li>Scope variables to a single expression (they do not leak out)</li>
      </ul>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Scope</h3>
      <p class="text-sm text-ink-secondary">Variables defined in $let are only visible inside the <code>in</code> expression. They shadow any system variables with the same name.</p>
    `,
    syntax: `{ $let: {
    vars: {
      <varName1>: <expr1>,
      <varName2>: <expr2>
    },
    in: <exprUsingVars>    // reference as $$varName1, $$varName2
} }`,
    examples: [
      {
        title: 'Calculate discounted price with tax',
        description: 'Avoid computing discount twice',
        code: `db.products.aggregate([
  { $project: {
      name: 1,
      finalPrice: {
        $let: {
          vars: {
            discounted: { $multiply: ["$price", { $subtract: [1, "$discountRate"] }] }
          },
          in: { $multiply: ["$$discounted", 1.08] }  // add 8% tax
        }
      }
  } }
])`,
        result: `// price: 100, discountRate: 0.2
// discounted = 100 * 0.8 = 80
// finalPrice = 80 * 1.08 = 86.40
{ name: "Widget", finalPrice: 86.40 }`
      },
      {
        title: 'Named intermediate values for readability',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      scoreReport: {
        $let: {
          vars: {
            total: { $sum: "$scores" },
            count: { $size: "$scores" },
            best: { $max: "$scores" }
          },
          in: {
            average: { $divide: ["$$total", "$$count"] },
            best: "$$best",
            total: "$$total"
          }
        }
      }
  } }
])`,
        result: `{
  name: "Alice Chen",
  scoreReport: { average: 85.33, best: 92, total: 256 }
}`
      }
    ],
    gotchas: [
      'Variables use $$ prefix when referenced: $$myVar. A single $ would be interpreted as a field path.',
      '$let variables are computed once when the $let is evaluated. They are not reactive -- changing a source field after $let does not update the variable.',
      'Variable names in vars cannot start with $ or contain dots. Stick to camelCase identifiers.',
      '$let can be nested. Inner $let variables shadow outer ones with the same name. Avoid name collisions for clarity.',
    ],
    challenges: [
      { prompt: 'Calculate each user\'s average score using $let to avoid repeating $size', hint: 'vars: { total: { $sum: "$scores" }, n: { $size: "$scores" } }, in: { $divide: ["$$total", "$$n"] }' },
      { prompt: 'Compute net price (price * quantity * (1 - discount)) using $let for the subtotal', hint: 'Define subtotal as $multiply: ["$price", "$quantity"], then multiply by (1 - "$discount")' },
    ],
    starterCode: `// $let -- temporary variables\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      avgScore: {\n        $let: {\n          vars: {\n            total: { $sum: "$scores" },\n            count: { $size: "$scores" }\n          },\n          in: { $divide: ["$$total", "$$count"] }\n        }\n      }\n  } }\n])`,
  },

  'query-language.expr-object.type-inspection': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$type, $isNumber, $isArray -- Runtime Type Checking</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB is schema-flexible, meaning the same field can hold different types across documents. These operators let you inspect and branch on types at query/aggregation time.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$type</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns the BSON type of a value as a string: <code>"string"</code>, <code>"int"</code>, <code>"double"</code>, <code>"array"</code>, <code>"object"</code>, <code>"objectId"</code>, <code>"date"</code>, <code>"bool"</code>, <code>"null"</code>, <code>"missing"</code>, etc.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$isNumber (4.4+)</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns true if the value is an int, long, double, or decimal. Useful for defensive coding when a field might be a string or number.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$isArray</h3>
      <p class="text-sm text-ink-secondary mb-4">Returns true if the value is an array. Important before applying array operators that would error on non-array inputs.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Defensive Pattern</h3>
      <p class="text-sm text-ink-secondary">Combine type checks with $cond to handle mixed-type fields: apply $size only if $isArray is true, otherwise return a default.</p>
    `,
    syntax: `// $type -- returns BSON type name as string
{ $type: <expr> }

// $isNumber -- true if int, long, double, or decimal
{ $isNumber: <expr> }

// $isArray -- true if array
{ $isArray: <expr> }

// Query-language $type (in find)
{ field: { $type: "string" } }
{ field: { $type: ["string", "int"] } }   // match multiple types`,
    examples: [
      {
        title: 'Detect field types across documents',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      ageType: { $type: "$age" },
      tagsType: { $type: "$tags" },
      phoneType: { $type: "$phone" }
  } }
])`,
        result: `{ name: "Alice Chen", ageType: "int", tagsType: "array", phoneType: "missing" }
{ name: "Bob Kim", ageType: "double", tagsType: "array", phoneType: "string" }`
      },
      {
        title: 'Defensive array operation',
        code: `db.users.aggregate([
  { $project: {
      name: 1,
      tagCount: {
        $cond: {
          if: { $isArray: "$tags" },
          then: { $size: "$tags" },
          else: 0
        }
      }
  } }
])`,
        result: `{ name: "Alice Chen", tagCount: 2 }
{ name: "BadDoc", tagCount: 0 }  // tags was a string, not array`
      },
      {
        title: 'Find documents with specific field types (query)',
        code: `// Find docs where age is stored as a string (data quality check)
db.users.find({ age: { $type: "string" } })

// Find docs where age is any numeric type
db.users.find({ age: { $type: ["int", "long", "double", "decimal"] } })`,
        result: `// Returns documents matching the specified type(s)`
      }
    ],
    gotchas: [
      '$type returns "missing" for fields that do not exist, but returns "null" for fields explicitly set to null. These are different.',
      '$isNumber returns true for all numeric BSON types (int, long, double, decimal128). It returns false for numeric strings like "42".',
      'The query-language $type operator (in find()) accepts type names or numeric codes. The aggregation $type expression only returns type names.',
      '$type of an array returns "array", not the types of its elements. To check element types, use $map with $type inside.',
    ],
    challenges: [
      { prompt: 'Find the BSON type of the age field for each user', hint: 'Use { $type: "$age" } in a $project' },
      { prompt: 'Find all users where tags is actually an array (defensive check)', hint: 'Use $isArray: "$tags" in a $match with $expr, or use $type: "array" in find()' },
    ],
    starterCode: `// Type inspection\ndb.users.aggregate([\n  { $project: {\n      name: 1,\n      ageType: { $type: "$age" },\n      isTagsArray: { $isArray: "$tags" },\n      isAgeNumeric: { $isNumber: "$age" }\n  } }\n])`,
  },

};

export default batch3b;
