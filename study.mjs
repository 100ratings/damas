import {study} from './coach.mjs?v=1.0.6'
self.onmessage=({data})=>{try{study(data.state,data.deep,result=>self.postMessage(result))}catch{self.postMessage({error:true})}}
