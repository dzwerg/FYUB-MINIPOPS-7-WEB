from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1440,'height':1000},has_touch=True)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:print(m.text))
 p.goto('http://localhost:8000')
 p.wait_for_timeout(500)
 p.click('#start',timeout=2000)
 p.wait_for_timeout(700)
 print(p.locator('#status').inner_text(),p.locator('.here').count())
 p.screenshot(path='screenshots/panel.png',full_page=True)
 import io,wave,zipfile,json
 from pathlib import Path
 p.set_default_timeout(10000)
 def data():return p.evaluate("JSON.parse(localStorage.fyub7).s")
 p.click('#mode')
 p.click('#buttons button:nth-child(2)')
 assert data()['mask']==3
 session=p.context.new_cdp_session(p)
 points=[]
 for i in [3,4]:
  box=p.locator('#buttons button:nth-child('+str(i)+')').bounding_box()
  points.append(dict(x=box['x']+20,y=box['y']+20,id=i))
 session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
 session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 assert data()['mask']==15,data()['mask']
 p.click('#advTab')
 for i in range(15):
  p.click('#pad'+str(i))
  assert p.locator('.adv label').count()==6-(i==13)+(i in (1,2,8,10,11)),i
  for x in p.locator('.adv input').all():x.press('ArrowRight')
 p.click('#pad8')
 p.screenshot(path='screenshots/advanced.png',full_page=True)
 print('FPS',p.evaluate("""async()=>{let t=performance.now();for(let i=0;i<60;i++)await new Promise(requestAnimationFrame);return 60000/(performance.now()-t)}"""))
 p.click('#cardTab')
 for k in range(3):
  prev=data()
  p.locator('#random button').nth(k*2).click()
  p.locator('#random button').nth(k*2+1).click()
  now=data()
  for field in ['mask','patterns','voices']:assert prev[field]==now[field],field
 p.click('#b')
 p.locator('#tools select').first.select_option('0')
 for i in range(6):p.locator('#tools select').nth(1).select_option(str(i))
 p.locator('#tools select').nth(1).select_option('0')
 p.get_by_text('Clear slot').click()
 p.get_by_text('49–64',exact=True).click()
 for row in range(16):p.locator('.step.c61').nth(row).click()
 assert data()['patterns'][10]['notes'][61]==65535
 p.on('dialog',lambda d:d.accept('Test'))
 p.click('#saveCard')
 p.click('#saveCombo')
 p.reload()
 p.wait_for_selector('#buttons button')
 assert data()['patterns'][10]['notes'][61]==65535
 p.click('#start')
 p.click('#rec')
 p.wait_for_timeout(900)
 def checkwav(blob):
  w=wave.open(io.BytesIO(blob))
  assert w.getnchannels()==2 and w.getframerate()==44100 and w.getnframes()>0
  return any(w.readframes(w.getnframes()))
 with p.expect_download() as dl:p.click('#rec')
 assert checkwav(Path(dl.value.path()).read_bytes())
 p.click('#files')
 for name in ['Loop','Kit','Stems','MIDI','Card','Preset']:
  with p.expect_download(timeout=60000) as dl:p.get_by_text('Export '+name,exact=True).click()
  path=dl.value.path()
  blob=Path(path).read_bytes()
  print(name,len(blob))
  if name=='Loop':assert checkwav(blob)
  elif name in ['Kit','Stems']:
   z=zipfile.ZipFile(path)
   assert len(z.namelist())==15 and z.testzip()==None
   assert all([checkwav(z.read(n)) for n in z.namelist()])
  else:
   if name=='MIDI':assert blob[:4]==b'MThd'
   else:assert len(json.loads(blob)['patterns'])==20
   p.locator('input[type=file]').set_input_files(dict(name=dl.value.suggested_filename,mimeType='application/octet-stream',buffer=blob))
   p.wait_for_selector('dialog',state='hidden')
   p.click('#files')
 p.keyboard.press('Escape')
 p.click('#panic')
 for width,height in [(390,844),(820,1180),(1024,768),(1920,1080)]:
  p.set_viewport_size(dict(width=width,height=height))
  p.wait_for_timeout(200)
  print(width,p.evaluate('[document.body.scrollWidth,document.body.scrollHeight]'))
  if width==390:p.screenshot(path='screenshots/mobile.png',full_page=True)
 p.evaluate("""()=>{window.port={};navigator.requestMIDIAccess=async()=>({inputs:new Map([[0,port]]),outputs:new Map()})}""")
 p.click('#midi')
 p.get_by_text('Internal Clock').click()
 p.get_by_text('Learn',exact=True).click()
 p.evaluate("port.onmidimessage({data:[176,12,120]})")
 assert p.evaluate("JSON.parse(localStorage.fyub7).learn.cc12")>=0
 p.evaluate("""()=>{port.onmidimessage({data:[250]});for(let i=0;i<24;i++)port.onmidimessage({data:[248],timeStamp:20*(i+1)})}""")
 p.wait_for_timeout(200)
 assert 'Stop' in p.text_content('#start')
 p.evaluate("port.onmidimessage({data:[252]})")
 assert 'Start' in p.text_content('#start')
 assert not errors,errors
 print('Browser PASS')
