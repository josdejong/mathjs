// Exercise a legal stream schedule without depending on wall-clock timing.
const fs = require('fs')
const { PassThrough, Readable } = require('stream')
const createReadStream = fs.createReadStream
const first = process.env.MATHJS_CLI_DEFERRED_INPUT
const second = process.env.MATHJS_CLI_READY_INPUT

fs.createReadStream = function (filename, ...args) {
  if (filename === second) {
    return Readable.from([fs.readFileSync(filename)], { objectMode: false })
  }

  const input = createReadStream.call(this, filename, ...args)
  if (filename !== first) return input

  const deferred = new PassThrough()
  input.on('error', error => deferred.destroy(error))
  setImmediate(() => input.pipe(deferred))
  return deferred
}
