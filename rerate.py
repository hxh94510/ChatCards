"""Regrade the original nickname pool. Card IDs and the timeline stay fixed."""
import collections, re, unicodedata

# Editorial picks keyed by stable card ID. The six axes are independent.
PICKS = {
 '808392767a2f8ec1': (3,[73,27,78,85,92,21],'赶着投胎'),
 '2a0d5b9283ba3771': (4,[94,11,39,99,95,81],'反向生长'),
 'de21234701794e87': (3,[77,16,29,96,90,84],'群名提案'),
 '45b51619f51fd8ce': (3,[65,72,28,95,91,79],'发言资格'),
 'd76010703016623c': (2,[45,25,54,63,72,15],'打工日记'),
 'dd74e8ff66120556': (3,[91,19,31,94,92,78],'生理课'),
 '15a04cd0eaa52cad': (3,[91,19,31,94,92,78],'生理课'),
 '2ad93f86b6cb260c': (3,[91,19,31,94,92,78],'生理课'),
 '054e93e6b136f4f8': (4,[37,9,36,98,91,86],'口无遮拦'),
 'd42a57276d0987f9': (3,[52,12,47,94,92,79],'纯爱发问'),
 'b8fe6fd03023c5c7': (4,[81,98,87,96,95,69],'励志反杀'),
 '52530301fe43e235': (3,[70,8,71,88,96,85],'养生自白'),
 'fe42bcb030ea6d64': (3,[93,8,68,91,88,76],'跨学科交流'),
 'b908d7b7e5095d06': (3,[63,75,76,83,91,38],'三人情人节'),
 '5183d20c398eadac': (3,[68,17,62,82,88,79],'恋爱指南'),
 'a3634d61178d696b': (3,[71,49,64,86,93,53],'连带自首'),
 '83a3241120ab26e9': (2,[62,16,53,73,79,27],'提前预约'),
 '20caeba11d6ac9de': (3,[69,21,88,58,90,15],'古词新编'),
}
def rx(s): return re.compile(s, re.I)
# Direct body slang has a high floor even in a very short line.
raw = rx(r'奶子|奶头|鸡巴|鸡吧(?!吃|玩)|鸡鸡|鸡儿|牛子|阴茎|阴道|阴蒂|龟头|乳头|逼毛|逼里|逼穴|大逼(?!斗)|骚逼|嫩逼|操逼|肏|肉棒|屁眼|菊花残|肛门|肛交|口交|口爆|颜射|内射|射精|精液|撸管|打飞机|手淫|自慰|阳痿|勃起|做爱|性交|草大逼|日批(?!阅|准|量|次)|屌毛|大屌|屌长|舔屌|嗦屌|吃屌(?!慢)|裤裆|胯下|阴毛|阴唇|骚穴|乳交|几把出血|真几把$|硬了.{0,3}射|操你妈|日你妈|艹你妈|操你爹|日你爹|我日你|去你妈的')
# "jb" is also a person's nickname. "几把" can count rounds.
slang = rx(r'草泥马|说几把|干几把|个几把|是几把|别几把|纯几把|真几把|好几把(?:开心|难受|烦|累|爽|痛|帅|大|离谱)|勾八|勾巴|寄吧|寄巴|坤巴|坤吧|吊毛|屌你|什么几把|啥几把|几把玩意|几把毛|几把长|大几把|几把硬|瞎几把|(?:好大[个的]?|嗦|舔|吸|切|硬|长出|什么|啥|别|瞎|是个|有个|把.{0,3})jb(?![a-z])|jb(?:毛|硬|长短|切|勃起)|吃屎|拉屎|喷屎|屎尿|屎味|一坨屎|屎里|屎坑|屎一样|屎都|屎糊|屎盆|大粪|吃粪|窜稀|撒尿|喝尿|尿裤|屎拉|尿一|尿到|放屁给|黄图|黄片|色情片|裸照|裸奔|开黄腔|性癖|性欲|性幻想|性高潮|性器官|性生活|性行为|性玩具|性奴|嫖娼|嫖妓|卖淫|约炮|打炮|啪啪啪|上床睡你|睡了你|援交|(?<!咖啡)手冲(?!咖啡|壶|豆)|撸一发|飞机杯|避孕套|安全套|充气娃娃|大胸|巨乳|爆乳|摸胸|摸奶|胸部|胸罩|乳摇|屁股蛋|屁股洞|肛塞|掏裆|裤衩|脱裤|骚货|发骚|发情|骚鸡|精虫|精尽|肾虚|早泄|壮阳|黄网|本子画师|乱伦|绿帽|通奸|戴套|卖屁股|撅屁股|爆菊|捡肥皂|强奸|轮奸|迷奸|淫荡|淫乱|淫秽|淫魔|淫贼|淫趴|群交|群p(?![a-z])')
swear = rx(r'傻逼|傻比|傻批|煞笔|沙比|傻屌|脑残|狗屎|狗屁|屁话|放屁|他妈的|他妈(?!妈|爸|说|给|在|是|和|家|带|去|来|$)|特么|他娘|妈的|妈逼|妈卖批|傻狗|狗东西|狗日|狗杂种|畜生|贱人|婊子|婊里|死妈|没妈|你妈死|你大爷|滚你|去你妈|操你|草你|日你|艹你|你他妈|你妈的|你麻痹|尼玛|王八蛋|狗娘|臭不要脸|臭傻|有个屁|个屁啊|个锤子|屁都|吃屁|吃翔|吃史|拉粑粑|拉粑|一坨史|屎|老子|狗逼|装逼|逼样|逼脸|逼事|逼玩意|逼崽|逼话|逼东西|牛逼个|牛逼你|(?<![a-z])(?:nmsl|cnm|tmd|ntmd|sb)(?![a-z])')
dark = rx('骨灰|棺材|遗照|遗言|墓志铭|上坟|祖坟|坟头|火化|殡仪|葬礼|陪葬|下葬|遗体|绝后|断子绝孙|投胎|地府|阎王|自首|坐牢|监狱|判刑|死刑|送终|守寡|丧偶|遗产|头七|灵堂|冥婚|纸钱|太监|阉割')
contrast = rx('纯爱|竟然|居然|结果|没想到|下一步|不如|还不如|也配|好歹|难道|为什么|怎么又|凭什么|是不是|怎么能|怎么会|就是为了|也算|也能|竟在|还以为|好好努力|不是.{1,14}是|一边.{1,12}一边|比.{1,9}还|连.{1,8}都|只要.{1,13}就|宁愿|重新定义|我宣布|我愿称|三个字|长出来|建议|属于是')
personal = rx('我想|我要|给我|我喜欢|我爱|我也|我看|我会|我是|本人|自己|我好|我把|让我|我能|我有')
direct = rx('你|给他|给她|看看|想看|看完|不给看|全是|怎么|谁|凭什么|居然|竟然|长出|多少|几个|好大|这么|那么|一起|喜欢|想要|想吃|想舔|想摸')
minor = rx('未成年|小学生|幼儿园|儿童|幼女|小女孩|小男孩|初中生|小朋友|小孩|萝莉|正太')
def grade(c):
 k,_,text,_,_,tier,v,tags,*_=c
 if '公开版已隐藏' in text:
  c[5:8]=[0,[0]*6,['已隐藏']]
  return
 if k in PICKS:
  r,s,label=PICKS[k]
  c[5:8]=[r,s[:],[label]+(['传世名言'] if r==4 else [])]
  return
 if tier==4:return
 t=re.sub(r'[\s·*_~～-]+','',unicodedata.normalize('NFKC',text).lower())
 a,b,h,z,m,e=v
 # Remove automatic high tiers awarded for connectors or length alone.
 if tier==3 and max(a,b,z,m,e)<59 and z<43 and not (m>=50 and h>=60):
  tier=2 if max(a,b,z,m,e)>=46 or (h>=72 and m>=40) else 1
 if tier==2 and max(a,b,z,m,e)<26 and h<44:tier=1
 hits=[set(p.findall(t)) for p in (raw,slang,swear,dark)]
 level=next((i for i,x in enumerate(hits) if x),None)
 if level is not None and not minor.search(t):
  extra=min(2,sum(map(len,hits))-1)
  twist=bool(contrast.search(t))
  talk=bool(direct.search(t))
  own=bool(personal.search(t))
  phrase=len(set(t))>=6
  impact=[84,61,32,38][level]+min(17,6*extra+7*twist+5*talk+4*own+5*phrase)
  if level==0 and not (phrase or talk or twist or own or extra):impact=77
  z=max(z,min(99,impact))
  m=max(m,min(96,[55,39,19,26][level]+9*extra+15*twist+8*talk+5*own+9*phrase))
  if level<2:e=max(e,min(98,[63,44][level]+14*own+6*talk+4*extra))
  if swear.search(t) and talk:b=max(b,46+9*extra+7*twist)
  if twist and phrase:a=max(a,33+8*extra+6*talk)
  if (level==0 and (phrase or talk or twist or own or extra)) or (level!=0 and (z>=80 or (z>=72 and m>=70))):tier=max(tier,3)
  elif level in (0,1) or z>=51 or (m>=54 and z>=43):tier=max(tier,2)
  elif phrase:tier=max(tier,1)
  label=['口无遮拦','直白发言','粗口吐槽','黑色幽默'][level]
  tags=[label]+[x for x in tags if x not in ('日常聊天',label)][:2]
 c[5:8]=[tier,[a,b,h,z,m,e],tags]
def rerate(db):
 if db['stats'].get('ratingVersion')==2:return
 for c in db['cards']:grade(c)
 db['stats'].update(ratingVersion=2,tiers=dict(collections.Counter(str(c[5]) for c in db['cards'])))

