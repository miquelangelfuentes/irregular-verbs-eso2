import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>localStorage.removeItem('verbquest_2eso_data'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{state.soundEnabled=false;navigateTo('pack-detail',{packId:1});});
  async function quiz(correct){
    await page.evaluate(()=>setPackGameMode('quiz'));
    for(let i=0;i<10;i++){
      const index=await page.evaluate(ok=>{const q=state.game.quizQuestions[state.game.quizIndex];return q.options.findIndex(x=>ok?x===q.correctAnswer:x!==q.correctAnswer);},i<correct);
      await page.locator('#quiz-options-container button').nth(index).click();
      await page.locator('#quiz-btn-next').click();
    }
  }
  async function written(correct){
    await page.evaluate(()=>setPackGameMode('type'));
    for(let i=0;i<10;i++){
      const v=await page.evaluate(()=>state.game.typeItems[state.game.typeIndex]);
      await page.locator('#type-input-v2').fill(i<correct?v.v2:'incorrect');
      await page.locator('#type-input-v3').fill(i<correct?v.v3:'incorrect');
      await page.locator('#type-btn-check').click();
      await page.locator('#type-btn-next').click();
    }
  }
  const stars=()=>page.evaluate(()=>state.userStats.packStars[1]||0);
  await quiz(5);assert.equal(await stars(),0);
  await quiz(10);assert.equal(await stars(),1);
  await written(4);assert.equal(await stars(),1);
  await written(8);assert.equal(await stars(),2);
  assert.match(await page.locator('#type-mastery-note').textContent(),/2 de 3/);
  await written(9);assert.equal(await stars(),3);
  assert.match(await page.locator('#type-mastery-note').textContent(),/3 de 3/);
  await quiz(0);assert.equal(await stars(),3);
  await page.reload({waitUntil:'domcontentloaded'});assert.equal(await stars(),3);
  assert.equal(await page.locator('#header-stars').textContent(),'3 / 33');
  await page.evaluate(()=>{navigateTo('pack-detail',{packId:2});setPackGameMode('flashcards');});
  assert.equal(await page.evaluate(()=>state.userStats.packStars[2]||0),0);
  page.once('dialog', d=>d.accept());
  await page.evaluate(()=>resetAllData());
  assert.equal(await page.locator('#header-stars').textContent(),'0 / 33');
  console.log('Browser pack mastery regression passed.');
} finally { await browser.close(); }
