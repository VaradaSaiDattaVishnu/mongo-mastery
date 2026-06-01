// Aggregation Date Expressions + Array Expressions
// Keyed by courseId.moduleId.lessonId

const aggDateArray = {

  // ============================================================
  // MODULE: AGG-DATE — Date Expressions
  // ============================================================

  'query-language.agg-date.date-parts': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateFromParts / $dateToParts - Construct and Decompose Dates</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$dateFromParts</code> lets you construct a Date object from individual calendar components -- year, month, day, hour, minute, second, and millisecond. This is invaluable when you need to create dates dynamically inside an aggregation pipeline, for instance when building the start or end of a fiscal quarter from computed fields. Every component except <code>year</code> is optional and defaults to the lowest valid value (month defaults to 1, day to 1, hour/minute/second/millisecond to 0).</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateToParts - The Inverse</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$dateToParts</code> does the opposite: it takes a Date value and returns a document containing its individual components (<code>year</code>, <code>month</code>, <code>day</code>, <code>hour</code>, <code>minute</code>, <code>second</code>, <code>millisecond</code>). This is extremely useful when you need to perform arithmetic on individual date components, group by partial date fields, or feed components into other date operators.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone Support</h3>
      <p class="text-sm text-ink-secondary mb-3">Both operators accept an optional <code>timezone</code> parameter -- either an Olson timezone string (<code>"America/New_York"</code>) or a UTC offset (<code>"+05:30"</code>). When specified, the components are interpreted in (or decomposed to) that timezone rather than UTC. This is critical for applications that must display local dates to users across different regions.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">ISO Week Year Variant</h3>
      <p class="text-sm text-ink-secondary">Both operators support an ISO 8601 variant by using <code>isoWeekYear</code>, <code>isoWeek</code>, and <code>isoDayOfWeek</code> instead of <code>year</code>, <code>month</code>, and <code>day</code>. The two forms are mutually exclusive -- you cannot mix standard and ISO fields in a single call. The ISO form is essential for industries that operate on ISO week-based calendars (logistics, finance, broadcasting).</p>
    `,
    syntax: `// $dateFromParts - construct a Date from components
{
  $dateFromParts: {
    year: <expr>,                // Required (or use isoWeekYear)
    month: <expr>,               // 1-12  (default 1)
    day: <expr>,                 // 1-31  (default 1)
    hour: <expr>,                // 0-23  (default 0)
    minute: <expr>,              // 0-59  (default 0)
    second: <expr>,              // 0-59  (default 0)
    millisecond: <expr>,         // 0-999 (default 0)
    timezone: <tzExpr>           // Optional: Olson string or UTC offset
  }
}

// $dateFromParts - ISO week year variant
{
  $dateFromParts: {
    isoWeekYear: <expr>,         // Required (mutually exclusive with year)
    isoWeek: <expr>,             // 1-53  (default 1)
    isoDayOfWeek: <expr>,        // 1(Mon)-7(Sun) (default 1)
    hour: <expr>,
    minute: <expr>,
    second: <expr>,
    millisecond: <expr>,
    timezone: <tzExpr>
  }
}

// $dateToParts - decompose a Date into components
{
  $dateToParts: {
    date: <dateExpr>,            // Required: Date to decompose
    timezone: <tzExpr>,          // Optional
    iso8601: <boolean>           // false (default) = calendar, true = ISO week
  }
}`,
    examples: [
      {
        title: 'Construct start-of-year date from user joinedAt',
        description: 'Build January 1st of each user\'s join year to calculate tenure within the year',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    joinedAt: 1,
    startOfJoinYear: {
      $dateFromParts: {
        year: { $year: "$joinedAt" },
        month: 1,
        day: 1
      }
    }
  }}
])`,
        result: `[
  {
    _id: ObjectId("..."),
    name: "Alice Chen",
    joinedAt: ISODate("2023-07-15T10:30:00Z"),
    startOfJoinYear: ISODate("2023-01-01T00:00:00Z")
  },
  {
    _id: ObjectId("..."),
    name: "Bob Smith",
    joinedAt: ISODate("2024-03-22T14:45:00Z"),
    startOfJoinYear: ISODate("2024-01-01T00:00:00Z")
  }
]`
      },
      {
        title: 'Decompose order dates with timezone',
        description: 'Break down createdAt into calendar parts in Eastern time',
        code: `db.orders.aggregate([
  { $project: {
    orderParts: {
      $dateToParts: {
        date: "$createdAt",
        timezone: "America/New_York"
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    orderParts: {
      year: 2024, month: 12, day: 23,
      hour: 19, minute: 30, second: 45, millisecond: 0
    }
  },
  {
    _id: ObjectId("..."),
    orderParts: {
      year: 2025, month: 1, day: 5,
      hour: 8, minute: 15, second: 12, millisecond: 500
    }
  }
]`
      },
      {
        title: 'ISO week year variant for weekly reports',
        description: 'Construct the Monday of each ISO week from log timestamps',
        code: `db.logs.aggregate([
  { $project: {
    timestamp: 1,
    weekStart: {
      $dateFromParts: {
        isoWeekYear: { $isoWeekYear: "$timestamp" },
        isoWeek: { $isoWeek: "$timestamp" },
        isoDayOfWeek: 1   // Monday
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    timestamp: ISODate("2025-01-09T14:30:00Z"),  // Thursday
    weekStart: ISODate("2025-01-06T00:00:00Z")   // Monday of that week
  },
  {
    _id: ObjectId("..."),
    timestamp: ISODate("2025-01-12T09:00:00Z"),  // Sunday
    weekStart: ISODate("2025-01-06T00:00:00Z")   // Still same ISO week
  }
]`
      }
    ],
    gotchas: [
      'You cannot mix standard fields (year/month/day) with ISO fields (isoWeekYear/isoWeek/isoDayOfWeek) in a single $dateFromParts call. MongoDB will throw an error if both forms appear together.',
      'Month values outside 1-12 and day values outside 1-31 are allowed and will roll over. For example, month: 13 becomes January of the next year, and day: 32 in January becomes February 1st. This can be useful but also a source of silent bugs.',
      '$dateToParts returns a document, NOT a date. If you need to pass the result to another date operator, you must reference subfields like "$parts.year" or reconstruct the date with $dateFromParts.',
      'The timezone parameter does NOT change the stored date -- it only affects how components are interpreted or extracted. A date stored as UTC midnight will decompose to 19:00 the previous day in "America/New_York" during EST.',
      'When using iso8601: true with $dateToParts, the returned fields are isoWeekYear, isoWeek, isoDayOfWeek (not year, month, day). Code that expects the standard field names will break silently with undefined values.'
    ],
    challenges: [
      { prompt: 'For each order, construct the first day of the month it was created in and calculate how many days into the month the order was placed.', hint: 'Use $dateFromParts with year/month from createdAt and day: 1, then $dateDiff between that and createdAt in unit "day"' },
      { prompt: 'Decompose user joinedAt dates into parts using timezone "Asia/Kolkata" and group users by join year and month.', hint: '$dateToParts with timezone, then $group: { _id: { year: "$parts.year", month: "$parts.month" } }' },
      { prompt: 'Build a pipeline that finds the ISO week number for each log entry and constructs the Monday and Sunday of that week.', hint: 'Use $dateFromParts with isoWeekYear/isoWeek and isoDayOfWeek: 1 for Monday, isoDayOfWeek: 7 for Sunday' }
    ],
    starterCode: `// $dateFromParts / $dateToParts: Construct & decompose dates
db.orders.aggregate([
  { $project: {
    createdAt: 1,
    // Construct the first day of the order's month
    monthStart: {
      $dateFromParts: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" },
        day: 1
      }
    },
    // Decompose into calendar parts
    parts: {
      $dateToParts: { date: "$createdAt" }
    }
  }}
])`
  },

  'query-language.agg-date.date-string': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateFromString / $dateToString - Parse and Format Date Strings</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$dateToString</code> converts a Date value to a formatted string using format specifiers. The key format codes are <code>%Y</code> (4-digit year), <code>%m</code> (2-digit month), <code>%d</code> (2-digit day), <code>%H</code> (24-hour), <code>%M</code> (minute), and <code>%S</code> (second). You can combine them with any literal characters: <code>"%Y-%m-%d %H:%M:%S"</code> produces <code>"2025-01-15 14:30:00"</code>. This is essential for creating human-readable timestamps in pipeline output.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateFromString - Parsing</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$dateFromString</code> converts a string to a Date value. By default it expects ISO 8601 format, but you can specify a custom <code>format</code> string using the same specifiers. This is critical when ingesting data from external systems that store dates as strings. The <code>timezone</code> parameter specifies the timezone of the input string when it does not contain timezone information.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Error Handling with onError and onNull</h3>
      <p class="text-sm text-ink-secondary">Both operators support <code>onError</code> and <code>onNull</code> parameters. <code>onError</code> provides a fallback value when the input string cannot be parsed (or the input date is invalid); <code>onNull</code> provides a fallback when the input is null or missing. Without these, a bad value causes the entire aggregation to fail. Always use them in pipelines processing messy or user-provided data.</p>
    `,
    syntax: `// $dateToString - format a Date as a string
{
  $dateToString: {
    date: <dateExpr>,            // Required: the Date to format
    format: <formatString>,      // Optional (default: "%Y-%m-%dT%H:%M:%S.%LZ")
    timezone: <tzExpr>,          // Optional: Olson string or UTC offset
    onNull: <expr>               // Fallback if date is null/missing
  }
}

// Format codes:
// %Y = 4-digit year    %m = 2-digit month (01-12)   %d = 2-digit day (01-31)
// %H = hour (00-23)    %M = minute (00-59)           %S = second (00-59)
// %L = millisecond     %j = day of year (001-366)    %w = day of week (1=Sun, 7=Sat)
// %U = week of year    %G = ISO year                 %V = ISO week
// %u = ISO day of week (1=Mon, 7=Sun)
// %Z = timezone offset (+/-hhmm)

