export const assistantEntities=[
  {kind:'nota',label:'Notas'},
  {kind:'tarea',label:'Tareas'},
  {kind:'espacio',label:'Espacios'},
  {kind:'evento',label:'Eventos'},
  {kind:'recordatorio',label:'Recordatorios'},
] as const;
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^@/,'').trim();
const simplify=(value:string)=>value.replace(/(.)\1+/g,'$1');

// Damerau-Levenshtein also counts swapped adjacent letters as one typo.
function distance(a:string,b:string){
  const rows=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
  for(let i=0;i<=a.length;i++)rows[i][0]=i;
  for(let j=0;j<=b.length;j++)rows[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+Number(a[i-1]!==b[j-1]));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1);
  }
  return rows[a.length][b.length];
}

export function entitySuggestions(query:string,fuzzy=true){
  const value=simplify(normalize(query));
  if(!value||value.length>24||!/^[a-z]+$/.test(value))return [];
  const ranked=assistantEntities.map(entity=>{
    const aliases=[entity.kind,normalize(entity.label)].map(simplify);
    if(aliases.some(alias=>alias.startsWith(value)))return {entity,score:0};
    // Short prefixes stay exact so people mentions do not become random categories.
    if(!fuzzy||value.length<4)return {entity,score:Infinity};
    const limit=value.length>=8?2:1;
    let score=Infinity;
    for(const alias of aliases){
      for(const length of [value.length-1,value.length,value.length+1,alias.length]){
        if(length<4||length>alias.length)continue;
        const candidate=alias.slice(0,length);
        const edits=distance(value,candidate);
        if(edits<=limit)score=Math.min(score,edits);
      }
    }
    return {entity,score};
  }).filter(match=>Number.isFinite(match.score)).sort((a,b)=>a.score-b.score);
  const best=ranked[0]?.score;
  return ranked.filter(match=>match.score===best).map(match=>match.entity);
}
