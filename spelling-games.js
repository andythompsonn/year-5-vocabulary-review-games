(() => {
  const root = document.querySelector('[data-spelling-game]'); if (!root) return;
  try {
  const shuffle = a => [...a].sort(() => Math.random() - .5);
  const bank = () => { const words = window.VocabularyLibrary && window.VocabularyLibrary.selectedWords ? window.VocabularyLibrary.selectedWords() : []; return words.length ? shuffle(words) : ['planet','library','puzzle','blanket']; };
  const shell = (tag,title,copy,play) => `<div class="game-top"><p class="game-number">${tag}</p><h1>${title}</h1><p>${copy}</p></div><div class="game-play-area">${play}</div>`;
  const feedback = (ok,text) => `<p class="game-feedback ${ok ? 'good':'nope'}" role="status">${text}</p>`;
  const flashAnswer = (button, correct) => { if (window.ScoreTracker) correct ? window.ScoreTracker.correct() : window.ScoreTracker.incorrect(); button.classList.remove('answer-correct','answer-incorrect'); void button.offsetWidth; button.classList.add(correct ? 'answer-correct' : 'answer-incorrect'); setTimeout(() => button.classList.remove('answer-correct','answer-incorrect'), 1000); };
  const mix = word => shuffle(word.toUpperCase().split(''));
  function wordsearch(){
    const words = bank().slice(0,20).map(word => ({label:word, value:word.replace(/[^a-z]/gi,'').toUpperCase()})).filter(word => word.value.length > 1);
    const size = Math.max(16, ...words.map(word => word.value.length));
    const grid = Array.from({length:size}, () => Array(size).fill(''));
    const placed = [];
    const directions = [[0,1],[1,0],[1,1],[1,-1]];
    words.sort((a,b) => b.value.length-a.value.length).forEach(word => {
      for(let attempt=0;attempt<900;attempt++){
        const [dr,dc] = directions[Math.floor(Math.random()*directions.length)];
        const row = Math.floor(Math.random()*size), col = Math.floor(Math.random()*size);
        const endRow=row+(word.value.length-1)*dr,endCol=col+(word.value.length-1)*dc;
        if(endRow<0||endRow>=size||endCol<0||endCol>=size) continue;
        if([...word.value].every((letter,index)=>!grid[row+index*dr][col+index*dc]||grid[row+index*dr][col+index*dc]===letter)){
          [...word.value].forEach((letter,index)=>grid[row+index*dr][col+index*dc]=letter);
          placed.push({...word,row,col,dr,dc}); break;
        }
      }
    });
    for(let r=0;r<size;r++) for(let c=0;c<size;c++) if(!grid[r][c]) grid[r][c]='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random()*26)];
    let picks=[], found=new Set();
    const render=()=>{root.innerHTML=shell('Game 1 · Word Search','Find the hidden words','Tap the first and last letter of a word. Find up to 20 selected words.',`<div class="score-line">Found ${found.size} of ${placed.length} words</div><button class="game-action secondary word-search-new" data-new>New grid</button><div class="word-search-layout"><div class="word-search-grid" style="--grid-size:${size}">${grid.flatMap((row,r)=>row.map((letter,c)=>`<button class="word-search-cell" data-r="${r}" data-c="${c}">${letter}</button>`)).join('')}</div><div class="word-search-list">${placed.map(word=>`<span data-word="${word.value}" class="${found.has(word.value)?'found':''}">${word.label}</span>`).join('')}</div></div><div class="feedback"></div>`);root.querySelectorAll('.word-search-cell').forEach(button=>button.addEventListener('click',()=>chooseCell(Number(button.dataset.r),Number(button.dataset.c))));root.querySelector('[data-new]').onclick=wordsearch};
    const chooseCell=(row,col)=>{picks.push([row,col]);if(picks.length===1){root.querySelector(`[data-r="${row}"][data-c="${col}"]`).classList.add('selected');return}const [[r1,c1],[r2,c2]]=picks;const dr=Math.sign(r2-r1),dc=Math.sign(c2-c1),straight=(dr===0||dc===0||Math.abs(r2-r1)===Math.abs(c2-c1));let chosen='';if(straight){for(let r=r1,c=c1;;r+=dr,c+=dc){chosen+=grid[r][c];if(r===r2&&c===c2)break}}const match=placed.find(word=>!found.has(word.value)&&(word.value===chosen||word.value===chosen.split('').reverse().join('')));const feedbackBox=root.querySelector('.feedback');if(match){found.add(match.value);feedbackBox.innerHTML=feedback(true,found.size===placed.length?'You found every word! 🎉':'Great find!');render()}else{feedbackBox.innerHTML=feedback(false,'That is not one of the hidden words. Try again.');picks=[];root.querySelectorAll('.word-search-cell.selected').forEach(cell=>cell.classList.remove('selected'))}picks=[]};
    render();
  }
  function scramble(){const words=bank();let i=0,pick=[];const draw=()=>{let word=words[i],tiles=mix(word);root.innerHTML=shell('Game 1 · Letter Mixer','Unscramble the word','Tap the letter tiles in the correct order.',`<div class="score-line">Word ${i+1} of ${words.length}</div><div class="answer-slots"></div><div class="letter-tiles">${tiles.map((x,n)=>`<button class="letter-tile" data-x="${x}" data-n="${n}">${x}</button>`).join('')}</div><div class="game-actions"><button class="game-action secondary" data-reset>Start over</button><button class="game-action" data-check>Check word</button></div><div class="feedback"></div>`);let slots=root.querySelector('.answer-slots');root.querySelectorAll('.letter-tile').forEach(b=>b.onclick=()=>{b.disabled=true;pick.push(b.dataset.x);slots.innerHTML=pick.map(x=>`<span>${x}</span>`).join('')});root.querySelector('[data-reset]').onclick=()=>{pick=[];draw()};root.querySelector('[data-check]').onclick=()=>{let ok=pick.join('')===word.toUpperCase(),f=root.querySelector('.feedback');if(!ok){f.innerHTML=feedback(false,'Try again — you can do it!');return}f.innerHTML=feedback(true,i===words.length-1?'You mixed every selected word perfectly! 🎉':'Correct! Next word coming up…');if(i<words.length-1)setTimeout(()=>{i++;pick=[];draw()},800)}};draw()}
  function wordsearchDrag(){
    const words=bank().slice(0,10).map(label=>({label,value:label.replace(/[^a-z]/gi,'').toUpperCase()})).filter(word=>word.value.length>1),size=Math.max(16,...words.map(word=>word.value.length)),grid=Array.from({length:size},()=>Array(size).fill('')),placed=[],directions=[[0,1],[1,0],[1,1],[1,-1]];
    words.sort((a,b)=>b.value.length-a.value.length).forEach(word=>{for(let tries=0;tries<900;tries++){const [dr,dc]=directions[Math.floor(Math.random()*directions.length)],row=Math.floor(Math.random()*size),col=Math.floor(Math.random()*size),er=row+(word.value.length-1)*dr,ec=col+(word.value.length-1)*dc;if(er<0||er>=size||ec<0||ec>=size)continue;if([...word.value].every((letter,i)=>!grid[row+i*dr][col+i*dc]||grid[row+i*dr][col+i*dc]===letter)){[...word.value].forEach((letter,i)=>grid[row+i*dr][col+i*dc]=letter);placed.push({...word,row,col,dr,dc});break}}});
    for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(!grid[r][c])grid[r][c]='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random()*26)];let found=new Set(),start=null,end=null,dragging=false;
    const render=()=>{root.innerHTML=shell('Game 1 · Word Search','Find the hidden words','Drag from the first to the last letter. Words may go across, down, or diagonally.',`<div class="score-line">Found ${found.size} of ${placed.length} words</div><button class="game-action secondary word-search-new" data-new>New grid</button><div class="word-search-layout"><div class="word-search-grid" style="--grid-size:${size}"><svg class="word-search-line" aria-hidden="true"><line></line></svg>${grid.flatMap((row,r)=>row.map((letter,c)=>`<button class="word-search-cell" data-r="${r}" data-c="${c}">${letter}</button>`)).join('')}</div><div class="word-search-list">${placed.map(word=>`<span data-word="${word.value}" class="${found.has(word.value)?'found':''}">${word.label}</span>`).join('')}</div></div><div class="feedback"></div>`);const board=root.querySelector('.word-search-grid'),line=board.querySelector('line'),cellAt=event=>document.elementFromPoint(event.clientX,event.clientY)?.closest('.word-search-cell');const updateLine=()=>{if(!start||!end)return;const a=board.querySelector(`[data-r="${start[0]}"][data-c="${start[1]}"]`).getBoundingClientRect(),b=board.querySelector(`[data-r="${end[0]}"][data-c="${end[1]}"]`).getBoundingClientRect(),box=board.getBoundingClientRect();line.setAttribute('x1',a.left+a.width/2-box.left);line.setAttribute('y1',a.top+a.height/2-box.top);line.setAttribute('x2',b.left+b.width/2-box.left);line.setAttribute('y2',b.top+b.height/2-box.top);line.parentElement.classList.add('visible')};const finish=()=>{if(!start||!end)return;const [r1,c1]=start,[r2,c2]=end,dr=Math.sign(r2-r1),dc=Math.sign(c2-c1),straight=dr===0||dc===0||Math.abs(r2-r1)===Math.abs(c2-c1);let picked='';if(straight)for(let r=r1,c=c1;;r+=dr,c+=dc){picked+=grid[r][c];if(r===r2&&c===c2)break}const match=placed.find(word=>!found.has(word.value)&&(word.value===picked||word.value===picked.split('').reverse().join('')));if(match){found.add(match.value);root.querySelector(`.word-search-list [data-word="${match.value}"]`)?.classList.add("found");const saved=line.cloneNode();saved.classList.add("found-line");line.parentElement.append(saved);root.querySelector('.feedback').innerHTML=feedback(true,'Great find!')}else{root.querySelector('.feedback').innerHTML=feedback(false,'Try another line.');setTimeout(()=>line.parentElement.classList.remove('visible'),450)}start=end=null;dragging=false;line.parentElement.classList.remove('visible')};board.addEventListener('pointerdown',event=>{const cell=cellAt(event);if(!cell)return;event.preventDefault();start=end=[Number(cell.dataset.r),Number(cell.dataset.c)];dragging=true;board.setPointerCapture(event.pointerId);updateLine()});board.addEventListener('pointermove',event=>{if(!dragging)return;const cell=cellAt(event);if(cell){end=[Number(cell.dataset.r),Number(cell.dataset.c)];updateLine()}});board.addEventListener('pointerup',finish);board.addEventListener('pointercancel',()=>{start=end=null;dragging=false;line.parentElement.classList.remove('visible')});root.querySelector('[data-new]').onclick=wordsearchDrag};render();
  }
  function missing(){const rounds=bank().filter(w=>w.length>2).map(word=>{let n=1+Math.floor(Math.random()*(word.length-2)),right=word[n].toUpperCase(),letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(x=>x!==right);return [word.toUpperCase(),n,shuffle([right,...shuffle(letters).slice(0,2)])]});let i=0;const draw=()=>{let [word,blank,choices]=rounds[i],show=word.split('').map((x,n)=>n===blank?'_':x).join(' ');root.innerHTML=shell('Game 2 · Missing Letter','Find the missing letter','Choose the letter that completes the selected word.',`<div class="score-line">Round ${i+1} of ${rounds.length}</div><div class="word-gap">${show}</div><div class="choice-row">${choices.map(x=>`<button class="choice-button" data-x="${x}">${x}</button>`).join('')}</div><div class="feedback"></div>`);root.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{let f=root.querySelector('.feedback');if(b.dataset.x!==word[blank]){flashAnswer(b,false);f.innerHTML=feedback(false,'Not quite — look at the word again.');return}flashAnswer(b,true);root.querySelector('.word-gap').textContent=word.split('').join(' ');f.innerHTML=feedback(true,i===rounds.length-1?'Fantastic spelling detective work! 🔎':'That is the right letter!');if(i<rounds.length-1)setTimeout(()=>{i++;draw()},800)})};draw()}
  function sprint(){
    const words=bank(); let i=0;
    const draw=()=>{
      const word=words[i];
      root.innerHTML=shell('Game 3 · Spell Sprint','Look, cover, type!','Study the word for a moment, then type it from memory.',`<div class="score-line">Challenge ${i+1} of ${words.length}</div><div class="memory-word" data-word>${word}</div><button class="game-action secondary" data-hide>Hide word</button><label class="spell-label" for="spell-input">Your spelling</label><input id="spell-input" class="spell-input" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type your answer"><div class="game-actions"><button class="game-action" data-check>Check spelling</button></div><div class="feedback"></div>`);
      const input=root.querySelector('#spell-input'), wordBox=root.querySelector('[data-word]'), toggleButton=root.querySelector('[data-hide]'), checkButton=root.querySelector('[data-check]'), feedbackBox=root.querySelector('.feedback');
      const hiddenWord='*'.repeat((word.match(/[a-z]/gi) || []).length);
      let shown=true;
      const setWordVisibility=show=>{ shown=show; wordBox.textContent=show ? word : hiddenWord; toggleButton.textContent=show ? 'Hide word' : 'Show word'; };
      const check=()=>{
        if(input.disabled) return;
        if(input.value.trim().toLowerCase()===word.toLowerCase()){
          feedbackBox.innerHTML=feedback(true,i===words.length-1?'You finished the Spell Sprint! 🏁':'Spelled perfectly!');
          if(i<words.length-1)setTimeout(()=>{i++;draw()},850);
          return;
        }
        input.disabled=true; checkButton.disabled=true; setWordVisibility(true);
        let seconds=4; feedbackBox.innerHTML=feedback(false,`Look again — ${seconds} seconds left.`);
        const timer=setInterval(()=>{seconds--; if(seconds>0) feedbackBox.innerHTML=feedback(false,`Look again — ${seconds} seconds left.`);},1000);
        setTimeout(()=>{clearInterval(timer); setWordVisibility(false); input.value=''; input.disabled=false; checkButton.disabled=false; feedbackBox.innerHTML='<p class="game-feedback">Now try spelling it again.</p>'; input.focus();},4000);
      };
      toggleButton.onclick=()=>setWordVisibility(!shown);
      input.oninput=()=>{ if(input.value && shown) setWordVisibility(false); };
      checkButton.onclick=check; input.onkeydown=event=>{if(event.key==='Enter')check()};
    };
    draw();
  }
  function choose(){
    const words=bank(); let i=0;
    // Wrong choices keep exactly the same letters. Only two nearby letters trade places.
    const closeMixes=word=>{
      const letters=[...word], positions=letters.map((letter,index)=>/[a-z]/i.test(letter)?index:-1).filter(index=>index>=0), variants=new Set();
      const swap=(first,second)=>{const copy=[...letters];[copy[first],copy[second]]=[copy[second],copy[first]];const candidate=copy.join('');if(candidate.toLowerCase()!==word.toLowerCase())variants.add(candidate);};
      for(let gap=1;gap<positions.length&&variants.size<3;gap++) for(let start=0;start+gap<positions.length&&variants.size<3;start++) swap(positions[start],positions[start+gap]);
      return [...variants].slice(0,3);
    };
    const draw=()=>{
      const word=words[i], mistakes=closeMixes(word), options=shuffle([word,...mistakes]);
      root.innerHTML=shell('Game 4 · Word Wizard','Spot the correct spelling','Only one selected word is spelled correctly. Choose it!',`<div class="score-line">Question ${i+1} of ${words.length}</div><div class="spell-choices">${options.map(x=>`<button class="word-choice" data-x="${x}">${x}</button>`).join('')}</div><div class="feedback"></div>`);
      root.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{let f=root.querySelector('.feedback');if(b.dataset.x!==word){flashAnswer(b,false);f.innerHTML=feedback(false,'That one has a sneaky spelling mistake.');return}flashAnswer(b,true);b.classList.add('right');f.innerHTML=feedback(true,i===words.length-1?'You are a spelling wizard! 🪄':'You found the correct spelling!');if(i<words.length-1)setTimeout(()=>{i++;draw()},800)});
    };
    draw();
  }
  ({wordsearch:wordsearchDrag,scramble,missing,sprint,choose}[root.dataset.spellingGame]||wordsearchDrag)();
  } catch (error) {
    root.innerHTML = '<p class="game-feedback nope">This game could not load. Refresh the page and try again.</p>';
    console.error('Spelling game error:', error);
  }
})();
