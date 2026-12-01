import { factory } from '../utils/factory.js'
import { deepMap } from '../utils/collection.js'

const name = 'boolean'
const dependencies = ['typed']

export const createBoolean = /* #__PURE__ */ factory(name, dependencies, ({ typed }) => {
  /**
   * Create a boolean or convert a string or number to a boolean.
   * In case of a number, `true` is returned for non-zero numbers, and `false` in
   * case of zero.
   * Strings can be `'true'` or `'false'`, or can contain a number.
   * When value is a matrix or array, all elements will be converted to
   * boolean, unless the `uniformType` option is specified to be true, in
   * which case the input collection should have exactly one entry, and its
   * boolean-converted value will be returned directly (not as a collection).
   * Note that otherwise, the options argument is ignored.
   *
   * Syntax:
   *
   *    math.boolean()
   *    math.boolean(x)
   *    math.boolean(x, options)
   *
   * Examples:
   *
   *    math.boolean()       // returns false
   *    math.boolean(0)      // returns false
   *    math.boolean(1)      // returns true
   *    math.boolean(-3)     // returns true
   *    math.boolean('true')      // returns true
   *    math.boolean('false')     // returns false
   *    math.boolean([1, 0, 1, 1])     // returns [true, false, true, true]
   *    math.boolean([['0']], {uniformType: true})    // returns false
   *
   * See also:
   *
   *    bigint, bignumber, complex, index, matrix, string, unit
   *
   * History:
   *
   *    v16      Added options argument and add conversion from Fraction
   *    v14.2.1  Added conversion from bigint
   *    v0.16    Added conversion from BigNumber
   *    v0.11    Created
   *
   * @param {string | number | boolean | BigNumber | Fraction |Array | Matrix | null} value  A value of any type
   * @return {boolean | Array | Matrix} The boolean value(s)
   */
  return typed(name, {
    '': function () {
      return false
    },

    boolean: function (x) {
      return x
    },
    'boolean, Object': x => x,

    number: function (x) {
      return !!x
    },
    'number, Object': x => !!x,

    bigint: function (x) {
      return x !== 0n
    },
    'bigint, Object': x => x !== 0n,

    null: function (x) {
      return false
    },

    BigNumber: function (x) {
      return !x.isZero()
    },
    'BigNumber, Object': x => !x.isZero(),

    Fraction: function (x) {
      return !x.equals(0)
    },
    'Fraction, Object': x => !x.equals(0),

    string: function (x) {
      // try case insensitive
      const lcase = x.toLowerCase()
      if (lcase === 'true') {
        return true
      } else if (lcase === 'false') {
        return false
      }

      // test whether value is a valid number
      const num = Number(x)
      if (x !== '' && !isNaN(num)) {
        return !!num
      }

      throw new Error('Cannot convert "' + x + '" to a boolean')
    },
    'string, Object': typed.referTo('string', convStr => x => convStr(x)),

    'Array | Matrix': typed.referToSelf(self => x => deepMap(x, self)),
    'Array | Matrix, Object': typed.referToSelf(self => (x, options) => {
      if (options.uniformType) {
        let arr = x.valueOf()
        while (Array.isArray(arr)) {
          if (arr.length !== 1) {
            throw new TypeError(
              "can't convert multiple entries to single boolean")
          }
          arr = arr[0]
        }
        return self(arr, options)
      }
      return deepMap(x, entry => self(entry, options))
    })
  })
})