// $dateFromString - parse a string into a Date
{
  $dateFromString: {
    dateString: <stringExpr>,    // Required: the string to parse
    format: <formatString>,      // Optional (default: ISO 8601)
    timezone: <tzExpr>,          // Optional: assumed tz if string lacks one
    onError: <expr>,             // Fallback on parse failure
    onNull: <expr>               // Fallback if string is null/missing
  }
}`,
    examples: [
      {
        title: 'Format order dates for display',
        description: 'Convert createdAt to human-readable strings in US Eastern time',
        code: `db.orders.aggregate([
  { $project: {
    status: 1,
    total: 1,
    orderDate: {
      $dateToString: {
        date: "$createdAt",
        format: "%m/%d/%Y %H:%M",
        timezone: "America/New_York"
      }
    }
  }},
  { $limit: 3 }
])`,
        result: `[
  { _id: ObjectId("..."), status: "shipped", total: 149.99, orderDate: "01/15/2025 09:30" },
  { _id: ObjectId("..."), status: "delivered", total: 89.50, orderDate: "01/16/2025 14:22" },
  { _id: ObjectId("..."), status: "pending", total: 320.00, orderDate: "01/17/2025 11:05" }
]`
      },
      {
        title: 'Parse date strings from log messages',
        description: 'Convert string timestamps to proper Date objects with error handling',
        code: `db.logs.aggregate([
  { $addFields: {
    parsedDate: {
      $dateFromString: {
        dateString: "$meta.dateStr",
        format: "%Y-%m-%d %H:%M:%S",
        timezone: "UTC",
        onError: null,
        onNull: null
      }
    }
  }},
  { $match: { parsedDate: { $ne: null } } }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    level: "info",
    meta: { dateStr: "2025-01-15 14:30:00" },
    parsedDate: ISODate("2025-01-15T14:30:00Z")
  },
  {
    _id: ObjectId("..."),
    level: "error",
    meta: { dateStr: "2025-01-16 09:00:00" },
    parsedDate: ISODate("2025-01-16T09:00:00Z")
  }
]`
      },
      {
        title: 'Group users by join month label',
        description: 'Create YYYY-MM keys for monthly user acquisition reports',
        code: `db.users.aggregate([
  { $group: {
    _id: {
      $dateToString: {
        date: "$joinedAt",
        format: "%Y-%m"
      }
    },
    count: { $sum: 1 },
    users: { $push: "$name" }
  }},
  { $sort: { _id: 1 } }
])`,
        result: `[
  { _id: "2023-06", count: 3, users: ["Alice Chen", "Bob Smith", "Charlie Davis"] },
  { _id: "2023-07", count: 2, users: ["Diana Lopez", "Eve Park"] },
  { _id: "2024-01", count: 4, users: ["Frank Miller", "Grace Kim", "Hank Lee", "Iris Wang"] }
]`
      }
    ],
    gotchas: [
      'If you omit the format parameter in $dateToString, the default is "%Y-%m-%dT%H:%M:%S.%LZ" which is ISO 8601. This is fine for machines but often not what end users want to see.',
      '$dateFromString without onError will abort the ENTIRE pipeline if even one document has an unparseable string. Always provide onError when working with external or user-generated data.',
      'The timezone parameter in $dateFromString is only applied when the dateString does NOT already contain timezone information. A string like "2025-01-15T10:00:00+05:30" ignores the timezone parameter because the offset is embedded.',
      'Format code %w (day of week) uses 1=Sunday through 7=Saturday, while %u (ISO day) uses 1=Monday through 7=Sunday. Mixing them up shifts your weekly grouping by one day.',
      'onNull catches null and missing values. onError catches parse failures. A null value does NOT trigger onError -- it triggers onNull. If you only set onError, nulls will still cause the field to be null.'
    ],
    challenges: [
      { prompt: 'Create a report that formats each product\'s createdAt as "Month Day, Year" (e.g., "January 15, 2025") and include the product name and category.', hint: 'MongoDB $dateToString does not support month names directly. You can use format "%m/%d/%Y" or combine with $switch on $month for full names.' },
      { prompt: 'Parse the string field meta.dateStr in the logs collection using format "%d/%m/%Y" (European date format) and find all logs from January 2025.', hint: '$dateFromString with format: "%d/%m/%Y", then $match with $gte/$lt on the parsed date for the January range' },
      { prompt: 'Group orders by week using $dateToString with format "%G-W%V" (ISO year and week) and sum the revenue per week.', hint: 'Use $dateToString: { date: "$createdAt", format: "%G-W%V" } as the $group _id, then $sum: "$total"' }
    ],
    starterCode: `// $dateToString / $dateFromString: Format & parse dates
db.orders.aggregate([
  { $project: {
    total: 1,
    // Format for display
    displayDate: {
      $dateToString: {
        date: "$createdAt",
        format: "%Y-%m-%d %H:%M:%S",
        timezone: "America/New_York"
      }
    },
    // Just the date portion
    dateOnly: {
      $dateToString: {
        date: "$createdAt",
        format: "%Y-%m-%d"
      }
    }
  }}
])`
  },

  'query-language.agg-date.date-extract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$year / $month / $dayOfMonth / $dayOfWeek / $dayOfYear - Extract Calendar Components</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides dedicated operators to extract individual calendar components from a Date value. <code>$year</code> returns the four-digit year, <code>$month</code> returns the month as a number from 1 (January) to 12 (December), and <code>$dayOfMonth</code> returns the day as 1-31. These are the foundation for date-based grouping, filtering, and reporting in aggregation pipelines.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dayOfWeek and $dayOfYear</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$dayOfWeek</code> returns a number from 1 to 7 where <strong>1 = Sunday</strong> and <strong>7 = Saturday</strong>. This follows the North American convention, not the ISO standard (where Monday is 1). <code>$dayOfYear</code> returns a number from 1 to 366, which is useful for year-over-year comparisons independent of month boundaries. For example, comparing sales on day-of-year 45 across multiple years gives a cleaner comparison than "February 14th" which may fall on different weekdays.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone Awareness</h3>
      <p class="text-sm text-ink-secondary">All these operators accept an optional <code>timezone</code> parameter using the long-form syntax: <code>{ $year: { date: &lt;expr&gt;, timezone: "America/Chicago" } }</code>. Without it, components are extracted in UTC. This matters enormously near midnight -- an order placed at 11 PM Chicago time (5 AM UTC the next day) would show as the next day's order without the timezone parameter.</p>
    `,
    syntax: `// Short form (UTC)
{ $year: <dateExpr> }
{ $month: <dateExpr> }
{ $dayOfMonth: <dateExpr> }
{ $dayOfWeek: <dateExpr> }       // 1=Sunday, 7=Saturday
{ $dayOfYear: <dateExpr> }       // 1-366

// Long form (with timezone)
{ $year: { date: <dateExpr>, timezone: <tzExpr> } }
{ $month: { date: <dateExpr>, timezone: <tzExpr> } }
{ $dayOfMonth: { date: <dateExpr>, timezone: <tzExpr> } }
{ $dayOfWeek: { date: <dateExpr>, timezone: <tzExpr> } }
{ $dayOfYear: { date: <dateExpr>, timezone: <tzExpr> } }`,
    examples: [
      {
        title: 'Monthly user registration report',
        description: 'Group users by year and month they joined',
        code: `db.users.aggregate([
  { $group: {
    _id: {
      year: { $year: "$joinedAt" },
      month: { $month: "$joinedAt" }
    },
    newUsers: { $sum: 1 },
    names: { $push: "$name" }
  }},
  { $sort: { "_id.year": 1, "_id.month": 1 } }
])`,
        result: `[
  { _id: { year: 2023, month: 6 }, newUsers: 3, names: ["Alice Chen", "Bob Smith", "Charlie Davis"] },
  { _id: { year: 2023, month: 7 }, newUsers: 2, names: ["Diana Lopez", "Eve Park"] },
  { _id: { year: 2024, month: 1 }, newUsers: 4, names: ["Frank Miller", "Grace Kim", "Hank Lee", "Iris Wang"] }
]`
      },
      {
        title: 'Weekday order analysis',
        description: 'Find the busiest day of the week for orders (1=Sun, 7=Sat)',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $dayOfWeek: "$createdAt" },
    orderCount: { $sum: 1 },
    avgTotal: { $avg: "$total" }
  }},
  { $addFields: {
    dayName: {
      $switch: {
        branches: [
          { case: { $eq: ["$_id", 1] }, then: "Sunday" },
          { case: { $eq: ["$_id", 2] }, then: "Monday" },
          { case: { $eq: ["$_id", 3] }, then: "Tuesday" },
          { case: { $eq: ["$_id", 4] }, then: "Wednesday" },
          { case: { $eq: ["$_id", 5] }, then: "Thursday" },
          { case: { $eq: ["$_id", 6] }, then: "Friday" },
          { case: { $eq: ["$_id", 7] }, then: "Saturday" }
        ]
      }
    }
  }},
  { $sort: { orderCount: -1 } }
])`,
        result: `[
  { _id: 6, orderCount: 45, avgTotal: 125.30, dayName: "Friday" },
  { _id: 2, orderCount: 40, avgTotal: 98.75, dayName: "Monday" },
  { _id: 4, orderCount: 38, avgTotal: 110.50, dayName: "Wednesday" },
  { _id: 7, orderCount: 22, avgTotal: 145.00, dayName: "Saturday" },
  { _id: 1, orderCount: 15, avgTotal: 160.25, dayName: "Sunday" }
]`
      },
      {
        title: 'Timezone-aware daily grouping',
        description: 'Count log entries per day in US Eastern time',
        code: `db.logs.aggregate([
  { $group: {
    _id: {
      year: { $year: { date: "$timestamp", timezone: "America/New_York" } },
      month: { $month: { date: "$timestamp", timezone: "America/New_York" } },
      day: { $dayOfMonth: { date: "$timestamp", timezone: "America/New_York" } }
    },
    count: { $sum: 1 },
    errors: {
      $sum: { $cond: [{ $eq: ["$level", "error"] }, 1, 0] }
    }
  }},
  { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
])`,
        result: `[
  { _id: { year: 2025, month: 1, day: 15 }, count: 342, errors: 12 },
  { _id: { year: 2025, month: 1, day: 16 }, count: 289, errors: 5 },
  { _id: { year: 2025, month: 1, day: 17 }, count: 410, errors: 23 }
]`
      }
    ],
    gotchas: [
      '$dayOfWeek returns 1=Sunday, NOT 1=Monday. This trips up developers used to ISO conventions (where Monday=1). Use $isoDayOfWeek if you need Monday=1.',
      '$month returns 1 for January, not 0. This differs from JavaScript Date.getMonth() which is zero-indexed. Converting between the two requires adding/subtracting 1.',
      'Without the timezone parameter, all extraction happens in UTC. An order placed at 10 PM Pacific on January 31st is already February 1st in UTC. You WILL misclassify documents if you ignore timezone.',
      'The long-form syntax { $year: { date: <expr>, timezone: <tz> } } is required for timezone support. The short form { $year: "$field" } always uses UTC and has no way to specify a timezone.',
      'These operators require an actual Date type. If your field is stored as a string or a number (epoch ms), you must first convert it with $toDate or $dateFromString. Passing a non-date value returns null silently in some versions, or throws an error in others.'
    ],
    challenges: [
      { prompt: 'Find which day of the year has the most orders (use $dayOfYear) and show the total revenue for that day.', hint: '$group by { $dayOfYear: "$createdAt" }, $sum for count and revenue, then $sort by count descending and $limit: 1' },
      { prompt: 'Determine the average order total for weekdays (Mon-Fri) versus weekends (Sat-Sun) using $dayOfWeek.', hint: 'Use $cond with $in: ["$dow", [1, 7]] to classify as "weekend" or "weekday", then group by that classification' },
      { prompt: 'Create a monthly product creation timeline showing how many products were added each month, broken down by category.', hint: '$group by { year: { $year: "$createdAt" }, month: { $month: "$createdAt" }, category: "$category" }' }
    ],
    starterCode: `// Date extraction operators
db.orders.aggregate([
  { $project: {
    total: 1,
    year: { $year: "$createdAt" },
    month: { $month: "$createdAt" },
    day: { $dayOfMonth: "$createdAt" },
    dayOfWeek: { $dayOfWeek: "$createdAt" },
    dayOfYear: { $dayOfYear: "$createdAt" }
  }},
  { $limit: 5 }
])`
  },

  'query-language.agg-date.time-extract': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$hour / $minute / $second / $millisecond - Extract Time Components</h2>
      <p class="text-sm text-ink-secondary mb-4">While the date extraction operators handle calendar components, MongoDB also provides operators to pull out individual time-of-day components. <code>$hour</code> returns 0-23 (24-hour format), <code>$minute</code> returns 0-59, <code>$second</code> returns 0-59, and <code>$millisecond</code> returns 0-999. These are essential for intra-day analytics -- understanding peak hours, measuring response times, and building time-of-day heatmaps.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Timezone-Aware Extraction</h3>
      <p class="text-sm text-ink-secondary mb-3">Like the date extraction operators, all time operators accept a timezone parameter using the long-form syntax: <code>{ $hour: { date: &lt;expr&gt;, timezone: "Europe/London" } }</code>. This is even more critical for time components than for date components. A log entry at <code>23:30 UTC</code> is <code>18:30 EST</code> or <code>05:00+05:30 IST the next day</code>. Without timezone awareness, your "peak hour" analysis could be completely wrong.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Practical Patterns</h3>
      <p class="text-sm text-ink-secondary">A common pattern is combining <code>$hour</code> with <code>$minute</code> to create time slots. For instance, grouping by hour gives 24 buckets; grouping by <code>{ h: { $hour: "$ts" }, slot: { $floor: { $divide: [{ $minute: "$ts" }, 15] } } }</code> gives 96 fifteen-minute slots. The <code>$millisecond</code> operator is particularly useful in performance monitoring -- extracting sub-second precision from timestamps to compute latency distributions.</p>
    `,
    syntax: `// Short form (UTC)
{ $hour: <dateExpr> }            // 0-23
{ $minute: <dateExpr> }          // 0-59
{ $second: <dateExpr> }          // 0-59
{ $millisecond: <dateExpr> }     // 0-999

// Long form (with timezone)
{ $hour: { date: <dateExpr>, timezone: <tzExpr> } }
{ $minute: { date: <dateExpr>, timezone: <tzExpr> } }
{ $second: { date: <dateExpr>, timezone: <tzExpr> } }
{ $millisecond: { date: <dateExpr>, timezone: <tzExpr> } }`,
    examples: [
      {
        title: 'Hourly order distribution',
        description: 'Find peak order hours to optimize staffing',
        code: `db.orders.aggregate([
  { $group: {
    _id: { $hour: { date: "$createdAt", timezone: "America/New_York" } },
    orderCount: { $sum: 1 },
    revenue: { $sum: "$total" }
  }},
  { $sort: { orderCount: -1 } },
  { $limit: 5 }
])`,
        result: `[
  { _id: 12, orderCount: 85, revenue: 10625.50 },
  { _id: 13, orderCount: 72, revenue: 8964.25 },
  { _id: 10, orderCount: 68, revenue: 7480.00 },
  { _id: 18, orderCount: 61, revenue: 9150.75 },
  { _id: 14, orderCount: 55, revenue: 6875.30 }
]`
      },
      {
        title: '15-minute time slots for log analysis',
        description: 'Group error logs into 15-minute windows',
        code: `db.logs.aggregate([
  { $match: { level: "error" } },
  { $project: {
    service: 1,
    message: 1,
    hour: { $hour: "$timestamp" },
    quarterSlot: {
      $multiply: [
        { $floor: { $divide: [{ $minute: "$timestamp" }, 15] } },
        15
      ]
    }
  }},
  { $group: {
    _id: { hour: "$hour", quarter: "$quarterSlot" },
    errorCount: { $sum: 1 },
    services: { $addToSet: "$service" }
  }},
  { $sort: { "_id.hour": 1, "_id.quarter": 1 } }
])`,
        result: `[
  { _id: { hour: 2, quarter: 30 }, errorCount: 12, services: ["auth", "api"] },
  { _id: { hour: 2, quarter: 45 }, errorCount: 8, services: ["api"] },
  { _id: { hour: 3, quarter: 0 }, errorCount: 25, services: ["auth", "api", "worker"] },
  { _id: { hour: 3, quarter: 15 }, errorCount: 3, services: ["worker"] }
]`
      },
      {
        title: 'Sub-second latency analysis',
        description: 'Extract milliseconds to analyze response time patterns',
        code: `db.logs.aggregate([
  { $match: { service: "api", level: "info" } },
  { $project: {
    message: 1,
    secondPrecision: { $second: "$timestamp" },
    msPrecision: { $millisecond: "$timestamp" },
    timeSlice: {
      $concat: [
        { $toString: { $hour: "$timestamp" } }, ":",
        { $toString: { $minute: "$timestamp" } }, ":",
        { $toString: { $second: "$timestamp" } }, ".",
        { $toString: { $millisecond: "$timestamp" } }
      ]
    }
  }},
  { $limit: 3 }
])`,
        result: `[
  { _id: ObjectId("..."), message: "GET /api/users 200", secondPrecision: 14, msPrecision: 235, timeSlice: "10:30:14.235" },
  { _id: ObjectId("..."), message: "POST /api/orders 201", secondPrecision: 14, msPrecision: 892, timeSlice: "10:30:14.892" },
  { _id: ObjectId("..."), message: "GET /api/products 200", secondPrecision: 15, msPrecision: 47, timeSlice: "10:30:15.47" }
]`
      }
    ],
    gotchas: [
      '$hour uses 24-hour format (0-23), not 12-hour. There is no built-in AM/PM formatting -- you must use $cond or $switch to convert if needed.',
      'Timezone affects $hour dramatically. A timestamp stored as 05:00 UTC is 00:00 EST (midnight), which means the "hour" flips from 5 to 0. Without timezone, your peak-hour analysis reflects UTC, not your users\' local time.',
      '$millisecond returns only the millisecond component (0-999), not total milliseconds since epoch. To get epoch milliseconds, use { $toLong: "$dateField" } instead.',
      'When creating time-slot groupings (like 15-minute buckets), watch for off-by-one at boundaries. Minute 59 / 15 = 3.93, floored to 3, so the slot is 45. But minute 60 does not exist -- it rolls to minute 0 of the next hour, which would be slot 0, not slot 4.',
      'These operators return integers, not zero-padded strings. $hour at 9 AM returns 9, not "09". If you need zero-padded display values, use $dateToString with format codes instead.'
    ],
    challenges: [
      { prompt: 'Build a heatmap dataset showing order count by hour and day-of-week for a "when do customers shop" visualization.', hint: '$group by { hour: { $hour: "$createdAt" }, dayOfWeek: { $dayOfWeek: "$createdAt" } } with timezone for your region' },
      { prompt: 'Find the 30-minute window with the highest error rate in the logs collection. Show the window start time and error count.', hint: 'Group by hour and { $multiply: [{ $floor: { $divide: [{ $minute: "$timestamp" }, 30] } }, 30] }, then sort by count desc' },
      { prompt: 'Analyze whether orders placed during business hours (9 AM - 5 PM Eastern) have a higher average total than off-hours orders.', hint: 'Use $hour with timezone "America/New_York", then $cond: [{ $and: [{ $gte: ["$h", 9] }, { $lt: ["$h", 17] }] }, "business", "off-hours"]' }
    ],
    starterCode: `// Time extraction operators
db.logs.aggregate([
  { $project: {
    level: 1,
    service: 1,
    hour: { $hour: "$timestamp" },
    minute: { $minute: "$timestamp" },
    second: { $second: "$timestamp" },
    ms: { $millisecond: "$timestamp" }
  }},
  { $group: {
    _id: "$hour",
    logCount: { $sum: 1 },
    errorCount: {
      $sum: { $cond: [{ $eq: ["$level", "error"] }, 1, 0] }
    }
  }},
  { $sort: { _id: 1 } }
])`
  },

  'query-language.agg-date.iso-calendar': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$week / $isoWeek / $isoDayOfWeek / $isoWeekYear - ISO 8601 Calendar</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides two sets of week-related operators. <code>$week</code> returns the week number (0-53) where weeks start on Sunday and the first partial week is week 0. The ISO 8601 operators -- <code>$isoWeek</code>, <code>$isoDayOfWeek</code>, and <code>$isoWeekYear</code> -- follow the international standard where weeks start on Monday, are numbered 1-53, and the first week of the year is the week containing the first Thursday. Understanding the difference between these two systems is critical for correct weekly reporting.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">ISO 8601 Rules</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$isoWeek</code> returns 1-53. Week 1 is the week containing the first Thursday of the year (equivalently, the week containing January 4th). <code>$isoDayOfWeek</code> returns 1-7 where <strong>1 = Monday</strong> and <strong>7 = Sunday</strong> -- the opposite of <code>$dayOfWeek</code>. <code>$isoWeekYear</code> returns the year that "owns" the ISO week, which may differ from the calendar year at year boundaries. For example, December 31, 2024 (a Tuesday) falls in ISO week 1 of 2025, so $isoWeekYear returns 2025 but $year returns 2024.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$week vs $isoWeek</h3>
      <p class="text-sm text-ink-secondary"><code>$week</code> (non-ISO) returns 0 for days before the first Sunday of the year and counts from there. <code>$isoWeek</code> never returns 0 and handles year-boundary weeks correctly. For most business applications, the ISO operators are strongly preferred because they give consistent, unambiguous week boundaries. The non-ISO <code>$week</code> is primarily useful for compatibility with systems that use the US Sunday-start convention.</p>
    `,
    syntax: `// Non-ISO week (Sunday start, 0-53)
{ $week: <dateExpr> }
{ $week: { date: <dateExpr>, timezone: <tzExpr> } }

