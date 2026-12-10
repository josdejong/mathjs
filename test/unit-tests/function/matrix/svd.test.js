// test svd
import assert from 'assert'
import { approxDeepEqual } from '../../../../tools/approx.js'
import math from '../../../../src/defaultInstance.js'
const svd = math.svd

/**
 * Checks the properties every decomposition must have:
 * thin shapes, `A = U * S * transpose(V)`, and descending singular values.
 */
function assertDecomposition (A, epsilon = 1e-10) {
  const rows = A.length
  const cols = A[0].length
  const k = Math.min(rows, cols)

  const { U, S, V } = svd(A)

  assert.deepStrictEqual(math.size(U).valueOf(), [rows, k])
  assert.deepStrictEqual(math.size(S).valueOf(), [k, k])
  assert.deepStrictEqual(math.size(V).valueOf(), [cols, k])

  // A = U * S * transpose(V)
  approxDeepEqual(math.multiply(U, S, math.transpose(V)), A, epsilon)

  // S is diagonal, non-negative and sorted descending
  const values = math.diag(S)
  values.forEach((value, i) => {
    assert.ok(value >= 0, 'singular value ' + i + ' is negative: ' + value)
    if (i > 0) assert.ok(values[i - 1] >= value, 'singular values are not sorted: ' + values)
  })
  approxDeepEqual(math.diag(S, 1).valueOf(), math.zeros(k - 1).valueOf(), epsilon)
  approxDeepEqual(math.diag(S, -1).valueOf(), math.zeros(k - 1).valueOf(), epsilon)

  return { U, S, V, values }
}

/** Checks that the columns of U and V are orthonormal */
function assertOrthonormal (A, epsilon = 1e-10) {
  const { U, S, V, values } = assertDecomposition(A, epsilon)
  const k = math.size(S).valueOf()[0]
  approxDeepEqual(math.multiply(math.transpose(U), U).valueOf(), math.identity(k).valueOf(), epsilon)
  approxDeepEqual(math.multiply(math.transpose(V), V).valueOf(), math.identity(k).valueOf(), epsilon)
  return { U, S, V, values }
}

function hilbert (rows, cols) {
  return Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => 1 / (i + j + 1)))
}

describe('svd', function () {
  it('should decompose a 1x1 matrix', function () {
    approxDeepEqual(svd([[4]]), { U: [[1]], S: [[4]], V: [[1]] })
    approxDeepEqual(svd([[-4]]), { U: [[-1]], S: [[4]], V: [[1]] })
  })

  it('should return the singular values of a diagonal matrix', function () {
    const { S } = assertOrthonormal([[3, 0], [0, -1]])
    approxDeepEqual(math.diag(S), [3, 1])
  })

  it('should decompose matrices of every shape', function () {
    assertOrthonormal([[1, 2], [3, 4]])
    assertOrthonormal([[1, 0], [0, 1], [0, 1]])
    assertOrthonormal([[1, 0, 0], [0, 1, 1]])
    assertOrthonormal([[2, -1, 0], [-1, 2, -1], [0, -1, 2]])
    assertOrthonormal([[64, 2, 3], [9, 55, 54], [17, 47, 46], [40, 26, 27]])
  })

  it('should return the known singular values of a 2x2 matrix', function () {
    const { values } = assertOrthonormal([[1, 2], [3, 4]])
    approxDeepEqual(values, [5.4649857042, 0.3659661906])
  })

  it('should decompose rank deficient matrices', function () {
    // duplicate columns: rank 1
    const { values, U } = assertDecomposition([[1, 1], [2, 2]])
    approxDeepEqual(values, [Math.sqrt(10), 0])
    approxDeepEqual(U, [[0.4472135955, 0], [0.894427191, 0]])

    // zero matrix
    assertDecomposition([[0, 0], [0, 0]])

    // a zero column
    assertDecomposition([[1, 0], [0, 0]])
  })

  it('should decompose ill-conditioned matrices accurately', function () {
    // A = U * S * transpose(V) holds to machine precision, where an
    // implementation forming transpose(A) * A loses all precision
    assertDecomposition(hilbert(8, 7), 1e-14)
    assertDecomposition(hilbert(15, 12), 1e-12)
    assertDecomposition(hilbert(25, 12), 1e-12)
  })

  it('should return Matrix instances for Matrix input', function () {
    const { U, S, V } = svd(math.matrix([[1, 2], [3, 4]]))
    assert.ok(math.isMatrix(U) && math.isMatrix(S) && math.isMatrix(V))
    approxDeepEqual(math.multiply(U, S, math.transpose(V)).valueOf(), [[1, 2], [3, 4]], 1e-10)

    const sparse = svd(math.matrix([[1, 2], [3, 4]], 'sparse'))
    assert.ok(math.isMatrix(sparse.U) && math.isMatrix(sparse.S) && math.isMatrix(sparse.V))
    approxDeepEqual(math.multiply(sparse.U, sparse.S, math.transpose(sparse.V)).valueOf(), [[1, 2], [3, 4]], 1e-10)
  })

  it('should not modify the input', function () {
    const A = [[1, 2], [3, 4]]
    svd(A)
    assert.deepStrictEqual(A, [[1, 2], [3, 4]])
  })

  it('should throw an error in case of one or three dimensional matrices', function () {
    assert.throws(function () { svd([1, 2, 3]) }, /Matrix must be two dimensional/)
    assert.throws(function () { svd([[[1, 2], [3, 4]]]) }, /Matrix must be two dimensional/)
  })

  it('should throw an error in case of non-number entries', function () {
    assert.throws(function () { svd(math.bignumber(4)) }, /TypeError: Unexpected type of argument/)
    assert.throws(function () { svd([[1, math.bignumber(2)], [3, 4]]) }, /Only numbers are supported/)
    assert.throws(function () { svd([[1, math.complex(2, 0)], [3, 4]]) }, /Only numbers are supported/)
  })

  it('should throw an error in case of wrong number of arguments', function () {
    assert.throws(function () { svd() }, /TypeError: Too few arguments/)
    assert.throws(function () { svd([[1]], [[2]]) }, /TypeError: Too many arguments/)
  })

  it('should work in the expression parser', function () {
    const { U } = math.evaluate('svd([[1, 2], [3, 4]])')
    assert.deepStrictEqual(math.size(U).valueOf(), [2, 2])
  })
})
