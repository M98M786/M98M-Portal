/* adtool-run.js — runs the Mac-only checks under Node, so they run on Windows and Linux too (owner, 31 Dec 2026).
 *
 *   node scripts/adtool-run.js [root]            the unit tests of scripts/adtool-test.js against that checkout
 *   node scripts/adtool-run.js --syntax <file>   the same answer as scripts/jxa-syntax.js
 *
 * adtool-test.js and jxa-syntax.js were written for macOS `osascript`: they read files through its Foundation bridge and
 * hand their answer back from run(). This gives them that one file read and prints what run() returns. The tests
 * themselves are not changed, skipped or softened here. */
'use strict';
const fs = require('fs'), path = require('path');
const read = (f) => { try { return { js: fs.readFileSync(String(f), 'utf8').replace(/\r\n/g, '\n') }; } catch (e) { return null; } };   /* git's own line ends, whatever the checkout wrote */
const bridge = Object.assign((x) => x, { NSUTF8StringEncoding: 4, NSString: { stringWithContentsOfFileEncodingError: read } });
const objc = { import() {}, unwrap: (x) => (x && x.js !== undefined ? x.js : x) };
const load = (name) => new Function('ObjC', '$', fs.readFileSync(path.join(__dirname, name), 'utf8') + '\nreturn run;')(objc, bridge);

const syntax = process.argv[2] === '--syntax';
const out = String(syntax ? load('jxa-syntax.js')([process.argv[3]]) : load('adtool-test.js')([path.resolve(process.argv[2] || path.join(__dirname, '..'))]));
console.log(out);
process.exitCode = (syntax ? /^SYNTAX OK/ : /^PASS/).test(out.trim().split('\n').pop()) ? 0 : 1;
