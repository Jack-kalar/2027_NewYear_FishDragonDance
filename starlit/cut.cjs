// Keep the existing animation cues in source time. Playback, exports and sound share this cut.
const intro=2, sourceIn=0.25, trim=5-intro, duration=96
const film=typeof location==='undefined'||new URLSearchParams(location.search).has('film')
module.exports={intro,sourceIn,trim,duration:film?duration:108,film}