// ISO 8601 week (Monday start, 1-53)
{ $isoWeek: <dateExpr> }
{ $isoWeek: { date: <dateExpr>, timezone: <tzExpr> } }

// ISO day of week (1=Monday, 7=Sunday)
{ $isoDayOfWeek: <dateExpr> }
{ $isoDayOfWeek: { date: <dateExpr>, timezone: <tzExpr> } }

// ISO week-numbering year
{ $isoWeekYear: <dateExpr> }
{ $isoWeekYear: { date: <dateExpr>, timezone: <tzExpr> } }`,
    examples: [
      {
        title: 'Weekly revenue report (ISO)',
        description: 'Group orders by ISO week for consistent Monday-Sunday reporting',
        code: `db.orders.aggregate([
  { $group: {
    _id: {
      isoYear: { $isoWeekYear: "$createdAt" },
      isoWeek: { $isoWeek: "$createdAt" }
    },
    orderCount: { $sum: 1 },
    revenue: { $sum: "$total" },
    avgOrderValue: { $avg: "$total" }
  }},
  { $sort: { "_id.isoYear": 1, "_id.isoWeek": 1 } },
  { $limit: 4 }
])`,
        result: `[
  { _id: { isoYear: 2025, isoWeek: 1 }, orderCount: 42, revenue: 5250.75, avgOrderValue: 125.02 },
  { _id: { isoYear: 2025, isoWeek: 2 }, orderCount: 38, revenue: 4890.50, avgOrderValue: 128.70 },
  { _id: { isoYear: 2025, isoWeek: 3 }, orderCount: 55, revenue: 7150.00, avgOrderValue: 130.00 },
  { _id: { isoYear: 2025, isoWeek: 4 }, orderCount: 47, revenue: 6110.25, avgOrderValue: 129.99 }
]`
      },
      {
        title: 'Compare $dayOfWeek vs $isoDayOfWeek',
        description: 'Show the difference between Sunday-start and Monday-start numbering',
        code: `db.orders.aggregate([
  { $project: {
    createdAt: 1,
    dayOfWeek: { $dayOfWeek: "$createdAt" },       // 1=Sun, 7=Sat
    isoDayOfWeek: { $isoDayOfWeek: "$createdAt" },  // 1=Mon, 7=Sun
    week: { $week: "$createdAt" },                   // 0-53, Sunday-start
    isoWeek: { $isoWeek: "$createdAt" }              // 1-53, Monday-start
  }},
  { $limit: 3 }
])`,
        result: `[
  {
    createdAt: ISODate("2025-01-06T10:00:00Z"),  // Monday
    dayOfWeek: 2,      // Mon = 2 in $dayOfWeek
    isoDayOfWeek: 1,   // Mon = 1 in $isoDayOfWeek
    week: 1,
    isoWeek: 2
  },
  {
    createdAt: ISODate("2025-01-05T10:00:00Z"),  // Sunday
    dayOfWeek: 1,      // Sun = 1 in $dayOfWeek
    isoDayOfWeek: 7,   // Sun = 7 in $isoDayOfWeek
    week: 1,
    isoWeek: 1
  },
  {
    createdAt: ISODate("2024-12-31T10:00:00Z"),  // Tuesday
    dayOfWeek: 3,
    isoDayOfWeek: 2,
    week: 52,          // Calendar year 2024 week
    isoWeek: 1         // ISO week 1 of 2025!
  }
]`
      },
      {
        title: 'Year-boundary ISO week year analysis',
        description: 'Find logs where isoWeekYear differs from calendar year',
        code: `db.logs.aggregate([
  { $addFields: {
    calendarYear: { $year: "$timestamp" },
    isoYear: { $isoWeekYear: "$timestamp" },
    isoWeek: { $isoWeek: "$timestamp" }
  }},
  { $match: {
    $expr: { $ne: ["$calendarYear", "$isoYear"] }
  }},
  { $project: {
    timestamp: 1,
    calendarYear: 1,
    isoYear: 1,
    isoWeek: 1,
    note: {
      $concat: [
        "Calendar year ", { $toString: "$calendarYear" },
        " but ISO year ", { $toString: "$isoYear" }
      ]
    }
  }}
])`,
        result: `[
  {
    timestamp: ISODate("2024-12-30T15:00:00Z"),
    calendarYear: 2024, isoYear: 2025, isoWeek: 1,
    note: "Calendar year 2024 but ISO year 2025"
  },
  {
    timestamp: ISODate("2024-12-31T09:30:00Z"),
    calendarYear: 2024, isoYear: 2025, isoWeek: 1,
    note: "Calendar year 2024 but ISO year 2025"
  }
]`
      }
    ],
    gotchas: [
      '$dayOfWeek uses 1=Sunday, 7=Saturday. $isoDayOfWeek uses 1=Monday, 7=Sunday. Confusing the two shifts your weekend detection by one day and is one of the most common aggregation bugs.',
      '$isoWeekYear can differ from $year at the boundaries of the year. Late December days may belong to ISO year+1, and early January days may belong to ISO year-1. Always use $isoWeekYear (not $year) when grouping by $isoWeek.',
      '$week returns 0 for days before the first Sunday of the year (e.g., if Jan 1 is a Wednesday, Jan 1-4 are week 0). $isoWeek never returns 0, which makes it more predictable for reporting.',
      'If you group by $isoWeek but use $year instead of $isoWeekYear, documents from late December 2024 (ISO week 1 of 2025) will incorrectly group under 2024-W1 instead of 2025-W1, creating a phantom duplicate week.',
      'All ISO week operators accept timezone but the timezone only affects which local day a UTC timestamp maps to. Near midnight UTC, a timestamp may fall in different ISO weeks depending on the timezone, since the date itself may differ.'
    ],
    challenges: [
      { prompt: 'Create a weekly sales report using ISO weeks that shows week start date (Monday), total orders, and total revenue. Sort by week.', hint: 'Group by isoWeekYear and isoWeek, then use $dateFromParts with isoWeekYear/isoWeek/isoDayOfWeek:1 to reconstruct Monday' },
      { prompt: 'Find how many orders are placed on each ISO day of the week and determine whether Monday or Friday has more orders.', hint: '$group by { $isoDayOfWeek: "$createdAt" }, $sum for count, add $switch for day names, then $sort' },
      { prompt: 'Identify all logs from the last ISO week of 2024 (which may extend into January 2025) and count entries per service.', hint: 'Use $isoWeekYear:2024 and $isoWeek:52 (check if 53 exists too) in $match with $expr, then group by service' }
    ],
    starterCode: `// ISO calendar operators
