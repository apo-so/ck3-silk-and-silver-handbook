"""Run all 59 sample checkpoints: python offline.py FILE.html OUTPUT_DIR"""
if not __debug__:
    raise RuntimeError('Run without -O')
from pathlib import Path as P
import json, os, sys, traceback
from playwright.sync_api import sync_playwright
dest = P(sys.argv[1]).resolve()

def make(b):
    return b.chromium.launch(channel=os.environ.get('READER') or None, headless=True)
import re
out = P(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
errors = []

def setup(b, wide=1440):
    global page, w, n, pg
    c = make(b)
    page = c.new_page(viewport=dict(width=wide, height=965))
    pg = page.locator
    page.context.set_offline(True)
    page.set_default_timeout(14000)

    def watch(r):
        if not r.url.startswith(('blob:', 'data:', 'about:', dest.as_uri())):
            err('External request ' + r.url[:120])
    page.on('request', watch)

    def err(e):
        errors.append(str(e)[-180:])
        print(errors[-1], flush=True)
    page.on('pageerror', err)
    page.on('requestfailed', lambda r: err(r.url[-130:] + r.failure))
    page.on('console', lambda m: err(m.text) if m.type == 'error' else None)
    page.goto(dest.as_uri())
    pg('#host iframe').wait_for(timeout=18000)
    w = page.frame_locator('#host iframe')
    n = w.frame_locator('#native')
    wait(0)
    return c

def rev():
    return int(w.locator('body').get_attribute('data-ready') or 0)

def wait(v):
    for i in range(140):
        b = w.locator('body')
        if rev() > v and rev() == int(b.get_attribute('data-revision') or 0):
            page.wait_for_timeout(95)
            return
        page.wait_for_timeout(70)
    raise RuntimeError('timeout', v, rev(), w.locator('#notice').inner_text())

def scene():
    return n.locator('#gc-scene')

def read():
    return scene().inner_text()

def act(loc):
    v = rev()
    loc.first.click()
    wait(v)

def name(s):
    return n.locator('[data-name="' + s + '"]')

def op(s):
    return n.locator('[data-op="' + s + '"]')

def snap(k):
    page.wait_for_timeout(120)
    scene().screenshot(path=str(out / (k + '.jpg')), quality=86)

def tabs(k):
    act(name('ssyx17_tab_' + k))

def loc(k):
    return n.locator('[data-instance="' + k + '"]')

def hit(k):
    act(loc('root/4/' + k))

def landhit(k):
    hit('10/1/4/' + k)

def chip(i):
    act(name('ssyx_land_level_chip').nth(i - 1))
events = []

def check(key, *patterns, shot=False):
    txt = re.sub('\\s+', '', read())
    for p in patterns:
        assert re.sub('\\s+', '', p) in txt, (key, p, txt[:285])
    if shot:
        snap(key)
    events.append(dict(step=key, required=list(patterns), content=read(), hint=w.locator('#notice').inner_text()))
    print(key, rev(), flush=True)

def query(k, term):
    inp = n.locator(k)
    v = rev()
    inp.fill(term)
    inp.press('Enter')
    wait(v)

def locked(k):
    assert loc('root/4/10/1/4/' + k).get_attribute('aria-disabled') == 'true'

def step1():
    assert page.evaluate('scrollY') == 0 and pg('#lesson').is_visible()
    page.screenshot(path=str(out / '首页.jpg'))
    check('初始', '已建3级', '附属建筑槽2/3')
    chip(2)
    check('预览二级', '已建3级当前预览2级', '城堡Ⅱ', '征召兵+225人', '150金币', '1825天', '驻军上限+450人', shot=True)
    landhit('7')
    check('实降二级', '已建2级当前预览2级', '附属建筑槽2/2', '城防等级+4', shot=True)
    locked('7')
    locked('8')
    assert name('ssyx_land_main_card').first.inner_text().strip().endswith('2')
    landhit('6')
    check('升回三级', '已建3级', '附属建筑槽2/3', '征召兵+325人')
    landhit('6')
    check('升到四级', '已建4级', '附属建筑槽2/4', '征召兵+425人', '250金币')
    locked('6')
    tabs('market')
    tabs('land')
    check('跨页保留', '已建4级')
    landhit('7')
    chip(1)
    check('预览一级', '已建3级当前预览1级', '征召兵+125人')
    chip(3)
    act(name('ssyx_land_built_slot').nth(1))
    landhit('7')
    check('附属降级', '城堡驻防地Ⅰ', '已建1级')
    landhit('6')
    check('附属升级', '城堡驻防地Ⅱ', '已建2级')
    landhit('8')
    check('拆除附属', '附属建筑槽1/3')
    act(n.locator('[data-name^=ssyx17_empty_building_]'))
    check('打开候选', '城堡法庭', '建造预览')
    hit('10/1/5/9')
    check('建成附属', '城堡法庭', '已建1级', '附属建筑槽2/3', shot=True)
    act(name('ssyx_land_capacity'))
    check('扩容', '普通区划4/5')
    act(name('ssyx_land_empty_area_1'))
    check('区划选择', '军事区划', '剩余区划槽1')
    hit('10/1/1/4/1/0/0/5/4')
    check('新建区划', '普通区划5/5', '军事区划', shot=True)
    act(name('ssyx_land_remove_district'))
    check('拆除区划', '普通区划4/5')
    act(name('ssyx20_less'))
    check('撤销扩容', '普通区划4/4')
    act(name('ssyx17_list_land'))
    query('#ssyx26-inline-search', '威尼托')
    act(name('ssyx18_lookup_item').filter(has_text='城堡'))
    check('威尼托', '威尼托', '附属建筑槽0/2', '已建2级')
    landhit('6')
    check('第二处升级', '已建3级', '附属建筑槽0/3')
    act(name('ssyx17_direct_capital'))
    check('返回首都', '附属建筑槽2/3')
    act(name('ssyx18_empty'))
    act(name('ssyx18_lookup_item'))
    act(name('ssyx18_pick_tribal_holding'))
    act(name('ssyx18_apply'))
    check('新建地产', '马拉莫科', '部落', '已建1级', shot=True)
    act(name('ssyx18_change'))
    act(name('ssyx18_pick_city_holding'))
    act(name('ssyx18_cancel'))
    check('取消改建', '部落', '已建1级')
    act(name('ssyx18_change'))
    act(name('ssyx18_pick_city_holding'))
    act(name('ssyx18_apply'))
    check('改建地产', '马拉莫科', '城市', '已建1级')
    act(name('ssyx17_direct_capital'))

def step2():
    tabs('home')
    check('雅典', '宅第2级', '室外地块3/5')
    act(name('h18_up'))
    check('庄园升级', '府邸3级')
    act(name('h18_down'))
    check('庄园降级', '宅第2级')
    act(op('vacant').filter(has_text='空地 4'))
    act(op('opt').filter(has_text='花园'))
    act(name('h18_build'))
    check('四号花园', '花园1级', '室外地块4/5', '室外4号', shot=True)
    act(name('h18_remove'))
    check('拆花园', '室外地块3/5', '空地4')
    act(op('vacant').filter(has_text='空位 2'))
    act(name('h18_build'))
    check('室内二号', '室内建筑2/4', shot=True)
    act(name('h18_remove'))
    check('室内复原', '室内建筑1/4')

def step3():
    tabs('land')
    act(name('ssyx_land_market'))
    check('所属市场', '威尼斯', '木料', '进口60', '估算缺口20')
    hit('12/1/4')
    check('单项调入', '进口80', '估算缺口0', '研学委托1', shot=True)
    act(op('return'))
    check('市场返回', '附属建筑槽2/3')
    tabs('market')
    check('委托保留', '进口80')
    hit('12/0/11')
    check('批量补足', '研学委托9', '进口80', shot=True)
    hit('12/0/12')
    check('撤回委托', '研学委托0', '进口60', '估算缺口20')
    query('#ssyx27-goods', '毛皮')
    check('商品检索', '毛皮')

def step4():
    tabs('company')
    act(n.locator('[data-op=purpose][data-arg=artisan]'))
    check('工匠预览', '当前宗旨·贸易商', '正在预览：工匠', '工匠经验+15%')
    act(n.locator('[data-op=instant][data-arg=artisan]'))
    check('速切工匠', '当前宗旨·工匠', '21/100')
    for i, t in enumerate(['artisan', 'creditor', 'caravaneer']):
        act(name('ssyx17_decision_' + t))
        check('事件' + t, '保留现有称号')
        act(op('choose').nth(0 if not i else 1))
        check('声誉' + t, '已获得声誉')
        assert read().count('已获得声誉') == i + 1
    snap('三项声誉')
    tabs('law')
    check('原案', '依法驱逐', '禁止驱逐', '1066.12.14')
    act(op('enact').last)
    check('切法', '无限制驱逐', '原案·依法驱逐', shot=True)
    act(op('locate'))
    check('定位原案', '无限制驱逐', '原案·依法驱逐')
    act(op('schedule'))
    check('截止日', '1066.9.16', '赞成3', '反对15', '已提前至次日', shot=True)
    act(name('ssyx17_direct_openlog'))
    check('记录', '研学记录', '已切换为无限制驱逐')
    query('#ssyx26-inline-search', '城堡')
    check('跨页记录', '威尼斯·已改为城堡')
    act(op('close'))
    tabs('company')
    check('宗旨保留', '当前宗旨·工匠', '已获得声誉')

def step5():
    tabs('land')
    landhit('6')
    name('button_close').first.click()
    w.locator('#restart').click()
    check('重新打开', '已建4级')
    pg('#globalplay').click()
    pg('#lesson.lift').wait_for()
    check('放大', '已建4级')
    pg('[data-act=leave]').click()
    pg('[data-act=reset]').click()
    page.wait_for_timeout(590)
    wait(0)
    check('重置', '已建3级', '附属建筑槽2/3')
    tabs('company')
    check('重置商会', '当前宗旨·贸易商')
    assert '已获得声誉' not in read()
    pg('[data-link=estate]').click()
    pg('.practice .cta').click()
    name('h18_up').first.wait_for()
    check('章节跳转', '宅第2级')
    pg('[data-act=leave]').click()
    page.set_viewport_size(dict(width=390, height=845))
    page.goto(dest.as_uri())
    page.reload()
    wait(0)
    assert page.evaluate('document.body.scrollWidth<=innerWidth')
    name('ssyx27_land_expand').first.click()
    n.locator('[data-op=jump]').first.wait_for()
    act(n.locator('[data-op=jump]').filter(has_text='威尼托'))
    check('窄屏切换', '威尼托', '附属建筑槽0/2')
    landhit('6')
    check('窄屏升级', '已建3级', '附属建筑槽0/3')
    page.screenshot(path=str(out / '手机.jpg'))
    assert not errors, errors
with sync_playwright() as b:
    c = setup(b)
    try:
        for step in (step1, step2, step3, step4, step5):
            step()
        assert len(events) == 59
        print('PASS', len(events))
    except Exception:
        traceback.print_exc()
        snap('fail')
        print('notice', w.locator('#notice').inner_text())
        raise
    finally:
        (out / '读回.json').write_text(json.dumps(dict(events=events, errors=errors), ensure_ascii=False, indent=1), 'utf8')
        c.close()
