import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('public',{recursive:true});
await mkdir('fonctions',{recursive:true});
for (const f of ['index.html','style.css','app.mjs','contenu.mjs']) await copyFile(f,'public/'+f);
await copyFile('classement.mjs','fonctions/classement.mjs');
