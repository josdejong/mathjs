import { factory } from '../../utils/factory.js'

const name = 'combinationsWithRep'
const dependencies = [
  'typed',
  'addScalar',
  'combinations',
  'isInteger',
  'isPositive',
  'isNegative'
]

export const createCombinationsWithRep = /* #__PURE__ */ factory(name, dependencies, (
  {
    typed,
    addScalar,
    combinations,
    isInteger,
    isPositive,
    isNegative
  }
) => {
  /**
   * Compute the number of ways of picking `k` unordered outcomes from `n`
   * possibilities, allowing individual outcomes to be repeated more than once.
   *
   * CombinationsWithRep only takes integer arguments.
   * The following condition must be enforced: n >= 1 and k >= 0.
   *
   * Syntax:
   *
   *     math.combinationsWithRep(n, k)
   *
   * Examples:
   *
   *    math.combinationsWithRep(7, 5) // returns 462
   *
   * History:
   *
   *    v15.3   Compute the result as combinations(n + k - 1, k) by delegating
   *            to combinations, following the structure of composition
   *
   * See also:
   *
   *    combinations, permutations, factorial
   *
   * @param {number | BigNumber} n    Total number of objects in the set
   * @param {number | BigNumber} k    Number of objects in the subset
   * @return {number | BigNumber}     Number of possible combinations with replacement.
   */
  return typed(name, {
    // combinationsWithRep(n, k) == combinations(n + k - 1, k). The identity is
    // expressed through the generic addScalar, so the only type-specific
    // knowledge left is the list of supported types, shared with combinations.
    // When combinations learns a new type, adding it to this signature is the
    // single edit needed here.
    'number | BigNumber, number | BigNumber': function (n, k) {
      if (!isInteger(n) || !isPositive(n) || !isInteger(k) || isNegative(k)) {
        throw new TypeError('Positive integer value expected in function combinationsWithRep')
      }

      return combinations(addScalar(n, addScalar(k, -1)), k)
    }
  })
})
