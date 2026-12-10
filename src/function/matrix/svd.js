import { isMatrix, isNumber } from '../../utils/is.js'
import { arraySize } from '../../utils/array.js'
import { format } from '../../utils/string.js'
import { factory } from '../../utils/factory.js'

const name = 'svd'
const dependencies = ['typed', 'matrix', 'diag']

export const createSvd = /* #__PURE__ */ factory(name, dependencies, ({ typed, matrix, diag }) => {
  const EPS = Number.EPSILON
  const MAX_SWEEPS = 100

  /**
   * Compute the singular value decomposition of a matrix:
   * `A = U * S * transpose(V)`.
   * `U` and `V` have orthonormal columns, `S` is a diagonal matrix holding
   * the singular values in descending order.
   *
   * This is a thin decomposition: with `k = min(rows, cols)`, `U` is
   * `rows x k`, `S` is `k x k` and `V` is `cols x k`.
   *
   * The decomposition is computed with a one-sided Jacobi iteration, which
   * never forms `transpose(A) * A` and therefore does not square the
   * condition number of `A`. Only matrices of plain numbers are supported.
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
   * @param {Array | Matrix} A  A two dimensional matrix
   * @return {{U: Array | Matrix, S: Array | Matrix, V: Array | Matrix}}
   *     The factors `U`, `S` and `V` of the decomposition
   */
  return typed(name, {
    'Array | Matrix': function (x) {
      const size = isMatrix(x) ? x.size() : arraySize(x)
      if (size.length !== 2) {
        throw new RangeError('Matrix must be two dimensional ' +
          '(size: ' + format(size) + ')')
      }
      const A = isMatrix(x) ? x.toArray() : x
      if (!A.every(row => row.every(isNumber))) {
        throw new TypeError('Only numbers are supported in ' + name)
      }
      const { U, S, V } = _svd(A)
      return isMatrix(x)
        ? { U: matrix(U), S: matrix(S), V: matrix(V) }
        : { U, S, V }
    }
  })

  /**
   * Singular value decomposition of a two dimensional array of numbers
   * @param {number[][]} A  A two dimensional array with rows >= cols
   * @return {{U: number[][], S: number[][], V: number[][]}}
   * @private
   */
  function _svd (A) {
    const m = A.length
    const n = A[0].length

    if (m < n) {
      // svd(transpose(A)) = U * S * transpose(V) implies svd(A) = V * S * transpose(U)
      const { U, S, V } = _svd(_transpose(A))
      return { U: V, S, V: U }
    }

    // Rotate the columns of W pairwise until they are orthogonal, tracking the
    // rotations in V. W ends up as U * S: its column norms are the singular
    // values and its normalized columns are the left singular vectors.
    const W = A.map(row => row.slice())
    const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))

    for (let sweep = 0; ; sweep++) {
      let rotated = false
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          let alpha = 0
          let beta = 0
          let gamma = 0
          for (let i = 0; i < m; i++) {
            alpha += W[i][p] * W[i][p]
            beta += W[i][q] * W[i][q]
            gamma += W[i][p] * W[i][q]
          }
          if (Math.abs(gamma) <= EPS * Math.sqrt(alpha * beta)) continue // already orthogonal
          rotated = true

          // tan(2 * theta) = 2 * gamma / (alpha - beta), solved for the smaller angle
          const zeta = (beta - alpha) / (2 * gamma)
          // Math.sign(0) === 0 would leave t at 0 and skip the rotation when alpha === beta
          const t = (Math.sign(zeta) || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta))
          const c = 1 / Math.sqrt(1 + t * t)
          const s = c * t

          for (let i = 0; i < m; i++) {
            const wp = W[i][p]
            const wq = W[i][q]
            W[i][p] = c * wp - s * wq
            W[i][q] = s * wp + c * wq
          }
          for (let i = 0; i < n; i++) {
            const vp = V[i][p]
            const vq = V[i][q]
            V[i][p] = c * vp - s * vq
            V[i][q] = s * vp + c * vq
          }
        }
      }
      if (!rotated) break
      if (sweep === MAX_SWEEPS - 1) {
        throw new Error('Computing the singular value decomposition: the Jacobi iteration did not converge')
      }
    }

    // Sort the singular values in descending order, and move the columns of W and V along
    const norms = W[0].map((_, j) => Math.sqrt(W.reduce((acc, row) => acc + row[j] * row[j], 0)))
    const order = norms.map((_, j) => j).sort((a, b) => norms[b] - norms[a])
    const values = order.map(j => norms[j])
    const tol = values[0] * n * EPS // singular values below this are noise
    const U = W.map(row => order.map((j, k) => (values[k] > tol ? row[j] / values[k] : 0)))
    const Vsorted = Array.from({ length: n }, (_, i) => order.map(j => V[i][j]))

    return { U, S: diag(values), V: Vsorted }
  }

  function _transpose (A) {
    return A[0].map((_, j) => A.map(row => row[j]))
  }
})
