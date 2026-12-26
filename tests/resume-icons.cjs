/* Every actual My group and subitem must expose a non-empty shared SVG fragment. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const window={},ctx=vm.createContext({window,ResumeData:{owner:()=>null},localStorage:{getItem:()=>null}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','resume-me.js'),'utf8'),ctx);
const menu=window.GoldySharedHomeMenu;
const counts={settings:5,account:5,backup:3,ai:4,security:2,angel:4};
let total=0;
for(const [group,z,en] of menu.rows){
  assert.ok(menu.icons[group],group); assert.ok(z&&en);
  menu.open(group);assert.equal(menu.activeGroup,group);assert.equal(menu.lowerRows.length,counts[group]);
  for(const [id,zh,english] of menu.lowerRows){
    const icon=menu.icons[id];assert.ok(zh&&english,id);assert.match(icon,/<(?:path|circle|rect)\b/,id);assert.doesNotMatch(icon,/<script\b|\b(?:onload|onclick)=/i,id);
    menu.open(id);assert.equal(menu.selectedSub,id);total++;
  }
}
assert.equal(total,23);assert.notEqual(menu.icons['angel-select'],menu.icons.pet);assert.notEqual(menu.icons.pet,menu.icons.dress);
console.log('PASS: six groups, 23 bilingual secondary items, shared icon fragments and selection');
