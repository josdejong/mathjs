import { factory } from '../../utils/factory.js'

export const createCompareUnits = /* #__PURE__ */ factory(
  'compareUnits', ['typed'], ({ typed }) => ({
    'Unit, Unit': typed.referToSelf(self => (x, y) => {
      if (!x.equalBase(y)) {
        throw new Error('Cannot compare units with different base')
      }
      const sameOffset = x._hasSameOffset(y)
      return typed.find(self, [x.valueType(), y.valueType()])(
        sameOffset ? x.value : x._valueWithOffset(),
        sameOffset ? y.value : y._valueWithOffset()
      )
    })
  })
)
