/**
 * @param {BigNumber} x
 * @param {[bigint, bigint]} p, q  such that p/q is within 10^(precision - 1) of x
 */
export function closeRational (x) {
  const Ctor = x.constructor
  const prec = Ctor.precision
  const ten = Ctor(10)
  const tolerance = ten.pow(1 - prec)
  // Until there is some movement on
  // https://github.com/MikeMcl/decimal.js/issues/279,
  // I don't see any better way than a binary search on the exponent of the
  // denominator limit. Painful.
  let lowExp = 1
  let highExp = x.sd()
  let lasttry
  let highNum = null // track rationals we know work
  let highDen = null
  let relError
  while (highExp - lowExp > 1) {
    lasttry = Math.floor((lowExp + highExp) / 2)
    const [num, den] = x.toFraction(ten.pow(lasttry))
    relError = x.minus(num.div(den)).div(x).abs()
    if (relError.lte(tolerance)) {
      highExp = lasttry
      highNum = num
      highDen = den
      const highDigits = highDen.sd()
      if (highDigits < highExp) highExp = highDigits + 1
    } else lowExp = lasttry
  }
  if (!highNum) {
    // We never succeeded, so desperation attempt:
    [highNum, highDen] = x.toFraction(ten.pow(highExp))
  }
  return [BigInt(highNum.toFixed()), BigInt(highDen.toFixed())]
}
