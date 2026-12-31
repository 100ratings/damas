import {study} from './coach.mjs?v=1.0.8'
self.onmessage=({data})=>{try{study(data.state,data.deep,result=>self.postMessage(result))}catch{self.postMessage({error:true})}}
