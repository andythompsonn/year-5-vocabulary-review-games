(() => {
  const root = document.querySelector('[data-definition-game]');
  if (!root) return;
  try {
  const shuffle = items => [...items].sort(() => Math.random() - .5);
  const mode = root.dataset.definitionGame;
  const names = { detective: 'Definition Detective', match: 'Meaning Match', crossword: 'Mini Crossword', quiz: 'Definition Quiz' };
  const number = { detective: 5, match: 6, crossword: 7, quiz: 8 };
  const flashAnswer = (button, correct) => { if (window.ScoreTracker) correct ? window.ScoreTracker.correct() : window.ScoreTracker.incorrect(); button.classList.remove('answer-correct','answer-incorrect'); void button.offsetWidth; button.classList.add(correct ? 'answer-correct' : 'answer-incorrect'); setTimeout(() => button.classList.remove('answer-correct','answer-incorrect'), 1000); };
  const allWords = () => shuffle(window.VocabularyLibrary?.selectedWords() || ['heritage', 'tradition', 'culture', 'value', 'custom']);
  const definition = word => {
    const text = window.VocabularyLibrary?.details(word).definition || word;
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(escaped, 'gi'), '_____');
  };
  const sentenceCase = text => text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : text;
  const banner = (title, description) => `<div class="game-top"><p class="game-number">Game ${number[mode]} · ${title}</p><h1>${title}</h1><p>${description}</p></div>`;

  const drawMatch = () => {
    const words = allWords().slice(0, 5);
    // Rotate the definitions so the matching answer is never simply opposite its word.
    // This makes students trace the meaning rather than match by position.
    const shift = 1 + Math.floor(Math.random() * (words.length - 1));
    const definitions = words.map((_, index) => words[(index + shift) % words.length]);
    let selected = null;
    const matched = new Map();
    root.innerHTML = `${banner(names.match, 'Connect each word to its meaning.')}<div class="game-play-area meaning-match-area"><div class="meaning-match-tools"><p class="score-line">Match all 5 pairs</p><button type="button" class="game-action secondary refresh-match">Refresh</button></div><div class="meaning-match-board"><svg class="meaning-lines" aria-hidden="true"></svg><div class="meaning-column meaning-words">${words.map(word => `<button type="button" class="meaning-card meaning-word" data-word="${word}">${word}</button>`).join('')}</div><div class="meaning-column meaning-definitions">${definitions.map(word => `<button type="button" class="meaning-card meaning-definition" data-definition="${word}">${definition(word)}</button>`).join('')}</div></div><div class="feedback"></div></div>`;

    const board = root.querySelector('.meaning-match-board');
    const feedback = root.querySelector('.feedback');
    const drawLines = () => {
      const boardRect = board.getBoundingClientRect();
      const svg = root.querySelector('.meaning-lines');
      svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
      svg.innerHTML = '';
      matched.forEach((definitionWord, word) => {
        const from = board.querySelector(`[data-word="${CSS.escape(word)}"]`).getBoundingClientRect();
        const to = board.querySelector(`[data-definition="${CSS.escape(definitionWord)}"]`).getBoundingClientRect();
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', from.right - boardRect.left);
        line.setAttribute('y1', from.top + from.height / 2 - boardRect.top);
        line.setAttribute('x2', to.left - boardRect.left);
        line.setAttribute('y2', to.top + to.height / 2 - boardRect.top);
        line.classList.add('meaning-line');
        svg.append(line);
      });
    };
    const clearSelection = () => {
      selected = null;
      root.querySelectorAll('.meaning-word').forEach(button => button.classList.remove('selected'));
    };
    root.querySelector('.refresh-match').addEventListener('click', drawMatch);
    root.querySelectorAll('.meaning-word').forEach(button => button.addEventListener('click', () => {
      if (matched.has(button.dataset.word)) return;
      clearSelection(); selected = button.dataset.word; button.classList.add('selected');
      feedback.innerHTML = '<p class="game-feedback">Now choose its definition.</p>';
    }));
    root.querySelectorAll('.meaning-definition').forEach(button => button.addEventListener('click', () => {
      if (!selected || button.classList.contains('matched')) return;
      if (button.dataset.definition !== selected) {
        if (window.ScoreTracker) window.ScoreTracker.incorrect();
        button.classList.remove('incorrect');
        void button.offsetWidth;
        button.classList.add('incorrect');
        setTimeout(() => button.classList.remove('incorrect'), 1000);
        feedback.innerHTML = '<p class="game-feedback nope">That is not the matching meaning. Try another one.</p>';
        return;
      }
      const wordButton = board.querySelector(`[data-word="${CSS.escape(selected)}"]`);
      if (window.ScoreTracker) window.ScoreTracker.correct();
      matched.set(selected, button.dataset.definition); wordButton.classList.add('matched'); button.classList.add('matched');
      clearSelection(); drawLines();
      feedback.innerHTML = `<p class="game-feedback good">${matched.size === words.length ? 'All five pairs match — brilliant! 🎉' : 'That pair matches!'}</p>`;
    }));
    addEventListener('resize', drawLines, { once: true });
  };

  const drawCrossword = () => {
    // Try a wider pool, but place exactly five Across and five Down words.
    const selected = allWords().map(word => ({ label: word, answer: word.toUpperCase().replace(/[^A-Z]/g, '') }))
      .filter(item => item.answer.length > 1).slice(0, 80);
    const grid = new Map();
    const placed = [];
    const key = (row, col) => `${row},${col}`;
    const cell = (row, col) => grid.get(key(row, col));
    const put = entry => {
      for (let index = 0; index < entry.answer.length; index++) {
        const row = entry.row + (entry.direction === 'down' ? index : 0);
        const col = entry.col + (entry.direction === 'across' ? index : 0);
        const existing = cell(row, col) || { letter: entry.answer[index], entries: [] };
        existing.entries.push(entry);
        grid.set(key(row, col), existing);
      }
      placed.push(entry);
    };
    const canPlace = (answer, row, col, direction) => {
      const beforeRow = row - (direction === 'down' ? 1 : 0);
      const beforeCol = col - (direction === 'across' ? 1 : 0);
      const afterRow = row + (direction === 'down' ? answer.length : 0);
      const afterCol = col + (direction === 'across' ? answer.length : 0);
      if (cell(beforeRow, beforeCol) || cell(afterRow, afterCol)) return false;
      let crossings = 0;
      for (let index = 0; index < answer.length; index++) {
        const currentRow = row + (direction === 'down' ? index : 0);
        const currentCol = col + (direction === 'across' ? index : 0);
        const existing = cell(currentRow, currentCol);
        if (existing && existing.letter !== answer[index]) return false;
        if (existing) { crossings++; continue; }
        const sides = direction === 'across' ? [cell(currentRow - 1, currentCol), cell(currentRow + 1, currentCol)] : [cell(currentRow, currentCol - 1), cell(currentRow, currentCol + 1)];
        if (sides.some(Boolean)) return false;
      }
      return placed.length === 0 || crossings > 0;
    };
    const first = selected.shift();
    if (!first) return;
    put({ ...first, row: 12, col: 1, direction: 'across' });
    let acrossCount = 1, downCount = 0;
    selected.forEach(item => {
      if (acrossCount >= 5 && downCount >= 5) return;
      const direction = downCount < 5 && (acrossCount >= 5 || downCount < acrossCount) ? 'down' : 'across';
      const candidates = [];
      placed.forEach(existing => {
        if (existing.direction === direction) return;
        for (let newIndex = 0; newIndex < item.answer.length; newIndex++) for (let oldIndex = 0; oldIndex < existing.answer.length; oldIndex++) {
          if (item.answer[newIndex] !== existing.answer[oldIndex]) continue;
          const oldRow = existing.row + (existing.direction === 'down' ? oldIndex : 0);
          const oldCol = existing.col + (existing.direction === 'across' ? oldIndex : 0);
          const row = oldRow - (direction === 'down' ? newIndex : 0);
          const col = oldCol - (direction === 'across' ? newIndex : 0);
          if (canPlace(item.answer, row, col, direction)) candidates.push({ ...item, row, col, direction });
        }
      });
      if (candidates.length) {
        put(candidates[Math.floor(Math.random() * candidates.length)]);
        if (direction === 'across') acrossCount++; else downCount++;
      }
    });
    let minRow = Infinity, maxRow = -Infinity, minCol = Infinity, maxCol = -Infinity;
    grid.forEach((_, location) => { const [row, col] = location.split(',').map(Number); minRow = Math.min(minRow, row); maxRow = Math.max(maxRow, row); minCol = Math.min(minCol, col); maxCol = Math.max(maxCol, col); });
    const starts = new Map();
    [...placed].sort((a, b) => a.row - b.row || a.col - b.col).forEach((entry, index) => {
      entry.number = index + 1;
      const startKey = key(entry.row, entry.col);
      starts.set(startKey, [...(starts.get(startKey) || []), entry.number]);
    });
    const rows = maxRow - minRow + 1, cols = maxCol - minCol + 1;
    const entries = direction => placed.filter(entry => entry.direction === direction);
    const clueList = direction => entries(direction).map(entry => `<button type="button" class="crossword-clue" data-clue="${entry.number}"><b>${entry.number}.</b> ${sentenceCase(definition(entry.label))}</button>`).join('');
    const square = (row, col) => {
      const item = cell(row, col);
      if (!item) return '<span class="crossword-block"></span>';
      const numbers = starts.get(key(row, col));
      return `<label class="crossword-cell" data-row="${row}" data-col="${col}">${numbers ? `<small>${numbers.join(' / ')}</small>` : ''}<input aria-label="Crossword letter" maxlength="1" autocomplete="off"></label>`;
    };
    root.innerHTML = `${banner('Mini Crossword', 'Use the definitions to complete five Across and five Down words.')}<div class="game-play-area crossword-area"><div class="crossword-tools"><div><button type="button" class="game-action secondary check-crossword">Check</button><button type="button" class="game-action secondary refresh-crossword">Refresh</button></div></div><div class="crossword-layout"><div class="crossword-grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr))">${Array.from({ length: rows }, (_, rowIndex) => Array.from({ length: cols }, (_, colIndex) => square(minRow + rowIndex, minCol + colIndex)).join('')).join('')}</div><aside class="crossword-clues"><section><h2>Across</h2>${clueList('across')}</section><section><h2>Down</h2>${clueList('down')}</section></aside></div><div class="feedback"></div></div>`;
    root.querySelector('.refresh-crossword').textContent = 'A new game';
    const inputs = [...root.querySelectorAll('.crossword-cell input')];
    const feedback = root.querySelector('.feedback');
    let activeEntry = null;
    const inputAt = (row, col) => root.querySelector(`.crossword-cell[data-row="${row}"][data-col="${col}"] input`);
    const entryAt = input => {
      const holder = input.closest('.crossword-cell');
      const options = cell(Number(holder.dataset.row), Number(holder.dataset.col)).entries;
      if (!activeEntry || !options.includes(activeEntry)) activeEntry = options[0];
      return activeEntry;
    };
    const move = (input, backwards = false) => {
      const holder = input.closest('.crossword-cell'); const row = Number(holder.dataset.row), col = Number(holder.dataset.col);
      const entry = entryAt(input); const offset = entry.direction === 'across' ? col - entry.col : row - entry.row;
      const next = offset + (backwards ? -1 : 1);
      if (next < 0 || next >= entry.answer.length) return;
      inputAt(entry.row + (entry.direction === 'down' ? next : 0), entry.col + (entry.direction === 'across' ? next : 0))?.focus();
    };
    const entryInputs = entry => entry.answer.split('').map((_, index) => inputAt(entry.row + (entry.direction === 'down' ? index : 0), entry.col + (entry.direction === 'across' ? index : 0)));
    const checkFinishedEntry = entry => {
      if (entry.clearing) return;
      const wordInputs = entryInputs(entry);
      if (wordInputs.some(input => !input.value)) return;
      if (wordInputs.map(input => input.value).join('') === entry.answer) {
        wordInputs.forEach(input => input.closest('.crossword-cell').classList.add('correct'));
        return;
      }
      entry.clearing = true;
      feedback.innerHTML = '<p class="game-feedback nope">Almost — check that word and try again.</p>';
      wordInputs.forEach((input, index) => setTimeout(() => {
        const holder = input.closest('.crossword-cell');
        holder.classList.remove('correct'); holder.classList.add('wrong', 'erasing'); input.value = '';
        setTimeout(() => holder.classList.remove('wrong', 'erasing'), 260);
        if (index === wordInputs.length - 1) { entry.clearing = false; wordInputs[0].focus(); }
      }, index * 95));
    };
    inputs.forEach(input => {
      input.addEventListener('focus', () => entryAt(input));
      input.addEventListener('click', () => {
        const holder = input.closest('.crossword-cell'); const options = cell(Number(holder.dataset.row), Number(holder.dataset.col)).entries;
        if (options.length > 1) activeEntry = options.find(entry => entry !== activeEntry) || options[0]; else activeEntry = options[0];
      });
      input.addEventListener('input', () => {
        input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1);
        const entry = entryAt(input);
        if (input.value) { move(input); checkFinishedEntry(entry); }
      });
      input.addEventListener('keydown', event => { if (event.key === 'Backspace' && !input.value) move(input, true); });
    });
    root.querySelector('.refresh-crossword').addEventListener('click', drawCrossword);
    root.querySelector('.check-crossword').addEventListener('click', () => {
      let correct = 0;
      inputs.forEach(input => {
        const holder = input.closest('.crossword-cell');
        const expected = cell(Number(holder.dataset.row), Number(holder.dataset.col)).letter;
        const isCorrect = input.value === expected;
        holder.classList.toggle('correct', isCorrect); holder.classList.toggle('wrong', Boolean(input.value) && !isCorrect);
        if (isCorrect) correct++;
      });
      feedback.innerHTML = `<p class="game-feedback ${correct === inputs.length ? 'good' : 'nope'}">${correct === inputs.length ? 'Crossword complete — excellent work! 🎉' : `${correct} of ${inputs.length} letters are correct. Keep going!`}</p>`;
      if (window.ScoreTracker) correct === inputs.length ? window.ScoreTracker.correct() : window.ScoreTracker.incorrect();
    });
  };

  const drawQuiz = () => {
    const words = allWords(); let index = 0;
    const draw = () => {
      const word = words[index];
      const choices = shuffle([word, ...shuffle(words.filter(item => item !== word)).slice(0, 3)]);
      const showDefinitions = mode === 'reveal';
      const prompt = showDefinitions ? `Which definition belongs to “${word}”?` : definition(word);
      const answers = showDefinitions ? shuffle([definition(word), ...choices.filter(item => item !== word).map(definition)]) : choices;
      root.innerHTML = `${banner(names[mode], 'Choose the best matching answer.')}<div class="game-play-area"><div class="score-line">Word ${index + 1} of ${words.length}</div><div class="memory-word">${prompt}</div><div class="spell-choices">${answers.map(answer => `<button class="word-choice" data-answer="${answer}">${answer}</button>`).join('')}</div><div class="feedback"></div></div>`;
      root.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => {
        const correct = showDefinitions ? definition(word) : word;
        const feedback = root.querySelector('.feedback');
        if (button.dataset.answer !== correct) { flashAnswer(button, false); feedback.innerHTML = '<p class="game-feedback nope">Try another answer!</p>'; return; }
        flashAnswer(button, true);
        feedback.innerHTML = `<p class="game-feedback good">${index === words.length - 1 ? 'You finished every selected word! 🎉' : 'Correct!'}</p>`;
        if (index < words.length - 1) setTimeout(() => { index++; draw(); }, 650);
      }));
    };
    draw();
  };
  if (mode === 'match') drawMatch(); else if (mode === 'crossword') drawCrossword(); else drawQuiz();
  } catch (error) {
    root.innerHTML = '<p class="game-feedback nope">This game could not load. Refresh the page and try again.</p>';
    console.error('Definition game error:', error);
  }
})();
