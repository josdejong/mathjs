import { factory } from '../../utils/factory.js'
import { DimensionError } from '../../error/DimensionError.js'
import { createMatAlgo03xDSf } from '../../type/matrix/utils/matAlgo03xDSf.js'
import { createMatAlgo07xSSf } from '../../type/matrix/utils/matAlgo07xSSf.js'
import { createMatAlgo12xSfs } from '../../type/matrix/utils/matAlgo12xSfs.js'
import { createMatrixAlgorithmSuite } from '../../type/matrix/utils/matrixAlgorithmSuite.js'

const name = 'dotDivide'
const dependencies = [
  'typed',
  'matrix',
  'divideScalar',
  'DenseMatrix',
  'SparseMatrix'
]

export const createDotDivide = /* #__PURE__ */ factory(name, dependencies, ({ typed, matrix, divideScalar, DenseMatrix, SparseMatrix }) => {
  const matAlgo03xDSf = createMatAlgo03xDSf({ typed })
  const matAlgo07xSSf = createMatAlgo07xSSf({ typed, SparseMatrix })
  const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix })
  const matrixAlgorithmSuite = createMatrixAlgorithmSuite({ typed, matrix })

  /**
   * Element-wise division for SparseMatrix ./ DenseMatrix that evaluates
   * implicit zeros (e.g. 0 / 0 and 0 / NaN -> NaN) while preserving
   * the SparseMatrix return type.
   */
  function sparseDenseDotDivide (denseMatrix, sparseMatrix, callback, flip) {
    const adata = denseMatrix._data
    const asize = denseMatrix._size
    const adt = denseMatrix._datatype || denseMatrix.getDataType()
    const bvalues = sparseMatrix._values
    const bindex = sparseMatrix._index
    const bptr = sparseMatrix._ptr
    const bsize = sparseMatrix._size
    const bdt = sparseMatrix._datatype || sparseMatrix._data === undefined ? sparseMatrix._datatype : sparseMatrix.getDataType()

    if (asize.length !== bsize.length) { throw new DimensionError(asize.length, bsize.length) }
    if (asize[0] !== bsize[0] || asize[1] !== bsize[1]) { throw new RangeError('Dimension mismatch. Matrix A (' + asize + ') must match Matrix B (' + bsize + ')') }
    if (!bvalues) { throw new Error('Cannot perform operation on Dense Matrix and Pattern Sparse Matrix') }

    const rows = asize[0]
    const columns = asize[1]

    const cvalues = []
    const cindex = []
    const cptr = []

    const dt = (typeof adt === 'string' && adt === bdt && adt !== 'mixed') ? adt : undefined
    const isZ = (dt && dt === sparseMatrix._datatype) ? sparseMatrix.isZero : sparseMatrix.isZero_Full

    for (let j = 0; j < columns; j++) {
      cptr[j] = cindex.length
      let k = bptr[j]
      const k1 = bptr[j + 1]

      for (let i = 0; i < rows; i++) {
        let sij
        if (k < k1 && bindex[k] === i) {
          sij = bvalues[k]
          k++
        } else {
          sij = sparseMatrix.zero
        }
        const cij = flip ? callback(sij, adata[i][j]) : callback(adata[i][j], sij)
        if (!isZ(cij)) {
          cindex.push(i)
          cvalues.push(cij)
        }
      }
    }
    cptr[columns] = cindex.length

    return sparseMatrix.createSparseMatrix({
      values: cvalues,
      index: cindex,
      ptr: cptr,
      size: [rows, columns],
      datatype: adt === denseMatrix._datatype && bdt === sparseMatrix._datatype ? dt : undefined
    })
  }

  /**
   * Divide two matrices element wise. The function accepts both matrices and
   * scalar values.
   *
   * Syntax:
   *
   *    math.dotDivide(x, y)
   *
   * Examples:
   *
   *    math.dotDivide(2, 4)   // returns 0.5
   *
   *    a = [[9, 5], [6, 1]]
   *    b = [[3, 2], [5, 2]]
   *
   *    math.dotDivide(a, b)   // returns [[3, 2.5], [1.2, 0.5]]
   *    math.divide(a, b)      // returns [[1.75, 0.75], [-1.75, 2.25]]
   *
   * See also:
   *
   *    divide, multiply, dotMultiply
   *
   * History:
   *
   *    v14.0.0  Return a sparse matrix for sparse inputs
   *    v11.6    Support matrix broadcasting
   *    v0.23    Renamed from `edivide`
   *
   * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} x Numerator
   * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} y Denominator
   * @return {number | BigNumber | Fraction | Complex | Unit | Array | Matrix}                    Quotient, `x ./ y`
   */
  return typed(name, matrixAlgorithmSuite({
    elop: divideScalar,
    SS: matAlgo07xSSf,
    DS: matAlgo03xDSf,
    SD: sparseDenseDotDivide,
    Ss: matAlgo12xSfs,
    sS: matAlgo12xSfs
  }))
})
