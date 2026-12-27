export const campaignRegions={
 goblin:{places:['a1_goblin','破碎圣所'],rooms:['outpost','courtyard','chapel','sanctum','war-room','throne','worg-pens'],formations:{outpost:['goblin-tracker','goblin-warrior'],courtyard:['goblin-tracker','goblin-booyahg','goblin-brawler'],chapel:['priestess-gut-a1'],sanctum:['goblin-devout','goblin-warlock','goblin-warrior'],'war-room':['minthara-a1','scrying-eye-a1','goblin-warrior','goblin-sharp-eye'],throne:['dror-ragzlin-a1','goblin-sharp-eye','worg-a1'],'worg-pens':['worg-a1','goblin-warrior']}},
 moonrise:{places:['a2_moonrise','a2_dungeon','a2_rooftop','a2_colony_core'],rooms:['main','prison','rooftop','altar'],formations:{main:['zrell-a2','zealot-absolute-a2','adept-absolute-a2'],prison:['warden-a2','scrying-eye-a2'],rooftop:['ketheric-rooftop-a2','necromite-a2','squire-a2','karniss-a2'],altar:['ketheric-a2','myrkul-apostle-a2','necromite-a2']}}
};
const placeRoom={main:'a2_moonrise',prison:'a2_dungeon',rooftop:'a2_rooftop',altar:'a2_colony_core'};
const named=new Set(['priestess-gut-a1','minthara-a1','dror-ragzlin-a1','polma-a1','zrell-a2','warden-a2','radija-a2','squire-a2','karniss-a2','ketheric-rooftop-a2','ketheric-a2','myrkul-apostle-a2','kris-a2','nadi-a2']);
const identity=id=>id==='ketheric-rooftop-a2'?'ketheric-a2':id;
const locations={'polma-a1':['chapel'],'radija-a2':['main'],'kris-a2':['prison'],'nadi-a2':['prison']};
export function newEncounterState(){return {alert:'neutral',localRooms:[],named:{},processed:{},reinforcements:{},phase:'approach'};}
function validScope(e){
 const region=campaignRegions[e.region];
 return !!region&&region.rooms.includes(e.room)&&(e.region==='goblin'?region.places.includes(e.place):placeRoom[e.room]===e.place);
}
export function reduceEncounter(state,e){
 if(!e||e.confirmed!==true||typeof e.id!=='string'||!e.id||e.id.length>100||!validScope(e))return state;
 if(Object.hasOwn(state.processed,e.id))return state;
 const s=structuredClone(state),id=e.actor, key=identity(id);
 const eligible=campaignRegions[e.region].formations[e.room].includes(id)||locations[id]?.includes(e.room);
 if(['death','knockout','retreat','hostilities'].includes(e.type)&&(!named.has(id)||!eligible))return state;
 if(['death','knockout','retreat','hostilities'].includes(e.type)&&s.named[key]==='dead')return state;
 const local=()=>{if(!s.localRooms.includes(e.room))s.localRooms.push(e.room);if(s.alert==='neutral')s.alert='local';};
 const hostile=()=>{s.alert='camp_hostile';};
 switch(e.type){
 case 'death':
   if(id==='ketheric-rooftop-a2')return state;
   if((id==='ketheric-a2'&&s.phase!=='altar-human')||(id==='myrkul-apostle-a2'&&s.phase!=='altar-apostle'))return state;
   s.named[key]='dead';
   if(e.region==='goblin'){if(id==='dror-ragzlin-a1')hostile();else local();}
   break;
 case 'knockout':
   if(id!=='minthara-a1'||e.nonlethal!==true)return state;
   s.named[key]='knocked_out';local();break;
 case 'retreat':
   if(id==='ketheric-rooftop-a2'&&s.phase!=='rooftop')return state;
   s.named[key]='retreated';if(id==='ketheric-rooftop-a2')s.phase='colony-approach';break;
 case 'hostilities':
   if(e.region!=='goblin')return state;
   if(id==='dror-ragzlin-a1')hostile();else local();break;
 case 'drum':
   if(e.region!=='goblin'||!['outpost','sanctum'].includes(e.room))return state;
   if(e.room==='outpost'){local();s.reinforcements.outpost=true;}else hostile();break;
 case 'eye-alarm':
   if(e.region!=='goblin'||!['war-room','sanctum'].includes(e.room))return state;
   hostile();break;
 case 'cleared':
   if(e.region!=='goblin'||s.alert!=='camp_hostile')return state;
   s.alert='cleared';break;
 case 'rooftop-battle':
   if(e.region!=='moonrise'||e.room!=='rooftop'||s.phase!=='approach')return state;
   s.phase='rooftop';break;
 case 'altar-battle':
   if(e.region!=='moonrise'||e.room!=='altar'||!['approach','colony-approach'].includes(s.phase))return state;
   s.phase='altar-human';if(s.named['ketheric-a2']==='retreated')delete s.named['ketheric-a2'];break;
 case 'apostle-manifested':
   if(e.region!=='moonrise'||e.room!=='altar'||s.phase!=='altar-human'||(s.named['ketheric-a2']!=='dead'&&e.humanPhaseResolved!==true))return state;
   s.phase='altar-apostle';break;
 default:return state;
 }
 if(state.alert==='cleared')s.alert='cleared';
 Object.defineProperty(s.processed,e.id,{value:true, enumerable:true,writable:true,configurable:true});
 return s;
}
export function projectFormation(state,request,story={}){
 if(!request||!validScope(request))return [];
 return campaignRegions[request.region].formations[request.room].filter(id=>{
   if(['dead','knocked_out','retreated'].includes(state.named[identity(id)]))return false;
   if(id==='karniss-a2'&&story.karnissReachedTower!==true)return false;
   if(id==='squire-a2'&&story.squireDisposition!=='hostile')return false;
   if(id==='ketheric-rooftop-a2'&&state.phase!=='rooftop')return false;
   if(id==='ketheric-a2'&&state.phase!=='altar-human')return false;
   if(id==='myrkul-apostle-a2'&&state.phase!=='altar-apostle')return false;
   if(request.room==='altar'&&!['altar-human','altar-apostle'].includes(state.phase))return false;
   return true;
 });
}
// Narrative acknowledgement of recapture + current actual binding is mandatory.
export function kethericProtected(story={}){return story.aylinAlive===true&&story.aylinBound===true&&(story.aylinPreviouslyFree===false||story.aylinRecaptured===true);}
