const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
process.chdir(__dirname);
esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['src/main.js'],outfile:'world.js',bundle:true,minify:true,legalComments:'eof',target:'es2020'});
const read=f=>fs.readFileSync(f,'utf8');
const single=read('index.html')
 .replace('<link rel="stylesheet" href="silk.css">',()=>'<style>'+read('silk.css')+'</style>')
 .replace('<script src="world.js"></script>',()=>'<script>'+read('world.js').replace(/<\/script/gi,'<\\/script')+'</script>');
const complete=single.replace('</body>',()=>'\n<!--\nThree.js\n'+read('node_modules/three/LICENSE')+'\n-->\n</body>');
const root=path.resolve(__dirname,'..');
const entry=path.join(root,'index.html');
if(fs.existsSync(entry)&&!fs.readFileSync(entry,'utf8').includes('鱼跃龙门 · 岁华灯境')){
 const backup=path.join(root,'灯会旧版.html');
 fs.copyFileSync(entry,backup,fs.constants.COPYFILE_EXCL);
}
fs.writeFileSync(entry,complete,'utf8');
console.log(entry,Buffer.byteLength(complete));
