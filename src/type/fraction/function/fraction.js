import { bits } from '../../../utils/bigint.js'
import {
  closeRational as bigCloseRational
} from '../../../utils/bignumber/rational.js'
import { deepMap } from '../../../utils/collection.js'
import { factory } from '../../../utils/factory.js'
import { closeRational } from '../../../utils/number.js'

const name = 'fraction'
const dependencies = ['typed', 'bigint', 'number', 'Fraction']

export const createFraction = /* #__PURE__ */ factory(name, dependencies, ({ typed, bigint, number, Fraction }) => {
  /**
   * Create a fraction or convert a value to a fraction.
   *
   * With one numeric argument, produces the closest rational approximation to the
   * input.
   * With two arguments, the first is the numerator and the second is the
   * denominator, and it creates the corresponding fraction. Both numerator
   * and denominator must be integers in this case.
   * With one object argument, looks for the integer numerator as the value
   * of property 'n' and the integer denominator as the value of property 'd'.
   * With a matrix or array argument, creates a collection of the same shape with
   * entries converted into fractions, unless the `{uniformType: true}` option
   * is set, in which case the collection must have just a single entry, which
   * is converted to a Fraction and returned.
   *
   * Non-finite inputs always throw an error, as all Fraction entities are
   * inherently finite.
   *
   * The options argument may also have a `{safe: true}` property, in which
   * case it is an error for the conversion to create illusory precision, e.g
   * provide an exact rational version of a JavaScript number that was likely
   * the result of rounding or unlikely to actually represent a rational number.
   * In the case where the numerator and denominator are specified separately,
   * the options argument may also have a `round` property specifying whether
   * and how the numerator and denominator are rounded before converting to
   * fraction; see the documentation for the `bigint()` function for the
   * possible values of this option.
   *
   * Syntax:
   *     math.fraction(value)
   *     math.fraction(numerator, denominator)
   *     math.fraction({n: numerator, d: denominator})
   *     math.fraction(matrix: Array | Matrix)
   *     math.fraction(value, options)
   *     math.fraction(numerator, denominator, options)
   *     math.fraction({n: numerator, d: denominator}, options)
   *     math.fraction(matrix: Array | Matrix, options)
   *
   * Examples:
   *
   *     math.fraction(6.283)             // returns Fraction 6283/1000
   *     math.fraction(1, 3)              // returns Fraction 1/3
   *     math.fraction('2/3')             // returns Fraction 2/3
   *     math.fraction({n: 2, d: 3})      // returns Fraction 2/3
   *     math.fraction([0.2, 0.25, 1.25])
   *     // returns Array [fraction(1,5), fraction(1,4), fraction(5,4)]
   *     math.fraction(4, 5.1)
   *     // throws RangeError: 5.1 is not an integer
   *     math.fraction(math.sqrt(2), { safe: true })
   *     // throws TypeError: conversion of number 1.4142135623730951 to Fraction may create illusory precision
   *     math.fraction([[{n: 3n, d: 5n}]], {uniformType: true})
   *     // returns Fraction 3/5
   *
   * See also:
   *
   *    bigint, bignumber, number, string, unit
   *
   * History:
   *
   *    v16    Add options argument
   *    v14    Move to bigint-based fraction.js@5; construct from two bigints
   *    v13    Added conversion from bigint
   *    v11.8  Added conversion from Unit
   *    v3     Added conversion from BigNumber
   *    v2     Created
   *
   * @param {number | string | Fraction | BigNumber | bigint | Unit | Array | Matrix} [args]
   *            Arguments specifying the value, or numerator and denominator of
   *            the fraction
   * @param {Object} [options]  defaults to {safe: false, uniformType: false}
   * @return {Fraction | Array | Matrix} Returns the generated fraction(s)
   */
  return typed('fraction', {
    number: _numToFrac,
    'number, Object': _numToFrac,

    string: function (x) {
      return new Fraction(x)
    },
    'string, Object': x => new Fraction(x),

    'any, any': function (numerator, denominator) {
      const noRound = { round: 'throw' }
      return new Fraction(
        bigint(numerator, noRound), bigint(denominator, noRound))
    },
    'any, any, Object': function (numerator, denominator, options) {
      const useOpts = Object.assign({ round: 'throw' }, options)
      return new Fraction(
        bigint(numerator, useOpts), bigint(denominator, useOpts))
    },

    '': function () {
      return new Fraction(0)
    },
    null: function (x) {
      return new Fraction(0)
    },

    BigNumber: function (x) {
      // When not safe, we just believe the decimal-based BigNumber is
      // completely exact:
      return new Fraction(x.toString())
    },
    'BigNumber, Object': function (x, options) {
      if (!options.safe) return new Fraction(x.toString())
      // OK, we want to avoid the creation of illusory precision.
      // If the number of digits in the BigNumber is small compared to
      // its precision (i.e. at least 6 -- one in a million -- fewer),
      // assume it is exact:
      const digits = x.sd()
      const maxdigits = x.constructor.precision
      if (maxdigits - digits >= 6) return new Fraction(x.toString())
      // Or if the BigNumber is an integer smaller than 10^maxdigits,
      // we assume it is exact:
      if (x.isInteger() && x.abs().lte(x.constructor(10).pow(maxdigits))) {
        return new Fraction(x.toString())
      }
      // And finally, if the continued fraction approximation to x uses
      // noticeably fewer digits than x itself does, then assume it is
      // exact:
      const [p, q] = bigCloseRational(x)
      if (p.toString().length + q.toString().length < maxdigits - 10) {
        return new Fraction(p, q)
      }
      throw new TypeError(
        `conversion of BigNumber ${x} to Fraction may create illusory precision`)
    },

    bigint: function (x) {
      return new Fraction(x)
    },
    'bigint, Object': x => Fraction(x),

    Fraction: function (x) {
      return x // fractions are immutable
    },
    'Fraction, Object': x => x,

    Unit: typed.referToSelf(self => (x) => {
      const clone = x.clone()
      clone.value = self(x.value)
      return clone
    }),
    'Unit, Object': typed.referToSelf(self => (x, options) => {
      if (options.uniformType) {
        if (!x.dimensionless()) {
          throw new TypeError(
            `unit ${x} with unit dimensions cannot convert to Fraction`)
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
          `unit ${unit} not a multiple of ${dim} for conversion to Fraction`)
      }
      return self(dimless.value)
    }),

    Object: function (x) {
      return new Fraction(x)
    },
    'Object, Object': function (x, options) {
      return new Fraction(bigint(x.n, options), bigint(x.d, options))
    },

    'Array | Matrix': typed.referToSelf(self => x => deepMap(x, self)),
    'Array | Matrix, Object': typed.referToSelf(self => (x, options) => {
      if (options.uniformType) {
        let arr = x.valueOf()
        while (Array.isArray(arr)) {
          if (arr.length !== 1) {
            throw new TypeError(
              "can't convert multiple entries to single Fraction")
          }
          arr = arr[0]
        }
        return self(arr, options)
      }
      return deepMap(x, entry => self(entry, options))
    })
  })

  function _numToFrac (x, options) {
    if (!options) options = {}
    if (!Number.isFinite(x) || isNaN(x)) {
      throw new Error(x + ' cannot be represented as a fraction')
    }
    const [p, q] = closeRational(x)
    if (options.safe) {
      if (bits(p) + bits(q) > 36) { // somewhat arbitrarily chosen threshold
        // that means a random `number` value will silently pass less than
        // one in a million times
        throw new TypeError(
          `conversion of number ${x} to Fraction may create illusory precision`)
      }
      return new Fraction(p, q)
    }
    const r = new Fraction(x)
    const pq = new Fraction(p, q)
    if (Math.abs(x - number(pq)) < Math.abs(x - number(r))) {
      return pq
    }
    return r
  }
})