db.orders.aggregate([
  { $project: {
    createdAt: 1,
    total: 1,
    isoYear: { $isoWeekYear: "$createdAt" },
    isoWeek: { $isoWeek: "$createdAt" },
    isoDow: { $isoDayOfWeek: "$createdAt" },
    // Compare with non-ISO
    stdWeek: { $week: "$createdAt" },
    stdDow: { $dayOfWeek: "$createdAt" }
  }},
  { $limit: 5 }
])`
  },

  'query-language.agg-date.date-arithmetic': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$dateAdd / $dateSubtract / $dateDiff / $dateTrunc - Date Arithmetic</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$dateAdd</code> and <code>$dateSubtract</code> add or remove a specified amount of time from a Date value. They accept a <code>unit</code> parameter: <code>"year"</code>, <code>"quarter"</code>, <code>"month"</code>, <code>"week"</code>, <code>"day"</code>, <code>"hour"</code>, <code>"minute"</code>, <code>"second"</code>, or <code>"millisecond"</code>. These are critical for computing deadlines, expiration dates, SLA windows, and time-relative queries like "orders from the last 30 days."</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateDiff - Measuring Intervals</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$dateDiff</code> calculates the difference between two dates in a specified unit. It takes <code>startDate</code>, <code>endDate</code>, and <code>unit</code> parameters. The result is always an integer representing the number of <strong>complete</strong> units between the two dates (truncated, not rounded). A difference of 1 day and 23 hours returns 1 in the "day" unit, not 2. This is essential for computing delivery times, user tenure, and time-to-resolution metrics.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$dateTrunc - Bucketing by Time Period</h3>
      <p class="text-sm text-ink-secondary"><code>$dateTrunc</code> truncates a Date to the start of a specified time unit. Truncating to <code>"month"</code> turns <code>2025-01-15T14:30:00Z</code> into <code>2025-01-01T00:00:00Z</code>. This is the most efficient way to group documents by time periods because it produces a proper Date value that can be used as a $group _id, enabling range queries and chart-friendly output. You can also specify a <code>binSize</code> for custom buckets like 2-week or 6-hour intervals.</p>
    `,
    syntax: `// $dateAdd - add time to a date
{
  $dateAdd: {
    startDate: <dateExpr>,
    unit: <string>,        // "year"|"quarter"|"month"|"week"|"day"|"hour"|"minute"|"second"|"millisecond"
    amount: <numberExpr>,
    timezone: <tzExpr>     // Optional
  }
}

// $dateSubtract - subtract time from a date
{
  $dateSubtract: {
    startDate: <dateExpr>,
    unit: <string>,
    amount: <numberExpr>,
    timezone: <tzExpr>
  }
}

// $dateDiff - difference between two dates
{
  $dateDiff: {
    startDate: <dateExpr>,
    endDate: <dateExpr>,
    unit: <string>,
    timezone: <tzExpr>,
    startOfWeek: <string>  // Optional: "monday"|"tuesday"|... (for unit "week")
  }
}

// $dateTrunc - truncate to time boundary
{
  $dateTrunc: {
    date: <dateExpr>,
    unit: <string>,
    binSize: <number>,     // Optional (default 1): e.g., 2 for bi-weekly
    timezone: <tzExpr>,
    startOfWeek: <string>  // Optional: day name for week truncation
  }
}`,
    examples: [
      {
        title: 'Calculate shipping SLA and overdue orders',
        description: 'Add 5 business days to order creation and flag overdue shipments',
        code: `db.orders.aggregate([
  { $match: { status: "shipped" } },
  { $addFields: {
    slaDeadline: {
      $dateAdd: {
        startDate: "$createdAt",
        unit: "day",
        amount: 7
      }
    },
    shippingDays: {
      $dateDiff: {
        startDate: "$createdAt",
        endDate: "$shippedAt",
        unit: "day"
      }
    }
  }},
  { $addFields: {
    isOverdue: { $gt: ["$shippedAt", "$slaDeadline"] }
  }},
  { $limit: 3 }
])`,
        result: `[
  {
    status: "shipped", createdAt: ISODate("2025-01-10T..."),
    shippedAt: ISODate("2025-01-13T..."),
    slaDeadline: ISODate("2025-01-17T..."),
    shippingDays: 3, isOverdue: false
  },
  {
    status: "shipped", createdAt: ISODate("2025-01-08T..."),
    shippedAt: ISODate("2025-01-18T..."),
    slaDeadline: ISODate("2025-01-15T..."),
    shippingDays: 10, isOverdue: true
  },
  {
    status: "shipped", createdAt: ISODate("2025-01-12T..."),
    shippedAt: ISODate("2025-01-14T..."),
    slaDeadline: ISODate("2025-01-19T..."),
    shippingDays: 2, isOverdue: false
  }
]`
      },
      {
        title: 'Daily revenue with $dateTrunc',
        description: 'Truncate order dates to day boundaries for clean daily grouping',
        code: `db.orders.aggregate([
  { $group: {
    _id: {
      $dateTrunc: {
        date: "$createdAt",
        unit: "day",
        timezone: "America/New_York"
      }
    },
    orders: { $sum: 1 },
    revenue: { $sum: "$total" }
  }},
  { $sort: { _id: 1 } },
  { $limit: 4 }
])`,
        result: `[
  { _id: ISODate("2025-01-13T05:00:00Z"), orders: 28, revenue: 3500.50 },
  { _id: ISODate("2025-01-14T05:00:00Z"), orders: 35, revenue: 4200.75 },
  { _id: ISODate("2025-01-15T05:00:00Z"), orders: 42, revenue: 5890.25 },
  { _id: ISODate("2025-01-16T05:00:00Z"), orders: 31, revenue: 3950.00 }
]`
      },
      {
        title: 'User tenure and cohort analysis',
        description: 'Calculate how long each user has been active and group into tenure cohorts',
        code: `db.users.aggregate([
  { $match: { active: true } },
  { $addFields: {
    tenureDays: {
      $dateDiff: {
        startDate: "$joinedAt",
        endDate: "$$NOW",
        unit: "day"
      }
    },
    tenureMonths: {
      $dateDiff: {
        startDate: "$joinedAt",
        endDate: "$$NOW",
        unit: "month"
      }
    },
    joinCohort: {
      $dateTrunc: {
        date: "$joinedAt",
        unit: "quarter"
      }
    }
  }},
  { $group: {
    _id: "$joinCohort",
    users: { $sum: 1 },
    avgTenureDays: { $avg: "$tenureDays" }
  }},
  { $sort: { _id: 1 } }
])`,
        result: `[
  { _id: ISODate("2023-04-01T00:00:00Z"), users: 5, avgTenureDays: 650 },
  { _id: ISODate("2023-07-01T00:00:00Z"), users: 8, avgTenureDays: 560 },
  { _id: ISODate("2024-01-01T00:00:00Z"), users: 12, avgTenureDays: 380 },
  { _id: ISODate("2024-07-01T00:00:00Z"), users: 15, avgTenureDays: 200 }
]`
      }
    ],
    gotchas: [
      '$dateDiff returns the number of COMPLETE units, truncated toward zero. 29 days difference in unit "month" returns 0, not 1. This catches people who expect rounding. Use a smaller unit and divide if you need fractional results.',
      '$dateAdd with unit "month" on January 31st yields February 28th (or 29th in a leap year), not March 3rd. MongoDB clamps to the last valid day of the target month. This is correct but often surprising.',
      '$dateTrunc with timezone produces Date values offset from UTC midnight. Truncating to "day" in "America/New_York" (UTC-5) produces dates at 05:00 UTC, not 00:00 UTC. Your grouping is correct but the _id dates look "wrong" to someone expecting midnight UTC.',
      'The binSize parameter in $dateTrunc must evenly divide the next larger unit for predictable results. binSize: 7 with unit "day" works but binSize: 10 with unit "day" does not align cleanly with months. binSize: 15 with unit "minute" divides evenly into an hour (4 bins).',
      '$dateSubtract with a negative amount is equivalent to $dateAdd. While this works, it makes code confusing. Use the operator that matches your intent -- $dateAdd for future dates, $dateSubtract for past dates.'
    ],
    challenges: [
      { prompt: 'Find all orders placed in the last 90 days using $dateSubtract from $$NOW and compute the average shipping time (createdAt to shippedAt) in hours.', hint: '$match: { createdAt: { $gte: { $dateSubtract: { startDate: "$$NOW", unit: "day", amount: 90 } } } }, then $dateDiff in "hour" unit' },
      { prompt: 'Build a bi-weekly (every 2 weeks) revenue chart using $dateTrunc with binSize: 2 and unit "week". Include order count and total per period.', hint: '$group with _id: { $dateTrunc: { date: "$createdAt", unit: "week", binSize: 2, startOfWeek: "monday" } }' },
      { prompt: 'Calculate user tenure in months and find the month with the most user anniversaries (i.e., users whose tenure crosses a year boundary this month).', hint: 'Compute tenureMonths with $dateDiff, then use $mod: ["$tenureMonths", 12] to check if current month is an anniversary month' }
    ],
    starterCode: `// Date arithmetic operators
db.orders.aggregate([
  { $addFields: {
    // When the order should ship by
    shipByDate: {
      $dateAdd: {
        startDate: "$createdAt",
        unit: "day",
        amount: 5
      }
    },
    // How long shipping took
    shippingTime: {
      $dateDiff: {
        startDate: "$createdAt",
        endDate: "$shippedAt",
        unit: "hour"
      }
    },
    // Truncate to week for grouping
    orderWeek: {
      $dateTrunc: {
        date: "$createdAt",
        unit: "week",
        startOfWeek: "monday"
      }
    }
  }}
])`
  },

  // ============================================================
  // MODULE: AGG-ARRAY — Array Expressions
  // ============================================================

  'query-language.agg-array.array-access': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$arrayElemAt / $first / $last - Accessing Array Elements</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$arrayElemAt</code> returns the element at a specified index from an array. It takes two arguments: the array and the index (zero-based). This is the general-purpose way to pluck a specific element from an array field during aggregation. When you know you want the first item from an order's items array or the third score from a user's scores, this is your operator.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Negative Indexing</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$arrayElemAt</code> supports negative indices, where <code>-1</code> is the last element, <code>-2</code> is second-to-last, and so on. This is extremely useful when you need the most recent entry in a chronologically-ordered array without knowing the array's length. If the index (positive or negative) exceeds the array bounds, the operator returns <strong>null</strong> rather than throwing an error -- this is a silent failure you must watch for.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$first and $last Shorthand</h3>
      <p class="text-sm text-ink-secondary"><code>$first</code> and <code>$last</code> are convenience operators equivalent to <code>$arrayElemAt</code> at index 0 and -1 respectively. In MongoDB 5.0+, they can also be used as accumulator operators in <code>$group</code> stages to return the first or last document value per group (order depends on preceding <code>$sort</code>). Be aware of this dual role -- as an array operator, <code>$first</code> returns the first element of an array; as an accumulator, it returns the first value encountered in the group.</p>
    `,
    syntax: `// $arrayElemAt - get element at index
{ $arrayElemAt: [ <arrayExpr>, <indexExpr> ] }
// Index: 0-based. Negative = from end (-1 = last)
// Out of bounds = null (no error)

