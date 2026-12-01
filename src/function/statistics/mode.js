import { flatten } from '../../utils/array.js'
import { factory } from '../../utils/factory.js'

const name = 'mode'
const dependencies = ['typed', 'isNaN', 'isNumeric']

export const createMode = /* #__PURE__ */ factory(name, dependencies, ({ typed, isNaN: mathIsNaN, isNumeric }) => {
  /**
  * Computes the mode of a set of numbers or a list with values(numbers or characters).
  * If there are multiple modes, it returns a list of those values.
  * For a Matrix as input, the result is a Matrix, otherwise it is an Array.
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
  *
  * See also:
  *
  *     median,
  *     mean
  *
  * History:
  *
  *    v16.0   Return a Matrix for Matrix input
  *    v5.1.1  Throw an error for input containing NaN
  *    v2.1    Created
  *
  * @param {... *} args  A single matrix
  * @return {Array | Matrix} The mode of all values
  */
  return typed(name, {
    Array: _mode,

    Matrix: function (matrix) {
      return matrix.create(_mode(matrix.valueOf()), matrix.datatype())
    },

    '...': function (args) {
      return _mode(args)
    }
  })

  /**
   * Calculates the mode in an 1-dimensional array
   * @param {Array} values
   * @return {Array} mode
   * @private
   */
  function _mode (values) {
    values = flatten(values.valueOf())
    const num = values.length
    if (num === 0) {
      throw new Error('Cannot calculate mode of an empty array')
    }

    const count = new Map()
    let mode = []
    let max = 0
    for (let i = 0; i < values.length; i++) {
      const value = values[i]

      if (isNumeric(value) && mathIsNaN(value)) {
        throw new Error('Cannot calculate mode of an array containing NaN values')
      }

      // group by the same string key as a plain object would, as before
      const key = typeof value === 'symbol' ? value : String(value)
      const frequency = (count.has(key) ? count.get(key) : 0) + 1
      count.set(key, frequency)

      if (frequency === max) {
        mode.push(value)
      } else if (frequency > max) {
        max = frequency
        mode = [value]
      }
    }
    return mode
  }
})
