import { closeRational } from '../../../../src/utils/bignumber/rational.js'
import math from '../../../../src/defaultInstance.js'

import assert from 'assert'

describe('closeRational', function () {
  it('should recover rational numbers', function () {
    assert.deepStrictEqual(closeRational(math.bignumber(5).div(17)), [5n, 17n])
    assert.deepStrictEqual(
      closeRational(
        math.bignumber('37112904639046832719').div('1718186291000005371')),
      [37112904639046832719n, 1718186291000005371n])
  })

  it('should get close to a random BigNumber', function () {
    assert.deepStrictEqual(
      closeRational(
        math.bignumber(
          '21.60004699923817711320941736723045980215320956458327857341072875')),
      [187359749573494459825947609127097n, 8674043606483937038025269046184n])
  })
})
