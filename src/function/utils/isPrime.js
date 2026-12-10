import { deepMap } from '../../utils/collection.js'
import { factory } from '../../utils/factory.js'

const name = 'isPrime'
const dependencies = [
  'typed',
  'isInteger',
  'mod',
  'subtractScalar',
  'divideScalar',
  'smallerEq',
  'isZero',
  'powmod',
  'log2',
  'number',
  '?bignumber',
  '?bigint'
]

// Below this, trial division; at or above it, Miller-Rabin
const TRIAL_LIMIT = 2147483648

// Deterministic Miller-Rabin bases, see
// https://en.wikipedia.org/wiki/Miller%E2%80%93Rabin_primality_test#Testing_against_small_sets_of_bases
const FIXED_BASES_LIMIT = '3317044064679887385961981'
const FIXED_BASES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41]

// Trial division for an integer x < 2^31
function isPrimeSmall (x) {
  if (x <= 3) {
    return x > 1
  }
  if (x % 2 === 0 || x % 3 === 0) {
    return false
  }
  for (let i = 5; i * i <= x; i += 6) {
    if (x % i === 0 || x % (i + 2) === 0) {
      return false
    }
  }
  return true
}

export const createIsPrime = /* #__PURE__ */ factory(name, dependencies, ({
  typed,
  isInteger,
  mod,
  subtractScalar,
  divideScalar,
  smallerEq,
  isZero,
  powmod,
  log2,
  number,
  bignumber,
  bigint
}) => {
  // Resolved ops per type, filled on first use and reused so small inputs
  // don't pay for the lookups
  let numberOps, bigintOps, bigNumberOps

  /**
   * Test whether a value is prime: has no divisors other than itself and one.
   * The function supports type `number`, `bigint` and `BigNumber`.
   * Non-integer values are not prime.
   *
   * The function is evaluated element-wise in case of Array or Matrix input.
   *
   * Syntax:
   *
   *     math.isPrime(x)
   *
   * Examples:
   *
   *    math.isPrime(3)                     // returns true
   *    math.isPrime(-2)                    // returns false
   *    math.isPrime(0)                     // returns false
   *    math.isPrime(-0)                    // returns false
   *    math.isPrime(0.5)                   // returns false
   *    math.isPrime('2')                   // returns true
   *    math.isPrime([2, 17, 100])           // returns [true, true, false]
   *
   * See also:
   *
   *    isNumeric, isZero, isNegative, isInteger
   *
   * @param {number | BigNumber | bigint | Array | Matrix} x  Value to be tested
   * @return {boolean}  Returns true when `x` is larger than zero.
   *                    Throws an error in case of an unknown data type.
   */
  return typed(name, {
    number: n => isPrimeOf(n, numberOps || (numberOps = resolveOps('number'))),
    bigint: n => isPrimeOf(n, bigintOps || (bigintOps = resolveOps('bigint'))),
    BigNumber: n => isPrimeOf(n, bigNumberOps || (bigNumberOps = resolveOps('BigNumber'))),
    'Array | Matrix': typed.referToSelf(self => x => deepMap(x, self))
  })

  // One body for every type; ops holds that type's resolved operations
  function isPrimeOf (n, ops) {
    if (!ops.isInteger(n)) return false
    const { mod, sub, div, le, isZero, powmod, c } = ops

    // Below 2^31 every type runs trial division on a plain number, which V8
    // keeps in fast small-integer arithmetic
    const x = ops.toNumber(n)
    if (x < TRIAL_LIMIT) return isPrimeSmall(x)
    if (isZero(mod(n, c.two))) return false

    // Deterministic Miller-Rabin. Equality goes through isZero(sub(...))
    // because equal() on numbers is tolerance-based.
    const nm1 = sub(n, c.one)
    let d = nm1
    let r = 0
    while (isZero(mod(d, c.two))) {
      d = div(d, c.two)
      r += 1
    }
    const bases = le(c.fixedBasesLimit, n) ? growingBases(n, ops.make) : c.fixedBases
    for (const a of bases) {
      let y = powmod(a, d, n)
      if (isZero(sub(y, c.one)) || isZero(sub(y, nm1))) continue
      let composite = true
      for (let i = 1; i < r; i += 1) {
        y = powmod(y, c.two, n)
        if (isZero(sub(y, nm1))) {
          composite = false
          break
        }
      }
      if (composite) return false
    }
    return true
  }

  // Pick the concrete implementations for one type up front, so the loops
  // above call them directly instead of going through typed dispatch.
  function resolveOps (type) {
    const make = type === 'bigint' ? bigint : type === 'BigNumber' ? bignumber : number
    const t2 = [type, type]
    return {
      make,
      isInteger: typed.find(isInteger, [type]),
      toNumber: typed.find(number, [type]),
      mod: typed.find(mod, t2),
      sub: typed.find(subtractScalar, t2),
      div: typed.find(divideScalar, t2),
      le: typed.find(smallerEq, t2),
      isZero: typed.find(isZero, [type]),
      powmod: typed.find(powmod, [type, type, type]),
      c: {
        one: make(1),
        two: make(2),
        fixedBasesLimit: make(FIXED_BASES_LIMIT),
        fixedBases: FIXED_BASES.map(b => make(b))
      }
    }
  }

  // Bases 2..2ln(n)^2 suffice under GRH
  function growingBases (n, make) {
    const ln = number(log2(n)) * Math.LN2
    const max = Math.floor(2 * ln * ln)
    const bases = []
    for (let i = 2; i <= max; i += 1) {
      bases.push(make(i))
    }
    return bases
  }
})
