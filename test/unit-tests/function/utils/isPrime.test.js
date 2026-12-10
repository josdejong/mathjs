import assert from 'assert'
import math from '../../../../src/defaultInstance.js'
const isPrime = math.isPrime
const bignumber = math.bignumber
const complex = math.complex

describe('isPrime', function () {
  it('should test whether a number is prime', function () {
    assert.strictEqual(isPrime(0), false)
    assert.strictEqual(isPrime(-0), false)
    assert.strictEqual(isPrime(-1), false)
    assert.strictEqual(isPrime(1), false)
    assert.strictEqual(isPrime(2), true)
    assert.strictEqual(isPrime(3), true)
    assert.strictEqual(isPrime(5), true)
    assert.strictEqual(isPrime(7), true)
    assert.strictEqual(isPrime(4), false)
    assert.strictEqual(isPrime(100), false)
    assert.strictEqual(isPrime(102), false)
    assert.strictEqual(isPrime(999), false)
  })

  it('should test whether a bigint is prime', function () {
    assert.strictEqual(isPrime(0n), false)
    assert.strictEqual(isPrime(-0n), false)
    assert.strictEqual(isPrime(-1n), false)
    assert.strictEqual(isPrime(1n), false)
    assert.strictEqual(isPrime(2n), true)
    assert.strictEqual(isPrime(3n), true)
    assert.strictEqual(isPrime(5n), true)
    assert.strictEqual(isPrime(7n), true)
    assert.strictEqual(isPrime(4n), false)
    assert.strictEqual(isPrime(100n), false)
    assert.strictEqual(isPrime(102n), false)
    assert.strictEqual(isPrime(999n), false)
  })

  it('should test whether a BigNumber is prime', function () {
    assert.strictEqual(isPrime(bignumber(0)), false)
    assert.strictEqual(isPrime(bignumber(-0)), false)
    assert.strictEqual(isPrime(bignumber(-1)), false)
    assert.strictEqual(isPrime(bignumber(1)), false)
    assert.strictEqual(isPrime(bignumber(2)), true)
    assert.strictEqual(isPrime(bignumber(3)), true)
    assert.strictEqual(isPrime(bignumber(5)), true)
    assert.strictEqual(isPrime(bignumber(7)), true)
    assert.strictEqual(isPrime(bignumber(4)), false)
    assert.strictEqual(isPrime(bignumber(100)), false)
    assert.strictEqual(isPrime(bignumber(102)), false)
    assert.strictEqual(isPrime(bignumber(999)), false)
  })

  it('should test isPrime element wise on an Array', function () {
    assert.deepStrictEqual(isPrime([0, 1, 2, 5, 9]), [false, false, true, true, false])
  })

  it('should throw an error in case of unsupported data types', function () {
    assert.throws(function () { isPrime(complex(2, 3)) }, /TypeError: Unexpected type of argument/)
    assert.throws(function () { isPrime(new Date()) }, /TypeError: Unexpected type of argument/)
    assert.throws(function () { isPrime({}) }, /TypeError: Unexpected type of argument/)
  })

  it('should work fast for huge values', function () {
    assert.strictEqual(isPrime(bignumber('2305843009213693951')), true)
    assert.strictEqual(isPrime(bignumber('230584300921369395')), false)
  })

  it('should work fast for huge number, bigint and BigNumber values', function () {
    for (const [value, expected] of [
      ['4294967311', true],
      ['4294967297', false], // 641 * 6700417
      ['1000000000039', true],
      ['9007199254740881', true], // 2^53 - 111
      ['2305843009213693951', true], // 2^61 - 1
      ['618970019642690137449562111', true], // 2^89 - 1
      ['83663917427990661188781511', false], // 6467763037867 * 12935526075733 (#3829)
      // strong pseudoprimes to the smaller base sets
      ['3215031751', false],
      ['3825123056546413051', false],
      ['318665857834031151167461', false],
      ['3317044064679887385961981', false]
    ]) {
      assert.strictEqual(isPrime(BigInt(value)), expected, value + 'n')
      // bigint() can't convert BigNumbers of 1e21 and up until #3375 lands
      if (value.length < 22) {
        assert.strictEqual(isPrime(bignumber(value)), expected, `bignumber(${value})`)
      }
      if (Number.isSafeInteger(Number(value))) {
        assert.strictEqual(isPrime(Number(value)), expected, value)
      }
    }
  })

  it('should return false for non-integer values', function () {
    assert.strictEqual(isPrime(7.5), false)
    assert.strictEqual(isPrime(25.5), false)
    assert.strictEqual(isPrime(NaN), false)
    assert.strictEqual(isPrime(Infinity), false)
    assert.strictEqual(isPrime(bignumber(7.5)), false)
    assert.strictEqual(isPrime(bignumber(Infinity)), false)
  })

  it('should agree across number, bigint and BigNumber', function () {
    for (let x = -10; x < 3000; x++) {
      const expected = isPrime(x)
      assert.strictEqual(isPrime(BigInt(x)), expected, x + 'n')
      assert.strictEqual(isPrime(bignumber(x)), expected, `bignumber(${x})`)
    }
  })
})
