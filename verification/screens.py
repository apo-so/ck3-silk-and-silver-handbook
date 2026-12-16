"""Check desktop and narrow windows from local release files. Does not hit the live site."""
from pathlib import Path
import sys, os, json, re
if not __debug__:
    raise RuntimeError('Run without -O')
job = Path(sys.argv[1]).resolve()
unoff = next((job / 'offline/ssyx_handbook').glob('*.html'))
name = '丝绸与白银研学工具包交互式玩家手册'

def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding='utf-8')
from playwright.sync_api import sync_playwright, expect
import functools, threading, http.server

class Handler(http.server.SimpleHTTPRequestHandler):

    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(job / 'web')))
threading.Thread(target=srv.serve_forever, daemon=True).start()

def test(br, mode, width):
    network = mode == '在线'
    mobile = width < 800
    base = 'http://127.0.0.1:' + str(srv.server_port) + '/' if network else unoff.as_uri()
    prefix = mode + str(width)
    evi = job / 'screens' / prefix
    evi.mkdir(exist_ok=True, parents=True)
    page = br.new_page(viewport=dict(width=width, height=1080 if not mobile else 844))
    errs = []
    done = []
    page.set_default_timeout(12000)
    page.on('pageerror', lambda x: errs.append(str(x)[:135]))
    page.on('requestfailed', lambda r: errs.append(r.url[-82:] + str(r.failure)) if r.failure != 'net::ERR_ABORTED' else None)
    page.on('response', lambda r: errs.append([r.status, r.url]) if r.status >= 400 else None)
    page.on('request', lambda r: errs.append(r.url[:100]) if not r.url.startswith(('file:', 'blob:', 'data:', 'about:', base)) else None)
    page.context.set_offline(not network)
    g = page.locator
    w = page.frame_locator('#host iframe')
    n = w.frame_locator('#native')
    scene = n.locator('#gc-scene')

    def check(*terms):
        for word in terms:
            expect(scene).to_contain_text(re.compile('\\s*'.join(map(re.escape, re.sub('\\s+', '', word)))), timeout=14500)
        done.append(terms)
        print(prefix, terms, flush=True)

    def snap(i):
        page.mouse.move(6, 6)
        page.wait_for_timeout(350)
        page.screenshot(path=str(evi / f'{i:02d}.jpg'), type='jpeg', quality=94)

    def loc(s):
        return n.locator(s)

    def nav(k, label):
        if mobile:
            g('#top [data-act=menu]').click()
        g('#toc [data-link="' + k + '"]').click()
        expect(g('#exercise')).to_have_text(label, timeout=16000)
        expect(g('#place')).to_contain_text(label)
        assert g('#lesson').is_visible()

    def hit(k):
        loc('[data-instance="root/4/' + k + '"]').click()
    try:
        page.goto(base, wait_until='domcontentloaded', timeout=30000)
        expect(g('#body')).to_contain_text('这本手册可以直接动手试')
        assert name in page.title(), page.title()
        g('#host[data-loading]').wait_for(state='detached', timeout=30000)
        check('已建 3 级', '当前预览 3 级')
        for level, control in [(3, 3), (4, 5), (1, 1), (2, 2), (3, 3)]:
            if level != 3 or len(done) > 1:
                loc('[data-name=ssyx_land_level_chip]').nth(level-1).click()
            check('已建 3 级', f'当前预览 {level} 级', f'聚落规模基准 +{level*5}控制力基准 +{control}')
        dims = g('#host iframe').bounding_box()
        container = g('#sandbox').bounding_box()
        assert dims['height'] >= (225 if mobile else 660) and abs(dims['height'] - container['height']) < 2, (dims, container)
        assert not errs, errs
        print(prefix, dims, flush=True)
        page.screenshot(path=str(evi / '初始.jpg'), quality=89)
        assert page.evaluate('scrollY===0 && document.documentElement.scrollWidth<=innerWidth+1')
        loc('[data-name=ssyx_land_level_chip]').nth(1).click()
        check('已建 3 级', '当前预览 2 级', '征召兵 +225人')
        snap(1)
        nav('market', '市场供需')
        check('进口60', '估算缺口20')
        expect(g('#body')).to_contain_text('开罗实测')
        snap(2)
        hit('12/1/4')
        check('进口80', '估算缺口0', '研学委托1')
        snap(3)
        hit('12/0/12')
        check('进口60', '估算缺口20', '研学委托0')
        nav('estate', '庄园建设')
        check('室外地块3/5')
        loc('[data-op=vacant]').filter(has_text='空地 4').click()
        loc('[data-op=opt]').filter(has_text='花园').click()
        loc('[data-name=h18_build]').click()
        check('花园1级', '室外地块4/5')
        snap(4)
        if mobile:
            assert not errs, errs
            return
        nav('company', '商会管理')
        loc('[data-op=purpose][data-arg=artisan]').click()
        check('当前宗旨·贸易商', '正在预览：工匠')
        snap(5)
        nav('law', '共和国')
        check('依法驱逐', '禁止驱逐')
        loc('[data-op=enact]').last.click()
        check('无限制驱逐', '原案·依法驱逐')
        snap(6)
        nav('market', '市场供需')
        check('进口60')
        q = loc('#ssyx27-goods')
        q.fill('毛皮')
        q.press('Enter')
        expect(q).to_have_value('毛皮')
        page.wait_for_timeout(350)
        check('毛皮')
        snap(7)
        text = g('#body').inner_text()
        loc('[data-name=ssyx17_tab_land]').click()
        check('已建3级', '当前预览2级')
        assert text == g('#body').inner_text()
        nav('land', '地产建设')
        check('已建3级', '当前预览2级')
        for key in ['start', 'target', 'log', 'about', 'home']:
            g('#toc [data-link="' + key + '"]').click()
            expect(g('#toc [data-link="' + key + '"]')).to_have_attribute('aria-current', 'page')
            if key == 'about':
                expect(g('#body')).to_contain_text('这本交互式手册为独立版')
        g('[data-act=reset]').click()
        check('已建3级', '当前预览3级')
        assert not errs, errs
    except Exception:
        page.screenshot(path=str(evi / '异常.jpg'))
        print(errs[:5], flush=True)
        raise
    finally:
        save(evi / '结果.json', dict(mode=mode, width=width, height=844 if mobile else 1080, steps=done, errors=errs))
        page.close()
    if errs:
        raise AssertionError(errs[:4])
with sync_playwright() as b:
    br = b.chromium.launch(channel=os.environ.get('READER') or None, headless=True)
    for c in ['离线1920', '在线1920', '离线390', '在线390']:
        test(br, c[:2], int(c[2:]))
    br.close()
srv.shutdown()
print('PASS', flush=True)
