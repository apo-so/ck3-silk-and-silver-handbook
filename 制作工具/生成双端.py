from pathlib import Path as P
import hashlib,sys,base64,json,gzip,re
def mod(s,a,b):
 assert a in s
 return s.replace(a,b)
def ascii_text(t):return t.encode('ascii','xmlcharrefreplace').decode()
def write(p,b):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b.encode()if type(b)==str else b)
def build():
 loc=P(__file__).resolve().parents[1]/'源码/手册'
 target=P(sys.argv[1]);target.mkdir(parents=True,exist_ok=False)
 webdir=target/'在线部署'
 offline=target/'丝绸与白银研学工具包交互式玩家手册.html'
 state=json.loads((loc/'媒体索引.json').read_text('utf-8-sig'))
 n,l=state['n'],state['l']
 head=(loc/'head.html').read_bytes().decode('ascii');tail=(loc/'end.html').read_bytes()
 bin=(loc/'媒体.bin').read_bytes()
 texts={k:(loc/k).read_bytes().decode('utf8') for k in ['ck3_save.js', 'native.js', 'paint.js', 'view.css', 'view.js', '滚动参数.js', '滚动控制.js', '初始场景.js', '模拟事务.js', 'state.js', 'play.html', 'native.html', 'chapters.js', 'book.css', 'book.js']}
 meta=dict(files=state['files'],texts=texts)
 def compress(m):return gzip.compress(json.dumps(m,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)
 m=compress(meta)
 b=m+bin;loader=tail.decode('ascii').replace('const head='+str(n)+';','const head='+str(len(m))+';').replace('const bytes=new Uint8Array('+str(l)+')','const bytes=new Uint8Array('+str(len(b))+')')
 for v in [27,0,13,60]:b=b.replace(bytes([v]),bytes([27,v+64]))
 new=head.encode()+b'id="archive">'+b+b'</script>'+loader.encode()

 write(offline,new)
 indexhtml=head.split('<script type="application/x-ssyx"')[0].replace('windows-1252','utf-8').replace(ascii_text('离线版'),ascii_text('在线版'))
 indexhtml=indexhtml.replace(ascii_text('离线演练'),ascii_text('网页演练'))
 small={};remote={};body=bytearray();offsets={}
 for k,(a,b,mime)in meta['files'].items():
  chunk=bin[a:a+b]
  assert len(chunk)==b
  if mime.startswith('image/') and (k.startswith('frames/')or b>53000):
   path='assets/'+hashlib.sha256(chunk).hexdigest()[:20]+'.'+mime.split('/')[-1]
   write(webdir/path,chunk);remote[k]=path
  else:
   if a not in offsets:offsets[a]=len(body);body.extend(chunk)
   small[k]=[offsets[a],b,mime]
 m=compress(dict(files=small,texts=texts,remote=remote))
 script=loader.split('<script>',1)[1]
 script=script[:script.index("const raw=")]+"""const encoded=document.getElementById('bundle');
  const bytes=Uint8Array.from(atob(encoded.textContent),c=>c.charCodeAt(0));
  encoded.remove();
  """+script[script.index('const unzip='):]
 script=re.sub(r'const head=\d+;','const head='+str(len(m))+';',script)
 script=mod(script,'const {files,texts}=','const {files,texts,remote}=')
 script=mod(script,'function url(k){',"""function url(k){
   if(Object.hasOwn(remote,k))return new URL(remote[k],location.href).href;""")
 script=mod(script,"document.getElementById('bookstyle').textContent=texts['book.css'];","""document.getElementById('bookstyle').textContent=texts['book.css'];
  document.querySelectorAll('#lesson .playhead').forEach(el=>{for(const e of el.children)if(e.textContent.trim()==='离线演练')e.textContent='网页演练'});""")
 write(webdir/'index.html',indexhtml+'<script type="application/octet-stream" id="bundle">'+base64.b64encode(m+body).decode()+'</script><script>'+script)
 print('online',len(remote),(webdir/'index.html').stat().st_size,'offline',len(new),flush=True)

if __name__=="__main__":build()
