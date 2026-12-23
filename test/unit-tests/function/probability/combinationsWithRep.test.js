import assert from 'assert'
import math from '../../../../src/defaultInstance.js'
const combinationsWithRep = math.combinationsWithRep

describe('combinations', function () {
  it('should calculate the combinations of a number taking k at a time', function () {
    assert.strictEqual(combinationsWithRep(7, 5), 462)
    assert.strictEqual(combinationsWithRep(3, 10), 66)
    assert.strictEqual(combinationsWithRep(8, 33), 18643560)
    assert.strictEqual(combinationsWithRep(63, 7), 1078897248)
    assert.strictEqual(combinationsWithRep(25, 6), 593775)
    assert.strictEqual(combinationsWithRep(5, 0), 1) // C(n - 1, 0) = 1
  })

  it('should return exact results whenever the value fits a double', function () {
    // exact values of C(n + k - 1, k); the old implementation divided two
    // large floating point products and returned e.g. 21090682613.000004
    assert.strictEqual(combinationsWithRep(33, 12), 21090682613)
    assert.strictEqual(combinationsWithRep(34, 12), 28760021745)
    assert.strictEqual(combinationsWithRep(38, 12), 92263734836)
    assert.strictEqual(combinationsWithRep(39, 12), 121399651100)
    assert.strictEqual(combinationsWithRep(45, 11), 119653565850)
  })

  it('should calculate the combinations of n items taken k at a time with BigNumbers', function () {
    assert.deepStrictEqual(combinationsWithRep(math.bignumber(7), math.bignumber(5)), math.bignumber(462))
    assert.deepStrictEqual(combinationsWithRep(math.bignumber(3), math.bignumber(10)), math.bignumber(66))
    assert.deepStrictEqual(combinationsWithRep(math.bignumber(8), math.bignumber(33)), math.bignumber(18643560))
    assert.deepStrictEqual(combinationsWithRep(math.bignumber(63), math.bignumber(7)), math.bignumber(1078897248))
    assert.deepStrictEqual(combinationsWithRep(math.bignumber(25), math.bignumber(6)), math.bignumber(593775))
  })

  it('should forward bigint arguments through the generic path', function () {
    assert.strictEqual(combinationsWithRep(7n, 5n), 462)
    assert.strictEqual(combinationsWithRep(5n, 0n), 1)
    assert.throws(function () { combinationsWithRep(7n, -1n) }, TypeError)
  })

  it('should not work with non-integer and negative input', function () {
    assert.throws(function () { combinationsWithRep(-12, 6) }, TypeError)
    assert.throws(function () { combinationsWithRep(12, -6) }, TypeError)
    assert.throws(function () { combinationsWithRep(0.5, 3) }, TypeError)
    assert.throws(function () { combinationsWithRep(4, 0.5) }, TypeError)
    assert.throws(function () { combinationsWithRep(math.bignumber(3.5), math.bignumber(-3)) }, TypeError)
    assert.throws(function () { combinationsWithRep(math.bignumber(3.5), 1 / 3) }, TypeError)
  })

  it('should fail loudly when k is larger than n + k - 1', function () {
    assert.throws(function () { combinationsWithRep(0, 0) }, TypeError)
    assert.throws(function () { combinationsWithRep(0, 3) }, TypeError)
  })

  it('should not work with the wrong number or type of arguments', function () {
    assert.throws(function () { combinationsWithRep(5, 3, 2) })
    assert.throws(function () { combinationsWithRep(true, 'hello world') })
  })

  it('should LaTeX combinations', function () {
    const expression = math.parse('combinationsWithRep(3, 2)')
    assert.strictEqual(expression.toTex(), '\\left(\\!\\!{\\binom{3}{2}}\\!\\!\\right)')
  })
})
