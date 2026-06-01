// In-memory sample datasets for the MongoDB shell simulator

export const collections = {
  users: [
    { _id: '507f1f77bcf86cd799439011', name: 'Alice Chen', email: 'alice@example.com', age: 28, role: 'admin', tags: ['developer', 'lead'], address: { city: 'San Francisco', state: 'CA', zip: '94102' }, scores: [88, 92, 76], joinedAt: new Date('2023-01-15'), active: true, loginCount: 342 },
    { _id: '507f1f77bcf86cd799439012', name: 'Bob Kumar', email: 'bob@example.com', age: 35, role: 'user', tags: ['developer'], address: { city: 'New York', state: 'NY', zip: '10001' }, scores: [65, 78, 90], joinedAt: new Date('2023-03-22'), active: true, loginCount: 89 },
    { _id: '507f1f77bcf86cd799439013', name: 'Carol Wright', email: 'carol@example.com', age: 42, role: 'admin', tags: ['manager', 'reviewer'], address: { city: 'Chicago', state: 'IL', zip: '60601' }, scores: [95, 88, 91], joinedAt: new Date('2022-11-08'), active: false, loginCount: 567 },
    { _id: '507f1f77bcf86cd799439014', name: 'Dave Park', email: 'dave@example.com', age: 24, role: 'user', tags: ['intern'], address: { city: 'Austin', state: 'TX', zip: '73301' }, scores: [72, 68, 85], joinedAt: new Date('2024-01-10'), active: true, loginCount: 12 },
    { _id: '507f1f77bcf86cd799439015', name: 'Eve Johnson', email: 'eve@example.com', age: 31, role: 'moderator', tags: ['developer', 'reviewer'], address: { city: 'Seattle', state: 'WA', zip: '98101' }, scores: [90, 94, 88], joinedAt: new Date('2023-06-15'), active: true, loginCount: 203 },
    { _id: '507f1f77bcf86cd799439016', name: 'Frank Li', email: 'frank@example.com', age: 29, role: 'user', tags: ['developer'], address: { city: 'San Francisco', state: 'CA', zip: '94103' }, scores: [80, 75, 82], joinedAt: new Date('2023-09-01'), active: true, loginCount: 145 },
    { _id: '507f1f77bcf86cd799439017', name: 'Grace Patel', email: 'grace@example.com', age: null, role: 'user', tags: [], address: { city: 'Denver', state: 'CO', zip: '80201' }, scores: [55, 62, 70], joinedAt: new Date('2024-02-28'), active: false, loginCount: 3 },
    { _id: '507f1f77bcf86cd799439018', name: 'Hank Wilson', email: 'hank@example.com', age: 55, role: 'admin', tags: ['director', 'reviewer'], address: { city: 'Boston', state: 'MA', zip: '02101' }, scores: [98, 96, 99], joinedAt: new Date('2021-05-20'), active: true, loginCount: 1205 },
  ],

  products: [
    { _id: 'p001', name: 'Wireless Mouse', category: 'electronics', price: 29.99, stock: 150, rating: 4.2, reviews: 89, tags: ['wireless', 'mouse', 'computer'], specs: { weight: '85g', battery: 'AA', dpi: 1600 }, vendor: 'TechCo', createdAt: new Date('2023-06-01') },
    { _id: 'p002', name: 'Mechanical Keyboard', category: 'electronics', price: 149.99, stock: 42, rating: 4.7, reviews: 234, tags: ['keyboard', 'mechanical', 'rgb'], specs: { switches: 'Cherry MX Blue', layout: 'TKL', weight: '900g' }, vendor: 'KeyBoard Inc', createdAt: new Date('2023-04-15') },
    { _id: 'p003', name: 'USB-C Hub', category: 'electronics', price: 49.99, stock: 0, rating: 3.8, reviews: 45, tags: ['usb-c', 'hub', 'adapter'], specs: { ports: 7, power: '100W', weight: '120g' }, vendor: 'TechCo', createdAt: new Date('2023-08-20') },
    { _id: 'p004', name: 'Running Shoes', category: 'sports', price: 119.99, stock: 80, rating: 4.5, reviews: 312, tags: ['shoes', 'running', 'sports'], specs: { weight: '280g', material: 'mesh', sole: 'rubber' }, vendor: 'SportMax', createdAt: new Date('2023-02-10') },
    { _id: 'p005', name: 'Yoga Mat', category: 'sports', price: 35.99, stock: 200, rating: 4.1, reviews: 67, tags: ['yoga', 'mat', 'fitness'], specs: { thickness: '6mm', material: 'TPE', length: '183cm' }, vendor: 'FitGear', createdAt: new Date('2023-07-05') },
    { _id: 'p006', name: 'Standing Desk', category: 'furniture', price: 599.99, stock: 15, rating: 4.8, reviews: 156, tags: ['desk', 'standing', 'ergonomic'], specs: { width: '140cm', height: '65-125cm', weight: '35kg', motor: 'dual' }, vendor: 'ErgoDesk', createdAt: new Date('2023-01-20') },
    { _id: 'p007', name: 'Noise-Cancelling Headphones', category: 'electronics', price: 349.99, stock: 28, rating: 4.9, reviews: 521, tags: ['headphones', 'anc', 'wireless', 'bluetooth'], specs: { driver: '40mm', battery: '30h', weight: '250g', codec: ['AAC', 'LDAC'] }, vendor: 'AudioPrime', createdAt: new Date('2023-03-01') },
    { _id: 'p008', name: 'Water Bottle', category: 'sports', price: 24.99, stock: 500, rating: 4.3, reviews: 178, tags: ['bottle', 'water', 'insulated'], specs: { capacity: '750ml', material: 'stainless steel', insulation: '24h cold' }, vendor: 'HydroLife', createdAt: new Date('2023-09-15') },
  ],

  orders: [
    { _id: 'ord001', userId: '507f1f77bcf86cd799439011', items: [{ productId: 'p001', name: 'Wireless Mouse', qty: 1, price: 29.99 }, { productId: 'p002', name: 'Mechanical Keyboard', qty: 1, price: 149.99 }], total: 179.98, status: 'delivered', shippedAt: new Date('2024-01-16'), createdAt: new Date('2024-01-15') },
    { _id: 'ord002', userId: '507f1f77bcf86cd799439012', items: [{ productId: 'p004', name: 'Running Shoes', qty: 1, price: 119.99 }], total: 119.99, status: 'delivered', shippedAt: new Date('2024-01-19'), createdAt: new Date('2024-01-18') },
    { _id: 'ord003', userId: '507f1f77bcf86cd799439011', items: [{ productId: 'p006', name: 'Standing Desk', qty: 1, price: 599.99 }, { productId: 'p003', name: 'USB-C Hub', qty: 2, price: 49.99 }], total: 699.97, status: 'shipped', shippedAt: new Date('2024-02-02'), createdAt: new Date('2024-02-01') },
    { _id: 'ord004', userId: '507f1f77bcf86cd799439013', items: [{ productId: 'p007', name: 'Noise-Cancelling Headphones', qty: 1, price: 349.99 }], total: 349.99, status: 'processing', shippedAt: null, createdAt: new Date('2024-02-10') },
    { _id: 'ord005', userId: '507f1f77bcf86cd799439015', items: [{ productId: 'p005', name: 'Yoga Mat', qty: 2, price: 35.99 }, { productId: 'p008', name: 'Water Bottle', qty: 3, price: 24.99 }], total: 146.95, status: 'delivered', shippedAt: new Date('2024-02-15'), createdAt: new Date('2024-02-14') },
    { _id: 'ord006', userId: '507f1f77bcf86cd799439014', items: [{ productId: 'p001', name: 'Wireless Mouse', qty: 1, price: 29.99 }], total: 29.99, status: 'cancelled', shippedAt: null, createdAt: new Date('2024-02-20') },
  ],

  logs: [
    { _id: 'log001', level: 'error', message: 'Connection timeout to database', service: 'api', timestamp: new Date('2024-02-10T08:15:00Z'), meta: { host: 'db-primary', retries: 3 } },
    { _id: 'log002', level: 'warn', message: 'Slow query detected: 2340ms', service: 'api', timestamp: new Date('2024-02-10T08:16:30Z'), meta: { collection: 'orders', operation: 'find' } },
    { _id: 'log003', level: 'info', message: 'User login successful', service: 'auth', timestamp: new Date('2024-02-10T08:17:00Z'), meta: { userId: '507f1f77bcf86cd799439011' } },
    { _id: 'log004', level: 'error', message: 'Out of memory: WiredTiger cache full', service: 'database', timestamp: new Date('2024-02-10T08:18:00Z'), meta: { cacheSize: '1.5GB', used: '1.49GB' } },
    { _id: 'log005', level: 'info', message: 'Backup completed successfully', service: 'ops', timestamp: new Date('2024-02-10T09:00:00Z'), meta: { size: '4.2GB', duration: '180s' } },
    { _id: 'log006', level: 'warn', message: 'High connection count: 450/500', service: 'database', timestamp: new Date('2024-02-10T10:30:00Z'), meta: { poolSize: 500, active: 450 } },
  ],
}

