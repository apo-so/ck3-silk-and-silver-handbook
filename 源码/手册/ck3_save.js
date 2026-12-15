/* Shared by offline previews and the headless importer. No network or save writes. */
async function readCK3Save(file) {
  const utf8 = new TextDecoder('utf-8', {fatal:true});
  const maxBytes = 512 * 1024 * 1024;
  if (!file.size || file.size > maxBytes) throw Error('存档为空或超过 512 MiB。');
  const raw = new Uint8Array(await file.arrayBuffer());
  const header = String.fromCharCode(...raw.subarray(0, 7));
  if (!['SAV0100','SAV0101','SAV0102','SAV0103'].includes(header) && !(raw[0] === 80 && raw[1] === 75))
    throw Error('无法识别 CK3 存档头。');

  async function unpack() {
    // CK3 can prepend a plaintext metadata block. ZIP offsets may be relative
    // to the archive itself, so locate the directory from its trailing record.
    const view = new DataView(raw.buffer);
    const u16 = i => view.getUint16(i, true);
    const u32 = i => view.getUint32(i, true);
    let end = raw.length - 22;
    const floor = Math.max(0, end - 65535);
    while (end >= floor && !(u32(end) === 0x06054b50 && end + 22 + u16(end+20) === raw.length)) end--;
    if (end < floor || u16(end+4) || u16(end+6)) throw Error('压缩存档目录不完整。');
    let offset = end - u32(end+12);
    const prefix = offset - u32(end+16);
    let entry;
    for (let i = 0; i < u16(end+10); i++) {
      if (u32(offset) !== 0x02014b50) throw Error('压缩目录损坏。');
      const length = u16(offset+28);
      const name = utf8.decode(raw.subarray(offset+46, offset+46+length));
      if (name === 'gamestate') {
        if (entry || u16(offset+8) & 1) throw Error('存档中存在重复或加密的 gamestate。');
        entry = {at:prefix+u32(offset+42), method:u16(offset+10), crc:u32(offset+16),
                 compressed:u32(offset+20), size:u32(offset+24)};
      }
      offset += 46 + length + u16(offset+30) + u16(offset+32);
    }
    if (!entry || offset !== end) throw Error('找不到完整的 gamestate。');
    const {at, method, size, compressed} = entry;
    if (u32(at) !== 0x04034b50 || !size || size > maxBytes || ![0,8].includes(method))
      throw Error('不支持该压缩方式或解压大小。');
    const start = at + 30 + u16(at+26) + u16(at+28);
    if (start + compressed > end) throw Error('压缩数据被截断。');
    let stream = file.slice(start, start + compressed).stream();
    if (method === 8) stream = stream.pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const output = new Uint8Array(size);
    let used = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (used + value.length > size) {
        await reader.cancel();
        throw Error('存档解压大小异常。');
      }
      output.set(value, used);
      used += value.length;
    }
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let n = i;
      for (let j = 0; j < 8; j++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
      table[i] = n;
    }
    let crc = -1;
    for (let i = 0; i < used; i++) crc = (crc >>> 8) ^ table[(crc ^ output[i]) & 255];
    if (used !== size || (~crc >>> 0) !== entry.crc) throw Error('存档解压校验失败。');
    return output;
  }

  const plain = header === 'SAV0100' || header === 'SAV0101';
  const bytes = plain ? raw : await unpack();
  const begin = plain ? bytes.indexOf(10) + 1 : 0;
  const binary = header === 'SAV0101' || header === 'SAV0103' || bytes.subarray(0, 80).includes(0);
  const text = (a,b) => utf8.decode(bytes.subarray(a,b));
  function textReader() {
    function skip(i, end) {
      while (i < end) {
        if (bytes[i] === 35) {
          while (i < end && bytes[i] !== 10) i++;
        } else if (bytes[i] <= 32) i++;
        else break;
      }
      return i;
    }
    function afterString(i, end) {
      while (++i < end) {
        if (bytes[i] === 92) i++;
        else if (bytes[i] === 34) return i+1;
      }
      throw Error('存档字符串未闭合。');
    }
    function afterValue(i, end) {
      if (bytes[i] === 34) return afterString(i, end);
      if (bytes[i] === 123) {
        let depth = 1;
        while (++i < end) {
          const b = bytes[i];
          if (b === 123) depth++;
          else if (b === 125 && --depth === 0) return i+1;
          else if (b === 34) i = afterString(i, end)-1;
          else if (b === 35) i = skip(i, end)-1;
        }
        throw Error('存档结构未闭合。');
      }
      const start = i;
      while (i < end && bytes[i] > 32 && ![35,61,123,125].includes(bytes[i])) i++;
      if (start === i) throw Error('存档字段损坏。');
      return i;
    }
    function scalar([a,b]) {
      if (bytes[a] === 123) throw Error('预期单个存档值。');
      return bytes[a] === 34 ? text(a+1,b-1).replace(/\\(["\\])/g, '$1') : text(a,b);
    }
    function inside(range) {
      if (!range || bytes[range[0]] !== 123) throw Error('存档缺少必要的数据块。');
      return [range[0]+1,range[1]-1];
    }
    function* fields([i,end]) {
      while ((i = skip(i,end)) < end) {
        const keyEnd = afterValue(i,end);
        const equal = skip(keyEnd,end);
        if (bytes[equal] !== 61) {
          i = keyEnd;
          continue;
        }
        const start = skip(equal+1,end);
        const next = afterValue(start,end);
        yield [scalar([i,keyEnd]), [start,next]];
        i = next;
      }
    }
    function list(range) {
      const result = [];
      let [i,end] = inside(range);
      while ((i = skip(i,end)) < end) {
        const next = afterValue(i,end);
        result.push(scalar([i,next]));
        i = next;
      }
      return result;
    }
    return {inside, fields, scalar, list, dateValue:scalar};
  }

  function binaryReader() {
    // Observed from a paired text/binary 1.21.1.1 campaign. Interpret only
    // fields with direct counterparts, skip all unrelated nested objects.
    const keys = new Map([
      [0x3155,'meta_data'], [0xee,'version'], [0x3157,'meta_date'], [0x29e6,'meta_player_name'],
      [0x3187,'meta_number_of_players'], [0x6b5,'date'], [0x2ce6,'living'], [0x3561,'traits_lookup'],
      [0x27eb,'played_character'], [0x6ec,'character'], [0x2755,'first_name'], [0x27e9,'birth'],
      [0x29a5,'skill'], [0x648,'traits'], [0x274f,'family_data'], [0x332f,'primary_spouse'],
      [0x2751,'alive_data'], [0x2875,'gold'], [0x2d2,'value'], [0x2b27,'piety'],
      [0x2b26,'prestige'], [0x2b65,'currency'], [0x37e7,'trait_xp_amounts'],
      [0x2c98,'prowess_age'], [0x27f4,'culture'], [0x3e5a,'rite'], [0x2752,'court_data'], [0x2754,'playable_data'],
      [0x27a9,'modifier'], [0x2c38,'focus'], [0x2965,'perk'], [0x3a63,'tenets'],
      [0x315f,'council_task'], [0x2e18,'council_task_manager'], [0x2817,'active'],
      [0xe1,'type'], [0x2812,'owner'], [0x299f,'court_owner'], [0x27d6,'landed_titles'],
      [0x27d7,'holder'], [0x27fc,'religion'], [0x3228,'holy_sites'], [0x2f2c,'faiths'],
      [0x3e5b,'rites'], [0x5ab,'database'], [0x2f2b,'faith'], [0x43d8,'eminent_holy_sites'],
      [0x3e4b,'holy_site_type'], [0x3226,'is_active'], [0x2807,'barony'],
      [0x2f92,'culture_manager'], [0x2d0a,'cultures'], [0x352e,'traditions']
    ]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const code = i => view.getUint16(i, true);
    function afterValue(i, end) {
      let depth = 0;
      do {
        const token = code(i);
        i += 2;
        switch (token) {
          case 0x243: // RGB prefix before a colour block
            if (code(i) !== 3) throw Error('颜色数据损坏。');
            i += 2;
            depth++;
            break;
          case 3: depth++; break;
          case 4: depth--; break;
          case 12: case 13: case 20: i += 4; break;
          case 14: i++; break;
          case 15: case 23: i += 2 + code(i); break;
          case 0x167: case 0x29c: case 0x317: i += 8; break;
        }
        if (i > end || depth < 0) throw Error('二进制存档字段损坏。');
      } while (depth);
      return i;
    }
    function scalar([i,end]) {
      switch (code(i)) {
        case 12: return String(view.getInt32(i+2,true));
        case 14: return bytes[i+2] ? 'yes' : 'no';
        case 20: return String(view.getUint32(i+2,true));
        case 15: case 23: return text(i+4,end);
        case 0x167: return String(Number(view.getBigInt64(i+2,true))/100000);
        default: throw Error('未知二进制存档字段类型。');
      }
    }
    function dateValue(range) {
      const hours = Number(scalar(range));
      if (!Number.isInteger(hours) || hours < 0) throw Error('无效的二进制日期。');
      const days = Math.floor(hours/24);
      const year = Math.floor(days/365)-5000;
      let remaining = days%365;
      const months = [31,28,31,30,31,30,31,31,30,31,30,31];
      let month = 0;
      while (remaining >= months[month]) remaining -= months[month++];
      return [year,month+1,remaining+1].join('.');
    }
    function inside(range) {
      if (!range || code(range[0]) !== 3 || code(range[1]-2) !== 4) throw Error('缺少二进制数据块。');
      return [range[0]+2,range[1]-2];
    }
    function* fields([i,end]) {
      while (i < end) {
        const next = afterValue(i,end);
        if (next >= end || code(next) !== 1) throw Error('二进制字段边界错误，偏移 ' + i);
        const key = code(i) === 20 ? scalar([i,next]) : keys.get(code(i));
        const start = next+2;
        i = afterValue(start,end);
        if (key) yield [key,[start,i]];
      }
    }
    function list(range) {
      const out = [];
      let [i,end] = inside(range);
      while (i < end) {
        const next = afterValue(i,end);
        out.push(scalar([i,next]));
        i = next;
      }
      return out;
    }
    return {inside, fields, scalar, list, dateValue};
  }

  const {inside, fields, scalar, list, dateValue} = binary ? binaryReader() : textReader();
  function pick(range, keys) {
    const result = Object.create(null);
    for (const [key,value] of fields(range)) {
      if (!keys.includes(key)) continue;
      if (result[key]) throw Error('无法唯一确定存档字段 ' + key);
      result[key] = value;
    }
    return result;
  }
  const top = pick([begin,bytes.length], ['meta_data','date','living','traits_lookup','played_character',
    'landed_titles','religion','faiths','rites','culture_manager','council_task_manager']);
  // Look up only referenced records, within their own database. The same numeric
  // identifier can refer to unrelated characters, titles and council assignments.
  function child(parent, key) {
    if (!parent || key == null) return null;
    for (const [name, range] of fields(inside(parent))) {
      if (name === key) return range;
    }
    return null;
  }
  const valueOf = range => range ? scalar(range) : null;
  const listOf = range => range ? list(range) : [];
  const rites = child(top.rites, 'database');
  const faiths = child(top.faiths, 'database');
  const sites = child(top.religion, 'holy_sites');
  const cultures = child(top.culture_manager, 'cultures');
  const tasks = child(top.council_task_manager, 'active');
  const titleTable = child(top.landed_titles, 'landed_titles');
  const titles = titleTable ? new Map(fields(inside(titleTable))) : new Map();
  const meta = pick(inside(top.meta_data), ['version','meta_player_name','meta_date','meta_number_of_players']);
  const played = pick(inside(top.played_character), ['character']);
  if (!played.character || !top.date || !meta.version) throw Error('无法定位当前玩家、日期或版本。');
  if (meta.meta_number_of_players && scalar(meta.meta_number_of_players) !== '1') throw Error('需要单人战役存档。');
  const date = dateValue(top.date);
  const version = scalar(meta.version);
  if (binary && version !== '1.21.1.1') throw Error('二进制读取尚未核对该版本：' + version);
  if (meta.meta_date && dateValue(meta.meta_date) !== date) throw Error('存档日期与元数据不一致。');
  const living = new Map();
  for (const [id,range] of fields(inside(top.living))) {
    if (!/^\d+$/.test(id)) continue;
    if (living.has(id)) throw Error('在世人物编号重复。');
    living.set(id,range);
  }
  const traits = top.traits_lookup ? list(top.traits_lookup) : null;
  function age(birth) {
    if (!birth || !/^\d+\.\d+\.\d+$/.test(birth) || !/^\d+\.\d+\.\d+$/.test(date)) return null;
    const [year,month,day] = date.split('.').map(Number);
    const [y,m,d] = birth.split('.').map(Number);
    return year-y-Number(month<m || (month===m && day<d));
  }
  function faithOf(rite) {
    return valueOf(child(child(rites, rite), 'faith'));
  }
  function controlledSites(faith) {
    const result = [];
    const eminent = child(child(faiths, faith), 'eminent_holy_sites');
    for (const siteId of listOf(eminent)) {
      const site = child(sites, siteId);
      if (valueOf(child(site, 'is_active')) !== 'yes') continue;
      const barony = valueOf(child(site, 'barony'));
      const holder = valueOf(child(titles.get(barony), 'holder'));
      const holderRite = valueOf(child(living.get(holder), 'rite'));
      if (faith && faithOf(holderRite) === faith) {
        result.push({type:valueOf(child(site,'holy_site_type')), barony, holder});
      }
    }
    return result;
  }
  function skillSources(data, id) {
    const rite = valueOf(data.rite);
    const faith = faithOf(rite);
    const taskId = valueOf(child(data.court_data,'council_task'));
    const task = child(tasks, taskId);
    const modifiers = [];
    if (data.alive_data) {
      for (const [key,range] of fields(inside(data.alive_data))) {
        if (key === 'modifier') {
          const name = valueOf(child(range,'modifier'));
          if (name) modifiers.push(name);
        }
      }
    }
    const culture = child(cultures, valueOf(data.culture));
    const traditions = listOf(child(culture,'traditions'));
    const tenets = listOf(child(data.playable_data,'tenets'));
    return {
      rite, faith, holySites:controlledSites(faith), modifiers,
      traitXp:listOf(data.trait_xp_amounts).map(Number),
      prowessAge:data.prowess_age ? Number(scalar(data.prowess_age)) : 0,
      focus:valueOf(child(child(data.alive_data,'focus'),'type')),
      perks:listOf(child(data.alive_data,'perk')),
      betterSpouses:traditions.includes('tradition_wedding_ceremonies'),
      divineMarriage:tenets.includes('tenet_divine_marriage'),
      councilTask:task && valueOf(child(task,'owner')) === id ? {
        id:taskId, type:valueOf(child(task,'type')), liege:valueOf(child(task,'court_owner'))
      } : null
    };
  }
  function person(id) {
    if (!living.has(id)) throw Error('在世人物中没有找到编号 ' + id);
    const data = pick(inside(living.get(id)), ['first_name','birth','skill','traits','family_data','alive_data',
      'trait_xp_amounts','rite','culture','court_data','playable_data','prowess_age']);
    const family = data.family_data ? pick(inside(data.family_data), ['primary_spouse']) : {};
    const alive = data.alive_data ? pick(inside(data.alive_data), ['gold','prestige','piety']) : {};
    function resource(key,field) {
      if (!alive[key]) return null;
      const value = pick(inside(alive[key]), [field])[field];
      if (!value) return null;
      const amount = scalar(value);
      if (!/^-?\d+(\.\d+)?$/.test(amount)) throw Error('资源数据异常。');
      return Number(amount);
    }
    const skill = data.skill ? list(data.skill) : null;
    if (skill && (skill.length !== 6 || skill.some(v => !/^-?\d+$/.test(v) || !Number.isSafeInteger(Number(v)))))
      throw Error('人物能力字段不是六个整数。');
    const ids = data.traits ? list(data.traits) : null;
    const keys = ids && traits ? ids.map(n => {
      if (!/^\d+$/.test(n) || !traits[Number(n)]) throw Error('特质索引超出当前存档范围。');
      return traits[Number(n)];
    }) : null;
    const birth = data.birth ? dateValue(data.birth) : null;
    return {id, skillSources:skillSources(data,id), name:data.first_name ? scalar(data.first_name) : null, birth, age:age(birth),
            spouse:family.primary_spouse ? scalar(family.primary_spouse) : null,
            skills:skill?.map(Number) ?? null, traits:keys, gold:resource('gold','value'),
            prestige:resource('prestige','currency'), piety:resource('piety','currency')};
  }
  const player = person(scalar(played.character));
  if (player.spouse === player.id) throw Error('存档中的配偶编号与主控相同。');
  const spouse = player.spouse && player.spouse !== '0' ? person(player.spouse) : null;
  const digest = await crypto.subtle.digest('SHA-256', raw);
  const sha256 = [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2,'0')).join('');
  return {version,date,sha256,format:(plain?'':'zip-')+(binary?'binary':'text'),player,spouse,
          playerName:meta.meta_player_name ? scalar(meta.meta_player_name) : null};
}


// Calculation only consumes decoded records and rules. No observed UI values are inputs.
function calculateCK3Skills(save, rules, edits = new Map()) {
  const names = ['Diplomacy','Martial','Stewardship','Intrigue','Learning','Prowess'];
  const cap = n => Math.max(0, Math.min(100, n));
  const taskSkills = {task_court_politics:'Diplomacy', task_chivalry:'Martial',
    task_manage_domain:'Stewardship', task_court_intrigue:'Intrigue', task_patronage:'Learning'};

  function individual(person, role) {
    if (!person?.skills || !person.traits || !person.skillSources) return null;
    const parts = names.map((name,i) => {
      const base = edits.get('Save.' + role + '.Base' + name) ?? person.skills[i];
      return {name, base, modifiers:[], total:base};
    });
    const sources = person.skillSources;
    const unresolved = [];
    function add(kind, key, modifiers) {
      if (!modifiers) return;
      for (const item of parts) {
        const amount = modifiers[item.name.toLowerCase()];
        if (!amount) continue;
        item.modifiers.push({kind,key,amount});
        item.total += amount;
      }
    }
    // XP is a flattened array of tracks, not an array indexed by trait id.
    const trackCount = person.traits.reduce((sum, key) => sum + (rules.traits[key]?.tracks.length ?? 0), 0);
    const aligned = trackCount === sources.traitXp.length && person.traits.every(key => Object.hasOwn(rules.traits,key));
    if (!aligned) unresolved.push('trait_xp');
    let trackIndex = 0;
    for (const key of person.traits) {
      const trait = rules.traits[key];
      if (!Object.hasOwn(rules.traits,key)) {
        unresolved.push(key);
        continue;
      }
      add('trait',key,trait.base);
      if (!aligned) continue;
      for (const track of trait.tracks) {
        const xp = sources.traitXp[trackIndex++];
        for (const [threshold, effects] of track) {
          if (xp >= threshold) add('track', key, effects);
        }
      }
    }
    if (sources.prowessAge) add('age','prowess_age',{prowess:sources.prowessAge});
    if (sources.focus) add('focus',sources.focus,rules.focuses[sources.focus]);
    for (const key of sources.perks) add('perk',key,rules.perks[key]);
    for (const key of sources.modifiers) add('modifier',key,rules.modifiers[key]);
    for (const site of sources.holySites) add('site',site.type,rules.holySites[site.type]);
    return {parts, unresolved};
  }

  const player = individual(save.player,'Player');
  const spouse = individual(save.spouse,'Spouse');
  const task = save.spouse?.skillSources?.councilTask;
  if (player && spouse && task?.liege === save.player.id) {
    const owner = save.player.skillSources;
    const bonuses = Number(owner.perks.includes('loyalty_and_respect_perk'))
      + Number(owner.betterSpouses) + Number(owner.divineMarriage);
    const general = task.type === 'task_spouse_default';
    for (let i = 0; i < 5; i++) {
      const part = player.parts[i];
      if (!general && taskSkills[task.type] !== part.name) continue;
      const skill = cap(spouse.parts[i].total);
      const fraction = skill * (4 + bonuses) / (general ? 20 : 8);
      const amount = Math.max(1, bonuses ? Math.ceil(fraction) : Math.floor(fraction));
      part.modifiers.push({kind:'spouse',key:task.type,amount,skill});
      part.total += amount;
    }
  }
  for (const stats of [player,spouse]) {
    if (!stats) continue;
    for (const part of stats.parts) part.total = cap(part.total);
  }
  return {player,spouse,sourceHash:rules.sourceHash};
}


function ck3Bindings(save, options = {}, attributes = save.attributes) {
  const fields = {'Save.Date':save.date, 'Save.Version':save.version, 'Save.PlayerName':save.playerName};
  const sample = options.observations?.[save.sha256];
  if (attributes) {
    const matched = ['Player','Spouse'].every(role => {
      const person = save[role.toLowerCase()];
      const record = sample?.[role];
      if (!person) return !record;
      return record?.id === person.id && attributes[role.toLowerCase()]?.parts.every(
        (item,i) => item.total === record.skills?.[i]);
    });
    fields['Save.CalculationNote'] = matched ? '读档计算与同档实机记录一致'
      : sample ? '当前计算值与读档时的实机记录有差异'
      : '当前存档没有同档实机记录，计算仅含已解析的修正。';
  }
  const names = ['Diplomacy','Martial','Stewardship','Intrigue','Learning','Prowess'];
  for (const role of ['Player','Spouse']) {
    const person = save[role.toLowerCase()];
    const prefix = 'Save.' + role + '.';
    const observation = person && sample?.[role]?.id === person.id ? sample[role] : null;
    for (const key of ['id','name','birth','age','gold','prestige','piety']) {
      fields[prefix + key[0].toUpperCase() + key.slice(1)] = person?.[key] ?? null;
    }
    const localName = person && Object.hasOwn(options.nameLabels ?? {}, person.name)
      ? options.nameLabels[person.name] : person?.name;
    fields[prefix+'Label'] = observation?.name ?? localName ?? null;
    const labels = person?.traits?.map(key => options.traitNames?.[key] ?? key);
    fields[prefix+'Traits'] = labels?.join('、') ?? null;
    fields[prefix+'TraitSummary'] = !labels ? null : labels.length <= 5 ? labels.join('、')
      : labels.slice(0,3).join('、') + ' 等 ' + labels.length + ' 项';
    fields[prefix+'TraitCount'] = person?.traits?.length ?? null;
    for (const [i, name] of names.entries()) {
      fields[prefix+'Base'+name] = person?.skills?.[i] ?? null;
      if (attributes) {
        const total = attributes[role.toLowerCase()]?.parts[i].total ?? null;
        fields[prefix+name] = total;
        if (role === 'Player') fields["GetPlayer.GetSkill('" + name.toLowerCase() + "')"] = total;
      }
      fields[prefix+'Observed'+name] = observation?.skills?.[i] ?? null;
    }
  }
  for (const key of ['Gold','Piety','Prestige']) fields['GetPlayer.Get'+key] = fields['Save.Player.'+key];
  for (const [key, source] of Object.entries(options.aliases ?? {})) {
    if (!Object.hasOwn(fields, source) || !source.startsWith('Save.') || key.startsWith('Save.'))
      throw Error('无效的存档绑定 ' + key);
    fields[key] = fields[source];
  }
  for (const key of options.explicitBindings ?? []) {
    if (key.startsWith('GetPlayer.')) delete fields[key];
  }
  return fields;
}

function loadLocalCK3(file, options) {
  // A fresh worker owns the input buffer. Only the two resolved records leave it.
  const code = [readCK3Save, calculateCK3Skills, ck3Bindings].map(fn => fn.toString()).join('\n') + '\n' +
    'onmessage = async ({data}) => { try { const save = await readCK3Save(data.file);' +
    'if (data.options?.skillRules) save.attributes = calculateCK3Skills(save, data.options.skillRules);' +
    'postMessage({save, bindings:ck3Bindings(save, data.options)});' +
    '} catch (error) { postMessage({error:error.message}); } };';
  const url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
  const worker = new Worker(url);
  return new Promise((resolve, reject) => {
    worker.onmessage = ({data}) => data.error ? reject(Error(data.error)) : resolve(data);
    worker.onerror = event => reject(Error(event.message || '读取存档失败。'));
    worker.postMessage({file, options});
  }).finally(() => {
    worker.terminate();
    URL.revokeObjectURL(url);
  });
}
