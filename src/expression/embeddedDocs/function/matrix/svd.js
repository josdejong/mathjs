export const svdDocs = {
  name: 'svd',
  category: 'Matrix',
  syntax: [
    'svd(A)'
  ],
  description: 'Compute the singular value decomposition of a matrix: A = U * S * transpose(V). Returns a thin decomposition, with k = min(rows, cols): U is rows x k, S is k x k and V is cols x k. The standard decomposition follows by completing the columns of U and V to an orthonormal basis and padding S with zeros.',
  examples: [
    'svd([[1, 2], [3, 4]])',
    'svd([[1, 0], [0, 1], [0, 1]])'
  ],
  seealso: [
    'pinv',
    'inv',
    'eigs'
  ]
}
