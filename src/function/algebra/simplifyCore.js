import { isAccessorNode, isArrayNode, isConstantNode, isFunctionNode, isIndexNode, isObjectNode, isOperatorNode } from '../../utils/is.js'
import { getOperator } from '../../expression/operators.js'
import { createUtil } from './simplify/util.js'
import { factory } from '../../utils/factory.js'

const name = 'simplifyCore'
const dependencies = [
  'typed',
  'parse',
  'equal',
  'isZero',
  'add',
  'subtract',
  'multiply',
  'divide',
  'pow',
  'AccessorNode',
  'ArrayNode',
  'ConstantNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'SymbolNode'
]

export const createSimplifyCore = /* #__PURE__ */ factory(name, dependencies, ({
  typed,
  parse,
  equal,
  isZero,
  add,
  subtract,
  multiply,
  divide,
  pow,
  AccessorNode,
  ArrayNode,
  ConstantNode,
  FunctionNode,
  IndexNode,
  ObjectNode,
  OperatorNode,
  ParenthesisNode,
  SymbolNode
}) => {
  const node0 = new ConstantNode(0)
  const node1 = new ConstantNode(1)
  const nodeT = new ConstantNode(true)
  const nodeF = new ConstantNode(false)
  // test if a node will always have a boolean value (true/false)
  // not sure if this list is complete
  function isAlwaysBoolean (node) {
    return isOperatorNode(node) && ['and', 'not', 'or'].includes(node.op)
  }
  // isZero and equal are evaluated element-wise for Array and Matrix
  // values, so their result is only a plain boolean for scalar values.
  // A Matrix result is truthy even when every entry is false, so these
  // checks must compare against true exactly (see issue #2614).
  function isZeroConstant (node) {
    return isConstantNode(node) && isZero(node.value) === true
  }
  function isOneConstant (node) {
    return isConstantNode(node) && equal(node.value, 1) === true
  }
  function isZeroValue (value) {
    try {
      return isZero(value) === true
    } catch {
      return false
    }
  }
  function arrayValueShape (value) {
    let shape = null
    let allZero = true
    for (const entry of value) {
      const info = Array.isArray(entry)
        ? arrayValueShape(entry)
        : { shape: [], allZero: entry === 0 }
      if (!info) return null
      if (shape === null) {
        shape = info.shape
      } else if (shape.length !== info.shape.length ||
        shape.some((dim, i) => dim !== info.shape[i])) {
        return null // ragged
      }
      allZero = allZero && info.allZero
    }
    return { shape: [value.length, ...(shape || [])], allZero }
  }
  // Shape and all-zero status of a node whose shape is known without
  // evaluating it: an ArrayNode, a ConstantNode holding a scalar, Array
  // or Matrix, or a zeros(m, n) call with constant dimensions.
  // Returns null when the shape is not known (or is ragged).
  function constantShape (node) {
    if (isArrayNode(node)) {
      let shape = null
      let allZero = true
      for (const item of node.items) {
        const info = isArrayNode(item)
          ? constantShape(item)
          : {
              shape: [],
              allZero: isConstantNode(item) && item.value === 0
            }
        if (!info) return null
        if (shape === null) {
          shape = info.shape
        } else if (shape.length !== info.shape.length ||
          shape.some((dim, i) => dim !== info.shape[i])) {
          return null // ragged
        }
        allZero = allZero && info.allZero
      }
      return { shape: [node.items.length, ...(shape || [])], allZero }
    }
    if (isFunctionNode(node) && node.name === 'zeros' &&
      node.args.length === 2 &&
      node.args.every(arg => isConstantNode(arg) &&
        Number.isInteger(arg.value) && arg.value > 0)) {
      return { shape: node.args.map(arg => arg.value), allZero: true }
    }
    if (!isConstantNode(node)) return null
    const value = node.value
    if (Array.isArray(value)) {
      return arrayValueShape(value)
    }
    if (value && typeof value.size === 'function' &&
      typeof value.forEach === 'function') { // Matrix
      if (value.isSparseMatrix) return null
      let allZero = true
      value.forEach(entry => {
        // Only plain-number zeros: replacing a BigNumber, Fraction or
        // Complex zero Matrix with plain zeros would lose its type.
        if (entry !== 0) allZero = false
      })
      return { shape: value.size(), allZero }
    }
    if (typeof value === 'number' || typeof value === 'bigint' ||
      value?.isBigNumber || value?.isFraction || value?.isComplex ||
      value?.isUnit) {
      return { shape: [], allZero: isZeroValue(value) }
    }
    return null
  }
  // A constant zero Matrix (2-D, no zero dimension), if node is one.
  function zeroMatrix (node) {
    const info = constantShape(node)
    return info && info.allZero && info.shape.length === 2 &&
      info.shape[0] > 0 && info.shape[1] > 0
      ? info
      : null
  }
  function zerosArray (shape) {
    return new ArrayNode(Array.from({ length: shape[0] }, () =>
      shape.length === 1
        ? new ConstantNode(0)
        : zerosArray(shape.slice(1))))
  }
  function sizeDimension (node, dimension) {
    return new AccessorNode(
      new FunctionNode('size', [node.clone()]),
      new IndexNode([new ConstantNode(dimension)]))
  }
  // A product with a constant zero Matrix is a zero Matrix of the
  // appropriate size (issue #2614), never the scalar 0. When the other
  // multiplicand has a known shape the result is a concrete zero
  // Array; when its dimensions are not known the result is a zeros()
  // call using the sizes of the inputs, assuming it is a Matrix.
  // Incompatible known dimensions are left alone so that evaluating
  // the product still reports the dimension mismatch.
  function zeroMatrixProduct (a0, a1) {
    const z0 = zeroMatrix(a0)
    const z1 = z0 ? null : zeroMatrix(a1)
    if (!z0 && !z1) {
      // Scalar zero times a known-shape Array or Matrix is likewise
      // a zero Array of that shape, not the scalar 0.
      for (const [zero, other] of [[a0, a1], [a1, a0]]) {
        if (isZeroConstant(zero) && typeof zero.value === 'number') {
          const info = constantShape(other)
          if (info && info.shape.length >= 1 && info.shape.length <= 2 &&
            info.shape.every(dim => dim > 0)) {
            return zerosArray(info.shape)
          }
        }
      }
      return null
    }
    const zero = z0 || z1
    const other = z0 ? a1 : a0
    const zeroFirst = !!z0
    const info = constantShape(other)
    if (!info && isConstantNode(other) &&
      (Array.isArray(other.value) ||
        (other.value && typeof other.value.size === 'function'))) {
      return null // known but unsupported (sparse, typed, ragged): leave it
    }
    if (!info) {
      return new FunctionNode('zeros', zeroFirst
        ? [new ConstantNode(zero.shape[0]), sizeDimension(other, 2)]
        : [sizeDimension(other, 1), new ConstantNode(zero.shape[1])])
    }
    const shape = info.shape
    if (shape.length === 0) { // scalar times zero Matrix
      return zerosArray(zero.shape)
    }
    if (shape.length === 1) { // Matrix times vector, or vector times Matrix
      const inner = zeroFirst ? zero.shape[1] : zero.shape[0]
      return shape[0] === inner
        ? zerosArray([zeroFirst ? zero.shape[0] : zero.shape[1]])
        : null
    }
    if (shape.length === 2) {
      const compatible = zeroFirst
        ? shape[0] === zero.shape[1]
        : shape[1] === zero.shape[0]
      return compatible
        ? zerosArray(zeroFirst
          ? [zero.shape[0], shape[1]]
          : [shape[0], zero.shape[1]])
        : null
    }
    return null
  }

  const { hasProperty, isCommutative } =
    createUtil({ FunctionNode, OperatorNode, SymbolNode })
  /**
   * simplifyCore() performs single pass simplification suitable for
   * applications requiring ultimate performance. To roughly summarize,
   * it handles cases along the lines of simplifyConstant() but where
   * knowledge of a single argument is sufficient to determine the value.
   * In contrast, simplify() extends simplifyCore() with additional passes
   * to provide deeper simplification (such as gathering like terms).
   *
   * Specifically, simplifyCore:
   *
   * * Converts all function calls with operator equivalents to their
   *   operator forms.
   * * Removes operators or function calls that are guaranteed to have no
   *   effect (such as unary '+').
   * * Removes double unary '-', '~', and 'not'
   * * Eliminates addition/subtraction of 0 and multiplication/division/powers
   *   by 1 or 0.
   * * Converts addition of a negation into subtraction.
   * * Eliminates logical operations with constant true or false leading
   *   arguments.
   * * Puts constants on the left of a product, if multiplication is
   *   considered commutative by the options (which is the default)
   *
   * Syntax:
   *
   *     math.simplifyCore(expr)
   *     math.simplifyCore(expr, options)
   *
   * Examples:
   *
   *     const f = math.parse('2 * 1 * x ^ (1 - 0)')
   *     math.simplifyCore(f)                          // Node "2 * x"
   *     math.simplify('2 * 1 * x ^ (1 - 0)', [math.simplifyCore]) // Node "2 * x"
   *
   * See also:
   *
   *     simplify, simplifyConstant, resolve, derivative
   *
   * History:
   *     v11   Remove all constant-merging, moving it to `simplifyConstant`
   *           Convert equivalent function calls into operators
   *     v10.2 Created by moving an internal function of `simplify` to top level
   *
   * @param {Node | string} node
   *     The expression to be simplified
   * @param {Object} options
   *     Simplification options, as per simplify()
   * @return {Node} Returns expression with basic simplifications applied
   */
  function _simplifyCore (nodeToSimplify, options = {}) {
    const context = options ? options.context : undefined
    if (hasProperty(nodeToSimplify, 'trivial', context)) {
      // This node does nothing if it has only one argument, so if so,
      // return that argument simplified
      if (isFunctionNode(nodeToSimplify) && nodeToSimplify.args.length === 1) {
        return _simplifyCore(nodeToSimplify.args[0], options)
      }
      // For other node types, we try the generic methods
      let firstChild = false
      let childCount = 0
      nodeToSimplify.forEach(c => {
        if (++childCount === 1) firstChild = c
      })
      if (childCount === 1) {
        return _simplifyCore(firstChild, options)
      }
    }
    let node = nodeToSimplify
    if (isFunctionNode(node)) {
      const op = getOperator(node.name)
      if (op) {
        // Replace FunctionNode with a new OperatorNode
        if (node.args.length > 2 && hasProperty(node, 'associative', context)) {
          // unflatten into binary operations since that's what simplifyCore handles
          while (node.args.length > 2) {
            const last = node.args.pop()
            const seclast = node.args.pop()
            node.args.push(new OperatorNode(op, node.name, [last, seclast]))
          }
        }
        node = new OperatorNode(op, node.name, node.args)
      } else {
        return new FunctionNode(
          _simplifyCore(node.fn), node.args.map(n => _simplifyCore(n, options)))
      }
    }
    if (isOperatorNode(node) && node.isUnary()) {
      const a0 = _simplifyCore(node.args[0], options)

      if (node.op === '~') { // bitwise not
        if (isOperatorNode(a0) && a0.isUnary() && a0.op === '~') {
          return a0.args[0]
        }
      }
      if (node.op === 'not') { // logical not
        if (isOperatorNode(a0) && a0.isUnary() && a0.op === 'not') {
          // Has the effect of turning the argument into a boolean
          // So can only eliminate the double negation if
          // the inside is already boolean
          if (isAlwaysBoolean(a0.args[0])) {
            return a0.args[0]
          }
        }
      }
      let finish = true
      if (node.op === '-') { // unary minus
        if (isOperatorNode(a0)) {
          if (a0.isBinary() && a0.fn === 'subtract') {
            node = new OperatorNode('-', 'subtract', [a0.args[1], a0.args[0]])
            finish = false // continue to process the new binary node
          }
          if (a0.isUnary() && a0.op === '-') {
            return a0.args[0]
          }
        }
      }
      if (finish) return new OperatorNode(node.op, node.fn, [a0])
    }
    if (isOperatorNode(node) && node.isBinary()) {
      const a0 = _simplifyCore(node.args[0], options)
      let a1 = _simplifyCore(node.args[1], options)

      if (node.op === '+') {
        if (isZeroConstant(a0)) {
          return a1
        }
        if (isZeroConstant(a1)) {
          return a0
        }
        if (isOperatorNode(a1) && a1.isUnary() && a1.op === '-') {
          a1 = a1.args[0]
          node = new OperatorNode('-', 'subtract', [a0, a1])
        }
      }
      if (node.op === '-') {
        if (isOperatorNode(a1) && a1.isUnary() && a1.op === '-') {
          return _simplifyCore(
            new OperatorNode('+', 'add', [a0, a1.args[0]]), options)
        }
        if (isZeroConstant(a0)) {
          return _simplifyCore(new OperatorNode('-', 'unaryMinus', [a1]))
        }
        if (isZeroConstant(a1)) {
          return a0
        }
        return new OperatorNode(node.op, node.fn, [a0, a1])
      }
      if (node.op === '*') {
        const zeroProduct = zeroMatrixProduct(a0, a1)
        if (zeroProduct) {
          return zeroProduct
        }
        if (isZeroConstant(a0)) {
          return node0
        } else if (isOneConstant(a0)) {
          return a1
        }
        if (isConstantNode(a1)) {
          if (isZeroConstant(a1)) {
            return node0
          } else if (isOneConstant(a1)) {
            return a0
          }
          if (isCommutative(node, context)) {
            return new OperatorNode(node.op, node.fn, [a1, a0], node.implicit) // constants on left
          }
        }
        return new OperatorNode(node.op, node.fn, [a0, a1], node.implicit)
      }
      if (node.op === '/') {
        if (isZeroConstant(a0)) {
          return node0
        }
        if (isOneConstant(a1)) {
          return a0
        }
        return new OperatorNode(node.op, node.fn, [a0, a1])
      }
      if (node.op === '^') {
        if (isZeroConstant(a1)) {
          return node1
        } else if (isOneConstant(a1)) {
          return a0
        }
      }
      if (node.op === 'and') {
        if (isConstantNode(a0)) {
          if (a0.value) {
            if (isAlwaysBoolean(a1)) return a1
            if (isConstantNode(a1)) {
              return a1.value ? nodeT : nodeF
            }
          } else {
            return nodeF
          }
        }
        if (isConstantNode(a1)) {
          if (a1.value) {
            if (isAlwaysBoolean(a0)) return a0
          } else {
            return nodeF
          }
        }
      }
      if (node.op === 'or') {
        if (isConstantNode(a0)) {
          if (a0.value) {
            return nodeT
          } else {
            if (isAlwaysBoolean(a1)) return a1
          }
        }
        if (isConstantNode(a1)) {
          if (a1.value) {
            return nodeT
          } else {
            if (isAlwaysBoolean(a0)) return a0
          }
        }
      }
      return new OperatorNode(node.op, node.fn, [a0, a1])
    }
    if (isOperatorNode(node)) {
      return new OperatorNode(
        node.op, node.fn, node.args.map(a => _simplifyCore(a, options)))
    }
    if (isArrayNode(node)) {
      return new ArrayNode(node.items.map(n => _simplifyCore(n, options)))
    }
    if (isAccessorNode(node)) {
      return new AccessorNode(
        _simplifyCore(node.object, options), _simplifyCore(node.index, options))
    }
    if (isIndexNode(node)) {
      return new IndexNode(
        node.dimensions.map(n => _simplifyCore(n, options)))
    }
    if (isObjectNode(node)) {
      const newProps = {}
      for (const prop in node.properties) {
        newProps[prop] = _simplifyCore(node.properties[prop], options)
      }
      return new ObjectNode(newProps)
    }
    // cannot simplify
    return node
  }

  return typed(name, { Node: _simplifyCore, 'Node,Object': _simplifyCore })
})
