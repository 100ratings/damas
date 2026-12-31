import {search} from './engine.mjs?v=1.0.11';
self.onmessage=({data})=>{try{self.postMessage({id:data.id,...search(data.state,data.level,data.teacher,data.recent)})}catch(e){self.postMessage({id:data.id,error:String(e)})}}
