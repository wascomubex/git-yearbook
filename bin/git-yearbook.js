#!/usr/bin/env node
import { run } from '../src/cli.js';
import { WrappedError } from '../src/git.js';

run().catch((err) => {
  if (err instanceof WrappedError || err.code?.startsWith?.('ERR_PARSE_ARGS')) {
    process.stderr.write(`\n  git-yearbook: ${err.message}\n  Run \`git-yearbook --help\` for usage.\n\n`);
  } else {
    process.stderr.write(`\n  git-yearbook crashed. Please report it at https://github.com/wascomubex/git-yearbook/issues\n\n${err.stack}\n\n`);
  }
  process.exitCode = 1;
});
