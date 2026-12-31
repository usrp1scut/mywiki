// The garden's reading pane needs rendered MDX. Reuse a current static
// build when starting the Docusaurus editor, including on a fresh checkout.
import {existsSync,statSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const dir='experiments/yunyuan'
const files=['docs','blog','weekly','life','src','plugins','docusaurus.config.js','yarn.lock',
  ...['src','assets','build.mjs','library-build.mjs','wiki-build.mjs'].map(f=>join(dir,f))]
const output='build/index.html'
const timestamp=existsSync(output)?statSync(output).mtimeMs:0
function changed(path){
  const stats=statSync(path)
  return stats.mtimeMs>timestamp||
    (stats.isDirectory()&&readdirSync(path).some(file=>changed(join(path,file))))
}
if(!existsSync('build/garden-assets')||files.some(changed)){
  execFileSync(process.execPath,['node_modules/@docusaurus/core/bin/docusaurus.mjs','build'],{stdio:'inherit'})
}
