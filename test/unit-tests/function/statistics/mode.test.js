import assert from 'assert'
import math from '../../../../src/defaultInstance.js'
const mode = math.mode
const DenseMatrix = math.DenseMatrix

describe('mode', function () {
  it('should count strings that match inherited object properties', function () {
    const keys = Object.getOwnPropertyNames(Object.prototype)
    for (const key of keys) {
      assert.deepStrictEqual(mode([key, key, 'other']), [key])
      assert.deepStrictEqual(mode([key, key]), [key])
      assert.deepStrictEqual(mode(key, 'other', key), [key])
      assert.deepStrictEqual(mode(new DenseMatrix([key, key, 'other'])), new DenseMatrix([key]))
    }
  })

  it('should preserve tie ordering for inherited property names', function () {
    assert.deepStrictEqual(
      mode(['constructor', 'other', 'constructor', 'other']),
      ['constructor', 'other']
    )
    assert.deepStrictEqual(
      mode(['other', '__proto__', 'other', '__proto__']),
      ['other', '__proto__']
    )
    assert.deepStrictEqual(mode(['hasOwnProperty', 'toString']), ['hasOwnProperty', 'toString'])
  })

  it('should return the mode accurately for one dimensional array', function () {
    assert.deepStrictEqual(mode([1, 2.7, 3.2, 4, 2.7]), [2.7])
    assert.deepStrictEqual(mode([13, 24, 35, 46, 13]), [13])
    assert.deepStrictEqual(mode([1, 5, -5, 1]), [1])
  })

  it('should return the correct mode when there are more than one values of mode', function () {
    assert.deepStrictEqual(mode([1, 2.7, 3.2, 3.2, 4, 2.7]), [3.2, 2.7])
    assert.deepStrictEqual(mode([13, 24, 35, 46]), [13, 24, 35, 46])
    assert.deepStrictEqual(mode(['boston', 'delhi', 'cape town']), ['boston', 'delhi', 'cape town'])
  })

  it('should return the mode accurately for loose arguments', function () {
    assert.deepStrictEqual(mode(2, 1, 4, 3, 1), [1])
    assert.deepStrictEqual(mode('a', 'b', 'c', 'b'), ['b'])
  })

  it('should return the mode of booleans', function () {
    assert.deepStrictEqual(mode(true, true, false), [true])
    assert.deepStrictEqual(mode(true, [false, false]), [false])
  })

  it('should return the mode correctly for different datatypes', function () {
    assert.deepStrictEqual(mode(2, 1, 'f', 3.5, 1.0), [1])
    assert.deepStrictEqual(mode('a', 'b', 4, 'b'), ['b'])
  })

  it('should not throw an error if the input contains mixture of array and non-array values', function () {
    assert.deepStrictEqual(mode(1, [3], [1, 2, 3, 7], 3, [8]), [3])
    assert.deepStrictEqual(mode([1], 3, [3]), [3])
    assert.deepStrictEqual(mode([13, 24], [35, 46]), [13, 24, 35, 46])
    assert.deepStrictEqual(mode([], 0), [0])
  })

  it('should return NaN if any of the inputs contains NaN', function () {
    assert.throws(function () { mode(NaN) }, /Cannot calculate mode/)
    assert.throws(function () { mode([NaN]) }, /Cannot calculate mode/)
    assert.throws(function () { mode([1, NaN]) }, /Cannot calculate mode/)
  })

  it('should throw appropriate error if no parameters are assigned', function () {
    assert.throws(function () { mode([]) })
    assert.throws(function () { mode() })
  })

  /* TODO :
  it('should throw appropriate error if parameters contain array of arrays or nested arrays', function(){
    assert.throws(function() {mode([1][3][3])})
    assert.throws(function() {mode([a[b, a]])})
  })
  */

  it('should return the mode of a 1D matrix', function () {
    assert.deepStrictEqual(mode(new DenseMatrix([1, 3, 5, 2, -5, 3])), new DenseMatrix([3]))
  })

  it('should return the mode of a 2D matrix', function () {
    assert.deepStrictEqual(mode(new DenseMatrix([
      [1, 4, 0],
      [3, 0, 5]
    ])), new DenseMatrix([0]))
  })

  it('should return a Matrix for a Matrix with multiple modes', function () {
    const result = mode(new DenseMatrix([1, 2, 2, 1]))
    assert.ok(result instanceof DenseMatrix)
    assert.deepStrictEqual(result, new DenseMatrix([2, 1]))
  })

  it('should return the mode of a SparseMatrix as a DenseMatrix', function () {
    // zeros are the mode
    const zeros = mode(math.sparse([[0, 1, 0], [2, 0, 3]]))
    assert.ok(zeros instanceof DenseMatrix)
    assert.deepStrictEqual(zeros, new DenseMatrix([0]))

    // zeros are not the mode
    const nonzero = mode(math.sparse([[0, 4, 4], [2, 4, 3]]))
    assert.ok(nonzero instanceof DenseMatrix)
    assert.deepStrictEqual(nonzero, new DenseMatrix([4]))

    // zeros are tied with another value
    const tied = mode(math.sparse([[0, 5, 0], [5, 7, 1]]))
    assert.ok(tied instanceof DenseMatrix)
    assert.deepStrictEqual(tied.size(), [2])
    assert.deepStrictEqual(tied.valueOf().slice().sort(), [0, 5])
  })

  it('should return the mode of a SparseMatrix without any zeros', function () {
    assert.deepStrictEqual(mode(math.sparse([[1, 2], [2, 3]])), new DenseMatrix([2]))
  })

  it('should return the mode of a SparseMatrix with only zeros', function () {
    assert.deepStrictEqual(mode(math.sparse([[0, 0], [0, 0]])), new DenseMatrix([0]))
  })

  it('should throw for an empty matrix or array', function () {
    assert.throws(function () { mode([]) }, /empty array/)
    assert.throws(function () { mode(new DenseMatrix([])) }, /empty array/)
  })

  it('should count values of different types separately, in any order', function () {
    const values = [0n, 0, math.bignumber(0), 1, 1, 1]
    // every order of the entries gives the same mode
    const orders = [values, values.slice().reverse(), [1, 0, 1, math.bignumber(0), 1, 0n]]
    orders.forEach(function (order) {
      assert.deepStrictEqual(mode(order), [1])
      assert.deepStrictEqual(mode(new DenseMatrix(order)), new DenseMatrix([1]))
    })

    const ties = mode([math.bignumber(2), 2, 2n, 2, math.bignumber(2), 2n])
    assert.strictEqual(ties.length, 3)
    assert.deepStrictEqual(ties.map(x => math.typeOf(x)).sort(), ['BigNumber', 'bigint', 'number'])
  })

  it('should not count a string as equal to a number', function () {
    assert.deepStrictEqual(mode(['1', 1, 1, '1', '1']), ['1'])
    assert.deepStrictEqual(mode(['1', 1, 1, '1', 1]), [1])
  })

  it('should return an Array for Array input and for multiple arguments', function () {
    assert.ok(Array.isArray(mode([1, 2, 2])))
    assert.ok(Array.isArray(mode(1, 2, 2)))
  })
})