// $first - shorthand for index 0
{ $first: <arrayExpr> }

// $last - shorthand for index -1
{ $last: <arrayExpr> }

// As accumulator in $group (different usage):
{ $first: <expr> }   // First value in group
{ $last: <expr> }    // Last value in group`,
    examples: [
      {
        title: 'Get first and last items from orders',
        description: 'Extract the first item ordered and the last item (most recently added)',
        code: `db.orders.aggregate([
  { $project: {
    userId: 1,
    total: 1,
    firstItem: { $first: "$items" },
    lastItem: { $last: "$items" },
    secondItem: { $arrayElemAt: ["$items", 1] }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    userId: ObjectId("..."),
    total: 149.99,
    firstItem: { productId: ObjectId("..."), name: "Wireless Mouse", qty: 1, price: 29.99 },
    lastItem: { productId: ObjectId("..."), name: "USB Hub", qty: 2, price: 19.99 },
    secondItem: { productId: ObjectId("..."), name: "Keyboard", qty: 1, price: 79.99 }
  },
  {
    _id: ObjectId("..."),
    userId: ObjectId("..."),
    total: 89.50,
    firstItem: { productId: ObjectId("..."), name: "Notebook", qty: 3, price: 12.50 },
    lastItem: { productId: ObjectId("..."), name: "Pen Set", qty: 1, price: 24.99 },
    secondItem: { productId: ObjectId("..."), name: "Folder Pack", qty: 2, price: 14.99 }
  }
]`
      },
      {
        title: 'Negative indexing for recent scores',
        description: 'Get the last two test scores for each user',
        code: `db.users.aggregate([
  { $match: { scores: { $exists: true, $ne: [] } } },
  { $project: {
    name: 1,
    latestScore: { $arrayElemAt: ["$scores", -1] },
    previousScore: { $arrayElemAt: ["$scores", -2] },
    improvement: {
      $subtract: [
        { $arrayElemAt: ["$scores", -1] },
        { $ifNull: [{ $arrayElemAt: ["$scores", -2] }, { $arrayElemAt: ["$scores", -1] }] }
      ]
    }
  }}
])`,
        result: `[
  { _id: ObjectId("..."), name: "Alice Chen", latestScore: 95, previousScore: 88, improvement: 7 },
  { _id: ObjectId("..."), name: "Bob Smith", latestScore: 72, previousScore: 70, improvement: 2 },
  { _id: ObjectId("..."), name: "Charlie Davis", latestScore: 60, previousScore: null, improvement: 0 }
]`
      },
      {
        title: 'Out of bounds safety',
        description: 'Demonstrate that accessing beyond array length returns null',
        code: `db.orders.aggregate([
  { $project: {
    itemCount: { $size: "$items" },
    fifthItem: { $arrayElemAt: ["$items", 4] },
    hasFifthItem: {
      $cond: {
        if: { $ne: [{ $arrayElemAt: ["$items", 4] }, null] },
        then: true,
        else: false
      }
    },
    // Safe first-element access
    firstItemName: {
      $ifNull: [
        { $getField: { field: "name", input: { $first: "$items" } } },
        "No items"
      ]
    }
  }},
  { $limit: 3 }
])`,
        result: `[
  { _id: ObjectId("..."), itemCount: 3, fifthItem: null, hasFifthItem: false, firstItemName: "Wireless Mouse" },
  { _id: ObjectId("..."), itemCount: 5, fifthItem: { productId: ObjectId("..."), name: "Cable", qty: 1, price: 9.99 }, hasFifthItem: true, firstItemName: "Laptop Stand" },
  { _id: ObjectId("..."), itemCount: 1, fifthItem: null, hasFifthItem: false, firstItemName: "Notebook" }
]`
      }
    ],
    gotchas: [
      '$arrayElemAt returns null for out-of-bounds indices WITHOUT any error. This means typos in index values or empty arrays silently produce null. Always validate array length with $size if the index is dynamic.',
      '$first and $last on an empty array return nothing (the field is missing from the result), not null. This is different from $arrayElemAt on an empty array which returns null. Test for both cases when handling potentially empty arrays.',
      '$first and $last have dual roles: as array operators (return first/last element of an array) and as accumulators in $group (return first/last document value). If you accidentally use { $first: "$name" } in a $project stage, it treats "$name" as an array, which gives unexpected results for non-array fields.',
      'Negative index -1 on an array of length 1 returns the only element (same as index 0). But -2 on a length-1 array returns null. Be careful when computing indices dynamically with subtraction.',
      '$arrayElemAt takes an array as the first argument. If the field is not an array (e.g., a string or number), it returns an error, not null. Always guard with $isArray if the field type is uncertain.'
    ],
    challenges: [
      { prompt: 'For each order, extract the most expensive item by first sorting the items array by price descending, then using $first to get the top item.', hint: 'Use $sortArray to sort items by price: -1, then $first on the sorted result, or use $maxN' },
      { prompt: 'Get the first and last tags for each product and determine if they are the same (single-tag products).', hint: '$first: "$tags", $last: "$tags", then $eq to compare. Handle empty tags array with $cond and $size' },
      { prompt: 'Build a user progress report showing their first score, latest score, and the score at the midpoint of their scores array.', hint: 'Use $arrayElemAt with index 0 for first, -1 for last, and { $floor: { $divide: [{ $size: "$scores" }, 2] } } for midpoint' }
    ],
    starterCode: `// Array access operators
db.orders.aggregate([
  { $project: {
    total: 1,
    itemCount: { $size: "$items" },
    firstItem: { $first: "$items" },
    lastItem: { $last: "$items" },
    // Negative index: second from end
    secondToLast: { $arrayElemAt: ["$items", -2] }
  }},
  { $limit: 5 }
])`
  },

  'query-language.agg-array.array-object-convert': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$arrayToObject / $objectToArray - Convert Between Arrays and Objects</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$objectToArray</code> converts a document (object) into an array of <code>{ k: "fieldName", v: fieldValue }</code> pairs. This unlocks a powerful capability: you can iterate over, filter, and transform an object's fields dynamically -- something normally impossible because MongoDB operators require you to name fields statically. When you have documents with dynamic or unknown field names (like the <code>specs</code> field in products), <code>$objectToArray</code> is the key to processing them programmatically.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$arrayToObject - The Reverse</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$arrayToObject</code> takes an array of key-value pairs and converts it back into a document. It accepts two formats: an array of <code>{ k: "key", v: value }</code> objects, or an array of two-element arrays <code>[["key1", value1], ["key2", value2]]</code>. This is how you create documents with computed field names -- something <code>$project</code> and <code>$addFields</code> cannot do directly.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Dynamic Field Access Pattern</h3>
      <p class="text-sm text-ink-secondary">The combination of <code>$objectToArray</code> + array manipulation + <code>$arrayToObject</code> is a powerful pattern for dynamic field access. You can filter an object to only certain keys, rename fields, merge two objects, or pivot rows to columns. For example, converting specs to an array, filtering to keys matching a regex, then converting back gives you a "partial object" that no other operator can produce.</p>
    `,
    syntax: `// $objectToArray - convert object to [{k, v}] array
{ $objectToArray: <objectExpr> }
// Returns: [ { k: "field1", v: value1 }, { k: "field2", v: value2 }, ... ]

// $arrayToObject - convert array to object
// Form 1: array of {k, v} pairs
{ $arrayToObject: [ { k: "key1", v: val1 }, { k: "key2", v: val2 } ] }

// Form 2: array of [key, value] pairs
{ $arrayToObject: [ ["key1", val1], ["key2", val2] ] }

