import json, sys, urllib.request, pathlib
M = pathlib.Path('/home/core/projects/tmc-app/manifests/minecraft')
API = 'https://api.adoptium.net/v3/assets/latest/{v}/hotspot?image_type={img}&os={os}&architecture={arch}&vendor=eclipse'
PLAT = {'windows-x64': ('windows','x64','bin/java.exe'), 'linux-x64': ('linux','x64','bin/java'),
        'linux-arm64': ('linux','aarch64','bin/java'), 'macos-x64': ('mac','x64','Contents/Home/bin/java'),
        'macos-arm64': ('mac','aarch64','Contents/Home/bin/java')}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'seed-gen'})))
runtimes = []
for major in ['8','16','17','21','25']:
    arts, entry, label = [], {}, None
    for plat,(os_,arch,exe) in PLAT.items():
        a = None
        for img in ('jre','jdk'):
            r = get(API.format(v=major,img=img,os=os_,arch=arch))
            if r: a = r[0]; break
        if not a: print('missing', major, plat, file=sys.stderr); continue
        p = a['binary']['package']
        label = label or 'Temurin ' + a['release_name'].replace('jdk-','').replace('jdk','')
        entry[plat] = exe
        arts.append({'key':'runtime','platform':plat,'url':p['link'],'sha256':p['checksum'],'size':p['size']})
    runtimes.append({'kind':'java','major':major,'vendorLabel':label,'entry':entry,'stripSingleRoot':True,'status':'PUBLISHED','artifacts':arts})
loaders = [
 ('forge','Forge','Forge mod loader.','https://files.minecraftforge.net',1),
 ('neoforge','NeoForge','NeoForge mod loader, the continuation of Forge.','https://neoforged.net',2),
 ('fabric','Fabric','Lightweight modular mod loader.','https://fabricmc.net',3),
 ('quilt','Quilt','Fabric-compatible mod loader.','https://quiltmc.org',4)]
seed = {
 'schemaVersion': 1, 'kind': 'catalog-seed', 'app': 'minecraft',
 'loaders': [{'key':k,'name':n,'description':d,'homepage':h,'sides':'BOTH','position':pos,
              'manifestKey':f'minecraft/loader/{k}','customVersions':True,'status':'PUBLISHED',
              'onlineNote':'Some servers refuse modified clients.'} for k,n,d,h,pos in loaders],
 'runtimes': runtimes,
 'manifests': [json.loads((M/'version.manifest.json').read_text())] + [json.loads((M/'loaders'/f'{k}.manifest.json').read_text()) for k,*_ in loaders],
 'signatures': {p.name[:-len('.manifest.json.sig')]: json.loads(p.read_text()) for p in (M/'loaders').glob('*.sig')},
 'sync': {'stableMode': 'latest-patch-per-minor', 'stableWindow': 0, 'experimentalWindow': 0, 'loaderVersionWindow': 10},
}
for m in seed['manifests']: m.pop('$schema', None)
out = pathlib.Path(sys.argv[1]); out.write_text(json.dumps(seed, indent=2)+'\n'); print('wrote', out, out.stat().st_size)
