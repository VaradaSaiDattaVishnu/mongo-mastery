export const courses = [
  {
    id: 'query-language',
    title: 'MongoDB Query Language',
    subtitle: 'Every expression. Every operator. Complete mastery.',
    icon: 'Terminal',
    color: 'mongo-neon',
    modules: [
      {
        id: 'crud',
        title: 'CRUD Foundations',
        description: 'The bedrock: insertions, reads, updates, deletes at every scale.',
        lessons: [
          { id: 'document-model', title: 'The Document Model', desc: 'BSON, JSON, _id, ObjectId anatomy', practice: 'visual', difficulty: 'beginner' },
          { id: 'insert-one-many', title: 'insertOne & insertMany', desc: 'Write concern, ordered vs unordered, _id generation', practice: 'editor', difficulty: 'beginner' },
          { id: 'find-basics', title: 'find() Basics', desc: 'Exact match, projection, cursor behavior', practice: 'editor', difficulty: 'beginner' },
          { id: 'find-one-vs-find', title: 'findOne vs find', desc: 'Cursor semantics, memory implications at scale', practice: 'visual', difficulty: 'beginner' },
          { id: 'update-one-many', title: 'updateOne & updateMany', desc: 'Filter + update doc, matched vs modified count', practice: 'editor', difficulty: 'beginner' },
          { id: 'replace-one', title: 'replaceOne', desc: 'Full document replacement, when to use vs update', practice: 'editor', difficulty: 'beginner' },
          { id: 'delete-one-many', title: 'deleteOne & deleteMany', desc: 'Write concern, deletion at scale', practice: 'editor', difficulty: 'beginner' },
          { id: 'bulk-write', title: 'bulkWrite', desc: 'Ordered vs unordered, performance at 1M ops', practice: 'visual', difficulty: 'intermediate' },
          { id: 'count-documents', title: 'countDocuments vs estimatedDocumentCount', desc: 'Accuracy vs speed tradeoff', practice: 'visual', difficulty: 'intermediate' },
          { id: 'distinct', title: 'distinct()', desc: 'Memory limits, index usage at scale', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'comparison-ops',
        title: 'Comparison Operators',
        description: '$eq, $ne, $gt, $lt, $in, $nin -- and every edge case.',
        lessons: [
          { id: 'eq', title: '$eq', desc: 'Implicit vs explicit, type matching, null vs missing', practice: 'editor', difficulty: 'beginner' },
          { id: 'ne', title: '$ne', desc: 'Negation performance, index usage', practice: 'editor', difficulty: 'beginner' },
          { id: 'gt-gte', title: '$gt / $gte', desc: 'Numeric, date, string comparison, cross-type rules', practice: 'editor', difficulty: 'beginner' },
          { id: 'lt-lte', title: '$lt / $lte', desc: 'Range queries, compound with $gt', practice: 'editor', difficulty: 'beginner' },
          { id: 'in', title: '$in', desc: 'Array of values, regex in $in, performance at 1000+', practice: 'editor', difficulty: 'intermediate' },
          { id: 'nin', title: '$nin', desc: 'Negation, when $nin forces COLLSCAN', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'logical-ops',
        title: 'Logical Operators',
        description: '$and, $or, $not, $nor -- combining conditions.',
        lessons: [
          { id: 'and', title: '$and', desc: 'Implicit AND, explicit $and, when you MUST use explicit', practice: 'editor', difficulty: 'beginner' },
          { id: 'or', title: '$or', desc: 'Index usage with $or, sort behavior', practice: 'editor', difficulty: 'intermediate' },
          { id: 'not', title: '$not', desc: 'Regex negation, $not vs $ne differences', practice: 'editor', difficulty: 'intermediate' },
          { id: 'nor', title: '$nor', desc: 'Multiple negations, performance', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'element-ops',
        title: 'Element Operators',
        description: '$exists, $type -- testing field presence and types.',
        lessons: [
          { id: 'exists', title: '$exists', desc: 'Field presence, null handling -- $exists:true still matches null', practice: 'editor', difficulty: 'beginner' },
          { id: 'type', title: '$type', desc: 'BSON types, type aliases, checking multiple types', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'evaluation-ops',
        title: 'Evaluation Operators',
        description: '$regex, $expr, $text, $where, $jsonSchema, $mod.',
        lessons: [
          { id: 'regex', title: '$regex', desc: 'Pattern matching, options (i,m,x,s), anchored vs unanchored perf', practice: 'editor', difficulty: 'intermediate' },
          { id: 'expr', title: '$expr', desc: 'Aggregation expressions in find, comparing two fields', practice: 'editor', difficulty: 'advanced' },
          { id: 'json-schema', title: '$jsonSchema', desc: 'Schema validation, strict vs moderate', practice: 'compass', difficulty: 'advanced' },
          { id: 'mod', title: '$mod', desc: 'Modulo matching, negative numbers, floating point', practice: 'editor', difficulty: 'intermediate' },
          { id: 'text', title: '$text', desc: 'Text search, $meta textScore, stemming, stop words', practice: 'compass', difficulty: 'advanced' },
          { id: 'where', title: '$where', desc: 'JavaScript expressions -- why you should NEVER use this in production', practice: 'visual', difficulty: 'advanced' },
        ]
      },
      {
        id: 'array-query-ops',
        title: 'Array Query Operators',
        description: '$all, $elemMatch, $size -- querying into arrays.',
        lessons: [
          { id: 'all', title: '$all', desc: 'Match all elements, with $elemMatch inside $all', practice: 'editor', difficulty: 'intermediate' },
          { id: 'elem-match-query', title: '$elemMatch (query)', desc: 'Multiple conditions on same element vs dot notation', practice: 'editor', difficulty: 'intermediate' },
          { id: 'size', title: '$size', desc: 'Exact array length, cannot use with ranges (workaround)', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'update-field-ops',
        title: 'Update Operators -- Field',
        description: '$set, $unset, $inc, $mul, $rename, $min, $max, $setOnInsert, $currentDate.',
        lessons: [
          { id: 'set', title: '$set', desc: 'Set value, nested paths, creating intermediate docs', practice: 'editor', difficulty: 'beginner' },
          { id: 'unset', title: '$unset', desc: 'Remove field, array element unset leaves null', practice: 'editor', difficulty: 'beginner' },
          { id: 'inc', title: '$inc', desc: 'Atomic counters, increment/decrement at scale', practice: 'editor', difficulty: 'beginner' },
          { id: 'mul', title: '$mul', desc: 'Multiply, non-existent field creates zero', practice: 'editor', difficulty: 'intermediate' },
          { id: 'rename', title: '$rename', desc: 'Rename field, cannot rename across embedded docs', practice: 'editor', difficulty: 'intermediate' },
          { id: 'min-max', title: '$min / $max', desc: 'Conditional update, comparison rules, date usage', practice: 'editor', difficulty: 'intermediate' },
          { id: 'set-on-insert', title: '$setOnInsert', desc: 'Upsert-only fields, default value pattern', practice: 'editor', difficulty: 'intermediate' },
          { id: 'current-date', title: '$currentDate', desc: 'Timestamp vs date, $type option', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'update-array-ops',
        title: 'Update Operators -- Array',
        description: '$, $[], $[<id>], $push, $pull, $pop, $addToSet with arrayFilters.',
        lessons: [
          { id: 'positional', title: '$ (positional)', desc: 'Update matched element, only first match, nested arrays', practice: 'editor', difficulty: 'intermediate' },
          { id: 'all-positional', title: '$[] (all positional)', desc: 'Update all elements, combined with arrayFilters', practice: 'editor', difficulty: 'intermediate' },
          { id: 'filtered-positional', title: '$[<identifier>] (filtered)', desc: 'arrayFilters option, multiple conditions, nested', practice: 'editor', difficulty: 'advanced' },
          { id: 'push', title: '$push', desc: 'Add to array, with $each, $sort, $slice, $position', practice: 'editor', difficulty: 'beginner' },
          { id: 'pull', title: '$pull', desc: 'Remove matching elements, pull with conditions', practice: 'editor', difficulty: 'intermediate' },
          { id: 'pull-all', title: '$pullAll', desc: 'Remove exact values, vs $pull behavior', practice: 'editor', difficulty: 'intermediate' },
          { id: 'pop', title: '$pop', desc: 'Remove first/last, -1 vs 1', practice: 'editor', difficulty: 'beginner' },
          { id: 'add-to-set', title: '$addToSet', desc: 'Unique append, with $each, object equality', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'bitwise-ops',
        title: 'Bitwise & Misc Update Operators',
        description: '$bit -- AND, OR, XOR for permission flags.',
        lessons: [
          { id: 'bit', title: '$bit', desc: 'AND, OR, XOR, permission flag patterns', practice: 'editor', difficulty: 'advanced' },
        ]
      },
      {
        id: 'agg-core-stages',
        title: 'Aggregation -- Core Stages',
        description: '$match, $project, $group, $sort, $lookup, $unwind and more.',
        lessons: [
          { id: 'pipeline-mental-model', title: 'Pipeline Mental Model', desc: 'How documents flow through stages', practice: 'visual', difficulty: 'beginner' },
          { id: 'match', title: '$match', desc: 'Filter documents early, index usage', practice: 'editor', difficulty: 'beginner' },
          { id: 'project', title: '$project', desc: 'Shape output, include/exclude, computed fields', practice: 'editor', difficulty: 'beginner' },
          { id: 'group', title: '$group', desc: 'Group by key, accumulator expressions', practice: 'editor', difficulty: 'intermediate' },
          { id: 'sort', title: '$sort', desc: 'Order results, memory limits, index usage', practice: 'editor', difficulty: 'beginner' },
          { id: 'limit-skip', title: '$limit / $skip', desc: 'Pagination, skip at scale pitfalls', practice: 'editor', difficulty: 'beginner' },
          { id: 'unwind', title: '$unwind', desc: 'Flatten arrays, preserveNullAndEmptyArrays', practice: 'editor', difficulty: 'intermediate' },
          { id: 'lookup', title: '$lookup', desc: 'Left outer join, two collections joining', practice: 'editor', difficulty: 'intermediate' },
          { id: 'lookup-correlated', title: '$lookup (correlated)', desc: 'Pipeline lookup, let variables, perf vs uncorrelated', practice: 'editor', difficulty: 'advanced' },
          { id: 'add-fields', title: '$addFields / $set', desc: 'Add computed fields, overwrite existing', practice: 'editor', difficulty: 'beginner' },
          { id: 'count-stage', title: '$count', desc: 'Count documents in pipeline', practice: 'editor', difficulty: 'beginner' },
          { id: 'out', title: '$out', desc: 'Write to collection, replaces entire collection', practice: 'compass', difficulty: 'intermediate' },
          { id: 'merge', title: '$merge', desc: 'Upsert/merge, whenMatched/whenNotMatched', practice: 'compass', difficulty: 'advanced' },
        ]
      },
      {
        id: 'agg-advanced',
        title: 'Aggregation -- Advanced Stages',
        description: '$facet, $graphLookup, $bucket, $setWindowFields and more.',
        lessons: [
          { id: 'bucket', title: '$bucket', desc: 'Range-based grouping, histogram builder', practice: 'editor', difficulty: 'intermediate' },
          { id: 'bucket-auto', title: '$bucketAuto', desc: 'Auto-distributed buckets, granularity options', practice: 'editor', difficulty: 'intermediate' },
          { id: 'facet', title: '$facet', desc: 'Parallel pipelines, branching streams', practice: 'visual', difficulty: 'advanced' },
          { id: 'graph-lookup', title: '$graphLookup', desc: 'Recursive graph traversal, tree animation', practice: 'visual', difficulty: 'advanced' },
          { id: 'redact', title: '$redact', desc: 'Field-level access: $$DESCEND, $$PRUNE, $$KEEP', practice: 'editor', difficulty: 'advanced' },
          { id: 'replace-root', title: '$replaceRoot / $replaceWith', desc: 'Promote embedded doc, error on missing', practice: 'editor', difficulty: 'intermediate' },
          { id: 'sample', title: '$sample', desc: 'Random docs, under 5% vs over 5% strategy', practice: 'editor', difficulty: 'beginner' },
          { id: 'sort-by-count', title: '$sortByCount', desc: 'Group + sort shorthand, equivalent pipeline', practice: 'editor', difficulty: 'beginner' },
          { id: 'union-with', title: '$unionWith', desc: 'Combine collections, type coercion', practice: 'editor', difficulty: 'intermediate' },
          { id: 'densify', title: '$densify', desc: 'Fill gaps in time series, partitioned densification', practice: 'editor', difficulty: 'advanced' },
          { id: 'fill', title: '$fill', desc: 'Fill null/missing, linear interpolation, locf', practice: 'editor', difficulty: 'advanced' },
          { id: 'set-window-fields', title: '$setWindowFields', desc: 'Window functions: rank, denseRank, lag, lead', practice: 'editor', difficulty: 'advanced' },
        ]
      },
      {
        id: 'expr-arithmetic',
        title: 'Expressions -- Arithmetic',
        description: '$add, $subtract, $multiply, $divide, $mod, $round and math functions.',
        lessons: [
          { id: 'add-subtract', title: '$add / $subtract', desc: 'Numbers and dates, mixed-type behavior', practice: 'editor', difficulty: 'beginner' },
          { id: 'multiply-divide', title: '$multiply / $divide', desc: 'Product, division, divide-by-zero handling', practice: 'editor', difficulty: 'beginner' },
          { id: 'mod-expr', title: '$mod (expression)', desc: 'Modulo in aggregation context', practice: 'editor', difficulty: 'beginner' },
          { id: 'rounding', title: '$abs / $ceil / $floor / $round / $trunc', desc: 'Rounding strategies and edge cases', practice: 'editor', difficulty: 'intermediate' },
          { id: 'math-functions', title: '$pow / $sqrt / $exp / $ln / $log / $log10', desc: 'Mathematical expressions', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'expr-string',
        title: 'Expressions -- String',
        description: 'String manipulation, regex, type conversion -- every string expression.',
        lessons: [
          { id: 'concat-substr', title: '$concat / $substr / $substrBytes / $substrCP', desc: 'String building and slicing', practice: 'editor', difficulty: 'beginner' },
          { id: 'case-trim', title: '$toLower / $toUpper / $trim / $ltrim / $rtrim', desc: 'Cleaning strings', practice: 'editor', difficulty: 'beginner' },
          { id: 'search-index', title: '$strcasecmp / $indexOfBytes / $indexOfCP', desc: 'String searching', practice: 'editor', difficulty: 'intermediate' },
          { id: 'split-regex', title: '$split / $regexFind / $regexFindAll / $regexMatch', desc: 'Pattern matching in aggregation', practice: 'editor', difficulty: 'intermediate' },
          { id: 'replace', title: '$replaceOne / $replaceAll', desc: 'String replacement', practice: 'editor', difficulty: 'beginner' },
          { id: 'type-conversion', title: '$toString / $toInt / $toDouble / $toDate ...', desc: 'Complete type conversion suite', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'expr-date',
        title: 'Expressions -- Date',
        description: 'Date construction, extraction, arithmetic, formatting.',
        lessons: [
          { id: 'date-parts', title: '$dateFromParts / $dateToParts', desc: 'Construction and decomposition', practice: 'editor', difficulty: 'intermediate' },
          { id: 'date-string', title: '$dateFromString / $dateToString', desc: 'Parsing and formatting dates', practice: 'editor', difficulty: 'intermediate' },
          { id: 'date-extract', title: '$year / $month / $dayOfMonth / $dayOfWeek / $dayOfYear', desc: 'Date part extraction', practice: 'editor', difficulty: 'beginner' },
          { id: 'time-extract', title: '$hour / $minute / $second / $millisecond', desc: 'Time part extraction', practice: 'editor', difficulty: 'beginner' },
          { id: 'iso-calendar', title: '$week / $isoWeek / $isoDayOfWeek / $isoWeekYear', desc: 'ISO calendar functions', practice: 'editor', difficulty: 'intermediate' },
          { id: 'date-arithmetic', title: '$dateAdd / $dateSubtract / $dateDiff / $dateTrunc', desc: 'Date math operations', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'expr-array',
        title: 'Expressions -- Array',
        description: '$filter, $map, $reduce, set operations, and array utilities.',
        lessons: [
          { id: 'array-access', title: '$arrayElemAt / $first / $last', desc: 'Element access', practice: 'editor', difficulty: 'beginner' },
          { id: 'array-object-convert', title: '$arrayToObject / $objectToArray', desc: 'Conversion between arrays and objects', practice: 'editor', difficulty: 'intermediate' },
          { id: 'set-operations', title: '$concatArrays / $setUnion / $setIntersection / $setDifference', desc: 'Set operations on arrays', practice: 'editor', difficulty: 'intermediate' },
          { id: 'filter-map-reduce', title: '$filter / $map / $reduce', desc: 'Functional array processing', practice: 'editor', difficulty: 'advanced' },
          { id: 'array-utils', title: '$in / $isArray / $size / $slice / $reverseArray / $range', desc: 'Array utility expressions', practice: 'editor', difficulty: 'intermediate' },
          { id: 'array-advanced', title: '$zip / $indexOfArray / $sortArray', desc: 'Advanced array operations', practice: 'editor', difficulty: 'advanced' },
        ]
      },
      {
        id: 'expr-conditional',
        title: 'Expressions -- Conditional & Accumulator',
        description: '$cond, $switch, $sum, $avg, custom accumulators.',
        lessons: [
          { id: 'branching', title: '$cond / $ifNull / $switch', desc: 'Conditional branching logic', practice: 'editor', difficulty: 'intermediate' },
          { id: 'basic-accumulators', title: '$sum / $avg / $min / $max', desc: 'Basic accumulator expressions', practice: 'editor', difficulty: 'beginner' },
          { id: 'group-accumulators', title: '$first / $last / $push / $addToSet', desc: 'Group-stage accumulators', practice: 'editor', difficulty: 'intermediate' },
          { id: 'statistical', title: '$stdDevPop / $stdDevSamp', desc: 'Statistical accumulators', practice: 'editor', difficulty: 'advanced' },
          { id: 'custom-accumulators', title: '$accumulator / $function', desc: 'Custom JavaScript accumulators', practice: 'editor', difficulty: 'advanced' },
          { id: 'merge-objects', title: '$mergeObjects', desc: 'Object combination in aggregation', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'expr-object',
        title: 'Expressions -- Object & Literal',
        description: '$getField, $setField, $let, $literal, $type, $convert.',
        lessons: [
          { id: 'dynamic-fields', title: '$getField / $setField / $unsetField', desc: 'Dynamic field access', practice: 'editor', difficulty: 'advanced' },
          { id: 'literal', title: '$literal', desc: 'Escape $ prefixed values', practice: 'editor', difficulty: 'intermediate' },
          { id: 'let-variables', title: '$let', desc: 'Variable binding in expressions', practice: 'editor', difficulty: 'advanced' },
          { id: 'type-inspection', title: '$type / $convert / $isNumber', desc: 'Type inspection and conversion', practice: 'editor', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'indexes',
        title: 'Indexes Deep Dive',
        description: 'B-tree internals, every index type, ESR rule, explain() mastery.',
        lessons: [
          { id: 'btree-internals', title: 'B-tree Internals', desc: 'How B-trees work: insert, search, delete animated', practice: 'visual', difficulty: 'intermediate' },
          { id: 'single-field', title: 'Single Field Index', desc: 'Index scan vs collection scan', practice: 'visual', difficulty: 'beginner' },
          { id: 'compound-index', title: 'Compound Index', desc: 'ESR rule: Equality, Sort, Range', practice: 'visual', difficulty: 'intermediate' },
          { id: 'multikey', title: 'Multikey Index', desc: 'Array field indexing, limitations', practice: 'editor', difficulty: 'intermediate' },
          { id: 'text-index', title: 'Text Index', desc: 'Stemming, weights, language support', practice: 'compass', difficulty: 'advanced' },
          { id: 'geospatial', title: 'Geospatial Indexes', desc: '2dsphere, 2d, map visualization', practice: 'compass', difficulty: 'advanced' },
          { id: 'hashed', title: 'Hashed Index', desc: 'Shard key hashing, even distribution', practice: 'visual', difficulty: 'intermediate' },
          { id: 'wildcard', title: 'Wildcard Index', desc: 'Dynamic schema indexing', practice: 'editor', difficulty: 'advanced' },
          { id: 'partial', title: 'Partial Index', desc: 'Filter expression, space savings', practice: 'editor', difficulty: 'intermediate' },
          { id: 'sparse', title: 'Sparse Index', desc: 'vs partial index, null handling', practice: 'editor', difficulty: 'intermediate' },
          { id: 'ttl', title: 'TTL Index', desc: 'Auto-expiry for sessions, logs, temp data', practice: 'compass', difficulty: 'intermediate' },
          { id: 'unique', title: 'Unique Index', desc: 'Compound unique, null handling edge cases', practice: 'editor', difficulty: 'intermediate' },
          { id: 'hidden', title: 'Hidden Index', desc: 'Test index removal safely without dropping', practice: 'compass', difficulty: 'intermediate' },
          { id: 'explain-mastery', title: 'explain() Mastery', desc: 'Reading explain output: IXSCAN, COLLSCAN, SORT, FETCH', practice: 'visual', difficulty: 'advanced' },
          { id: 'index-intersection', title: 'Index Intersection', desc: 'When MongoDB uses multiple indexes', practice: 'visual', difficulty: 'advanced' },
          { id: 'covered-queries', title: 'Covered Queries', desc: 'Index-only queries, projection requirements', practice: 'editor', difficulty: 'advanced' },
          { id: 'index-builds', title: 'Index Build Operations', desc: 'Foreground vs background, production impact', practice: 'compass', difficulty: 'advanced' },
        ]
      },
    ]
  },
  {
    id: 'at-scale',
    title: 'MongoDB at Scale',
    subtitle: 'Schema design, sharding, replication, performance at 100M+ docs.',
    icon: 'Server',
    color: 'accent-info',
    modules: [
      {
        id: 'schema-design',
        title: 'Schema Design Patterns',
        description: '14 production-proven patterns for real-world MongoDB.',
        lessons: [
          { id: 'embed-vs-reference', title: 'Embedding vs Referencing', desc: 'Social media post with comments -- when to embed, when to reference', practice: 'visual', difficulty: 'beginner' },
          { id: 'subset-pattern', title: 'Subset Pattern', desc: 'E-commerce product with 10K reviews', practice: 'visual', difficulty: 'intermediate' },
          { id: 'computed-pattern', title: 'Computed Pattern', desc: 'Analytics dashboard with real-time counts', practice: 'visual', difficulty: 'intermediate' },
          { id: 'bucket-pattern', title: 'Bucket Pattern', desc: 'IoT sensor data: millions of readings', practice: 'visual', difficulty: 'intermediate' },
          { id: 'extended-reference', title: 'Extended Reference', desc: 'Order with customer info snapshot', practice: 'visual', difficulty: 'intermediate' },
          { id: 'approximation', title: 'Approximation Pattern', desc: 'Page view counters at 100K req/s', practice: 'visual', difficulty: 'advanced' },
          { id: 'tree-patterns', title: 'Tree Patterns', desc: 'Org chart, category hierarchy, materialized path, nested sets', practice: 'visual', difficulty: 'advanced' },
          { id: 'polymorphic', title: 'Polymorphic Pattern', desc: 'Multi-type products in one collection', practice: 'visual', difficulty: 'intermediate' },
          { id: 'schema-versioning', title: 'Schema Versioning', desc: 'Migrating 50M docs without downtime', practice: 'compass', difficulty: 'advanced' },
          { id: 'outlier-pattern', title: 'Outlier Pattern', desc: 'Celebrity with 50M followers vs normal user', practice: 'visual', difficulty: 'advanced' },
          { id: 'attribute-pattern', title: 'Attribute Pattern', desc: 'Product with variable attributes', practice: 'visual', difficulty: 'intermediate' },
          { id: 'doc-versioning', title: 'Document Versioning', desc: 'Audit trail, content history', practice: 'visual', difficulty: 'intermediate' },
          { id: 'anti-patterns', title: 'Anti-patterns', desc: 'Massive arrays, unbounded growth, unnecessary indexes', practice: 'visual', difficulty: 'beginner' },
        ]
      },
      {
        id: 'replication',
        title: 'Replication',
        description: 'Replica sets, elections, failover, read/write concerns.',
        lessons: [
          { id: 'replica-set-arch', title: 'Replica Set Architecture', desc: 'Primary, secondary, arbiter -- animated', practice: 'visual', difficulty: 'beginner' },
          { id: 'elections', title: 'Elections & Failover', desc: 'Election process, priority, votes', practice: 'visual', difficulty: 'intermediate' },
          { id: 'oplog', title: 'Oplog Deep Dive', desc: 'Oplog size, tailing, replication window', practice: 'compass', difficulty: 'advanced' },
          { id: 'read-preferences', title: 'Read Preferences', desc: 'primary, secondary, nearest -- tradeoffs', practice: 'visual', difficulty: 'intermediate' },
          { id: 'write-concern', title: 'Write Concern', desc: 'w:1 vs w:majority vs w:0 at scale', practice: 'visual', difficulty: 'intermediate' },
          { id: 'read-concern', title: 'Read Concern', desc: 'local, available, majority, linearizable, snapshot', practice: 'visual', difficulty: 'advanced' },
          { id: 'causal-consistency', title: 'Causal Consistency', desc: 'Logical clock, sessions diagram', practice: 'visual', difficulty: 'advanced' },
        ]
      },
      {
        id: 'sharding',
        title: 'Sharding',
        description: 'Distribute data across shards for horizontal scaling.',
        lessons: [
          { id: 'why-shard', title: 'Why Shard? When?', desc: 'Growth curve hitting limits', practice: 'visual', difficulty: 'beginner' },
          { id: 'shard-architecture', title: 'Sharding Architecture', desc: 'mongos, config servers, shard servers', practice: 'visual', difficulty: 'intermediate' },
          { id: 'shard-key-selection', title: 'Shard Key Selection', desc: 'Cardinality, frequency, monotonicity', practice: 'visual', difficulty: 'intermediate' },
          { id: 'range-sharding', title: 'Range Sharding', desc: 'Hot spots, chunk migration', practice: 'visual', difficulty: 'intermediate' },
          { id: 'hashed-sharding', title: 'Hashed Sharding', desc: 'Even distribution, range query cost', practice: 'visual', difficulty: 'intermediate' },
          { id: 'zone-sharding', title: 'Zone Sharding', desc: 'Geographic data locality', practice: 'visual', difficulty: 'advanced' },
          { id: 'chunk-balancing', title: 'Chunk Splitting & Balancing', desc: 'Chunks moving between shards', practice: 'visual', difficulty: 'advanced' },
          { id: 'targeted-vs-scatter', title: 'Targeted vs Scatter-Gather', desc: 'Query routing with shard key', practice: 'visual', difficulty: 'advanced' },
          { id: 'resharding', title: 'Resharding', desc: 'Changing shard key (5.0+)', practice: 'compass', difficulty: 'advanced' },
          { id: 'shard-key-antipatterns', title: 'Shard Key Anti-patterns', desc: 'ObjectId, low-cardinality, compound mistakes', practice: 'visual', difficulty: 'intermediate' },
        ]
      },
      {
        id: 'transactions',
        title: 'Transactions & Consistency',
        description: 'ACID guarantees, multi-doc transactions, distributed transactions.',
        lessons: [
          { id: 'single-doc-atomicity', title: 'Single-Doc Atomicity', desc: 'Why it is usually enough', practice: 'visual', difficulty: 'beginner' },
          { id: 'multi-doc-txn', title: 'Multi-Document Transactions', desc: 'Session, startTransaction, commit, abort', practice: 'compass', difficulty: 'intermediate' },
          { id: 'txn-limits', title: 'Transaction Limits', desc: '16MB oplog, time limits, lock behavior', practice: 'visual', difficulty: 'advanced' },
          { id: 'distributed-txn', title: 'Distributed Transactions', desc: 'Cross-shard transactions, performance cost', practice: 'visual', difficulty: 'advanced' },
          { id: 'snapshot-isolation', title: 'Snapshot Isolation', desc: 'Read your own writes', practice: 'visual', difficulty: 'advanced' },
        ]
      },
      {
        id: 'performance',
        title: 'Performance & Operations',
        description: 'Profiler, WiredTiger, change streams, time series, capacity planning.',
        lessons: [
          { id: 'query-profiler', title: 'Query Profiler', desc: 'Slow query log, db.setProfilingLevel()', practice: 'compass', difficulty: 'intermediate' },
          { id: 'explain-depth', title: 'explain() in Depth', desc: 'queryPlanner, executionStats, allPlansExecution', practice: 'compass', difficulty: 'advanced' },
          { id: 'connection-pooling', title: 'Connection Pooling', desc: 'maxPoolSize, connection storms', practice: 'visual', difficulty: 'intermediate' },
          { id: 'wiredtiger', title: 'WiredTiger Cache', desc: 'Cache sizing, dirty page eviction', practice: 'visual', difficulty: 'advanced' },
          { id: 'compression', title: 'Compression', desc: 'snappy, zlib, zstd -- tradeoffs at 100GB+', practice: 'visual', difficulty: 'intermediate' },
          { id: 'change-streams', title: 'Change Streams', desc: 'Real-time data pipeline', practice: 'compass', difficulty: 'advanced' },
          { id: 'time-series', title: 'Time Series Collections', desc: 'Bucketing, meta field, granularity', practice: 'compass', difficulty: 'advanced' },
          { id: 'capped-collections', title: 'Capped Collections', desc: 'Circular buffer, fixed-size collection', practice: 'compass', difficulty: 'intermediate' },
          { id: 'gridfs', title: 'GridFS', desc: 'Large file storage in MongoDB', practice: 'compass', difficulty: 'intermediate' },
          { id: 'backup', title: 'Backup Strategies', desc: 'mongodump, filesystem snapshot, cloud backup', practice: 'compass', difficulty: 'intermediate' },
          { id: 'monitoring', title: 'Monitoring', desc: 'mongostat, mongotop, Atlas metrics', practice: 'compass', difficulty: 'intermediate' },
          { id: 'capacity-planning', title: 'Capacity Planning', desc: 'Working set size, IOPS, network bandwidth', practice: 'visual', difficulty: 'advanced' },
        ]
      },
      {
        id: 'architectures',
        title: 'Real-World Architectures',
        description: 'Production systems at massive scale.',
        lessons: [
          { id: 'social-feed', title: 'Social Media Feed', desc: '500M users, fan-out on write vs read', practice: 'visual', difficulty: 'advanced' },
          { id: 'ecommerce-catalog', title: 'E-commerce Catalog', desc: '10M products, faceted search', practice: 'visual', difficulty: 'advanced' },
          { id: 'iot-platform', title: 'IoT Platform', desc: '1B daily events, time series', practice: 'visual', difficulty: 'advanced' },
          { id: 'realtime-analytics', title: 'Real-time Analytics', desc: '100K events/sec, pre-aggregation', practice: 'visual', difficulty: 'advanced' },
          { id: 'content-management', title: 'Content Management', desc: 'Versioning, workflow, localization', practice: 'visual', difficulty: 'intermediate' },
          { id: 'chat-messaging', title: 'Chat / Messaging', desc: 'Conversation threading, read receipts', practice: 'visual', difficulty: 'advanced' },
          { id: 'geospatial-app', title: 'Geospatial App', desc: 'Ride-hailing, nearby search', practice: 'visual', difficulty: 'advanced' },
          { id: 'multi-tenant', title: 'Multi-tenant SaaS', desc: 'Isolation strategies, tenant sharding', practice: 'visual', difficulty: 'advanced' },
        ]
      },
    ]
  },
  {
    id: 'db-foundations',
    title: 'Database Foundations',
    subtitle: 'SQL, PostgreSQL, and the relational world. Coming soon.',
    icon: 'Database',
    color: 'accent-info',
    modules: [],
    comingSoon: true,
  }
]

// Helpers
export function getCourse(courseId) {
  return courses.find(c => c.id === courseId)
}

export function getModule(courseId, moduleId) {
  const course = getCourse(courseId)
  return course?.modules.find(m => m.id === moduleId)
}

export function getLesson(courseId, moduleId, lessonId) {
  const mod = getModule(courseId, moduleId)
  return mod?.lessons.find(l => l.id === lessonId)
}

export function getLessonIndex(courseId, moduleId, lessonId) {
  const mod = getModule(courseId, moduleId)
  return mod?.lessons.findIndex(l => l.id === lessonId) ?? -1
}

export function getAdjacentLessons(courseId, moduleId, lessonId) {
  const mod = getModule(courseId, moduleId)
  if (!mod) return { prev: null, next: null }
  const idx = mod.lessons.findIndex(l => l.id === lessonId)
  return {
    prev: idx > 0 ? mod.lessons[idx - 1] : null,
    next: idx < mod.lessons.length - 1 ? mod.lessons[idx + 1] : null,
  }
}

export function getTotalLessons(courseId) {
  const course = getCourse(courseId)
  if (!course) return 0
  return course.modules.reduce((sum, m) => sum + m.lessons.length, 0)
}
