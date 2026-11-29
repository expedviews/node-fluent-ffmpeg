/* Fixture test: ffmpeg >= 7 adds a 'd' (device) flag column to -formats output.
 * Every device-flagged format reported by the binary itself must be present
 * in getAvailableFormats(). On older ffmpeg (no d column) the device list is
 * empty and the test still validates that parsing succeeds.
 *
 * Ground truth comes from the binary under test, not a hardcoded list.
 * Uses plain assert; run with: FFMPEG_PATH=/path/to/ffmpeg npx mocha test/ffmpeg7-device-formats.test.js
 */
var assert = require('assert');
var execFile = require('child_process').execFile;
var Ffmpeg = require('../index');

var ffmpegBin = process.env.FFMPEG_PATH || 'ffmpeg';

function deviceFormatsFromBinary(cb) {
  execFile(ffmpegBin, ['-hide_banner', '-formats'], { maxBuffer: 16 * 1024 * 1024 }, function(err, stdout, stderr) {
    // ffmpeg prints -formats to stdout on 7, stderr on some older versions
    var out = (stdout || '') + '\n' + (stderr || '');
    var devices = [];
    out.split(/\r?\n/).forEach(function(line) {
      var m = line.match(/^ ([D ])([E ])([d ]) (\S+)\s+(.*)$/);
      if (m && m[3] === 'd') devices.push(m[4]);
    });
    cb(null, devices);
  });
}

describe('ffmpeg 7 device formats parsing', function() {
  this.timeout(30000);

  it('parses every device-flagged format the binary reports', function(done) {
    deviceFormatsFromBinary(function(err, devices) {
      assert.ifError(err);
      new Ffmpeg({ source: '' }).getAvailableFormats(function(err2, formats) {
        assert.ifError(err2);
        var missing = [];
        devices.forEach(function(name) {
          // the library splits comma-separated aliases into individual keys
          name.split(',').forEach(function(alias) {
            if (!(alias in formats)) missing.push(alias);
          });
        });
        assert.deepStrictEqual(missing, [],
          'device formats dropped by parser (binary reports them): ' + missing.join(', '));
        done();
      });
    });
  });

  it('reports device formats on ffmpeg >= 7 binaries (test is not vacuous)', function(done) {
    execFile(ffmpegBin, ['-version'], function(err, stdout) {
      assert.ifError(err);
      var major = parseInt((stdout.match(/ffmpeg version (?:N-\d+-g[0-9a-f]+-)?(\d+)/) || [])[1], 10);
      deviceFormatsFromBinary(function(err2, devices) {
        assert.ifError(err2);
        if (major >= 7) {
          assert.ok(devices.length > 0, 'expected device-flagged formats on ffmpeg >= 7');
        }
        done();
      });
    });
  });
});
