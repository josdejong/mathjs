export const svdDocs = {
  name: 'svd',
  category: 'Matrix',
  syntax: [
    'svd(A)'
  ],
  description: 'Compute the singular value decomposition of a matrix: A = U * S * transpose(V)',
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
