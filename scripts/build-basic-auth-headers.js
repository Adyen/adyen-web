#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const { BUILD_BASIC_AUTH_HEADERS_FILE, BASIC_AUTH_USERNAME, BASIC_AUTH_PASSWORD } = process.env;
const HEADERS_FILE = path.join(__dirname, '../packages/lib/storybook-static/_headers');

if (BUILD_BASIC_AUTH_HEADERS_FILE !== 'true') {
    console.log('BUILD_BASIC_AUTH_HEADERS_FILE is not "true", skipping _headers generation.');
    process.exit(0);
}

if (!BASIC_AUTH_USERNAME || !BASIC_AUTH_PASSWORD) {
    console.error('BASIC_AUTH_USERNAME and BASIC_AUTH_PASSWORD must both be set.');
    process.exit(1);
}

// Netlify separates multiple credentials with spaces, so whitespace would corrupt the header
if (/\s/.test(BASIC_AUTH_USERNAME + BASIC_AUTH_PASSWORD) || BASIC_AUTH_USERNAME.includes(':')) {
    console.error('BASIC_AUTH_USERNAME must not contain ":" and neither credential may contain whitespace.');
    process.exit(1);
}

fs.mkdirSync(path.dirname(HEADERS_FILE), { recursive: true });
fs.writeFileSync(HEADERS_FILE, `/*\n  Basic-Auth: ${BASIC_AUTH_USERNAME}:${BASIC_AUTH_PASSWORD}\n`);
console.log(`Basic auth headers written to ${path.relative(process.cwd(), HEADERS_FILE)}`);
