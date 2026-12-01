import { factory } from '../../../utils/factory.js'
import { deepMap } from '../../../utils/collection.js'

const name = 'complex'
const dependencies = ['typed', 'number', 'Complex']

export const createComplex = /* #__PURE__ */ factory(name, dependencies, ({ typed, number, Complex }) => {
  /**
   * Create a complex value or convert a value to a complex value.
   *
   * Syntax:
   *
   *     math.complex()                           // creates a complex value with zero
   *                                              // as real and imaginary part.
   *     math.complex(re, im)                     // creates a complex value with provided
   *                                              // values for real and imaginary part, which
   *                                              // can be any scalar type convertible to number
   *     math.complex(re)                         // creates a complex value with provided
   *                                              // real value (any numeric type convertible
   *                                              // to number) and zero imaginary part.
   *     math.complex(complex : Complex)          // clones the provided complex value.
   *     math.complex(arg : string)               // parses a string into a complex value.
   *     math.complex(array : Matrix | Array)     // converts the elements of the array
   *                                              // or matrix element wise into a
   *                                              // complex value.
   *     math.complex({re: scalar, im: scalar})   // creates a complex value with provided
   *                                              // values for real an imaginary part.
   *     math.complex({r: scalar, phi: scalar})   // creates a complex value with provided
   *                                              // polar coordinates
   *     math.complex({abs: scalar, arg: scalar}) // creates a complex value with provided
   *                                              // polar coordinates
   *
   *     Note that conversion options (such as `{safe: true}` may be specified
   *     as an additional argument to any of the above forms; the options
   *     are simply passed on to convert the components to the `number` type,
   *     except for `{uniformType: true}` in the array case, which requires
   *     the input array to have a single entry, which is converted and returned
   *     as a bare Complex value.
   *
   * Examples:
   *
   *    const a = math.complex(3, -4)
   *    a                                 // Complex 3 - 4i ...
   *    a.re = 5
   *    a                                 // Complex 5 - 4i ...
   *    a.im                              // Number -4 ...
   *    const b = math.complex('2 + 6i')
   *    b                                 // Complex 2 + 6i ...
   *    math.complex()                    // Complex 0 + 0i ...
   *    math.add(a, b)                    // Complex 7 + 2i
   *
   *    math.complex([3, '2 + i'])        // [3 + 0i, 2 + i]
   *    math.complex([[2n]], {uniformType: true})  // Complex 2 + 0i
   *
   * See also:
   *
   *    bigint, bignumber, boolean, index, matrix, number, string, unit
   *
   * History:
   *
   *    v16    Added bigint support and options argument
   *    v6     Added conversion from Fraction
   *    v0.16  Added conversion from BigNumber
   *    v0.5   Created
   *
   * @param {* | Array | Matrix} [args]
   *            Arguments specifying the real and imaginary part of the complex number
   * @return {Complex | Array | Matrix} Returns a complex value
   */
  return typed('complex', {
    '': function () {
      return Complex.ZERO
    },

    // Have to make boolean explicit, since otherwise it implicitly converts
    // to string as specified below
    'boolean | any': function (x) {
      const re = number(x)
      if (typeof re !== 'number') {
        throw new TypeError(`real part (${x}) must convert to number`)
      }
      return new Complex(re, 0)
    },
    'boolean | any, Object': function (x, options) {
      const re = number(x, options)
      if (typeof re !== 'number') {
        throw new TypeError(`real part (${x}) must convert to number`)
      }
      return new Complex(re, 0)
    },
    'boolean | any, any': function (re, im) {
      re = number(re)
      if (typeof re !== 'number') {
        throw new TypeError(`real part (${re}) must convert to number`)
      }
      im = number(im)
      if (typeof im !== 'number') {
        throw new TypeError(`imaginary part (${im}) must convert to number`)
      }
      return new Complex(re, im)
    },
    'any, any, Object': function (re, im, options) {
      re = number(re, options)
      if (typeof re !== 'number') {
        throw new TypeError(`real part (${re}) must convert to number`)
      }
      im = number(im, options)
      if (typeof im !== 'number') {
        throw new TypeError(`imaginary part (${im}) must convert to number`)
      }
      return new Complex(re, im)
    },

    Complex: function (x) {
      return x.clone()
    },
    'Complex, Object': x => x.clone(),

    string: function (x) {
      return Complex(x) // for example '2 + 3i'
    },
    'string, Object': (x, options) => {
      x = x.trim()
      let prefix = ''
      if (x.startsWith('-')) {
        prefix = '-'
        x = x.slice(1) // remove leading - so it doesn't get a + in front of it
      }
      x = x.replace('-', '+-')

      const parts = x.split(/\s*[+](\s*[+])?\s*/)
      if (parts.length > 2) {
        throw new RangeError(
          `converting '${x}' to Complex failed, more than two terms`)
      }
      if (parts.length) {
        parts[0] = prefix + parts[0] // put a leading - back on, if any
      }

      let re = 0
      let foundre = false
      let im = 0
      let foundim = false
      for (let part of parts) {
        part = part.trim()
        if (part.endsWith('i')) {
          if (foundim) {
            throw new RangeError(`two imaginary parts in '${x}'`)
          }
          part = part.slice(0, -1)
          im = number(part, options)
          foundim = true
        } else {
          if (foundre) {
            throw new RangeError(`two real parts in '${x}'`)
          }
          re = number(part, options)
          foundre = true
        }
      }
      return Complex(re, im)
    },

    null: function (x) {
      return Complex(0)
    },

    Object: function (x) {
      if ('re' in x && 'im' in x) {
        return new Complex(number(x.re), number(x.im))
      }

      if (('r' in x && 'phi' in x) || ('abs' in x && 'arg' in x)) {
        return new Complex({
          r: number('r' in x ? x.r : x.abs),
          phi: number('phi' in x ? x.phi : x.arg)
        })
      }

      throw new Error('Expected object with properties (re and im) or (r and phi) or (abs and arg)')
    },

    'Object, Object': function (x, options) {
      if ('re' in x && 'im' in x) {
        return new Complex(number(x.re, options), number(x.im, options))
      }

      if (('r' in x && 'phi' in x) || ('abs' in x && 'arg' in x)) {
        return new Complex({
          r: number('r' in x ? x.r : x.abs, options),
          phi: number('phi' in x ? x.phi : x.arg, options)
        })
      }

      throw new Error('Expected object with properties (re and im) or (r and phi) or (abs and arg)')
    },

    'Array | Matrix': typed.referToSelf(self => x => deepMap(x, self)),
    'Array | Matrix, Object': typed.referToSelf(self => (arr, options) => {
      if (options.uniformType) {
        while (Array.isArray(arr)) {
          if (arr.length !== 1) {
            throw new TypeError(
              "can't convert multiple entries to single Complex")
          }
          arr = arr[0]
        }
        return self(arr, options)
      }
      return deepMap(arr, entry => self(entry, options))
    })
  })
})