// Simple query engine for in-app practice
export function evaluateQuery(collectionName, query = {}) {
  const docs = collections[collectionName]
  if (!docs) return { error: `Collection '${collectionName}' not found. Available: ${Object.keys(collections).join(', ')}` }

  try {
    const results = docs.filter(doc => matchesQuery(doc, query))
    return { results, count: results.length }
  } catch (e) {
    return { error: e.message }
  }
}

function matchesQuery(doc, query) {
  for (const [key, condition] of Object.entries(query)) {
    if (key === '$and') {
      if (!Array.isArray(condition) || !condition.every(sub => matchesQuery(doc, sub))) return false
      continue
    }
    if (key === '$or') {
      if (!Array.isArray(condition) || !condition.some(sub => matchesQuery(doc, sub))) return false
      continue
    }
    if (key === '$nor') {
      if (!Array.isArray(condition) || condition.some(sub => matchesQuery(doc, sub))) return false
      continue
    }

    const value = getNestedValue(doc, key)

    // Regex literal shorthand: { name: /alice/i }
    if (condition instanceof RegExp) {
      if (Array.isArray(value)) {
        if (!value.some(v => typeof v === 'string' && condition.test(v))) return false
      } else if (typeof value !== 'string' || !condition.test(value)) {
        return false
      }
      continue
    }

    if (condition !== null && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
      if (!matchesOperators(value, condition)) return false
    } else if (Array.isArray(value) && !Array.isArray(condition)) {
      // Querying an array field with a scalar matches when the array contains it
      if (!value.some(v => looseEq(v, condition))) return false
    } else if (Array.isArray(value) && Array.isArray(condition)) {
      // Exact array match
      if (JSON.stringify(value) !== JSON.stringify(condition)) return false
    } else if (!looseEq(value, condition)) {
      return false
    }
  }
  return true
}

