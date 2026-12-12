"""Run with built dist and Python Playwright + Chromium installed."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import tempfile, subprocess, time, json, base64, os, urllib.request
root=Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python3','-m','http.server','8765','--bind','127.0.0.1','--directory',str(root/'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url='http://127.0.0.1:8765/'
password='synthetic fixture passphrase 2026'
try:
 with tempfile.TemporaryDirectory() as temp, sync_playwright() as p:
  executable=os.environ.get('CHROMIUM_EXECUTABLE')
  browser=p.chromium.launch(**({'executable_path':executable} if executable else {}))
  ctx=browser.new_context(viewport={'width':360,'height':800},timezone_id='Asia/Kolkata',accept_downloads=True)
  page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  for i in range(20):
   try:
    with urllib.request.urlopen(url,timeout=1) as response:
     if response.status==200: break
   except OSError: time.sleep(.2)
  else: raise RuntimeError('Local test server did not become ready')
  response=page.goto(url,timeout=10000)
  if response is None or response.status != 200:
   raise RuntimeError(f'App navigation failed: {response.status if response else None}, URL={page.url}')
  expect(page.locator('#gate-title')).to_have_text('Create your local vault')
  page.fill('#pass',password);page.fill('#confirm',password);page.click('#unlock');expect(page.locator('#heading')).to_have_text('Today')
  page.fill('#title','Synthetic daily action');page.get_by_role('button',name='Add action').click();expect(page.locator('#tasks')).to_contain_text('Synthetic daily action');expect(page.locator('#status')).to_have_text('Saved on this device.')
  page.get_by_role('checkbox',name='Complete Synthetic daily action').click();expect(page.locator('#summary')).to_have_text('1 of 1 completed');expect(page.get_by_role('checkbox',name='Complete Synthetic daily action')).to_be_checked()
  page.click('#nav-calendar');expect(page.locator('#calendar')).to_be_visible();page.click('#next');page.click('#prev');page.click('#today-jump');expect(page.locator('#tasks')).to_contain_text('Synthetic daily action')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print('PASS mobile viewport, local vault, add/complete action, month navigation')
  # Confirm storage does not include plaintext and data survives reload.
  raw=page.evaluate('''() => new Promise((resolve,reject)=>{const q=indexedDB.open('abhios-local-v1',1);q.onsuccess=()=>{const r=q.result.transaction('vault').objectStore('vault').get('owner');r.onsuccess=()=>{resolve(JSON.stringify(r.result));q.result.close()};r.onerror=reject};q.onerror=reject})''')
  assert 'Synthetic daily action' not in raw and password not in raw
  page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=15000)
  ctx.set_offline(True);page.reload();expect(page.locator('#gate-title')).to_have_text('Unlock your vault')
  page.fill('#pass','wrong password');page.click('#unlock');expect(page.locator('#status')).to_have_text('Incorrect passphrase or damaged vault.');expect(page.locator('#workspace')).to_be_hidden()
  page.fill('#pass',password);page.click('#unlock');expect(page.locator('#tasks')).to_contain_text('Synthetic daily action');expect(page.locator('#summary')).to_have_text('1 of 1 completed')
  page.fill('#title','Offline action');page.get_by_role('button',name='Add action').click();expect(page.locator('#tasks')).to_contain_text('Offline action')
  page.reload();page.fill('#pass',password);page.click('#unlock');expect(page.locator('#tasks')).to_contain_text('Offline action')
  print('PASS encrypted IndexedDB, wrong passphrase denied, offline reload/unlock/write/persistence')
  page.click('#nav-vault')
  with page.expect_download() as dl: page.click('#export')
  backup=Path(temp)/'test.abhiVault';dl.value.save_as(backup)
  assert 'Offline action' not in backup.read_text()
  page.click('#lock');expect(page.locator('#workspace')).to_be_hidden();assert page.locator('#tasks').inner_text()=='';expect(page.locator('#restore-form')).to_be_hidden()
  ctx.set_offline(False)
  other=browser.new_context(timezone_id='Asia/Kolkata');dest=other.new_page();dest.goto(url);expect(dest.locator('#restore-form')).to_be_visible()
  dest.set_input_files('#file',str(backup));dest.fill('#restore-pass','wrong pass');dest.get_by_role('button',name='Restore on this device').click();expect(dest.locator('#status')).to_have_text('Backup validation failed. No data changed.')
  altered=json.loads(backup.read_text());b=bytearray(base64.b64decode(altered['data']));b[0]^=1;altered['data']=base64.b64encode(b).decode();bad=Path(temp)/'bad.abhiVault';bad.write_text(json.dumps(altered));dest.set_input_files('#file',str(bad));dest.fill('#restore-pass',password);dest.get_by_role('button',name='Restore on this device').click();expect(dest.locator('#status')).to_have_text('Backup validation failed. No data changed.')
  dest.set_input_files('#file',str(backup));dest.fill('#restore-pass',password);dest.get_by_role('button',name='Restore on this device').click();expect(dest.locator('#tasks')).to_contain_text('Offline action');expect(dest.locator('#summary')).to_have_text('1 of 2 completed')
  print('PASS manual lock, encrypted file export, wrong/tampered backup rejected, fresh-context restoration')
  tab=other.new_page();tab.goto(url);expect(tab.locator('#gate-title')).to_have_text('Unlock your vault');tab.fill('#pass',password);tab.click('#unlock');expect(tab.locator('#tasks')).to_contain_text('Offline action')
  dest.fill('#title','First tab wins');dest.get_by_role('button',name='Add action').click();expect(dest.locator('#tasks')).to_contain_text('First tab wins')
  tab.fill('#title','Stale write');tab.get_by_role('button',name='Add action').click();expect(tab.locator('#status')).to_contain_text('Vault changed in another tab');tab.click('#lock');tab.fill('#pass',password);tab.click('#unlock');expect(tab.locator('#tasks')).to_contain_text('First tab wins');expect(tab.locator('#tasks')).not_to_contain_text('Stale write')
  print('PASS stale tab cannot overwrite newer records')
  # Build 01: verify independent backup without altering current records.
  tab.click('#nav-vault');tab.get_by_text('Verify an encrypted backup',exact=True).click()
  tab.set_input_files('#verify-file',str(bad));tab.fill('#verify-pass',password);tab.get_by_role('button',name='Verify backup',exact=True).click();expect(tab.locator('#status')).to_have_text('Backup verification failed. No data changed.')
  tab.set_input_files('#verify-file',str(backup));tab.fill('#verify-pass',password);tab.get_by_role('button',name='Verify backup',exact=True).click();expect(tab.locator('#status')).to_have_text('Backup verified: 2 actions. No local data changed.');expect(tab.locator('#tasks')).to_contain_text('First tab wins')
  tab.get_by_text('Change vault passphrase',exact=True).click()
  new_password='new synthetic fixture passphrase 2026'
  def rotate(old,new,confirmation):
   tab.fill('#current-pass',old);tab.fill('#new-pass',new);tab.fill('#new-confirm',confirmation);tab.get_by_role('button',name='Change passphrase',exact=True).click()
  rotate(password,new_password,'mismatch');expect(tab.locator('#status')).to_have_text('New passphrases do not match.')
  rotate('incorrect',new_password,new_password);expect(tab.locator('#status')).to_have_text('Current passphrase is incorrect.')
  rotate(password,new_password,new_password);expect(tab.locator('#status')).to_contain_text('Passphrase changed.')
  tab.click('#lock');tab.fill('#pass',password);tab.click('#unlock');expect(tab.locator('#status')).to_have_text('Incorrect passphrase or damaged vault.')
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#tasks')).to_contain_text('First tab wins')
  print('PASS non-destructive backup verification, wrong current password and mismatch rejected, atomic passphrase rotation')
  idle=other.new_page();idle.clock.install();idle.goto(url);expect(idle.locator('#gate-title')).to_have_text('Unlock your vault');idle.fill('#pass',new_password);idle.click('#unlock');expect(idle.locator('#workspace')).to_be_visible()
  idle.clock.fast_forward(301000);expect(idle.locator('#gate-title')).to_have_text('Unlock your vault');expect(idle.locator('#workspace')).to_be_hidden();assert idle.locator('#tasks').inner_text()==''
  print('PASS automatic inactivity lock and private UI clearing')
  # Chronos UI regression with existing vault.
  idle.close()
  tab.reload();expect(tab.locator('#gate-title')).to_have_text('Unlock your vault');tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#workspace')).to_be_visible();expect(tab.locator('#day-plan')).to_be_visible()
  tab.locator('#day-plan summary').click();expect(tab.locator('#plan-form')).to_be_visible()
  tab.select_option('#duty','night');tab.select_option('#day-mode','recovery');tab.fill('#commitment','720');tab.fill('#rest','480');tab.fill('#buffer','120');tab.get_by_role('button',name='Save day plan').click();expect(tab.locator('#budget')).to_contain_text('Available personal time: 120 min')
  tab.fill('#title','Timed example');tab.fill('#duration','30');tab.get_by_role('button',name='Add action').click();expect(tab.locator('#budget')).to_contain_text('Unallocated: 90 min')
  tab.click('#nav-calendar');tab.click('#mode-week');expect(tab.locator('#mode-week')).to_have_attribute('aria-pressed','true');tab.click('#mode-year');expect(tab.locator('#days button')).to_have_count(12);tab.click('#mode-month');tab.click('#tomorrow-jump');expect(tab.locator('#tasks')).not_to_contain_text('Timed example');tab.click('#today-jump');expect(tab.locator('#tasks')).to_contain_text('Timed example')
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#budget')).to_contain_text('Unallocated: 90 min')
  print('PASS Chronos time budget, week/month/year navigation and persisted day plan')
  tab.click('#nav-capture');tab.fill('#idea-text','Synthetic learning idea');tab.get_by_role('button',name='Save thought').click();expect(tab.locator('#idea-list')).to_contain_text('Synthetic learning idea')
  tab.click('#nav-growth');tab.select_option('#idea-choice',label='Synthetic learning idea');tab.fill('#goal-outcome','Finish a practice lesson');tab.fill('#goal-strategy','Practice in small steps');tab.fill('#goal-milestone','Lesson one');tab.fill('#goal-action','Read a sample page');tab.fill('#goal-minutes','15');tab.get_by_role('button',name='Approve goal & schedule').click();expect(tab.locator('#tasks')).to_contain_text('Read a sample page')
  tab.click('#nav-growth');expect(tab.locator('#goal-list')).to_contain_text('Finish a practice lesson');expect(tab.locator('#goal-form')).to_be_hidden()
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');tab.click('#nav-growth');expect(tab.locator('#goal-list')).to_contain_text('Finish a practice lesson')
  print('PASS capture, guided goal approval, calendar linkage and persistent growth record')
  tab.click('#nav-today');tab.locator('#journal-panel summary').click();tab.select_option('#journal-mood','mixed');tab.fill('#journal-note','Synthetic memory');tab.fill('#journal-lesson','Small steps help');tab.get_by_role('button',name='Save reflection').click();expect(tab.locator('#journal-list')).to_contain_text('Synthetic memory')
  tab.click('#nav-calendar');tab.click('#tomorrow-jump');expect(tab.locator('#journal-list')).not_to_contain_text('Synthetic memory');tab.click('#today-jump');expect(tab.locator('#journal-list')).to_contain_text('Synthetic memory')
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#journal-list')).to_contain_text('Synthetic memory');tab.click('#lock');expect(tab.locator('#workspace')).to_be_hidden();assert tab.locator('#journal-list').inner_text()==''
  print('PASS journal date isolation, persistence and private UI clearing')
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#guidance-panel')).to_be_visible()
  tab.fill('#title','Five minute example');tab.fill('#duration','5');tab.get_by_role('button',name='Add action').click();expect(tab.locator('#tasks')).to_contain_text('Five minute example')
  tab.fill('#free-window','30');tab.select_option('#energy','low');expect(tab.locator('#guidance-summary')).to_contain_text('Suggested action limit: 10 min');expect(tab.locator('#suggestions')).to_contain_text('Five minute example');expect(tab.locator('#suggestions')).not_to_contain_text('Timed example')
  tab.locator('#guidance-panel summary').click();tab.fill('#recovery-trigger','I get distracted');tab.fill('#recovery-response','take a short break');tab.get_by_role('button',name='Save recovery plan').click();expect(tab.locator('#journal-list')).to_contain_text('If I get distracted, then I will take a short break.')
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#journal-list')).to_contain_text('If I get distracted, then I will take a short break.');tab.click('#lock');expect(tab.locator('#workspace')).to_be_hidden();assert tab.locator('#suggestions').inner_text()==''
  print('PASS time-aware recovery suggestions and private recovery plan persistence')
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#workspace')).to_be_visible();tab.click('#nav-vault');tab.locator('#library-panel summary').click()
  tab.select_option('#knowledge-kind','method');tab.fill('#knowledge-title','Sample learning method');tab.fill('#knowledge-topic','Learning');tab.fill('#knowledge-lesson','Practice in small sessions');tab.fill('#knowledge-practice','Review one sample page');tab.get_by_role('button',name='Save knowledge').click();expect(tab.locator('#knowledge-list')).to_contain_text('Sample learning method')
  tab.fill('#library-search','not found');expect(tab.locator('#library-count')).to_have_text('0 of 1 entries');tab.fill('#library-search','Learning');expect(tab.locator('#knowledge-list')).to_contain_text('Sample learning method')
  tab.select_option('#practice-choice',label='Sample learning method');tab.fill('#practice-minutes','10');tab.get_by_role('button',name='Schedule practice').click();expect(tab.locator('#tasks')).to_contain_text('Review one sample page')
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');tab.click('#nav-vault');expect(tab.locator('#knowledge-list')).to_contain_text('Sample learning method');tab.click('#lock');expect(tab.locator('#workspace')).to_be_hidden();assert tab.locator('#knowledge-list').inner_text()==''
  print('PASS private library, search, calendar practice and persistence')
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#workspace')).to_be_visible();tab.click('#nav-vault')
  tab.get_by_text('Money records',exact=True).click();tab.select_option('#money-kind','income');tab.fill('#money-amount','100.50');tab.fill('#money-category','Sample income');tab.get_by_role('button',name='Save money record').click();expect(tab.locator('#money-list')).to_contain_text('Sample income')
  tab.select_option('#money-kind','expense');tab.fill('#money-amount','12.25');tab.fill('#money-category','Sample expense');tab.get_by_role('button',name='Save money record').click();expect(tab.locator('#money-summary')).to_contain_text('88.25')
  tab.get_by_text('Personal belongings',exact=True).click();tab.fill('#item-name','Sample toolkit');tab.fill('#item-category','Tools');tab.get_by_role('button',name='Save belonging').click();expect(tab.locator('#item-list')).to_contain_text('Sample toolkit');tab.select_option('select[aria-label="Status of Sample toolkit"]','owned');expect(tab.locator('select[aria-label="Status of Sample toolkit"]')).to_have_value('owned')
  tab.get_by_text('Responsibilities & routines',exact=True).click();tab.select_option('#responsibility-kind','personal');tab.fill('#responsibility-title','Sample chore');tab.fill('#responsibility-minutes','5');tab.get_by_role('button',name='Schedule responsibility').click();expect(tab.locator('#tasks')).to_contain_text('Sample chore')
  tab.reload();tab.fill('#pass',new_password);tab.click('#unlock');tab.click('#nav-vault');expect(tab.locator('#money-list')).to_contain_text('Sample expense');expect(tab.locator('#item-list')).to_contain_text('Sample toolkit');expect(tab.locator('#responsibility-list')).to_contain_text('Sample chore');tab.click('#lock');expect(tab.locator('#workspace')).to_be_hidden();assert tab.locator('#money-list').inner_text()==''
  print('PASS personal life ledger, belongings, responsibilities and encrypted persistence')
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#workspace')).to_be_visible();tab.click('#nav-vault');expect(tab.locator('#review-panel')).to_be_visible();expect(tab.locator('#review-list')).to_contain_text('Recorded income')
  tab.locator('#review-panel summary').click();tab.set_input_files('#compare-file',str(backup));tab.fill('#compare-pass',password);tab.get_by_role('button',name='Compare backups').click();expect(tab.locator('#status')).to_contain_text('Differences found. No data changed.');expect(tab.locator('#compare-result')).to_contain_text('tasks:')
  expect(tab.locator('#money-list')).to_contain_text('Sample expense');tab.click('#lock');expect(tab.locator('#workspace')).to_be_hidden();assert tab.locator('#review-list').inner_text()=='';assert tab.locator('#compare-result').inner_text()==''
  print('PASS local weekly review and non-destructive encrypted snapshot comparison')
  # Full current-schema encrypted export and restore into a separate desktop profile.
  tab.fill('#pass',new_password);tab.click('#unlock');expect(tab.locator('#workspace')).to_be_visible();tab.click('#nav-vault');expect(tab.locator('#nav-vault')).to_have_attribute('aria-current','page');expect(tab.locator('#action-panel')).to_be_hidden()
  with tab.expect_download() as full_dl: tab.click('#export')
  full=Path(temp)/'full-current.abhiVault';full_dl.value.save_as(full)
  for plaintext in ['Synthetic memory','Sample learning method','Sample expense','Sample toolkit','Sample chore','Finish a practice lesson',new_password]: assert plaintext not in full.read_text()
  fresh=browser.new_context(viewport={'width':1280,'height':900},timezone_id='Asia/Kolkata');restored=fresh.new_page();restored.on('pageerror',lambda e:errors.append(str(e)));restored.goto(url)
  restored.set_input_files('#file',str(full));restored.fill('#restore-pass',new_password);restored.get_by_role('button',name='Restore on this device').click();expect(restored.locator('#journal-list')).to_contain_text('Synthetic memory');expect(restored.locator('#tasks')).to_contain_text('Sample chore')
  restored.click('#nav-growth');expect(restored.locator('#goal-list')).to_contain_text('Finish a practice lesson');restored.click('#nav-vault');expect(restored.locator('#knowledge-list')).to_contain_text('Sample learning method');expect(restored.locator('#money-list')).to_contain_text('Sample expense');expect(restored.locator('#item-list')).to_contain_text('Sample toolkit');expect(restored.locator('#responsibility-list')).to_contain_text('Sample chore')
  assert restored.evaluate('document.documentElement.scrollWidth <= innerWidth')
  restored.click('#nav-today');restored.set_viewport_size({'width':320,'height':740});assert restored.evaluate('document.documentElement.scrollWidth <= innerWidth')
  restored.click('#lock');expect(restored.locator('#workspace')).to_be_hidden();assert restored.locator('#knowledge-list').inner_text()=='';assert restored.locator('#journal-list').inner_text()==''
  fresh.close()
  print('PASS full current-schema encrypted transfer, desktop and 320px layout, navigation and lock')
  assert not errors,errors
  browser.close()
finally:
 server.terminate();server.wait()