// Returns: { key1: val1, key2: val2 }`,
    examples: [
      {
        title: 'Inspect product specs dynamically',
        description: 'Convert the specs subdocument to an array to count and list spec names',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    specEntries: { $objectToArray: "$specs" },
    specCount: { $size: { $objectToArray: "$specs" } }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    name: "Wireless Mouse",
    specEntries: [
      { k: "dpi", v: 1600 },
      { k: "wireless", v: true },
      { k: "battery", v: "AA" },
      { k: "weight", v: "85g" }
    ],
    specCount: 4
  },
  {
    _id: ObjectId("..."),
    name: "Mechanical Keyboard",
    specEntries: [
      { k: "switches", v: "Cherry MX Blue" },
      { k: "layout", v: "TKL" },
      { k: "backlight", v: "RGB" }
    ],
    specCount: 3
  }
]`
      },
      {
        title: 'Build dynamic object from array data',
        description: 'Convert user tags into a lookup object where each tag maps to true',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    tagLookup: {
      $arrayToObject: {
        $map: {
          input: "$tags",
          as: "tag",
          in: { k: "$$tag", v: true }
        }
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    name: "Alice Chen",
    tagLookup: { premium: true, early_adopter: true, newsletter: true }
  },
  {
    _id: ObjectId("..."),
    name: "Bob Smith",
    tagLookup: { free_tier: true, newsletter: true }
  }
]`
      },
      {
        title: 'Filter and reconstruct object fields',
        description: 'Keep only specs with string values (remove numeric specs)',
        code: `db.products.aggregate([
  { $addFields: {
    specPairs: { $objectToArray: "$specs" }
  }},
  { $addFields: {
    stringSpecs: {
      $arrayToObject: {
        $filter: {
          input: "$specPairs",
          as: "pair",
          cond: { $eq: [{ $type: "$$pair.v" }, "string"] }
        }
      }
    }
  }},
  { $project: {
    name: 1,
    stringSpecs: 1
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    _id: ObjectId("..."),
    name: "Wireless Mouse",
    stringSpecs: { battery: "AA", weight: "85g" }
  },
  {
    _id: ObjectId("..."),
    name: "Mechanical Keyboard",
    stringSpecs: { switches: "Cherry MX Blue", layout: "TKL", backlight: "RGB" }
  }
]`
      }
    ],
    gotchas: [
      '$objectToArray only works on document/object types. If the field is null, missing, or a non-object type, it throws an error. Always guard with $ifNull or $cond: { if: { $eq: [{ $type: "$field" }, "object"] } } before converting.',
      '$arrayToObject requires unique keys. If the input array contains duplicate k values, the LAST one wins silently. This can cause data loss if you are not careful when merging arrays.',
      'The k field in $arrayToObject must be a string. If your array has numeric keys (like [{ k: 1, v: "a" }]), the conversion fails. Convert keys to strings first with $toString.',
      '$objectToArray on deeply nested fields returns only the top-level keys of that subdocument. It does NOT recursively flatten nested objects. { specs: { display: { size: 15 } } } produces [{ k: "display", v: { size: 15 } }], not individual entries for size.',
      'When using the two-element array form of $arrayToObject (e.g., [["key", value]]), each inner array must have exactly 2 elements. Arrays with fewer or more elements cause an error.'
    ],
    challenges: [
      { prompt: 'Find all unique spec field names across all products. Hint: convert specs to arrays, unwind, then group.', hint: '$objectToArray: "$specs", then $unwind the result, then $group: { _id: "$specPairs.k" } to collect unique keys' },
      { prompt: 'Create a report that shows each product with its address fields merged into a single display string, using $objectToArray to iterate over the address.', hint: 'This applies to users with address: $objectToArray: "$address", then $reduce to concat k + ": " + v pairs' },
      { prompt: 'Build a "tag frequency" object for products where each tag maps to the count of products having that tag.', hint: '$unwind: "$tags", $group by tag with count, then use $group with $push: { k: "$_id", v: "$count" } and $arrayToObject' }
    ],
    starterCode: `// $objectToArray / $arrayToObject: Dynamic field access
db.products.aggregate([
  { $project: {
    name: 1,
    // Convert specs object to array of {k, v} pairs
    specPairs: { $objectToArray: "$specs" },
    // Build object from tags array
    tagFlags: {
      $arrayToObject: {
        $map: {
          input: "$tags",
          as: "t",
          in: { k: "$$t", v: true }
        }
      }
    }
  }},
  { $limit: 3 }
])`
  },

  'query-language.agg-array.set-operations': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$concatArrays / $setUnion / $setIntersection / $setDifference / $setEquals - Array and Set Operations</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$concatArrays</code> joins two or more arrays end-to-end, preserving duplicates and order. It is the array equivalent of string concatenation. The set operators -- <code>$setUnion</code>, <code>$setIntersection</code>, <code>$setDifference</code>, and <code>$setEquals</code> -- treat arrays as mathematical sets, meaning they ignore duplicates and element order. <code>$setUnion</code> combines all unique elements from multiple arrays, while <code>$setIntersection</code> returns only elements common to all input arrays.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$setDifference and $setEquals</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$setDifference</code> returns elements in the first array that do NOT appear in the second -- the relative complement. Unlike the other set operators, it takes exactly two arrays and is NOT commutative: <code>$setDifference: [A, B]</code> is different from <code>$setDifference: [B, A]</code>. <code>$setEquals</code> returns a boolean indicating whether two or more arrays contain exactly the same set of distinct elements, regardless of order or duplicates.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">Sets vs Arrays</h3>
      <p class="text-sm text-ink-secondary">The key distinction: <code>$concatArrays</code> preserves duplicates and order (array semantics), while the <code>$set*</code> operators deduplicate and ignore order (set semantics). If you need to combine two tag arrays keeping all occurrences, use <code>$concatArrays</code>. If you need unique tags across both, use <code>$setUnion</code>. These operators work with arrays of any type, including nested documents, but be aware that document comparison is field-order-sensitive.</p>
    `,
    syntax: `// $concatArrays - concatenate arrays (preserves duplicates and order)
{ $concatArrays: [ <array1>, <array2>, ... ] }

// $setUnion - unique elements from all arrays (set union)
{ $setUnion: [ <array1>, <array2>, ... ] }

// $setIntersection - elements common to ALL arrays
{ $setIntersection: [ <array1>, <array2>, ... ] }

// $setDifference - elements in first array NOT in second (A - B)
{ $setDifference: [ <array1>, <array2> ] }
// NOT commutative: [A, B] != [B, A]

// $setEquals - do arrays contain the same distinct elements?
{ $setEquals: [ <array1>, <array2>, ... ] }
// Returns: true or false`,
    examples: [
      {
        title: 'Merge user tags and product tags',
        description: 'Combine tags from a user lookup with product tags, both with and without deduplication',
        code: `db.products.aggregate([
  { $lookup: {
    from: "users",
    pipeline: [{ $limit: 1 }],
    as: "sampleUser"
  }},
  { $addFields: { sampleUser: { $first: "$sampleUser" } } },
  { $project: {
    name: 1,
    productTags: "$tags",
    userTags: "$sampleUser.tags",
    allTagsDuped: { $concatArrays: ["$tags", "$sampleUser.tags"] },
    allTagsUnique: { $setUnion: ["$tags", "$sampleUser.tags"] }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    name: "Wireless Mouse",
    productTags: ["electronics", "accessories", "wireless"],
    userTags: ["premium", "electronics", "newsletter"],
    allTagsDuped: ["electronics", "accessories", "wireless", "premium", "electronics", "newsletter"],
    allTagsUnique: ["accessories", "electronics", "newsletter", "premium", "wireless"]
  },
  {
    name: "Mechanical Keyboard",
    productTags: ["electronics", "accessories", "gaming"],
    userTags: ["premium", "electronics", "newsletter"],
    allTagsDuped: ["electronics", "accessories", "gaming", "premium", "electronics", "newsletter"],
    allTagsUnique: ["accessories", "electronics", "gaming", "newsletter", "premium"]
  }
]`
      },
      {
        title: 'Find tag differences between products',
        description: 'Use $setDifference and $setIntersection to compare two product tag lists',
        code: `db.products.aggregate([
  { $match: { name: { $in: ["Wireless Mouse", "Mechanical Keyboard"] } } },
  { $group: {
    _id: null,
    product1Tags: { $first: "$tags" },
    product2Tags: { $last: "$tags" }
  }},
  { $project: {
    _id: 0,
    sharedTags: { $setIntersection: ["$product1Tags", "$product2Tags"] },
    onlyInFirst: { $setDifference: ["$product1Tags", "$product2Tags"] },
    onlyInSecond: { $setDifference: ["$product2Tags", "$product1Tags"] },
    areSame: { $setEquals: ["$product1Tags", "$product2Tags"] }
  }}
])`,
        result: `[
  {
    sharedTags: ["electronics", "accessories"],
    onlyInFirst: ["wireless"],
    onlyInSecond: ["gaming"],
    areSame: false
  }
]`
      },
      {
        title: 'Detect users with exact same tag sets',
        description: 'Find pairs of users whose tags are set-equal despite different order',
        code: `db.users.aggregate([
  { $addFields: { sortedTags: { $sortArray: { input: "$tags", sortBy: 1 } } } },
  { $group: {
    _id: "$sortedTags",
    users: { $push: "$name" },
    count: { $sum: 1 }
  }},
  { $match: { count: { $gt: 1 } } },
  { $project: {
    tags: "$_id",
    users: 1,
    count: 1,
    _id: 0
  }}
])`,
        result: `[
  {
    tags: ["free_tier", "newsletter"],
    users: ["Bob Smith", "Charlie Davis"],
    count: 2
  },
  {
    tags: ["early_adopter", "newsletter", "premium"],
    users: ["Alice Chen", "Grace Kim"],
    count: 2
  }
]`
      }
    ],
    gotchas: [
      '$setDifference takes exactly 2 array arguments, not more. To compute A - B - C, chain: { $setDifference: [{ $setDifference: ["$a", "$b"] }, "$c"] }.',
      'All set operators treat null arrays as empty sets. $setUnion: [null, [1, 2]] returns [1, 2]. But $concatArrays: [null, [1, 2]] returns null, because null is not a valid array to concatenate.',
      'Set operators compare elements by value and type. The number 1 and the string "1" are DIFFERENT set elements. [1, "1"] has two distinct elements. This can cause unexpected results when data types are inconsistent.',
      'Document comparison in set operators is field-order-sensitive. { a: 1, b: 2 } and { b: 2, a: 1 } are treated as DIFFERENT elements. If your array contains subdocuments, normalize field order before using set operations.',
      '$setUnion, $setIntersection, and $setEquals can accept more than 2 arrays. $setIntersection: [A, B, C] returns elements common to ALL three. Forgetting this and nesting two calls adds unnecessary complexity.'
    ],
    challenges: [
      { prompt: 'Find users whose tags contain ALL of the tags ["premium", "newsletter"] using $setIntersection or $setIsSubset.', hint: '$setIsSubset: [["premium", "newsletter"], "$tags"] returns true if the target set is a subset of the user tags' },
      { prompt: 'For each product, compute the "tag gap" -- tags that exist in the category average but not on this product. Use $setDifference.', hint: 'First $group by category to collect $setUnion of all tags, then $lookup back and compute $setDifference: ["$categoryTags", "$tags"]' },
      { prompt: 'Merge user tags with a fixed required tags list ["active", "verified"] using $setUnion, then check if the user already had both required tags with $setEquals.', hint: '$setUnion: ["$tags", ["active", "verified"]] for merged, $setIsSubset: [["active", "verified"], "$tags"] for already-had check' }
    ],
    starterCode: `// Set operations on arrays
db.products.aggregate([
  { $project: {
    name: 1,
    tags: 1,
    // Combine with a fixed set of tags
    mergedTags: { $setUnion: ["$tags", ["sale", "featured"]] },
    // Find tags this product has that aren't in the promo list
    nonPromoTags: { $setDifference: ["$tags", ["sale", "featured", "new"]] },
    // Check if product tags match exactly
    isExactMatch: { $setEquals: ["$tags", ["electronics", "accessories"]] }
  }},
  { $limit: 5 }
])`
  },

  'query-language.agg-array.filter-map-reduce': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$filter / $map / $reduce - Array Transformation Operators</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$filter</code> returns a subset of an array containing only elements that match a condition. It takes <code>input</code> (the array), <code>as</code> (a variable name for the current element), and <code>cond</code> (a boolean expression). The variable is referenced with double-dollar notation: <code>$$item</code>. This is MongoDB's equivalent of JavaScript's <code>Array.filter()</code> and is essential for extracting relevant items from embedded arrays without using <code>$unwind</code>.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$map - Transform Every Element</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$map</code> applies an expression to every element of an array and returns a new array of the same length. Like $filter, it takes <code>input</code>, <code>as</code>, and an <code>in</code> expression (the transformation). This is MongoDB's <code>Array.map()</code>. Use it to extract a single field from embedded documents, compute derived values, or reshape array elements. A common pattern is <code>$map</code> + <code>$filter</code>: first filter to relevant elements, then transform them.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$reduce - Accumulate to a Single Value</h3>
      <p class="text-sm text-ink-secondary"><code>$reduce</code> iterates over an array and accumulates a single result. It takes <code>input</code>, <code>initialValue</code>, and an <code>in</code> expression that has access to two special variables: <code>$$value</code> (the accumulator, starting from initialValue) and <code>$$this</code> (the current element). This is MongoDB's <code>Array.reduce()</code>. It can compute sums, build strings, flatten nested arrays, or produce any single value from an array.</p>
    `,
    syntax: `// $filter - keep elements matching a condition
{
  $filter: {
    input: <arrayExpr>,
    as: <string>,          // Variable name (optional, default "this")
    cond: <boolExpr>,      // Condition using $$varName
    limit: <numberExpr>    // Optional: max elements to return (MongoDB 5.0+)
  }
}

