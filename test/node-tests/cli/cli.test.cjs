// Only use native node.js API's and references to ./lib here, this file is not transpiled!
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const cp = require('child_process')

function run (args, done) {
  cp.exec('node bin/cli.js ' + args, function (e, r) {
    done(e, r.replace(/\n$/g, ''))
  })
}

describe('command line interface', function () {
  it('should sum numbers', function (done) {
    run('"1+1"', function (e, result) {
      assert.strictEqual(result, '2')
      done()
    })
  })

  it('should multiply matrices', function (done) {
    run('"[1,2] * [3,4]"', function (e, result) {
      assert.strictEqual(result, '11')
      done()
    })
  })

  it('should thow error', function (done) {
    run('"y=x"', function (e, result) {
      assert.strictEqual(/^Error/g.test(e.toString()), true)
      done()
    })
  })

  it('should interpret scripts', function (done) {
    const path1 = path.join(__dirname, 'script1')
    const path2 = path.join(__dirname, 'script2')

    run('"' + path1 + '" "' + path2 + '"', function (e, result) {
      assert.strictEqual(result, '2\n8\n')
      done()
    })
  })

  describe('multiple script files', function () {
    let directory

    beforeEach(function () {
      directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mathjs-cli-'))
    })

    afterEach(function () {
      fs.rmSync(directory, { recursive: true, force: true })
    })

    function scripts (contents) {
      return contents.map(function (content, index) {
        const filename = path.join(directory, 'script ' + index + '.math')
        fs.writeFileSync(filename, content)
        return filename
      })
    }

    function execute (args, options = {}) {
      const nodeArgs = options.schedule
        ? ['--require', path.join(__dirname, 'defer-first-ready-second.cjs')]
        : []

      return new Promise(function (resolve) {
        const child = cp.execFile(process.execPath, [
          ...nodeArgs, path.resolve(__dirname, '../../../bin/cli.js'), ...args
        ], {
          timeout: 10000,
          env: {
            ...process.env,
            ...(options.schedule && {
              MATHJS_CLI_DEFERRED_INPUT: options.schedule[0],
              MATHJS_CLI_READY_INPUT: options.schedule[1]
            })
          }
        }, function (error, stdout, stderr) {
          resolve({ error, stdout, stderr })
        })

        child.stdin.end(options.input)
      })
    }

    for (const [args, expected] of [
      [[], '2\n8\n\n'],
      [['--string'], '1 + 1\n2 * 4\n\n'],
      [['--tex'], '1+1\n2\\cdot4\n\n']
    ]) {
      it('should finish a delayed first file before a ready second file in ' + (args[0] || 'evaluate') + ' mode', async function () {
        const files = scripts(['1+1', '2*4'])
        const result = await execute([...args, ...files], { schedule: files })

        assert.ifError(result.error)
        assert.strictEqual(result.stderr, '')
        assert.strictEqual(result.stdout, expected)
      })
    }

    it('should preserve shared scope between ordered files', async function () {
      const files = scripts(['x = 3;', 'x * 4'])
      const result = await execute(files, { schedule: files })

      assert.ifError(result.error)
      assert.strictEqual(result.stderr, '')
      assert.strictEqual(result.stdout, '12\n\n')
    })

    it('should continue after empty files and finish the whole queue', async function () {
      const files = scripts(['', '2*4', '3+3'])
      const result = await execute(files, { schedule: files })

      assert.ifError(result.error)
      assert.strictEqual(result.stderr, '')
      assert.strictEqual(result.stdout, '8\n6\n\n')
    })

    for (const command of ['quit', 'exit']) {
      it('should stop the application on ' + command + ' instead of opening the next file', async function () {
        const files = scripts(['1+1\n' + command + '\n3+3', '2*4'])
        const result = await execute(files, { schedule: [files[1], files[0]] })

        assert.ifError(result.error)
        assert.strictEqual(result.stderr, '')
        assert.strictEqual(result.stdout, '2\n\n')
      })
    }

    it('should retain piped stdin completion', async function () {
      const result = await execute([], { input: '1+1\n' })

      assert.ifError(result.error)
      assert.strictEqual(result.stderr, '')
      assert.strictEqual(result.stdout, '2\n\n')
    })

    it('should report a later file error without skipping earlier input or running subsequent files', async function () {
      const files = scripts(['1+1', '3+3'])
      const result = await execute([files[0], path.join(directory, 'missing.math'), files[1]])

      assert(result.error)
      assert.match(result.stderr, /ENOENT/)
      assert.strictEqual(result.stdout, '2\n')
    })
  })
})
