import { bits } from '../../../utils/bigint.js'
import { deepMap } from '../../../utils/collection.js'
import { factory } from '../../../utils/factory.js'
import {
  closeRational, digits, ieeeDecompose, isInteger
} from '../../../utils/number.js'

const name = 'bignumber'
const dependencies = ['typed', 'BigNumber']

export const createBignumber = /* #__PURE__ */ factory(name, dependencies, ({ typed, BigNumber }) => {
  /**
   * Create a BigNumber, which can store numbers with arbitrary precision.
   * When a matrix is provided, all elements will be converted to BigNumber.
   *
   * Syntax:
   *
   *    math.bignumber()
   *    math.bignumber(x)
   *    math.bignumber(x, options)
   *    math.bignumber(x, valuelessUnit)
   *
   * Where:
   *
   *    - `x: *`
   *      The value to be converted to BigNumber. If omitted, defaults to 0.
   *    - `options: Object`
   *      A plain object specifying conversion options, namely:
   *      - `safe: boolean`
   *        Defaults to false. If true and _x_ is an approximate value that
   *        converting to a BigNumber mechanically would create the illusion
   *        of precision where there was none, throws an error. This error can
   *        currently only occur when converting a number or a Complex with
   *        negligible imaginary part. A number is considered sufficiently
   *        "exact" to be converted to a BigNumber under any of the following
   *        conditions (otherwise an attempted safe conversion throws):
   *        * It is an integer in the "safe" range.
   *        * It has 12 or fewer decimal digits (occurs for fewer than 1 in
   *          10K random numbers)
   *        * It has 30 or fewer binary digits (<1 in 1M). In this case,
   *          the number is converted to the BigNumber exactly representing
   *          that binary representation, as opposed to the BigNumber
   *          corresponding to the rounded decimal representation that
   *          JavaScript produces when converting a number to a string.
   *          number. As a consequence, the result of converting a number
   *          can depend on whether the `safe` option is true or false; see
   *          the examples below.
   *        * It is NaN or ±Infinity
   *        * It has relative difference <= Number.EPSILON to a rational number,
   *          the numerator and denominator of which can be expressed in
   *          no more than 36 bits. Empirically, this proximity to a "simple"
   *          rational happens less than one time in 100K for random numbers.
   *          In this case, the number is converted to the BigNumber
   *          representing the nearby rational, to the current BigNumber
   *          precision, rather than to the decimal value of the supplied
   *          number. As in the binary case, this means the value of the
   *          conversion depends on the `safe` option.
   *      - `uniformType: boolean`
   *        Defaults to false. If true, then the result of this function will
   *        always be a BigNumber. In particular, that means that trying to
   *        convert a Unit will throw an error unless it is dimensionless, and
   *        trying to convert a Matrix or Array will throw unless it has only
   *        one entry.
   *    - `valuelessUnit: Unit`
   *       A dimensions-only Unit object specifying how to convert a Unit
   *       value to a BigNumber. If specified, `x` must be a multiple of
   *       this valuelessUnit (or else the conversion will throw an error), and
   *       the value returned will equal `x / valuelessUnit`.
   *
   * Examples:
   *
   *    0.1 + 0.2                      // returns number 0.30000000000000004
   *    math.add(math.bignumber(0.1), math.bignumber(0.2)) // BigNumber 0.3
   *    math.bignumber(0.1 + 0.2)      // returns BigNumber 0.30000000000000004
   *    math.bignumber(0.1 + 0.2, {safe: true})    // returns BigNumber 0.3
   *
   *    math.bignumber(1/3)               // returns BigNumber 0.3333333333333333
   *    math.bignumber(1/3, {safe: true})
   *    // returns BigNumber 0.33333333333333333333333333333333333333333333333333333333333
   *
   *    math.bignumber(0b111111111111111 + 0b1010101010101/2**14)
   *    // returns BigNumber 32767.33331298828
   *    math.bignumber(0b111111111111111 + 0b1010101010101/2**14, {safe: true})
   *    // returns BigNumber 32767.33331298828125
   *
   *    7.2e500                                    // returns number Infinity
   *    math.bignumber(7.2e500)                    // returns BigNumber Infinity
   *    math.bignumber('7.2e500')                  // returns BigNumber 7.2e500
   *
   * See also:
   *
   *    number, bigint, boolean, complex, index, matrix, string, unit
   *
   * History:
   *
   *    v16     Add options argument and safe conversions
   *    v11.8   Add support for Unit arguments
   *    v9      Support bin, oct, and hex literals in conversion from string
   *    v3.9.1  Support conversion from string
   *    v3      Support conversion from Fraction
   *    v0.16   Created
   *
   * @param {number | string | Fraction | BigNumber | bigint | Array | Matrix | boolean | null} [value]  Value for the big number,
   *                                                    0 by default.
   * @returns {BigNumber} The created bignumber
   */
  const binZeros = 2n ** 23n
  return typed('bignumber', {
    '': function () {
      return new BigNumber(0)
    },

    number: function (x) {
      // convert to string to prevent errors in case of >15 digits
      return new BigNumber(x + '')
    },
    'number, Object': function (x, options) {
      if (!options.safe) return new BigNumber(x + '')
      // We try the "safe to convert" conditions in order, starting with the
      // ones that lead us to just convert it as-is:
      if (!Number.isFinite(x) ||
        (isInteger(x) && x >= Number.MIN_SAFE_INTEGER &&
          x <= Number.MAX_SAFE_INTEGER) ||
        digits(x) <= 12
      ) {
        return new BigNumber(x)
      }
      // Now check for a number that appears to be an exact binary value:
      if (ieeeDecompose(x).mantissa % binZeros === 0n) {
        return new BigNumber('0b' + x.toString(2))
      }
      // Now check for a number that likely comes from an exact rational:
      const [p, q] = closeRational(x)
      if (bits(p) + bits(q) <= 36) {
        return new BigNumber(p.toString()).div(q.toString())
      }
      throw new TypeError(
        `conversion of number ${x} to BigNumber may create illusory precision`)
    },

    string: _stringToBig,
    'string, Object': function (x, options) {
      const bn = _stringToBig(x)
      if (options.safe) _checkOverprecise(bn)
      return bn
    },

    BigNumber: function (x) {
      // we assume a BigNumber is immutable
      return x
    },
    'BigNumber, Object': function (x, options) {
      if (options.safe) _checkOverprecise(x)
      return x
    },

    bigint: function (x) {
      return new BigNumber(x.toString())
    },
    'bigint, Object': _bigintSafely,

    Unit: typed.referToSelf(self => (x) => {
      const clone = x.clone()
      clone.value = self(x.value)
      return clone
    }),
    'Unit, Object': typed.referToSelf(self => (x, options) => {
      if (options.uniformType) {
        if (!x.dimensionless()) {
          throw new TypeError(
            `unit ${x} with unit dimensions cannot convert to BigNumber`)
        }
        return self(x.value, options)
      }
      const clone = x.clone()
      clone.value = self(x.value, options)
      return clone
    }),
    'Unit, string | Unit': typed.referToSelf(self => (unit, dim) => {
      const dimless = unit.divide(dim)
      if (!dimless.dimensionless()) {
        throw new TypeError(
          `unit ${unit} not a multiple of ${dim} for conversion to BigNumber`)
      }
      return self(dimless.value)
    }),

    Fraction: _fracToBig,
    'Fraction, Object': _fracToBig,

    null: function (_x) {
      return new BigNumber(0)
    },

    'Array | Matrix': typed.referToSelf(self => x => deepMap(x, self)),
    'Array | Matrix, Object': typed.referToSelf(self => (x, options) => {
      if (options.uniformType) {
        let arr = x.valueOf()
        while (Array.isArray(arr)) {
          if (arr.length !== 1) {
            throw new TypeError(
              "can't convert multiple entries to single BigNumber")
          }
          arr = arr[0]
        }
        return self(arr, options)
      }
      return deepMap(x, entry => self(entry, options))
    })
  })

  function _stringToBig (x) {
    const wordSizeSuffixMatch = x.match(/(0[box][0-9a-fA-F]*)i([0-9]*)/)
    if (wordSizeSuffixMatch) {
      // x has a word size suffix
      const size = wordSizeSuffixMatch[2]
      const n = BigNumber(wordSizeSuffixMatch[1])
      const twoPowSize = new BigNumber(2).pow(Number(size))
      if (n.gt(twoPowSize.sub(1))) {
        throw new SyntaxError(`String "${x}" is out of range`)
      }
      const twoPowSizeSubOne = new BigNumber(2).pow(Number(size) - 1)
      if (n.gte(twoPowSizeSubOne)) {
        return n.sub(twoPowSize)
      } else {
        return n
      }
    }
    return new BigNumber(x)
  }

  function _bigintSafely (x, options) {
    const xstr = x.toString()
    const bn = new BigNumber(xstr)
    if (options?.safe) {
      _checkOverprecise(bn)
      if (!bn.isFinite()) {
        // Barely worth checking: unless reconfigured, the dynamic range of
        // BigNumber is far larger than bigints can handle
        throw new TypeError(`over/underflow converting ${xstr} to BigNumber`)
      }
    }
    return bn
  }

  function _fracToBig (x, options) {
    let num = x.n
    let den = x.d
    if (num === 0n) {
      if (den === 0n) return new BigNumber(NaN)
      return new BigNumber(0).times(Number(x.s))
    }
    let numBig = _bigintSafely(num, options)
    let denBig = _bigintSafely(den, options)
    while (!numBig.isFinite() || !denBig.isFinite) {
      num >>= 1
      den >>= 1
      numBig = _bigintSafely(num, options)
      denBig = _bigintSafely(num, options)
    }
    if (den === 0n) return new BigNumber(Infinity * Number(x.s))
    if (options?.safe && num === 0n) {
      throw new RangeError(`converting ${x} to BigNumber would underflow to 0`)
    }
    const result = numBig.div(denBig).times(Number(x.s))
    if (options?.safe && !result.isFinite()) {
      throw new RangeError(`over/underflow converting ${x} to BigNumber`)
    }
    return result
  }

  function _checkOverprecise (b) {
    if (!b.equals(b.plus(0))) {
      throw new TypeError(`BigNumber ${b} will lose precision in operations`)
    }
  }
})
