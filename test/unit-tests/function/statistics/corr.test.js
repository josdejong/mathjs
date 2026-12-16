import assert from 'assert'
import math from '../../../../src/defaultInstance.js'
const corr = math.corr
const BigNumber = math.BigNumber

describe('correlation', function () {
  it('should return the correlation coefficient from array', function () {
    assert.strictEqual(corr([new BigNumber(1), new BigNumber(2.2), new BigNumber(3), new BigNumber(4.8), new BigNumber(5)], [new BigNumber(4), new BigNumber(5.3), new BigNumber(6.6), new BigNumber(7), new BigNumber(8)]).toNumber(), 0.9569941688503653)
    assert.strictEqual(corr([1, 2, 3, 4, 5], [4, 5, 6, 7, 8]), 1)
    assert.strictEqual(corr([1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]), 0.9569941688503651)
    assert.deepStrictEqual(corr([[1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]], [[1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]]), [1, 1])
  })

  it('should return the correlation coefficient from matrix', function () {
    assert.strictEqual((corr(math.matrix([2, 4, 6, 8]), math.matrix([1, 2, 3, 6]))), 0.9561828874675149)
    assert.deepStrictEqual(corr(math.matrix([[1, 2.2, 3, 4.8, 5], [1, 2, 3, 4, 5]]), math.matrix([[4, 5.3, 6.6, 7, 8], [1, 2, 3, 4, 5]])).toArray(), [0.9569941688503651, 1])
  })

  it('should stay exact for large, nearly equal values', function () {
    // sums of squares of Unix timestamps exceed 2^53, so the one-pass formula
    // lost the whole variance to rounding and returned Infinity or NaN
    const timestamps = [1700000000, 1700000001, 1700000002]
    assert.strictEqual(corr(timestamps, [10, 20, 30]), 1)
    assert.strictEqual(corr(timestamps, timestamps), 1)
    assert.strictEqual(corr(timestamps, [30, 20, 10]), -1)
    assert.strictEqual(corr([1e9, 1e9 + 1, 1e9 + 2], [2, 4, 6]), 1)
  })

  it('should be invariant to translation for two large points', function () {
    // both values are safe integers, but their midpoint rounds down onto the
    // first observation, which leaves deviations of [0, 1] against [-0.5, 0.5]
    // and returns 0.7071067811865475 instead of 1
    assert.strictEqual(corr([4503599627370496, 4503599627370497], [0, 1]), 1)
    assert.strictEqual(corr([4503599627370496, 4503599627370497], [1, 0]), -1)
  })

  it('should stay exact when three safe integers sum to an unsafe integer', function () {
    // 2^52, 2^52 + 1 and 2^52 + 2 add up past 2^53
    const large = [4503599627370496, 4503599627370497, 4503599627370498]
    assert.strictEqual(corr(large, [0, 1, 2]), 1)
    assert.strictEqual(corr(large, [2, 1, 0]), -1)
  })

  it('should keep the sign when the shift moves a value past 2^53', function () {
    // shifting by the first value turns -(2^53 - 1) into about -2^54, which is
    // no longer an exact integer, and the result still has to be right
    assert.strictEqual(corr([9007199254740991, -9007199254740991], [1, -1]), 1)
    assert.strictEqual(corr([9007199254740991, -9007199254740991], [-1, 1]), -1)
    assert.strictEqual(corr([9007199254740991, -9007199254740991, 0], [1, -1, 0]), 1)
  })

  it('should return NaN when one of the series has no variance', function () {
    assert.ok(Number.isNaN(corr([5, 5, 5], [1, 2, 3])))
  })

  it('should throw an error if called with zero arguments', function () {
    assert.throws(function () { corr() })
  })

  it('should throw an error if called with an empty array', function () {
    assert.throws(function () { corr([]) })
  })

  it('should throw an error if called with different number of arguments', function () {
    assert.throws(function () { corr(math.matrix([2, 4, 6, 8]), math.matrix([1, 2, 3])) })
  })

  it('should throw an error if called with number of arguments do not have same size', function () {
    assert.throws(function () { corr(math.matrix([[1, 2.2, 3, 4.8, 5], [1, 2, 3, 4, 5]]), math.matrix([[4, 5.3, 6.6, 7, 8]])) })
  })

  it('should throw an error if called with different number of arguments', function () {
    assert.throws(function () { corr([[1, 2, 3, 4, 5], [4, 5, 6, 7, 8], [9, 10, 11, 12]], [[1, 2, 3, 4, 5], [4, 5, 6, 7, 8]]) })
  })

  it('should throw an error if called with number of arguments do not have same size', function () {
    assert.throws(function () { corr([[1, 2, 3, 4, 5], [4, 5, 6, 7]], [[1, 2, 3, 4, 5], []]) })
  })

  it('should throw an error if called with number of arguments do not have same size', function () {
    assert.throws(function () { corr([1, 2, 3, 4, 5], [1, 2, 3, 4]) })
  })
})
