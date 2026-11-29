# Reproduction: ffmpeg 7 device formats dropped by getAvailableFormats

## Bug

ffmpeg 7 added a third column (`d` = "is a device") to `ffmpeg -formats` output.
The published `formatRegexp` in `lib/capabilities.js` does not match lines with
that flag, so every device format (lavfi, fbdev, oss, pulse, video4linux2, ...)
is silently dropped from `getAvailableFormats` and cannot be used.

Upstream references: PR #1274 (merged, partial fix for the space case),
PR #1276 (open, same one-line fix as this branch), issue reports for ffmpeg 7.

## Fix (this branch, one line)

```js
// before
var formatRegexp = /^\s*([D ])([E ])\s+([^ ]+)\s+(.*)$/;
// after
var formatRegexp = /^\s*([D ])([E ])[d ]?\s+([^ ]+) +(.*)$/;
```

## Reproduction (run 2026-11-29, Node 18.20.4)

Static ffmpeg master build N-129398-gbfce5ca571 (ffmpeg 7 generation, 2026-11-29).

```js
const ffmpeg = require('fluent-ffmpeg'); // this package
ffmpeg.setFfmpegPath('/path/to/ffmpeg7');
ffmpeg.getAvailableFormats((err, formats) => {
  console.log(Object.keys(formats).length, 'lavfi' in formats);
});
```

Results:

| | master (2.1.3) | this branch |
|---|---|---|
| formats parsed | 426 | 436 |
| lavfi, fbdev, oss, pulse, video4linux2/v4l2 | MISSING | present |
| mp4, matroska (non-device) | present | present |

Regression check with system ffmpeg 4.4.2 (pre-`d`-column output): 400 formats
parsed, lavfi/mp4 present — unchanged behaviour.

Repo capability suite (`mocha --require should test/capabilities.test.js`,
FFMPEG_PATH/FFPROBE_PATH set to the ffmpeg 7 build): 17 passing / 5 failing,
identical with and without the patch; the 5 failures are environmental
(flvtool2 not installed) and unrelated to formats parsing.
