// Override the ordinary statistics entry point for the separate, explicit deep read.
self.onmessage=async ({data})=>{
  try{
    const collector=makeCorpus(data.year,data.userOnly===true)
    if(data.demo)exampleReport(collector)
    else await walkFiles(data.files,collector,progress=>postMessage({progress}))
    postMessage({result:collector.finish()})
  }catch(e){postMessage({error:importError(e)})}
}
