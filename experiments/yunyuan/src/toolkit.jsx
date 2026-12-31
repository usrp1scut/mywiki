import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DraftContext,styles} from '../../../src/components/Toolbox/shared'
import {JsonTool,UrlTool,Base64Tool} from '../../../src/components/Toolbox/panels/TextTools'
import {TimestampTool,CronTool} from '../../../src/components/Toolbox/panels/TimeTools'
import {HashTool,UuidTool,PasswordTool} from '../../../src/components/Toolbox/panels/Generators'
import {RegexTool} from '../../../src/components/Toolbox/panels/InspectTools'
import {YamlTool,DiffTool,DockerTool} from '../../../src/components/Toolbox/panels/ConfigTools'
import {JwtTool,ChmodTool,CertificateTool} from '../../../src/components/Toolbox/panels/SecurityTools'
import {IpTool,DnsTool,PublicIpTool} from '../../../src/components/Toolbox/panels/NetworkTools'
import QrTool from '../../../src/components/Toolbox/panels/QrTool'

for(const key of ['editors','formRow'])styles[key]+=' stack'
const panels={json:JsonTool,base64:Base64Tool,url:UrlTool,timestamp:TimestampTool,cron:CronTool,
  hash:HashTool,uuid:UuidTool,password:PasswordTool,regex:RegexTool,yaml:YamlTool,diff:DiffTool,
  docker:DockerTool,jwt:JwtTool,chmod:ChmodTool,certificate:CertificateTool,
  ip:IpTool,dns:DnsTool,'public-ip':PublicIpTool,qrcode:QrTool}
let memory={}
function InlineTool({id}){
  const [drafts,update]=useState(memory)
  const Panel=panels[id]
  function setDrafts(patch){
    memory=patch(memory)
    update(memory)
  }
  return <DraftContext.Provider value={{drafts,setDrafts}}>
    <div className={styles.panel}><Panel /></div>
  </DraftContext.Provider>
}
export function mount(el,id){
  const root=createRoot(el)
  root.render(<InlineTool id={id}/>)
  return ()=>root.unmount()
}
