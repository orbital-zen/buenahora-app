/** Read-only audit of source moves, local imports and Docker COPY boundaries. */
import {existsSync,readFileSync,readdirSync,lstatSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const excluded=new Set(['node_modules','.git','.next','.astro','dist','vendor']);
const extensions=['','.ts','.tsx','.astro','.mjs','.js','.json','.css'];
const sourceExtensions=new Set(extensions.slice(1));
const errors=[];
const read=file=>readFileSync(file,'utf8');
function walk(directory){
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    if(excluded.has(entry.name))return [];
    const file=path.join(directory,entry.name);
    if(lstatSync(file).isSymbolicLink()){
      errors.push(`Source symlink requires review: ${path.relative(root,file)}`);return [];
    }
    return entry.isDirectory()?walk(file):[file];
  });
}
function imports(file){
  return [...read(file).matchAll(/(?:from\s*|import\s*\(?|require\s*\()\s*['"]([^'"\n]+)['"]/g)]
    .map(match=>match[1]).filter(target=>target.startsWith('./')||target.startsWith('../')||target.startsWith('@/'));
}
function candidates(file){return extensions.map(ext=>file+ext).concat(extensions.slice(1).map(ext=>path.join(file,'index'+ext)));}
const sourceRoots=['src','services/payload/src','modules'];
const sources=sourceRoots.flatMap(base=>walk(path.join(root,base)))
  .filter(file=>sourceExtensions.has(path.extname(file))&&!file.split(path.sep).includes('tests'));
let importCount=0;
for(const file of sources){
  for(const target of imports(file)){
    importCount++;
    const resolved=target.startsWith('@/')?path.join(root,'src',target.slice(2)):path.resolve(path.dirname(file),target.split('?')[0]);
    if(!candidates(resolved).some(existsSync))errors.push(`Missing import: ${path.relative(root,file)} -> ${target}`);
  }
}
const mapping=read(path.join(root,'docs/architecture/FILE-MAPPING.md'));
const moves=[...mapping.matchAll(/^\| `([^`]+)` \| `([^`]+)` \|/gm)];
for(const [,before,after] of moves){
  if(!existsSync(path.join(root,after)))errors.push(`Missing mapped destination: ${after}`);
  if(existsSync(path.join(root,before)))errors.push(`Old mapped source still present: ${before}`);
}

// Simulate local COPY instructions, excluding dependencies/builds/private environment files.
const stages=new Map();let stage,workdir='/';
for(const raw of read(path.join(root,'Dockerfile')).split('\n')){
  const line=raw.trim();
  const from=line.match(/^FROM\s+\S+\s+AS\s+(\S+)/i);
  if(from){stage=new Map();stages.set(from[1],stage);workdir='/';continue;}
  if(line.startsWith('WORKDIR ')){workdir=path.posix.resolve(workdir,line.slice(8));continue;}
  if(!line.startsWith('COPY '))continue;
  const parts=line.slice(5).split(/\s+/),destination=parts.pop();
  for(const source of parts){
    const absolute=path.join(root,source);
    if(!existsSync(absolute)){errors.push(`Missing Docker COPY source: ${source}`);continue;}
    const directory=lstatSync(absolute).isDirectory();
    const multiple=directory||parts.length>1||destination.endsWith('/');
    for(const file of directory?walk(absolute):[absolute]){
      if(path.basename(file).startsWith('.env')||file.endsWith('.tsbuildinfo'))continue;
      const name=directory?path.relative(absolute,file):multiple?path.basename(file):'';
      const dest=path.posix.resolve(workdir,destination,name);
      stage.set(dest,file);
    }
  }
}
let containerImports=0;
for(const [name,files] of stages){
  for(const [destination,source] of files){
    if(!sourceExtensions.has(path.extname(source))||source.split(path.sep).includes('tests'))continue;
    for(const target of imports(source)){
      // Next creates these declarations during the image build.
      if(path.basename(source)==='next-env.d.ts'&&target.startsWith('./.next/'))continue;
      containerImports++;
      const resolved=target.startsWith('@/')?path.posix.join('/app/src',target.slice(2)):path.posix.resolve(path.posix.dirname(destination),target.split('?')[0]);
      if(!candidates(resolved).some(candidate=>files.has(candidate)))errors.push(`Docker ${name} missing import: ${destination} -> ${target}`);
    }
  }
}
for(const file of ['modules/registry.ts','modules/billing-cl/module.ts','modules/reservations/module.ts','modules/patients/module.ts',
  'modules/patients/client.ts','modules/clinical-records/module.ts','modules/clinical-records/Panel.astro','modules/cash-flow/module.ts','modules/cash-flow/domain.ts','modules/cash-flow/Panel.astro','modules/cash-flow/client.ts','modules/billing-cl/engine.php','modules/billing-cl/tests/fixture.php','modules/billing-cl/tests/fixtures.php']){
  if(!existsSync(path.join(root,file)))errors.push(`Missing module file: ${file}`);
}
const inventory=path.join(root,'docs/history/orbital/INVENTARIO-MODULO-RESERVAS.json');
if(!existsSync(inventory))errors.push('Missing archived booking inventory');
const result={sourceFiles:sources.length,localImports:importCount,mappedMoves:moves.length,
  dockerStages:[...stages.keys()],containerImports,errors};
console.log(JSON.stringify(result,null,2));
if(errors.length)process.exitCode=1;
