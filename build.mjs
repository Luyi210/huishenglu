import { readFileSync, writeFileSync } from 'node:fs'
const source = file=>readFileSync(new URL('src/'+file,import.meta.url),'utf8')
const html = source('page.html').replace(/@@([\w.]+)@@/g,(_,file)=>source(file))
writeFileSync(new URL('index.html',import.meta.url),html)