// $map - transform each element
{
  $map: {
    input: <arrayExpr>,
    as: <string>,          // Variable name (optional, default "this")
    in: <expr>             // Expression using $$varName
  }
}

// $reduce - accumulate to a single value
{
  $reduce: {
    input: <arrayExpr>,
    initialValue: <expr>,  // Starting value for accumulator
    in: <expr>             // Expression using $$value (accumulator) and $$this (current)
  }
}`,
    examples: [
      {
        title: 'Filter high-value items from orders',
        description: 'Keep only items with price > $50 from each order',
        code: `db.orders.aggregate([
  { $project: {
    total: 1,
    allItems: "$items",
    expensiveItems: {
      $filter: {
        input: "$items",
        as: "item",
        cond: { $gt: ["$$item.price", 50] }
      }
    }
  }},
  { $addFields: {
    expensiveCount: { $size: "$expensiveItems" }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    total: 249.97,
    allItems: [
      { name: "Laptop Stand", qty: 1, price: 89.99 },
      { name: "USB Cable", qty: 3, price: 9.99 },
      { name: "Wireless Charger", qty: 1, price: 59.99 }
    ],
    expensiveItems: [
      { name: "Laptop Stand", qty: 1, price: 89.99 },
      { name: "Wireless Charger", qty: 1, price: 59.99 }
    ],
    expensiveCount: 2
  },
  {
    total: 29.99,
    allItems: [
      { name: "Phone Case", qty: 1, price: 19.99 },
      { name: "Screen Protector", qty: 2, price: 5.00 }
    ],
    expensiveItems: [],
    expensiveCount: 0
  }
]`
      },
      {
        title: 'Map order items to subtotals',
        description: 'Transform each item into its line total (qty * price)',
        code: `db.orders.aggregate([
  { $project: {
    itemSubtotals: {
      $map: {
        input: "$items",
        as: "item",
        in: {
          name: "$$item.name",
          lineTotal: { $multiply: ["$$item.qty", "$$item.price"] }
        }
      }
    },
    computedTotal: {
      $reduce: {
        input: "$items",
        initialValue: 0,
        in: { $add: ["$$value", { $multiply: ["$$this.qty", "$$this.price"] }] }
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    itemSubtotals: [
      { name: "Laptop Stand", lineTotal: 89.99 },
      { name: "USB Cable", lineTotal: 29.97 },
      { name: "Wireless Charger", lineTotal: 59.99 }
    ],
    computedTotal: 179.95
  },
  {
    itemSubtotals: [
      { name: "Phone Case", lineTotal: 19.99 },
      { name: "Screen Protector", lineTotal: 10.00 }
    ],
    computedTotal: 29.99
  }
]`
      },
      {
        title: 'Reduce tags to a comma-separated string',
        description: 'Use $reduce to build a display string from array elements',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    tags: 1,
    tagString: {
      $reduce: {
        input: "$tags",
        initialValue: "",
        in: {
          $cond: {
            if: { $eq: ["$$value", ""] },
            then: "$$this",
            else: { $concat: ["$$value", ", ", "$$this"] }
          }
        }
      }
    }
  }},
  { $limit: 3 }
])`,
        result: `[
  { name: "Alice Chen", tags: ["premium", "early_adopter", "newsletter"], tagString: "premium, early_adopter, newsletter" },
  { name: "Bob Smith", tags: ["free_tier", "newsletter"], tagString: "free_tier, newsletter" },
  { name: "Charlie Davis", tags: ["free_tier"], tagString: "free_tier" }
]`
      }
    ],
    gotchas: [
      'The "as" variable in $filter and $map is referenced with $$ (double dollar), e.g., $$item. Using single $ references a document field, not the loop variable. This is the most common mistake with these operators.',
      '$reduce uses $$value for the accumulator and $$this for the current element. These are fixed names and CANNOT be changed (unlike $filter/$map where you set the variable name). If you also have a field called "value" in your document, use "$$ROOT.value" to avoid ambiguity.',
      '$filter returns an empty array [] if no elements match, NOT null. This is actually convenient, but code that checks for null to detect "no matches" will miss it. Check with { $eq: [{ $size: "$filtered" }, 0] }.',
      '$map always returns an array with the same number of elements as the input. It cannot skip elements. If you need to both filter and transform, chain $filter inside $map\'s input, or $map first then $filter the result.',
      'The limit parameter in $filter (MongoDB 5.0+) applies AFTER the condition. It returns at most N elements that match the condition, not the first N elements. Without limit, $filter scans the entire array.'
    ],
    challenges: [
      { prompt: 'Filter each order\'s items to only those with qty > 1, then use $map to add a "subtotal" field (qty * price) to each remaining item.', hint: 'Chain: $filter with cond: { $gt: ["$$item.qty", 1] }, then $map over the filtered result to add the subtotal field' },
      { prompt: 'Use $reduce to compute the maximum score in each user\'s scores array without using $max.', hint: '$reduce with initialValue: -Infinity, in: { $cond: [{ $gt: ["$$this", "$$value"] }, "$$this", "$$value"] }' },
      { prompt: 'For each product, use $map to create a "spec summary" array that converts each spec entry to "key: value" strings.', hint: '$map over { $objectToArray: "$specs" }, in: { $concat: ["$$this.k", ": ", { $toString: "$$this.v" }] }' }
    ],
    starterCode: `// $filter / $map / $reduce
db.orders.aggregate([
  { $project: {
    // Filter: only items over $20
    bigItems: {
      $filter: {
        input: "$items",
        as: "item",
        cond: { $gt: ["$$item.price", 20] }
      }
    },
    // Map: extract just the names
    itemNames: {
      $map: {
        input: "$items",
        as: "item",
        in: "$$item.name"
      }
    },
    // Reduce: total qty across all items
    totalQty: {
      $reduce: {
        input: "$items",
        initialValue: 0,
        in: { $add: ["$$value", "$$this.qty"] }
      }
    }
  }}
])`
  },

  'query-language.agg-array.array-utils': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$in / $isArray / $size / $slice / $reverseArray / $range - Array Utility Operators</h2>
      <p class="text-sm text-ink-secondary mb-4">MongoDB provides a collection of utility operators for common array operations. The aggregation <code>$in</code> (distinct from the query <code>$in</code>) checks if a value exists in an array, returning a boolean. <code>$isArray</code> tests whether an expression resolves to an array type. <code>$size</code> returns the number of elements in an array. These three are your guard operators -- use them to validate arrays before passing them to other operators that would fail on null or non-array inputs.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$slice and $reverseArray</h3>
      <p class="text-sm text-ink-secondary mb-3">The aggregation <code>$slice</code> extracts a contiguous subset from an array. It can take 2 arguments (array, count) to get the first N elements, or 3 arguments (array, position, count) to get N elements starting from a position. Negative position counts from the end. <code>$reverseArray</code> returns the array with elements in reverse order. Together they handle pagination-style access to array data: reverse + slice gives you "last N" efficiently.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$range - Generate Number Sequences</h3>
      <p class="text-sm text-ink-secondary"><code>$range</code> generates an array of sequential integers from a start value (inclusive) to an end value (exclusive), with an optional step. <code>$range: [0, 5]</code> produces <code>[0, 1, 2, 3, 4]</code>. Combined with <code>$map</code>, it becomes a loop construct: you can iterate a fixed number of times, generate index sequences for <code>$arrayElemAt</code>, or create date series by mapping range values through <code>$dateAdd</code>.</p>
    `,
    syntax: `// $in (aggregation) - check membership in array
{ $in: [ <value>, <arrayExpr> ] }    // Returns: true or false

// $isArray - test if value is an array
{ $isArray: <expr> }                  // Returns: true or false

// $size (aggregation) - count elements
{ $size: <arrayExpr> }               // Returns: integer

// $slice (aggregation)
{ $slice: [ <array>, <n> ] }                    // First n elements (or last n if negative)
{ $slice: [ <array>, <position>, <n> ] }        // n elements from position

// $reverseArray - reverse element order
{ $reverseArray: <arrayExpr> }

// $range - generate integer sequence
{ $range: [ <start>, <end> ] }           // [start, end) step 1
{ $range: [ <start>, <end>, <step> ] }   // [start, end) with step`,
    examples: [
      {
        title: 'Check tag membership and array info',
        description: 'Validate arrays and check if specific tags exist',
        code: `db.users.aggregate([
  { $project: {
    name: 1,
    tagCount: { $size: { $ifNull: ["$tags", []] } },
    hasTags: { $isArray: "$tags" },
    isPremium: { $in: ["premium", { $ifNull: ["$tags", []] }] },
    hasNewsletter: { $in: ["newsletter", { $ifNull: ["$tags", []] }] }
  }}
])`,
        result: `[
  { name: "Alice Chen", tagCount: 3, hasTags: true, isPremium: true, hasNewsletter: true },
  { name: "Bob Smith", tagCount: 2, hasTags: true, isPremium: false, hasNewsletter: true },
  { name: "Charlie Davis", tagCount: 1, hasTags: true, isPremium: false, hasNewsletter: false }
]`
      },
      {
        title: 'Paginate order items with $slice',
        description: 'Get the top 2 items and the last item from each order',
        code: `db.orders.aggregate([
  { $project: {
    total: 1,
    itemCount: { $size: "$items" },
    firstTwo: { $slice: ["$items", 2] },
    lastItem: { $slice: ["$items", -1] },
    // Skip 1, take 2 (items at index 1 and 2)
    middleItems: { $slice: ["$items", 1, 2] }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    total: 249.97,
    itemCount: 4,
    firstTwo: [
      { name: "Laptop Stand", qty: 1, price: 89.99 },
      { name: "USB Cable", qty: 3, price: 9.99 }
    ],
    lastItem: [{ name: "Mouse Pad", qty: 1, price: 14.99 }],
    middleItems: [
      { name: "USB Cable", qty: 3, price: 9.99 },
      { name: "Wireless Charger", qty: 1, price: 59.99 }
    ]
  },
  {
    total: 29.99,
    itemCount: 2,
    firstTwo: [
      { name: "Phone Case", qty: 1, price: 19.99 },
      { name: "Screen Protector", qty: 2, price: 5.00 }
    ],
    lastItem: [{ name: "Screen Protector", qty: 2, price: 5.00 }],
    middleItems: [{ name: "Screen Protector", qty: 2, price: 5.00 }]
  }
]`
      },
      {
        title: 'Generate a date series with $range + $map',
        description: 'Create an array of the next 7 days from a reference date',
        code: `db.orders.aggregate([
  { $limit: 1 },
  { $project: {
    startDate: "$createdAt",
    next7Days: {
      $map: {
        input: { $range: [0, 7] },
        as: "dayOffset",
        in: {
          $dateAdd: {
            startDate: "$createdAt",
            unit: "day",
            amount: "$$dayOffset"
          }
        }
      }
    },
    // Generate even numbers 0-10
    evenNums: { $range: [0, 11, 2] },
    // Countdown
    countdown: { $reverseArray: { $range: [1, 6] } }
  }}
])`,
        result: `[
  {
    startDate: ISODate("2025-01-15T10:00:00Z"),
    next7Days: [
      ISODate("2025-01-15T10:00:00Z"),
      ISODate("2025-01-16T10:00:00Z"),
      ISODate("2025-01-17T10:00:00Z"),
      ISODate("2025-01-18T10:00:00Z"),
      ISODate("2025-01-19T10:00:00Z"),
      ISODate("2025-01-20T10:00:00Z"),
      ISODate("2025-01-21T10:00:00Z")
    ],
    evenNums: [0, 2, 4, 6, 8, 10],
    countdown: [5, 4, 3, 2, 1]
  }
]`
      }
    ],
    gotchas: [
      'The aggregation $in operator syntax is { $in: [value, array] } -- value first, then array. This is the OPPOSITE of the query $in which is { field: { $in: [array] } }. Swapping the order is a common and confusing error.',
      '$size in the aggregation framework is { $size: "$arrayField" }, while in the query framework it is { arrayField: { $size: N } } for exact length matching. They look similar but behave very differently.',
      '$size throws an error if the argument is not an array (including null). Always guard with { $size: { $ifNull: ["$arr", []] } } or check { $isArray: "$arr" } first.',
      '$slice always returns an array, even for a single element. $slice: ["$arr", -1] returns a one-element array, not the element itself. Use $arrayElemAt: ["$arr", -1] if you need the element, not a sub-array.',
      '$range produces integers only. You cannot generate a range of floats like [0.0, 0.5, 1.0]. For decimal ranges, generate integers with $range and then $map with $divide to scale them down.'
    ],
    challenges: [
      { prompt: 'Find all users who have more than 3 scores and show only their top 3 scores (last 3 in the array, assuming chronological order).', hint: '$match: { $expr: { $gt: [{ $size: "$scores" }, 3] } }, then $project with $slice: ["$scores", -3]' },
      { prompt: 'Use $range and $map to generate hourly time slots (0-23) and for each slot, count how many orders were created during that hour.', hint: 'Use $range: [0, 24] in a $project, then $map each hour to a lookup against orders grouped by hour' },
      { prompt: 'Reverse the items array in each order, then check if the product "USB Cable" is in any order using the aggregation $in operator.', hint: '$reverseArray: "$items", then $map to extract names, then { $in: ["USB Cable", "$itemNames"] }' }
    ],
    starterCode: `// Array utility operators
db.users.aggregate([
  { $project: {
    name: 1,
    tagCount: { $size: { $ifNull: ["$tags", []] } },
    hasTags: { $isArray: "$tags" },
    isPremium: { $in: ["premium", { $ifNull: ["$tags", []] }] },
    // First 2 scores
    recentScores: { $slice: ["$scores", -2] },
    // Scores in reverse
    scoresReversed: { $reverseArray: "$scores" },
    // Generate indices for the scores array
    scoreIndices: { $range: [0, { $size: { $ifNull: ["$scores", []] } }] }
  }}
])`
  },

  'query-language.agg-array.array-advanced': {
    explanation: `
      <h2 class="text-lg font-semibold text-ink-primary mb-3">$zip / $indexOfArray / $sortArray - Advanced Array Operations</h2>
      <p class="text-sm text-ink-secondary mb-4"><code>$zip</code> transposes multiple arrays, pairing elements at corresponding indices into sub-arrays. Given arrays <code>[1, 2, 3]</code> and <code>["a", "b", "c"]</code>, <code>$zip</code> produces <code>[[1, "a"], [2, "b"], [3, "c"]]</code>. This is analogous to Python's <code>zip()</code>. It is invaluable when you have parallel arrays that need to be correlated -- for example, matching a list of field names with a list of values, or combining scores with their corresponding dates.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$indexOfArray - Find Element Position</h3>
      <p class="text-sm text-ink-secondary mb-3"><code>$indexOfArray</code> searches an array for a specified value and returns the zero-based index of the first match. If not found, it returns <code>-1</code>. You can optionally specify start and end indices to limit the search range. This is MongoDB's equivalent of <code>Array.indexOf()</code>. Combine it with <code>$arrayElemAt</code> to do lookups in parallel arrays: find the index in one array, then use that index to access the corresponding element in another.</p>

      <h3 class="text-sm font-semibold text-ink-primary mb-2">$sortArray - Sort Without Unwinding</h3>
      <p class="text-sm text-ink-secondary"><code>$sortArray</code> (MongoDB 5.2+) sorts the elements of an array in place without needing to <code>$unwind</code>, <code>$sort</code>, and <code>$group</code>. For simple values, use <code>sortBy: 1</code> (ascending) or <code>sortBy: -1</code> (descending). For arrays of documents, specify field-level sort criteria: <code>sortBy: { price: -1, name: 1 }</code>. This operator is dramatically simpler and more performant than the unwind-sort-regroup pattern for sorting embedded arrays.</p>
    `,
    syntax: `// $zip - transpose arrays (pair elements at same index)
{
  $zip: {
    inputs: [ <array1>, <array2>, ... ],
    useLongestLength: <boolean>,    // false (default): stop at shortest
    defaults: [ <default1>, <default2>, ... ]  // Pad values for shorter arrays
  }
}
// Returns: [ [a1, b1], [a2, b2], [a3, b3], ... ]

// $indexOfArray - find index of value
{ $indexOfArray: [ <array>, <value> ] }                // Search entire array
{ $indexOfArray: [ <array>, <value>, <start> ] }       // From start index
{ $indexOfArray: [ <array>, <value>, <start>, <end> ] }// Within range
// Returns: 0-based index, or -1 if not found

// $sortArray - sort array elements
{
  $sortArray: {
    input: <arrayExpr>,
    sortBy: <sortSpec>     // 1 (asc) / -1 (desc) for scalars
                           // { field: 1, field2: -1 } for documents
  }
}`,
    examples: [
      {
        title: 'Zip scores with rank positions',
        description: 'Pair each user score with its rank number',
        code: `db.users.aggregate([
  { $match: { scores: { $exists: true, $not: { $size: 0 } } } },
  { $project: {
    name: 1,
    rankedScores: {
      $zip: {
        inputs: [
          { $range: [1, { $add: [{ $size: "$scores" }, 1] }] },
          { $sortArray: { input: "$scores", sortBy: -1 } }
        ]
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    name: "Alice Chen",
    rankedScores: [ [1, 95], [2, 88], [3, 82], [4, 76] ]
  },
  {
    name: "Bob Smith",
    rankedScores: [ [1, 72], [2, 70], [3, 65] ]
  }
]`
      },
      {
        title: 'Find tag position with $indexOfArray',
        description: 'Locate where a specific tag appears in each product\'s tag list',
        code: `db.products.aggregate([
  { $project: {
    name: 1,
    tags: 1,
    electronicsIndex: { $indexOfArray: ["$tags", "electronics"] },
    hasElectronics: {
      $ne: [{ $indexOfArray: ["$tags", "electronics"] }, -1]
    },
    // Find first tag starting from index 1 (skip first)
    secondOccurrence: {
      $indexOfArray: ["$tags", "accessories", 1]
    }
  }},
  { $limit: 3 }
])`,
        result: `[
  { name: "Wireless Mouse", tags: ["electronics", "accessories", "wireless"], electronicsIndex: 0, hasElectronics: true, secondOccurrence: 1 },
  { name: "Yoga Mat", tags: ["fitness", "accessories", "wellness"], electronicsIndex: -1, hasElectronics: false, secondOccurrence: 1 },
  { name: "Cookbook", tags: ["books", "cooking", "kitchen"], electronicsIndex: -1, hasElectronics: false, secondOccurrence: -1 }
]`
      },
      {
        title: 'Sort order items by price descending',
        description: 'Use $sortArray to sort embedded items without unwind',
        code: `db.orders.aggregate([
  { $project: {
    total: 1,
    // Sort items by price descending
    itemsByPrice: {
      $sortArray: {
        input: "$items",
        sortBy: { price: -1 }
      }
    },
    // Most expensive item (first after sort)
    mostExpensive: {
      $first: {
        $sortArray: {
          input: "$items",
          sortBy: { price: -1 }
        }
      }
    },
    // Cheapest item
    cheapest: {
      $last: {
        $sortArray: {
          input: "$items",
          sortBy: { price: -1 }
        }
      }
    }
  }},
  { $limit: 2 }
])`,
        result: `[
  {
    total: 249.97,
    itemsByPrice: [
      { name: "Laptop Stand", qty: 1, price: 89.99 },
      { name: "Wireless Charger", qty: 1, price: 59.99 },
      { name: "USB Cable", qty: 3, price: 9.99 }
    ],
    mostExpensive: { name: "Laptop Stand", qty: 1, price: 89.99 },
    cheapest: { name: "USB Cable", qty: 3, price: 9.99 }
  },
  {
    total: 29.99,
    itemsByPrice: [
      { name: "Phone Case", qty: 1, price: 19.99 },
      { name: "Screen Protector", qty: 2, price: 5.00 }
    ],
    mostExpensive: { name: "Phone Case", qty: 1, price: 19.99 },
    cheapest: { name: "Screen Protector", qty: 2, price: 5.00 }
  }
]`
      }
    ],
    gotchas: [
      '$zip by default uses the SHORTEST array length (useLongestLength: false). If your arrays have different lengths, elements from longer arrays are silently dropped. Set useLongestLength: true and provide defaults to preserve all elements.',
      '$indexOfArray uses strict equality for matching. It cannot find subdocuments by partial match -- the entire value must match exactly. To search for a document in an array of documents, you typically need $filter with a condition instead.',
      '$indexOfArray returns -1 when not found, not null or undefined. Code that checks for falsy values will treat -1 as truthy. Always compare explicitly: { $ne: [{ $indexOfArray: [...] }, -1] }.',
      '$sortArray requires MongoDB 5.2+. In older versions, you must use the $unwind -> $sort -> $group with $push pattern, which is much more verbose and potentially less performant. Check your MongoDB version before using this operator.',
      'When using $sortArray with sortBy on document fields, the sort is stable (elements with equal sort keys maintain their relative order). However, sorting by a field that does not exist in some elements places those elements first in ascending order, which may not be what you expect.'
    ],
    challenges: [
      { prompt: 'Use $zip to pair each user\'s scores with their index positions (0, 1, 2, ...) and find which position has the highest score on average across all users.', hint: '$zip: { inputs: [{ $range: [0, { $size: "$scores" }] }, "$scores"] }, then $unwind, then $group by the first element (index)' },
      { prompt: 'Sort each order\'s items by quantity descending, then by price descending as a tiebreaker. Show the result with the item rank (position in sorted order).', hint: '$sortArray: { input: "$items", sortBy: { qty: -1, price: -1 } }, then $zip with $range to add rank numbers' },
      { prompt: 'Find the position of the most expensive item in the original (unsorted) items array for each order. Use $indexOfArray after finding the max price item.', hint: 'Find max price with $max + $map, then use $indexOfArray to find an item with that price (note: $indexOfArray needs exact element match, so use $reduce or $filter approach)' }
    ],
    starterCode: `// $zip / $indexOfArray / $sortArray
db.orders.aggregate([
  { $project: {
    total: 1,
    // Sort items by price descending
    sortedItems: {
      $sortArray: {
        input: "$items",
        sortBy: { price: -1 }
      }
    },
    // Find where "USB Cable" is in the items
    cableIndex: {
      $indexOfArray: [
        { $map: { input: "$items", as: "i", in: "$$i.name" } },
        "USB Cable"
      ]
    },
    // Zip item names with their positions
    indexedItems: {
      $zip: {
        inputs: [
          { $range: [0, { $size: "$items" }] },
          { $map: { input: "$items", as: "i", in: "$$i.name" } }
        ]
      }
    }
  }},
  { $limit: 3 }
])`
  }

};

export default aggDateArray;