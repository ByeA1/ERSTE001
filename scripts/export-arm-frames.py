"""Render the six R6 fallbacks from the local built page. Requires Playwright."""
import base64, os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.getenv("REVIEW_ORIGIN","http://127.0.0.1:4173")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('REVIEW_BROWSER'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1920,height=1100),reduced_motion='reduce',service_workers='block')
    page.goto(url+'/cases/arm/index.html')
    page.evaluate("""async()=>{
      const {createScene}=await import('./r6-scene.js');
      const host=document.createElement('div');
      host.style.cssText='width:1920px;height:1100px;position:fixed;inset:0';
      document.body.append(host);
      window.stageExport=await createScene(host,()=>{});
      window.stageExport.resize(false);
      window.gripCanvas=host.querySelector('canvas');
    }""")
    for name,p in [('open',0),('contact',19),('wrist',27),('layout',50),('explode',74),('finish',100)]:
        data=page.evaluate("""p=>{
          const c=window.gripCanvas;
          if(p===50){c.parentElement.style.cssText='width:4608px;height:2688px;position:fixed;inset:0';stageExport.resize(false,1)}
          stageExport.draw(p);
          const out=document.createElement('canvas');
          const u=p===50?.33:.4;
          out.width=Math.round(c.width*(1-u));out.height=c.height;
          const ctx=out.getContext('2d');
          if(p===50){ctx.fillStyle='#44474b';ctx.fillRect(0,0,out.width,out.height)}
          ctx.drawImage(c,-Math.round(c.width*u),0);
          if(p===50){c.parentElement.style.cssText='width:1920px;height:1100px;position:fixed;inset:0';stageExport.resize(false)}
          return out.toDataURL('image/webp',.94).split(',')[1];
        }""",p)
        f=Path('public/cases/arm/fallback')/(name+'.webp')
        f.write_bytes(base64.b64decode(data))
        print(f,f.stat().st_size)
    browser.close()
