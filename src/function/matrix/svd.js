import { isMatrix } from '../../utils/is.js'
import { arraySize } from '../../utils/array.js'
import { format } from '../../utils/string.js'
import { factory } from '../../utils/factory.js'

const name = 'svd'
const dependencies = [
  'typed', 'matrix', 'diag', 'config', 'getMatrixDataType',
  'add', 'subtract', 'multiply', 'divide', 'sqrt', 'abs', 'smaller', 'smallerEq'
]

export const createSvd = /* #__PURE__ */ factory(name, dependencies, ({
  typed, matrix, diag, config, getMatrixDataType,
  add, subtract, multiply, divide, sqrt, abs, smaller, smallerEq
}) => {
  const MAX_SWEEPS = 100

  /**
   * Compute the singular value decomposition of a matrix:
   * `A = U * S * transpose(V)`.
   * `U` and `V` have orthonormal columns, `S` is a diagonal matrix holding
   * the singular values in descending order.
   *
   * This is a thin decomposition: with `k = min(rows, cols)`, `U` is
   * `rows x k`, `S` is `k x k` and `V` is `cols x k`. The standard (full)
   * decomposition follows from it by completing the columns of `U` and `V`
   * to an orthonormal basis and padding `S` with zeros, which gives `U` as
   * `rows x rows`, `S` as `rows x cols` and `V` as `cols x cols`.
   *
   * The decomposition is computed with a one-sided Jacobi iteration, which
   * never forms `transpose(A) * A` and therefore does not square the
   * condition number of `A`. Matrices of numbers and of BigNumbers are
   * supported; the tolerances come from the configuration (`relTol` and
   * `absTol`) rather than from the precision of the number type.
   *
   * Syntax:
   *
   *     math.svd(A)
   *
   * Examples:
   *
   *     const { svd, multiply, transpose } = math
   *     const A = [[1, 2], [3, 4]]
   *     const { U, S, V } = svd(A)
   *     multiply(U, S, transpose(V))  // [[1, 2], [3, 4]] ...
   *     math.diag(S)                  // [5.4649857042, 0.3659661906] ...
   *
   * See also:
   *
   *     pinv, inv, eigs
   *
   * History:
   *
   *     v15.4  Created
   *
   * @param {Array | Matrix} A  A one or two dimensional matrix of numbers or BigNumbers
   * @return {{U: Array | Matrix, S: Array | Matrix, V: Array | Matrix}}
   *     The factors `U`, `S` and `V` of the decomposition
   */
  return typed(name, {
    'Array | Matrix': function (x) {
      const size = isMatrix(x) ? x.size() : arraySize(x)
      if (size.length !== 1 && size.length !== 2) {
        throw new RangeError('Matrix must be one or two dimensional ' +
          '(size: ' + format(size) + ')')
      }
      const datatype = getMatrixDataType(x)
      if (datatype !== 'number' && datatype !== 'BigNumber') {
        throw new TypeError('Only numbers and BigNumbers are supported in ' + name)
      }
      // a one dimensional array is a single row, so that it decomposes as a 1 x n matrix
      const rows = isMatrix(x) ? x.toArray() : x
      const A = size.length === 1 ? [rows] : rows
      const { U, S, V } = _svd(A, datatype)
      return isMatrix(x)
        ? { U: matrix(U), S: matrix(S), V: matrix(V) }
        : { U, S, V }
    }
  })

  /**
   * Singular value decomposition of a two dimensional array
   * @param {number[][] | BigNumber[][]} A  A two dimensional array with rows >= cols
   * @param {string} datatype  'number' or 'BigNumber', matching the entries of A
   * @return {{U: Array[], S: Array[], V: Array[]}}
   * @private
   */
  function _svd (A, datatype) {
    const m = A.length
    const n = A[0].length

    if (m < n) {
      // svd(transpose(A)) = U * S * transpose(V) implies svd(A) = V * S * transpose(U)
      const { U, S, V } = _svd(_transpose(A), datatype)
      return { U: V, S, V: U }
    }

    const zero = typed.convert(0, datatype)
    const one = typed.convert(1, datatype)

    // Rotate the columns of W pairwise until they are orthogonal, tracking the
    // rotations in V. W ends up as U * S: its column norms are the singular
    // values and its normalized columns are the left singular vectors.
    const W = A.map(row => row.slice())
    const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? one : zero)))

    for (let sweep = 0; ; sweep++) {
      let rotated = false
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          let alpha = zero
          let beta = zero
          let gamma = zero
          for (let i = 0; i < m; i++) {
            alpha = add(alpha, multiply(W[i][p], W[i][p]))
            beta = add(beta, multiply(W[i][q], W[i][q]))
            gamma = add(gamma, multiply(W[i][p], W[i][q]))
          }
          // gamma relative to the norms of both columns; a zero column has gamma === 0
          if (smallerEq(abs(gamma), multiply(config.absTol, sqrt(multiply(alpha, beta))))) continue // already orthogonal
          rotated = true

          // tan(2 * theta) = 2 * gamma / (alpha - beta), solved for the smaller angle
          const zeta = divide(subtract(beta, alpha), multiply(2, gamma))
          // a sign of zero would leave t at 0 and skip the rotation when alpha === beta
          const sign = smaller(zeta, zero) ? -1 : 1
          const t = divide(sign, add(abs(zeta), sqrt(add(one, multiply(zeta, zeta)))))
          const c = divide(one, sqrt(add(one, multiply(t, t))))
          const s = multiply(c, t)

          for (let i = 0; i < m; i++) {
            const wp = W[i][p]
            const wq = W[i][q]
            W[i][p] = subtract(multiply(c, wp), multiply(s, wq))
            W[i][q] = add(multiply(s, wp), multiply(c, wq))
          }
          for (let i = 0; i < n; i++) {
            const vp = V[i][p]
            const vq = V[i][q]
            V[i][p] = subtract(multiply(c, vp), multiply(s, vq))
            V[i][q] = add(multiply(s, vp), multiply(c, vq))
          }
        }
      }
      if (!rotated) break
      if (sweep === MAX_SWEEPS - 1) {
        throw new Error('Computing the singular value decomposition: the Jacobi iteration did not converge')
      }
    }

    // Sort the singular values in descending order, and move the columns of W and V along
    const norms = W[0].map((_, j) => sqrt(W.reduce((acc, row) => add(acc, multiply(row[j], row[j])), zero)))
    const order = norms.map((_, j) => j).sort((a, b) => (smaller(norms[b], norms[a]) ? -1 : smaller(norms[a], norms[b]) ? 1 : 0))
    const values = order.map(j => norms[j])
    const noise = multiply(values[0], config.absTol) // singular values below this are noise
    const U = W.map(row => order.map((j, k) => (smallerEq(values[k], noise) ? zero : divide(row[j], values[k]))))
    const Vsorted = Array.from({ length: n }, (_, i) => order.map(j => V[i][j]))

    return { U, S: diag(values), V: Vsorted }
  }

  function _transpose (A) {
    return A[0].map((_, j) => A.map(row => row[j]))
  }
})
