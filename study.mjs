import {study} from './coach.mjs?v=2.0.1'
self.onmessage=({data})=>{try{study(data.state,data.deep,result=>self.postMessage(result))}catch{self.postMessage({error:true})}}
