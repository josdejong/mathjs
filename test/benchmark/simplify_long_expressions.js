// test scaling of simplify and derivative on increasingly long sums and products

import assert from 'node:assert'
import { performance } from 'node:perf_hooks'
import { Bench } from 'tinybench'
import { derivative, simplify } from '../../lib/esm/index.js'

const maxCallMs = Number(process.env.BENCH_MAX_CALL_MS) || 2000

function makeIdenticalSum (n) {
  return 'x' + '+x'.repeat(n - 1)
}

function makeIdenticalProduct (n) {
  return 'x' + '*x'.repeat(n - 1)
}

function makeDistinctSum (n) {
  return Array.from({ length: n }, (_, i) => `x${i}`).join('+')
}

function makeDistinctProduct (n) {
  return Array.from({ length: n }, (_, i) => `x${i}`).join('*')
}

function fitLogLogSlope (points) {
  if (points.length < 2) {
    return { slope: NaN, r2: NaN }
  }
  const xs = points.map(p => Math.log(p.n))
  const ys = points.map(p => Math.log(p.ms))
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length

  let sxx = 0
  let sxy = 0
  let syy = 0
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - meanX
    const dy = ys[i] - meanY
    sxx += dx * dx
    sxy += dx * dy
    syy += dy * dy
  }

  const slope = sxy / sxx
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy)
  return { slope, r2 }
}

function padLeft (text, len) {
  return String(text).padStart(len, ' ')
}

async function measurePoint (name, fn, verify) {
  const probeStart = performance.now()
  const result = fn()
  const probeMs = performance.now() - probeStart
  verify(result)

  let benchOptions
  if (probeMs < 150) {
    benchOptions = { time: 200, iterations: 5, warmupTime: 50, warmupIterations: 1 }
  } else if (probeMs < 1000) {
    benchOptions = { time: 200, iterations: 3, warmup: false }
  } else {
    benchOptions = { time: 0, iterations: 1, warmup: false }
  }

  const bench = new Bench(benchOptions)
  let sink
  bench.add(name, () => {
    sink = fn()
  })
  await bench.run()

  // Keep sink referenced so results are not treated as dead code
  assert.ok(sink)

  const latency = bench.tasks[0].result.latency
  return {
    medianMs: latency.p50,
    meanMs: latency.mean,
    samples: latency.samplesCount
  }
}

const series = [
  {
    title: "simplify('x + x + ... + x') (identical terms)",
    sizes: [10, 20, 40, 80, 160],
    build: n => {
      const expr = makeIdenticalSum(n)
      return {
        fn: () => simplify(expr),
        verify: res => assert.strictEqual(res.toString(), `${n} * x`)
      }
    }
  },
  {
    title: "simplify('x * x * ... * x') (identical factors)",
    sizes: [10, 20, 40, 80, 160],
    build: n => {
      const expr = makeIdenticalProduct(n)
      return {
        fn: () => simplify(expr),
        verify: res => assert.strictEqual(res.toString(), `x ^ ${n}`)
      }
    }
  },
  {
    title: "simplify('x0 + x1 + ... + x_{n-1}') (distinct terms)",
    sizes: [10, 20, 40, 80, 160],
    build: n => {
      const expr = makeDistinctSum(n)
      return {
        fn: () => simplify(expr),
        verify: res => assert.strictEqual(res.toString().split('+').length, n)
      }
    }
  },
  {
    title: "simplify('x0 * x1 * ... * x_{n-1}') (distinct factors)",
    sizes: [10, 20, 40, 80, 160],
    build: n => {
      const expr = makeDistinctProduct(n)
      return {
        fn: () => simplify(expr),
        verify: res => assert.strictEqual(res.toString().split('*').length, n)
      }
    }
  },
  {
    title: "derivative('x * x * ... * x', 'x') (identical factors)",
    sizes: [10, 15, 20, 30, 40, 60, 80],
    build: n => {
      const expr = makeIdenticalProduct(n)
      return {
        fn: () => derivative(expr, 'x'),
        verify: res => assert.strictEqual(res.toString(), `${n} * x ^ ${n - 1}`)
      }
    }
  }
]

// Warm up parser, rule compiler, and JIT before recording timings
simplify(makeIdenticalSum(5))
simplify(makeIdenticalProduct(5))
simplify(makeDistinctSum(5))
simplify(makeDistinctProduct(5))
derivative(makeIdenticalProduct(5), 'x')

console.log(`Long expression scaling benchmark (Node ${process.version}, cutoff=${maxCallMs} ms)`)

for (const item of series) {
  console.log('')
  console.log(`=== ${item.title} ===`)
  console.log(
    padLeft('n', 5) +
    padLeft('median (ms)', 14) +
    padLeft('mean (ms)', 13) +
    padLeft('samples', 9) +
    padLeft('ratio', 9) +
    padLeft('slope', 9)
  )

  const points = []
  let stoppedEarly = false

  for (let i = 0; i < item.sizes.length; i++) {
    const n = item.sizes[i]
    const { fn, verify } = item.build(n)
    const { medianMs, meanMs, samples } = await measurePoint(`${item.title} n=${n}`, fn, verify)

    let ratioStr = '-'
    let slopeStr = '-'
    if (points.length > 0) {
      const prev = points[points.length - 1]
      const ratio = medianMs / prev.ms
      const slope = Math.log(ratio) / Math.log(n / prev.n)
      ratioStr = `${ratio.toFixed(2)}x`
      slopeStr = slope.toFixed(2)
    }

    points.push({ n, ms: medianMs })

    console.log(
      padLeft(n, 5) +
      padLeft(medianMs.toFixed(2), 14) +
      padLeft(meanMs.toFixed(2), 13) +
      padLeft(samples, 9) +
      padLeft(ratioStr, 9) +
      padLeft(slopeStr, 9)
    )

    if (medianMs >= maxCallMs && i < item.sizes.length - 1) {
      console.log(`  (stopped before n=${item.sizes[i + 1]}: median ${medianMs.toFixed(1)} ms >= ${maxCallMs} ms cutoff)`)
      stoppedEarly = true
      break
    }
  }

  const allFit = fitLogLogSlope(points)
  console.log(`  log-log fit (all n):   O(n^${allFit.slope.toFixed(2)}), R^2 = ${allFit.r2.toFixed(4)}`)
  const upperPoints = points.filter(p => p.n >= 20)
  if (upperPoints.length >= 2 && upperPoints.length < points.length) {
    const upperFit = fitLogLogSlope(upperPoints)
    console.log(`  log-log fit (n >= 20): O(n^${upperFit.slope.toFixed(2)}), R^2 = ${upperFit.r2.toFixed(4)}`)
  }
  if (stoppedEarly) {
    console.log('  (override cutoff with BENCH_MAX_CALL_MS=<ms> to run larger n)')
  }
}
