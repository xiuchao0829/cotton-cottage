// Original music-box score. The short notes, resonator and echoes are local.
export function createSound(onChange) {
  const melody=[
    76,79,83,86, 88,null,86,83, 81,79,76,74, 76,null,71,null,
    72,76,79,83, 84,83,81,79, 78,74,71,69, 71,null,74,null,
    76,null,79,83, 86,88,91,null, 90,86,83,81, 79,null,76,74,
    72,76,79,83, 81,null,79,76, 74,71,69,71, 67,null,null,null
  ]
  const bass=[48,55,52,55,45,52,53,55,48,55,52,55,45,52,50,43]
  let ac,master,echo,timer,enabled=false,step=0,next=0
  function setup(){
    if(!ac){
      ac=new AudioContext()
      master=ac.createGain()
      master.gain.value=.0001
      master.connect(ac.destination)
      echo=ac.createDelay(1)
      echo.delayTime.value=.416
      const bounce=ac.createGain()
      bounce.gain.value=.22
      master.connect(echo).connect(bounce)
      bounce.connect(echo)
      bounce.connect(ac.destination)
    }
    ac.resume().catch(()=>{})
  }
  function note(n,t,length,level,destination=master){
    if(!n)return
    const hz=440*2**((n-69)/12)
    for(const [partial,gain,decay] of [[1,1,1],[2.002,.24,.64],[3.001,.085,.45],[4.013,.031,.26]]){
      const source=ac.createOscillator(),env=ac.createGain()
      source.frequency.setValueAtTime(hz*partial,t)
      const end=t+length*decay
      env.gain.setValueAtTime(.00001,t)
      env.gain.exponentialRampToValueAtTime(level*gain,t+.009)
      env.gain.exponentialRampToValueAtTime(.00001,end)
      source.connect(env).connect(destination)
      source.start(t);source.stop(end+.04)
    }
  }
  function play(){
    if(!enabled)return
    if(next<ac.currentTime-.35)next=ac.currentTime+.04
    while(next<ac.currentTime+.41){
      const i=step%64
      const root=bass[Math.floor(i/4)]
      if(i%4===0){
        note(root,next,3.84,.134)
        note(root+7,next+.054,3.5,.065)
      }
      if(i%2===0)note(root+12+(i%4===2?7:0),next+.03,2.32,.068)
      note(melody[i],next,2.59,i%4===0?.112:.082)
      next+=.3125;step++
    }
  }
  function toggle(){
    setup()
    enabled=!enabled
    master.gain.setTargetAtTime(enabled?.438:.00001,ac.currentTime,.052)
    clearInterval(timer)
    if(enabled){
      step=0;next=ac.currentTime+.03
      play();timer=setInterval(play,130)
    }
    onChange(enabled)
  }
  function chime(notes){
    if(!enabled)return
    notes.forEach((n,i)=>note(n,ac.currentTime+i*.079,1.26,.084))
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ac)return
    if(document.hidden)ac.suspend()
    else if(enabled)ac.resume().catch(()=>{})
  })
  function key(index){
    setup()
    const midi=index+21
    note(midi,ac.currentTime,3.03-index*.017,.071,ac.destination)
  }
  return {toggle,chime,key,get playing(){return enabled}}
}
