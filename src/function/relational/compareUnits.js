import { factory } from '../../utils/factory.js'

const numericTypes = ['number', 'BigNumber', 'Fraction']

export const createCompareUnits = /* #__PURE__ */ factory(
  'compareUnits', ['typed'], ({ typed }) => ({
    'Unit, Unit': typed.referToSelf(self => (x, y) => {
      if (!x.equalBase(y)) {
        throw new Error('Cannot compare units with different base')
      }

      const xType = x.valueType()
      const yType = y.valueType()

      if (x.value === null || y.value === null) {
        // A valueless unit cannot be converted to another unit (to() would
        // treat its value as 1), so keep the comparison on the raw values.
        return typed.find(self, [xType, yType])(x.value, y.value)
      }

      if (!numericTypes.includes(xType) || !numericTypes.includes(yType) ||
          (xType === 'Fraction' && yType === 'BigNumber') ||
          (xType === 'BigNumber' && yType === 'Fraction')) {
        return typed.find(self, [xType, yType])(x.value, y.value)
      }

      // A Unit stores its value normalized by the unit scale but without its
      // offset, so x.value and y.value are only comparable after converting
      // x into y's unit. Both values are promoted to one numeric type first:
      // Unit.to() otherwise keeps the lower type, and converting the resulting
      // long decimal back to BigNumber/Fraction exceeds typed-function's
      // implicit conversion precision limit.
      const targetType = (xType === 'BigNumber' || yType === 'BigNumber')
        ? 'BigNumber'
        : ((xType === 'Fraction' || yType === 'Fraction') ? 'Fraction' : 'number')
      const exemplar = xType === targetType ? x.value : y.value
      const toTargetType = (value, type) => {
        if (type === targetType) {
          return value
        }
        // Fraction does not parse exponent notation like '1e-7', but its
        // constructor accepts the number directly.
        return targetType === 'Fraction'
          ? new exemplar.constructor(value)
          : new exemplar.constructor(value.toString())
      }

      const yUnit = y.clone()
      yUnit.value = null
      const xUnit = x.clone()
      xUnit.value = toTargetType(x.value, xType)
      const xInY = xUnit.to(yUnit)

      return typed.find(self, [targetType, targetType])(
        xInY.value,
        toTargetType(y.value, yType)
      )
    })
  })
)
