// node test/large-zip.cjs (Node 22+). No disk archive, browser, account or network.
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const {crc32, deflateRawSync} = require('node:zlib')

// Put the conversation and central directory beyond 32-bit offsets. Only the
// tail is materialized. A worker that tries to read the entire ZIP must fail.
const start = 9 * 1024 ** 3 + 1234
function le(value, width = 4) {
  const bytes = Buffer.alloc(width)
  if (width === 8) bytes.writeBigUInt64LE(BigInt(value))
  else bytes.writeUIntLE(value, 0, width)
  return bytes
}
const u16 = n => le(n, 2)
const u64 = n => le(n, 8)
function zipTail() {
  const name = Buffer.from('files/Conversations/conversations-001.json')
  const raw = Buffer.from(JSON.stringify([{
    conversation_id: 'synthetic-zip64', title: '虚构纸桥实验',
    messages: [
      {role:'user', content:'怎样让纸桥承重更多？', create_time:1789500000},
      {role:'assistant', content:'试试折叠。', create_time:1789500010}
    ]
  }]))
  const packed = deflateRawSync(raw)
  const fields = Buffer.concat([
    u16(45), u16(0), u16(8), u16(0), u16(0),
    le(crc32(raw)), le(packed.length), le(raw.length), u16(name.length)
  ])
  const local = Buffer.concat([le(0x04034b50), fields, u16(0), name, packed])
  // The 0xffffffff offset points to a ZIP64 extra field holding the real one.
  const extra = Buffer.concat([u16(1), u16(8), u64(start)])
  const central = Buffer.concat([
    le(0x02014b50), u16(45), fields, u16(extra.length),
    u16(0), u16(0), u16(0), le(0), le(0xffffffff), name, extra
  ])
  const directory = start + local.length
  const end64 = Buffer.concat([
    le(0x06064b50), u64(44), u16(45), u16(45), le(0), le(0),
    u64(1), u64(1), u64(central.length), u64(directory)
  ])
  const locator = Buffer.concat([le(0x07064b50), le(0), u64(directory + central.length), le(1)])
  const end = Buffer.concat([
    le(0x06054b50), u16(0), u16(0), u16(1), u16(1), le(central.length), le(0xffffffff), u16(0)
  ])
  return Buffer.concat([local, central, end64, locator, end])
}
function virtualZip(tail) {
  return {
    name: 'virtual-export.zip', size: start + tail.length, requested: 0,
    slice(from, to) {
      assert.ok(from >= 0 && to >= from && to <= this.size, 'invalid ZIP slice')
      this.requested += to - from
      assert.ok(this.requested <= 128 * 1024, 'read beyond the ZIP metadata and small conversation')
      const prefix = Buffer.alloc(Math.max(0, Math.min(start, to) - from))
      return new Blob([prefix, tail.subarray(Math.max(0, from - start), Math.max(0, to - start))])
    }
  }
}

async function run(deep, tail) {
  const scripts = ['desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js',
    'src/stats.js','src/import.js']
  if (deep) scripts.push('ai/corpus.js','ai/worker.js')
  const source = scripts.map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n')
  const events = []
  const postMessage = event => events.push(event)
  const self = {postMessage}
  new Function('self', 'postMessage', source)(self, postMessage)
  const file = virtualZip(tail)
  const files = [file]
  await self.onmessage({data:deep ? {files,year:0,userOnly:true} : files})
  assert.ok(file.requested > 0 && file.requested <= 128 * 1024)
  const terminal = events.filter(e => e.result || e.error)
  assert.equal(terminal.length, 1)
  return {event: terminal[0], bytes: file.requested}
}

async function main() {
  const tail = zipTail()
  for (const deep of [false, true]) {
    const {event, bytes} = await run(deep, tail)
    assert.ok(event.result, event.error)
    const counts = deep ? event.result.counts : event.result.reports[0]
    assert.equal(counts.chats, 1)
    assert.equal(deep ? counts.user : counts.total, 1)
    assert.equal(deep ? counts.assistant : counts.replies, deep ? 0 : 1)
    // Lose part of the end record, then the complete end records and locator.
    for (const lost of [1, 22 + 20 + 56]) {
      const truncated = await run(deep, tail.subarray(0, -lost))
      assert.equal(truncated.event.result, undefined)
      assert.match(truncated.event.error, /无法读取这个 ZIP/)
    }
    console.log('PASS', deep ? 'deep' : 'report', 'ZIP64 offset >9 GiB,', bytes, 'bytes requested, both truncated archives rejected')
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
