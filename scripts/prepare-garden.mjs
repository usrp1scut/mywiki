// Serve the isolated garden on the development origin without building the Wiki.
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
execFileSync(process.execPath, ['experiments/yunyuan/garden-build.mjs',resolve('build/garden')],{stdio:'inherit'})
