// The web edition plays a single sample-aligned environment stem. All film
// sources are muted so pausing or seeking can never double the sound.
export function sound(){
 const track=new Audio('LOCATION_AUDIO')
 track.preload='auto'
 function pause(){track.pause()}
 function play(t){
   if(track.muted)return
   track.currentTime=t
   track.play().catch(e=>{if(e.name!=='AbortError')console.warn('环境声未能播放',e.name)})
 }
 function toggle(){track.muted=!track.muted;pause();return track.muted}
 return {play,pause,toggle,init(){}}
}
