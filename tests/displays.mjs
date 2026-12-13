import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('preview',{recursive:true})
const options=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}
const browser=await chromium.launch({...options,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const errors=[]
const url=new URL('../index.html',import.meta.url).href
const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
p.setDefaultTimeout(10000)
try{
  await p.goto(url)
  await p.waitForSelector('body.ready')
  await p.click('[data-place=house]')
  await p.click('#act')
  await p.waitForTimeout(450)
  await p.mouse.move(710,515)
  await p.waitForTimeout(130)
  const label=await p.locator('#tip').evaluate(t=>t.hidden?'':t.innerText)
  console.log('Piano key:',label)
  assert.match(label,/弹奏 [A-G]/)
  await p.mouse.click(710,515)
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
  await p.waitForTimeout(260)
  await p.keyboard.press('Escape')
  for(const [width,height,name] of [[1440,900],[1024,768],[992,750],[834,1194],[844,390,'landscape'],[640,360],[568,320],[480,320],[412,920],[390,844,'mobile'],[375,667],[320,568],[1089,1444,'portrait']]){
    await p.setViewportSize({width,height})
    await p.click('[data-place=home]')
    await p.waitForTimeout(170)
    const overlap=await p.evaluate(()=>{
      const r=id=>document.querySelector(id).getBoundingClientRect()
      const a=r('nav'),b=r('#walk')
      return a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top
    })
    console.log(width,height,overlap?'OVERLAP':'ok')
    if(overlap)errors.push('walk button overlaps toolbar at '+width)
    if(name){
      if(name==='portrait'){
        await p.keyboard.press('h')
        await p.waitForTimeout(400)
      }
      await p.screenshot({path:'preview/'+name+'.jpg',quality:96})
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
