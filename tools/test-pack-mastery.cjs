const fs = require('node:fs');
function runMasteryTests(app, assert) {
  const nodes = new Map(), storage = new Map();
  const element = id => {
    if (!nodes.has(id)) nodes.set(id, { innerHTML: '', textContent: '', value: '', disabled: false, classList: {add(){},remove(){}}, setAttribute(){}, focus(){} });
    return nodes.get(id);
  };
  const doc = {getElementById: element, addEventListener(){}, querySelectorAll(){return []}};
  const local = {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  const api = new Function('document','window','localStorage','confirm',app + '\nreturn {state,calculatePackStars,recordPackResult,loadUserStats,saveUserStats,resetAllData,initTypeGame,checkTypeAnswer,nextTypeItem,finishQuiz,nextQuizQuestion,renderTypeItem};')(doc,{addEventListener(){}},local,()=>false);
  const {state,calculatePackStars,recordPackResult,loadUserStats,checkTypeAnswer,nextTypeItem,finishQuiz,nextQuizQuestion,renderTypeItem}=api;
  state.soundEnabled=false;
  let combinations=0;
  for (const n of [8,10]) for(let q=0;q<=n;q++) for(let w=0;w<=n;w++){
    const expected=q/n>=.9&&w/n>=.9?3:q/n>=.8&&w/n>=.8?2:q/n>=.6||w/n>=.6?1:0;
    assert(calculatePackStars(Math.round(q*100/n),Math.round(w*100/n))===expected,'thresholds '+n+'/'+q+'/'+w);combinations++;
  }
  const stats=()=>state.userStats;
  const key='verbquest_2eso_data';
  storage.set(key,JSON.stringify({packStars:{1:3,2:3,3:2,99:3},packQuizScores:{1:100,2:80,3:90,99:100},packTypeScores:{2:80,3:90},checkpointBadges:{1:true},speedrunHighScore:12}));
  loadUserStats();
  assert(JSON.stringify(stats().packStars)==='{"1":1,"2":2,"3":3}','migration');
  assert(stats().checkpointBadges[1]&&stats().speedrunHighScore===12,'other progress preserved');
  assert(recordPackResult(1,'type',9,10)===3,'quiz then written');
  assert(recordPackResult(1,'quiz',0,10)===3,'lower attempt');
  assert(recordPackResult(4,'type',6,10)===1,'written first');
  assert(recordPackResult(4,'quiz',8,10)===1,'both required');
  assert(recordPackResult(4,'type',8,10)===2,'second star');
  assert(recordPackResult(4,'type',9,10)===2,'90 on only one');
  assert(recordPackResult(4,'quiz',9,10)===3,'third star');
  assert(recordPackResult(11,'quiz',7,8)===1,'last pack 87.5');
  assert(recordPackResult(11,'type',7,8)===2,'last pack two stars');
  assert(recordPackResult(11,'quiz',8,8)===2,'last pack one perfect');
  assert(recordPackResult(11,'type',8,8)===3,'last pack both perfect');
  assert(recordPackResult(11,'type',9,8)===null&&recordPackResult(1,'quiz',10,8)===null&&recordPackResult(12,'quiz',10,10)===null,'invalid results');
  state.activePackId=5;
  state.game.quizQuestions=Array(10).fill({});state.game.quizScore=10;state.game.quizIndex=10;state.game.quizAnswered=true;
  finishQuiz();assert(stats().packStars[5]===1,'real finishQuiz');
  assert(element('quiz-mastery-note').textContent.includes('1 estrella'),'quiz message');
  nextQuizQuestion();assert(state.game.quizIndex===10,'no duplicate next quiz');
  const verb={v1:'go',v2:'went',v3:'gone'};
  state.game.typeItems=Array(10).fill(verb);state.game.typeIndex=0;state.game.typeScore=0;state.game.typeAnswered=false;state.game.typeFinished=false;
  nextTypeItem();assert(state.game.typeIndex===0,'cannot skip written');
  element('type-input-v2').value='went';element('type-input-v3').value='gone';
  checkTypeAnswer();checkTypeAnswer();assert(state.game.typeScore===1,'duplicate answer blocked');
  assert(element('type-input-v2').disabled,'answered input locked');
  state.game.typeIndex=10;state.game.typeScore=4;renderTypeItem();
  assert(element('type-mastery-note').textContent.includes('1 estrella'),'first written note');
  state.game.typeFinished=false;state.game.typeScore=10;renderTypeItem();
  assert(stats().packStars[5]===3&&element('type-mastery-note').textContent.includes('3 de 3'),'updated note');
  assert(element('type-final-best').textContent.includes('100%'),'best displayed');
  nextTypeItem();assert(state.game.typeIndex===10,'no duplicate next written');
  loadUserStats();assert(stats().packStars[5]===3,'reload retains valid score');
  return combinations;
}
const count = runMasteryTests(fs.readFileSync('app.js','utf8'), (ok, message) => {if(!ok) throw Error(message);});
console.log(count + ' score combinations and mastery integration checks passed.');
