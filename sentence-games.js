(() => {
  const root = document.querySelector('[data-sentence-game]');
  if (!root) return;
  try {
  const shuffle = items => [...items].sort(() => Math.random() - .5);
  const words = shuffle(window.VocabularyLibrary?.selectedWords() || ['heritage', 'tradition', 'knapsack']);
  const mode = root.dataset.sentenceGame;
  const names = { trail:'Sentence Trail', puzzle:'Sentence Puzzle', 'truth-lies':'One Truth, Two Lies', challenge:'Sentence Challenge' };
  const number = { trail:9, puzzle:10, 'truth-lies':11, challenge:12 };
  const flashAnswer = (button, correct) => { if (window.ScoreTracker) correct ? window.ScoreTracker.correct() : window.ScoreTracker.incorrect(); button.classList.remove('answer-correct','answer-incorrect'); void button.offsetWidth; button.classList.add(correct ? 'answer-correct' : 'answer-incorrect'); setTimeout(() => button.classList.remove('answer-correct','answer-incorrect'), 1000); };
  let index = 0;
  const tidy = tokens => tokens.join(' ').replace(/\s+([,.!?])/g, '$1');
  const grammarValid = cards => {
    const tokens = cards.join(' ').match(/[A-Za-z]+(?:'[A-Za-z]+)?|[,.!?]/g) || cards;
    const hasEndPunctuation = /^[.!?]$/.test(tokens.at(-1) || '');
    const wordsOnly = tokens.filter(token => !/^[,.!?]$/.test(token));
    const lower = wordsOnly.map(token => token.toLowerCase());
    const verbs = new Set(['am','are','is','was','were','be','been','being','have','has','had','do','does','did','can','could','will','would','should','may','might','must','go','goes','went','make','made','take','took','put','held','hold','wear','wore','showed','show','learned','learn','built','build','became','become','helped','help','found','find','walked','walk','gave','give','tied','tie','measured','measure','repaired','repair','chose','choose','began','begin']);
    const starters = new Set(['and','but','or','because','of','to','with','in','on','at','for','from','by']);
    const joiners = new Set(['and','but','or','because','of','to','with','in','on','at','for','from','by']);
    const hasVerb = lower.some(token => verbs.has(token) || /(?:ed|ing)$/.test(token));
    const hasBadPair = lower.some((token, position) => (['a','an','the','to','with','in','on','at','for','from','by'].includes(token) && (!lower[position + 1] || joiners.has(lower[position + 1]))));
    return tokens.length > 2 && /^[A-Z]/.test(wordsOnly[0] || '') && hasEndPunctuation && !starters.has(lower[0]) && !joiners.has(lower.at(-1)) && hasVerb && !hasBadPair;
  };
  const drawTrail = () => {
    const word = words[index];
    const sentence = window.VocabularyLibrary?.details(word).sentence || word;
    const answerWords = (sentence.match(/[A-Za-z]+(?:'[A-Za-z]+)?|[,.!?]/g) || [sentence]).reduce((tiles, token) => {
      if (/^[,.!?]$/.test(token) && tiles.length) tiles[tiles.length - 1] += token;
      else tiles.push(token);
      return tiles;
    }, []);
    const wordsPerCard = Math.max(1, Math.ceil(answerWords.length / 7));
    const answer = Array.from({ length: Math.ceil(answerWords.length / wordsPerCard) }, (_, card) => answerWords.slice(card * wordsPerCard, (card + 1) * wordsPerCard).join(' '));
    let bank = shuffle(answer), built = [];
    if (bank.every((tile, position) => tile === answer[position]) && bank.length > 1) bank = [...bank.slice(1), bank[0]];
    const render = () => {
      const tile = (value, position, zone) => `<button type="button" draggable="true" class="sentence-tile" data-zone="${zone}" data-position="${position}">${value}</button>`;
      root.innerHTML = `<div class="game-top"><p class="game-number">Game 9 · Sentence Trail</p><h1>Sentence Trail</h1><p>Click or drag word tiles to rebuild the sentence.</p></div><div class="game-play-area sentence-trail-area"><div class="score-line">Sentence ${index + 1} of ${words.length}</div><div class="sentence-builder sentence-drop-zone" data-zone="sentence">${built.length ? built.map((value, position) => tile(value, position, 'sentence')).join('') : '<p>Tap words below to build your sentence here.</p>'}</div><div class="sentence-tiles sentence-drop-zone" data-zone="bank">${bank.map((value, position) => tile(value, position, 'bank')).join('')}</div><div class="sentence-trail-actions"><button type="button" class="game-action check-sentence">Check answer</button><button type="button" class="game-action secondary reshuffle-sentence">Mix again</button></div><div class="feedback"></div></div>`;
      const tileButtons = [...root.querySelectorAll('.sentence-tile')];
      let dragging = null;
      let touchStart = null, ignoreClick = false;
      let answerChecked = false;
      const moveTile = (fromZone, fromPosition, toZone, toPosition) => {
        const source = fromZone === 'sentence' ? built : bank;
        const destination = toZone === 'sentence' ? built : bank;
        if (fromPosition < 0) return;
        const [moved] = source.splice(fromPosition, 1);
        const insertAt = Math.max(0, Math.min(toPosition, destination.length));
        destination.splice(insertAt, 0, moved); render();
      };
      tileButtons.forEach(button => {
        button.addEventListener('click', () => {
          if (ignoreClick) { ignoreClick = false; return; }
          moveTile(button.dataset.zone, Number(button.dataset.position), button.dataset.zone === 'bank' ? 'sentence' : 'bank', button.dataset.zone === 'bank' ? built.length : bank.length);
        });
        button.addEventListener('dragstart', event => { dragging = { zone: button.dataset.zone, position: Number(button.dataset.position) }; event.dataTransfer.setData('text/plain', JSON.stringify(dragging)); button.classList.add('dragging'); });
        button.addEventListener('dragend', () => button.classList.remove('dragging'));
        button.addEventListener('dragover', event => event.preventDefault());
        button.addEventListener('drop', event => { event.preventDefault(); const source = JSON.parse(event.dataTransfer.getData('text/plain')); moveTile(source.zone, source.position, button.dataset.zone, Number(button.dataset.position)); });
        button.addEventListener('pointerdown', event => {
          if (event.pointerType === 'mouse') return;
          dragging = { zone: button.dataset.zone, position: Number(button.dataset.position) }; touchStart = { x:event.clientX, y:event.clientY }; button.classList.add('dragging'); button.setPointerCapture(event.pointerId);
        });
        button.addEventListener('pointerup', event => {
          if (event.pointerType === 'mouse' || dragging === null) return;
          const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.sentence-tile, .sentence-drop-zone');
          const destinationZone = target?.dataset.zone || dragging.zone;
          const destinationPosition = target?.classList.contains('sentence-tile') ? Number(target.dataset.position) : (destinationZone === 'sentence' ? built.length : bank.length);
          const wasTap = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) < 10;
          button.classList.remove('dragging'); ignoreClick = true;
          if (wasTap) moveTile(dragging.zone, dragging.position, dragging.zone === 'bank' ? 'sentence' : 'bank', dragging.zone === 'bank' ? built.length : bank.length);
          else moveTile(dragging.zone, dragging.position, destinationZone, destinationPosition);
          dragging = null;
        });
      });
      root.querySelectorAll('.sentence-drop-zone').forEach(zone => {
        zone.addEventListener('dragover', event => event.preventDefault());
        zone.addEventListener('drop', event => { event.preventDefault(); const source = JSON.parse(event.dataTransfer.getData('text/plain')); moveTile(source.zone, source.position, zone.dataset.zone, zone.dataset.zone === 'sentence' ? built.length : bank.length); });
      });
      const secondaryButton = root.querySelector('.reshuffle-sentence');
      secondaryButton.addEventListener('click', () => {
        if (answerChecked) { index = (index + 1) % words.length; drawTrail(); return; }
        bank = shuffle([...bank, ...built]); built = []; render();
      });
      root.querySelector('.check-sentence').addEventListener('click', () => {
        const feedback = root.querySelector('.feedback');
        const exact = tidy(built) === tidy(answer);
        const validAlternative = built.length === answer.length && grammarValid(built);
        root.querySelectorAll('.sentence-builder .sentence-tile').forEach((button, position) => {
          const correct = validAlternative || built[position] === answer[position];
          button.classList.toggle('correct-order', correct);
          button.classList.toggle('incorrect-order', !correct);
        });
        answerChecked = true; secondaryButton.textContent = 'Next sentence';
        if (!exact && !validAlternative) { if (window.ScoreTracker) window.ScoreTracker.incorrect(); feedback.innerHTML = '<p class="game-feedback nope">Green tiles are in the right place. Blue tiles need moving. Choose Next sentence for a new challenge.</p>'; return; }
        if (window.ScoreTracker) window.ScoreTracker.correct();
        feedback.innerHTML = `<p class="game-feedback good">${exact ? 'Correct!' : 'Great grammar — that sentence also works!'} “${tidy(built)}”</p>`;
      });
    };
    render();
  };
  // Each word receives a bank of 1,000 varied but deliberately incorrect uses.
  // Every lie contains the exact vocabulary word for the current round.
  const fakeNames = ['Mia','Leo','Jia','Ben','Sofia','Noah','Anya','Wei','Sam','Lina'];
  // Twenty different settings × ten characters × five incorrect uses = 1,000 lies.
  // No setting supplies more than 50 sentences for a word.
  const fakeSettings = [
    'At home','At the supermarket','On a family holiday','At the beach','In a restaurant',
    'At a football match','On the metro','At the airport','In a hotel','At the cinema',
    'At a museum','In the garden','At the zoo','On a mountain walk','At a birthday party',
    'At the doctor’s clinic','In an office','At a bakery','At a campsite','On a rainy day'
  ];
  const fakeUses = [
    'packed {word} into a sandwich', 'wore {word} as a shoe', 'poured {word} into noodle soup',
    'sharpened {word} in a pencil sharpener', 'used {word} to unlock the front door'
  ];
  const wordNumber = word => [...word].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const fakeSentencesFor = word => {
    const bank = [];
    fakeSettings.forEach(setting => fakeNames.forEach(name => fakeUses.forEach(use => {
      bank.push(`${setting}, ${name} ${use.replace('{word}', word)}.`);
    })));
    return bank;
  };
  const drawDetective = () => {
    const draw = () => {
      const word = words[index];
      const truth = window.VocabularyLibrary?.details(word).sentence || `We used ${word} correctly in our sentence.`;
      const fakeBank = fakeSentencesFor(word);
      const firstLie = (wordNumber(word) + index * 37) % fakeBank.length;
      const secondLie = (firstLie + 419) % fakeBank.length;
      const lies = [fakeBank[firstLie], fakeBank[secondLie]];
      const choices = shuffle([{ text:truth, truth:true }, ...lies.map(text => ({ text, truth:false }))]);
      root.innerHTML = `<div class="game-top"><p class="game-number">Game 11 · One Truth, Two Lies</p><h1>One Truth, Two Lies</h1><p>Find the sentence that uses “${word}” correctly.</p></div><div class="game-play-area context-detective-area"><div class="score-line">Word ${index + 1} of ${words.length}</div><p class="truth-lie-instruction">Choose the one real sentence. Two sentences are fake.</p><div class="context-choices">${choices.map((choice, position) => `<button type="button" class="context-choice" data-truth="${choice.truth}"><span>${String.fromCharCode(65 + position)}</span><strong>Sentence ${position + 1}</strong><em>${choice.text}</em></button>`).join('')}</div><div class="feedback"></div></div>`;
      root.querySelectorAll('.context-choice').forEach(button => button.addEventListener('click', () => {
        const feedback = root.querySelector('.feedback');
        if (button.dataset.truth !== 'true') {
          flashAnswer(button, false);
          button.classList.add('context-lie');
          feedback.innerHTML = '<p class="game-feedback nope">That use is very silly! Try another sentence.</p>';
          return;
        }
        flashAnswer(button, true); button.classList.add('context-truth');
        feedback.innerHTML = `<p class="game-feedback good">Correct — this sentence uses “${word}” properly!</p>`;
        if (index < words.length - 1) setTimeout(() => { index++; draw(); }, 750);
      }));
    };
    draw();
  };
  const drawChallenge = () => {
    const draw = () => {
      const word = words[index];
      const detail = window.VocabularyLibrary?.details(word) || { sentence:`The ${word} is important.` };
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const gapSentence = detail.sentence.replace(new RegExp(escaped, 'gi'), '________');
      const letterCount = (word.match(/[a-z]/gi) || []).length;
      const hint = `It has ${letterCount} letters. Think of: ${detail.definition}`;
      root.innerHTML = `<div class="game-top"><p class="game-number">Game 12 · Sentence Challenge</p><h1>Sentence Challenge</h1><p>Read the sentence and type the missing vocabulary word.</p></div><div class="game-play-area gap-fill-area"><div class="score-line">Word ${index + 1} of ${words.length}</div><p class="gap-sentence">${gapSentence}</p><button type="button" class="game-action secondary hint-button" aria-expanded="false">Show hint</button><p class="gap-hint" hidden>${hint}</p><label class="gap-answer-label" for="gap-answer">Your answer</label><input id="gap-answer" class="gap-answer" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the vocabulary word"><button type="button" class="game-action check-gap">Check answer</button><div class="feedback"></div></div>`;
      const input = root.querySelector('.gap-answer');
      const hintButton = root.querySelector('.hint-button');
      const hintText = root.querySelector('.gap-hint');
      hintButton.addEventListener('click', () => {
        const showing = !hintText.hidden;
        hintText.hidden = showing;
        hintButton.textContent = showing ? 'Show hint' : 'Hide hint';
        hintButton.setAttribute('aria-expanded', String(!showing));
      });
      const check = () => {
        const answer = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
        const correct = word.toLowerCase();
        const feedback = root.querySelector('.feedback');
        if (answer !== correct) { if (window.ScoreTracker) window.ScoreTracker.incorrect(); input.classList.add('wrong-answer'); feedback.innerHTML = '<p class="game-feedback nope">Not quite. Read the sentence again and try another word.</p>'; return; }
        if (window.ScoreTracker) window.ScoreTracker.correct();
        input.classList.remove('wrong-answer'); input.classList.add('right-answer');
        feedback.innerHTML = `<p class="game-feedback good">Correct! The missing word is “${word}”.</p>`;
        if (index < words.length - 1) setTimeout(() => { index++; draw(); }, 850);
      };
      root.querySelector('.check-gap').addEventListener('click', check);
      input.addEventListener('input', () => input.classList.remove('wrong-answer'));
      input.addEventListener('keydown', event => { if (event.key === 'Enter') check(); });
      input.focus();
    };
    draw();
  };
  const draw = () => {
    const word = words[index];
    const sentence = window.VocabularyLibrary?.details(word).sentence || word;
    const prompt = sentence.replace(new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____');
    const options = shuffle([word, ...shuffle(words.filter(item => item !== word)).slice(0, 3)]);
    root.innerHTML = `<div class="game-top"><p class="game-number">Game ${number[mode]} · ${names[mode]}</p><h1>${names[mode]}</h1><p>Pick the word that completes the sentence.</p></div><div class="game-play-area"><div class="score-line">Sentence ${index + 1} of ${words.length}</div><div class="memory-word">${prompt}</div><div class="spell-choices">${options.map(option => `<button class="word-choice" data-word="${option}">${option}</button>`).join('')}</div><div class="feedback"></div></div>`;
    root.querySelectorAll('[data-word]').forEach(button => button.addEventListener('click', () => {
      const feedback = root.querySelector('.feedback');
      if (button.dataset.word !== word) { flashAnswer(button, false); feedback.innerHTML = '<p class="game-feedback nope">Try another word!</p>'; return; }
      flashAnswer(button, true);
      feedback.innerHTML = '<p class="game-feedback good">Great sentence choice! ✨</p>';
      if (index < words.length - 1) setTimeout(() => { index++; draw(); }, 600);
    }));
  };
  if (mode === 'trail') drawTrail(); else if (mode === 'truth-lies') drawDetective(); else if (mode === 'challenge') drawChallenge(); else draw();
  } catch (error) {
    root.innerHTML = '<p class="game-feedback nope">This game could not load. Refresh the page and try again.</p>';
    console.error('Sentence game error:', error);
  }
})();
