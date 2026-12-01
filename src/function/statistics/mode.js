import { deepForEach } from '../../utils/collection.js'
import { isSparseMatrix, typeOf } from '../../utils/is.js'
import { factory } from '../../utils/factory.js'

const name = 'mode'
const dependencies = ['typed', 'matrix', 'isNaN', 'isNumeric']

export const createMode = /* #__PURE__ */ factory(name, dependencies, ({ typed, matrix, isNaN: mathIsNaN, isNumeric }) => {
  /**
  * Computes the mode of a set of numbers or a list with values(numbers or characters).
  * If there are multiple modes, it returns a list of those values.
  * For a Matrix as input, the result is a 1-dimensional DenseMatrix, otherwise
  * it is an Array.
  *
  * Two values are counted as the same item when they have the same type and
  * the same string representation. Values of different types are different
  * items, even when they are equal: for example, the number 1, the BigNumber 1
  * and the string '1' are counted separately.
  *
  * Syntax:
  *
  *     math.mode(a, b, c, ...)
  *     math.mode(A)
  *
  * Examples:
  *
  *     math.mode(2, 1, 4, 3, 1)                            // returns [1]
  *     math.mode([1, 2.7, 3.2, 4, 2.7])                    // returns [2.7]
  *     math.mode(1, 4, 6, 1, 6)                             // returns [1, 6]
  *     math.mode('a','a','b','c')                           // returns ["a"]
  *     math.mode(1, 1.5, 'abc')                             // returns [1, 1.5, "abc"]
  *     math.mode(math.matrix([1, 2, 2]))                    // returns Matrix [2]
  *     math.mode(1, 1, '1')                                 // returns [1]
  *
  * See also:
  *
  *     median,
  *     mean
  *
  * History:
  *
  *    v16.0   Return a Matrix for Matrix input, count values of different types separately
  *    v5.1.1  Throw an error for input containing NaN
  *    v2.1    Created
  *
  * @param {... *} args  A single matrix
  * @return {Array | Matrix} The mode of all values
  */
  return typed(name, {
    Array: function (array) {
      return _mode(array)
    },

    Matrix: function (m) {
      // the result is always a 1-dimensional DenseMatrix
      const datatype = m.datatype()
      return datatype ? matrix(_mode(m), 'dense', datatype) : matrix(_mode(m), 'dense')
    },

    '...': function (args) {
      return _mode(args)
    }
  })

  /**
   * Calculates the mode of an Array, a Matrix, or a list of values, without
   * flattening it first.
   * @param {Array | Matrix} values
   * @return {Array} mode
   * @private
   */
  function _mode (values) {
    const count = new Map()
    let mode = []
    let max = 0
    let total = 0

    // Count `times` occurrences of `value`, keeping track of the mode(s)
    function add (value, times) {
      if (isNumeric(value) && mathIsNaN(value)) {
        throw new Error('Cannot calculate mode of an array containing NaN values')
      }

      // Values are the same item when they have the same type and the same
      // string representation, so the result does not depend on the order of
      // the entries. A symbol is only equal to itself.
      const key = typeof value === 'symbol' ? value : typeOf(value) + ':' + String(value)
      const frequency = (count.has(key) ? count.get(key) : 0) + times
      count.set(key, frequency)
      total += times

      if (frequency === max) {
        mode.push(value)
      } else if (frequency > max) {
        max = frequency
        mode = [value]
      }
    }

    if (isSparseMatrix(values)) {
      // visit the nonzero entries only, and add the zeros as a single count
      let nonzeros = 0
      values.forEach(function (value) {
        nonzeros++
        add(value, 1)
      }, true)
      const zeros = values.size().reduce((a, b) => a * b, 1) - nonzeros
      if (zeros > 0) {
        add(values.zero, zeros)
      }
    } else {
      deepForEach(values, function (value) { add(value, 1) })
    }

    if (total === 0) {
      throw new Error('Cannot calculate mode of an empty array')
    }
    return mode
  }
})
