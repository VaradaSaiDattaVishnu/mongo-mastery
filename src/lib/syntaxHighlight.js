// Lightweight MongoDB syntax highlighter for JSX rendering

const KEYWORDS = ['db', 'aggregate', 'find', 'findOne', 'insertOne', 'insertMany', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'replaceOne', 'bulkWrite', 'countDocuments', 'estimatedDocumentCount', 'distinct', 'createIndex', 'dropIndex', 'explain', 'sort', 'limit', 'skip', 'project', 'pretty']

const OPERATORS = [
  '$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$nin',
  '$and', '$or', '$not', '$nor',
  '$exists', '$type',
  '$regex', '$expr', '$text', '$where', '$mod', '$jsonSchema',
  '$all', '$elemMatch', '$size',
  '$set', '$unset', '$inc', '$mul', '$rename', '$min', '$max', '$setOnInsert', '$currentDate',
  '$push', '$pull', '$pullAll', '$pop', '$addToSet', '$each', '$sort', '$slice', '$position',
  '$bit',
  '$match', '$project', '$group', '$sort', '$limit', '$skip', '$unwind', '$lookup',
  '$addFields', '$count', '$out', '$merge', '$bucket', '$bucketAuto', '$facet',
  '$graphLookup', '$redact', '$replaceRoot', '$replaceWith', '$sample', '$sortByCount',
  '$unionWith', '$densify', '$fill', '$setWindowFields',
  '$add', '$subtract', '$multiply', '$divide', '$abs', '$ceil', '$floor', '$round', '$trunc',
  '$pow', '$sqrt', '$exp', '$ln', '$log', '$log10',
  '$concat', '$substr', '$toLower', '$toUpper', '$trim', '$split',
  '$regexFind', '$regexFindAll', '$regexMatch', '$replaceOne', '$replaceAll',
  '$dateFromParts', '$dateToParts', '$dateFromString', '$dateToString',
  '$year', '$month', '$dayOfMonth', '$dayOfWeek', '$hour', '$minute', '$second',
  '$dateAdd', '$dateSubtract', '$dateDiff', '$dateTrunc',
  '$arrayElemAt', '$first', '$last', '$arrayToObject', '$objectToArray',
  '$concatArrays', '$setUnion', '$setIntersection', '$setDifference',
  '$filter', '$map', '$reduce', '$reverseArray', '$range', '$zip', '$indexOfArray', '$sortArray',
  '$cond', '$ifNull', '$switch',
  '$sum', '$avg', '$stdDevPop', '$stdDevSamp', '$accumulator', '$function',
  '$mergeObjects', '$getField', '$setField', '$unsetField', '$literal', '$let', '$convert', '$isNumber',
  '$toString', '$toInt', '$toLong', '$toDouble', '$toDecimal', '$toBool', '$toDate', '$toObjectId',
  '$meta', '$isArray',
]

export function tokenize(code) {
  const tokens = []
  let i = 0

  while (i < code.length) {
    // Comments
    if (code[i] === '/' && code[i + 1] === '/') {
      let end = code.indexOf('\n', i)
      if (end === -1) end = code.length
      tokens.push({ type: 'comment', value: code.slice(i, end) })
      i = end
      continue
    }

    // Strings
    if (code[i] === '"' || code[i] === "'") {
      const quote = code[i]
      let j = i + 1
      while (j < code.length && code[j] !== quote) {
        if (code[j] === '\\') j++
        j++
      }
      tokens.push({ type: 'string', value: code.slice(i, j + 1) })
      i = j + 1
      continue
    }

    // Numbers
    if (/\d/.test(code[i]) || (code[i] === '-' && /\d/.test(code[i + 1]))) {
      let j = i
      if (code[j] === '-') j++
      while (j < code.length && /[\d.]/.test(code[j])) j++
      tokens.push({ type: 'number', value: code.slice(i, j) })
      i = j
      continue
    }

    // Operators ($prefixed)
    if (code[i] === '$') {
      let j = i + 1
      while (j < code.length && /\w/.test(code[j])) j++
      const word = code.slice(i, j)
      tokens.push({ type: OPERATORS.includes(word) ? 'operator' : 'field', value: word })
      i = j
      continue
    }

    // Words
    if (/[a-zA-Z_]/.test(code[i])) {
      let j = i
      while (j < code.length && /\w/.test(code[j])) j++
      const word = code.slice(i, j)
      if (word === 'true' || word === 'false' || word === 'null') {
        tokens.push({ type: 'bool', value: word })
      } else if (word === 'new' || word === 'Date' || word === 'ObjectId' || word === 'ISODate' || word === 'NumberLong' || word === 'NumberInt' || word === 'NumberDecimal') {
        tokens.push({ type: 'keyword', value: word })
      } else if (KEYWORDS.includes(word)) {
        tokens.push({ type: 'method', value: word })
      } else {
        tokens.push({ type: 'field', value: word })
      }
      i = j
      continue
    }

    // Punctuation / whitespace
    tokens.push({ type: 'plain', value: code[i] })
    i++
  }

  return tokens
}

export function getTokenClass(type) {
  switch (type) {
    case 'keyword': return 'syntax-keyword'
    case 'string': return 'syntax-string'
    case 'number': return 'syntax-number'
    case 'operator': return 'syntax-operator'
    case 'field': return 'syntax-field'
    case 'comment': return 'syntax-comment'
    case 'method': return 'syntax-method'
    case 'bool': return 'syntax-bool'
    default: return ''
  }
}