function matchesOperators(value, operators) {
  for (const [op, operand] of Object.entries(operators)) {
    switch (op) {
      case '$eq': if (!looseEq(value, operand)) return false; break
      case '$ne': if (looseEq(value, operand)) return false; break
      case '$gt': if (!comparable(value, operand) || cmp(value, operand) <= 0) return false; break
      case '$gte': if (!comparable(value, operand) || cmp(value, operand) < 0) return false; break
      case '$lt': if (!comparable(value, operand) || cmp(value, operand) >= 0) return false; break
      case '$lte': if (!comparable(value, operand) || cmp(value, operand) > 0) return false; break
      case '$in': if (!inList(value, operand)) return false; break
      case '$nin': if (inList(value, operand)) return false; break
      case '$exists': if (operand ? value === undefined : value !== undefined) return false; break
      case '$regex': {
        const re = operand instanceof RegExp ? operand : new RegExp(operand, operators.$options || '')
        if (Array.isArray(value)) {
          if (!value.some(v => typeof v === 'string' && re.test(v))) return false
        } else if (typeof value !== 'string' || !re.test(value)) {
          return false
        }
        break
      }
      case '$options': break // consumed alongside $regex
      case '$not':
        if (operand instanceof RegExp) {
          if (typeof value === 'string' && operand.test(value)) return false
        } else if (matchesOperators(value, operand)) {
          return false
        }
        break
      case '$size': if (!Array.isArray(value) || value.length !== operand) return false; break
      case '$all': if (!Array.isArray(value) || !asArray(operand).every(o => value.some(v => looseEq(v, o)))) return false; break
      case '$mod': {
        if (!Array.isArray(operand) || operand.length < 2) throw new Error('$mod requires an array: { $mod: [divisor, remainder] }')
        if (typeof value !== 'number' || value % operand[0] !== operand[1]) return false
        break
      }
      case '$type': if (!matchesType(value, operand)) return false; break
      case '$elemMatch': {
        if (!Array.isArray(value)) return false
        const asOps = operand !== null && typeof operand === 'object' && Object.keys(operand).every(k => k.startsWith('$'))
        const ok = value.some(el =>
          asOps ? matchesOperators(el, operand) : (el !== null && typeof el === 'object' && matchesQuery(el, operand))
        )
        if (!ok) return false
        break
      }
      default:
        throw new Error(`Operator '${op}' isn't supported in the in-browser simulator yet. Try it in MongoDB Compass against a real database.`)
    }
  }
  return true
}

// --- comparison / type helpers ---
function asArray(x) { return Array.isArray(x) ? x : [x] }

function looseEq(a, b) {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  return a === b
}

function inList(value, operand) {
  const list = asArray(operand)
  return list.some(o => {
    if (o instanceof RegExp) return typeof value === 'string' && o.test(value)
    if (Array.isArray(value)) return value.some(v => looseEq(v, o))
    return looseEq(value, o)
  })
}

// Only same-type scalars/dates are order-comparable (matches BSON comparison rules closely enough)
function comparable(a, b) {
  if (a == null || b == null) return false
  if (a instanceof Date && b instanceof Date) return true
  return typeof a === typeof b && (typeof a === 'number' || typeof a === 'string')
}

function cmp(a, b) {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return a < b ? -1 : a > b ? 1 : 0
}

function matchesType(value, operand) {
  const t = bsonType(value)
  return asArray(operand).map(normalizeType).some(want =>
    want === t || (want === 'number' && ['int', 'double', 'long', 'decimal'].includes(t))
  )
}

function normalizeType(t) {
  const codes = { 1: 'double', 2: 'string', 3: 'object', 4: 'array', 7: 'objectId', 8: 'bool', 9: 'date', 10: 'null', 16: 'int', 18: 'long', 19: 'decimal' }
  return typeof t === 'number' ? (codes[t] || String(t)) : t
}

function bsonType(value) {
  if (value === null) return 'null'
  if (value === undefined) return 'undefined'
  if (Array.isArray(value)) return 'array'
  if (value instanceof Date) return 'date'
  if (typeof value === 'boolean') return 'bool'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return Number.isInteger(value) ? 'int' : 'double'
  if (typeof value === 'object') return 'object'
  return typeof value
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((current, key) => {
    if (current === null || current === undefined) return undefined
    return current[key]
  }, obj)
}
