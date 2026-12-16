import { factory } from '../../utils/factory.js'

const name = 'corr'
const dependencies = ['typed', 'matrix', 'mean', 'sqrt', 'sum', 'subtract', 'multiply', 'divide']

export const createCorr = /* #__PURE__ */ factory(name, dependencies, ({ typed, matrix, mean, sqrt, sum, subtract, multiply, divide }) => {
  /**
   * Compute the correlation coefficient of a two list with values, For matrices, the matrix correlation coefficient is calculated.
   *
   * Syntax:
   *
   *     math.corr(A, B)
   *
   * Examples:
   *
   *     math.corr([1, 2, 3, 4, 5], [4, 5, 6, 7, 8])     // returns 1
   *     math.corr([1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8])     //returns 0.9569941688503644
   *     math.corr([[1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]],[[1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]])   // returns [1,1]
   *
   * See also:
   *
   *     median, mean, min, max, sum, prod, std, variance
   *
   * @param {Array | Matrix} A The first array or matrix to compute correlation coefficient
   * @param {Array | Matrix} B The second array or matrix to compute correlation coefficient
   * @return {*} The correlation coefficient
   */
  return typed(name, {
    'Array, Array': function (A, B) {
      return _corr(A, B)
    },
    'Matrix, Matrix': function (A, B) {
      const res = _corr(A.toArray(), B.toArray())
      return Array.isArray(res) ? matrix(res) : res
    }
  })
  /**
   * Calculate the correlation coefficient between two arrays or matrices.
   * @param {Array | Matrix} A
   * @param {Array | Matrix} B
   * @return {*} correlation coefficient
   * @private
   */
  function _corr (A, B) {
    const correlations = []
    if (Array.isArray(A[0]) && Array.isArray(B[0])) {
      if (A.length !== B.length) {
        throw new SyntaxError('Dimension mismatch. Array A and B must have the same length.')
      }
      for (let i = 0; i < A.length; i++) {
        if (A[i].length !== B[i].length) {
          throw new SyntaxError('Dimension mismatch. Array A and B must have the same number of elements.')
        }
        correlations.push(correlation(A[i], B[i]))
      }
      return correlations
    } else {
      if (A.length !== B.length) {
        throw new SyntaxError('Dimension mismatch. Array A and B must have the same number of elements.')
      }
      return correlation(A, B)
    }
  }
  function correlation (A, B) {
    // Two-pass (centred) computation. Shifting each series by its first value
    // keeps the numbers small even when the values themselves are large, such
    // as Unix timestamps, and the correlation is unchanged by the shift.
    // Centring on the mean alone is not enough: the mean of two large values
    // can round onto the first of them, which leaves the deviations wrong and
    // the result at 0.707 instead of 1.
    const shiftedA = A.map(x => subtract(x, A[0]))
    const shiftedB = B.map(y => subtract(y, B[0]))
    const meanA = mean(shiftedA)
    const meanB = mean(shiftedB)
    const deviationA = shiftedA.map(x => subtract(x, meanA))
    const deviationB = shiftedB.map(y => subtract(y, meanB))
    const covariance = sum(deviationA.map((dx, index) => multiply(dx, deviationB[index])))
    const varianceA = sum(deviationA.map(dx => multiply(dx, dx)))
    const varianceB = sum(deviationB.map(dy => multiply(dy, dy)))
    return divide(covariance, sqrt(multiply(varianceA, varianceB)))
  }
})
