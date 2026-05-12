const SAVE_KEY = "myoho_quest_split_save_v1";
const PLAYER_MAX_HP = 100;
const CORRECT_DAMAGE = 20;
const WRONG_DAMAGE = 15;

let state = defaultState();
let battle = null;
let app = null;

function initGame() {
  app = document.getElementById("app");

  if (!app) {
    alert("ゲーム画面の読み込みに失敗しました。index.htmlに <div id=\"app\"></div> があるか確認してください。");
    return;
  }

  loadGame();
  showTitle();
}

function defaultState() {
  return {
    clearedAreas: [],
    totalAnswers: 0,
    totalCorrect: 0,
    wrongQuestionIds: []
  };
}

function loadGame() {
  try {
    const rawData = localStorage.getItem(SAVE_KEY);

    if (!rawData) {
      state = defaultState();
      return;
    }

    const loaded = JSON.parse(rawData);

    state = {
      clearedAreas: Array.isArray(loaded.clearedAreas) ? loaded.clearedAreas : [],
      totalAnswers: Number(loaded.totalAnswers) || 0,
      totalCorrect: Number(loaded.totalCorrect) || 0,
      wrongQuestionIds: Array.isArray(loaded.wrongQuestionIds) ? loaded.wrongQuestionIds : []
    };
  } catch (error) {
    state = defaultState();
  }
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (error) {
    console.log("保存に失敗しました。", error);
  }
}

function hasSave() {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch (error) {
    return false;
  }
}

function resetGame() {
  const result = confirm("保存データを消して、はじめから遊びますか？");

  if (!result) return;

  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (error) {
    console.log("保存データの削除に失敗しました。", error);
  }

  state = defaultState();
  saveGame();
  showPrologue();
}

function showTitle() {
  loadGame();

  app.innerHTML = `
    <div class="screen">
      <div class="title-box">
        <div class="title-inner">
          <div class="crest">🍀</div>
          <h1>ミョウホウ・クエスト</h1>
          <p class="subtitle">希望の教学と第六天の魔王</p>
          <p class="small">スマホ向け・教学クイズRPG</p>
        </div>
      </div>

      <div class="box">
        <h2>迷いを晴らす冒険へ</h2>
        <p>相棒クローバードとともに、教学という「人を励ます知恵」を集めよう。</p>
        <p>各地のまよいモンスターを倒し、最後はマヨイの塔にひそむ第六天の魔王へ挑みます。</p>
      </div>

      <div class="box">
        <h3>現在の称号</h3>
        <span class="tag">${escapeHtml(getTitleName())}</span>
      </div>

      <div class="btn-area">
        <button onclick="showPrologue()">はじめる</button>
        <button class="sub" onclick="continueGame()">つづきから</button>
        <button class="sub" onclick="showStats()">成績を見る</button>
        <button class="danger" onclick="resetGame()">はじめから</button>
      </div>
    </div>
  `;
}

function continueGame() {
  loadGame();

  if (hasSave()) {
    showAreaSelect();
  } else {
    showPrologue();
  }
}

function showPrologue() {
  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <strong>プロローグ</strong>
        <button onclick="showTitle()">戻る</button>
      </div>

      <div class="box">
        <h2>静かな“迷い”</h2>
        <p>世界に、静かな“迷い”が広がっていた。</p>
        <p>「どうせ無理だ」<br>「自分なんて、何も変えられない」<br>「人を信じても、傷つくだけだ」</p>
        <p>その声を広げているのは、人のあきらめを力に変える存在――第六天の魔王。</p>
      </div>

      <div class="box">
        <h2>クローバードとの出会い</h2>
        <p>主人公ユウキは、小さな相棒クローバードと出会う。</p>
        <div class="note">
          <p>クローバード<br>「えっと…教学には、人を励ます力があるんです。一つずつ学べば、きっと迷いを晴らせます。」</p>
        </div>
        <p>ユウキは、教学という希望の武器を身につけるため、旅立つ。</p>
      </div>

      <div class="btn-area">
        <button onclick="showAreaSelect()">冒険へ出発</button>
        <button class="sub" onclick="showTitle()">タイトルへ</button>
      </div>
    </div>
  `;
}

function showAreaSelect() {
  loadGame();

  const normalAreas = AREAS.filter(function(area) {
    return !area.final;
  });

  const finalUnlocked = normalAreas.every(function(area) {
    return state.clearedAreas.includes(area.id);
  });

  let areaButtons = "";

  AREAS.forEach(function(area) {
    const cleared = state.clearedAreas.includes(area.id);
    const locked = area.final && !finalUnlocked;

    areaButtons += `
      <button
        class="area-button ${cleared ? "clear" : ""}"
        ${locked ? "disabled" : ""}
        onclick="startBattle('${escapeAttr(area.id)}')"
      >
        <span class="area-title">${cleared ? "✅ " : ""}${escapeHtml(area.name)}</span>
        <span class="area-meta">テーマ：${escapeHtml(area.theme)}</span>
        <span class="area-meta">ボス：${escapeHtml(area.boss)}</span>
        <span class="area-meta">迷い：${escapeHtml(area.doubt)}${locked ? " / まだ解放されていません" : ""}</span>
      </button>
    `;
  });

  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <strong>エリア選択</strong>
        <button onclick="showTitle()">タイトル</button>
      </div>

      <div class="box">
        <h2>旅の行き先</h2>
        <p>6つのエリアをすべてクリアすると、最終決戦「マヨイの塔」が解放されます。</p>
        <span class="tag">${escapeHtml(getTitleName())}</span>
      </div>

      ${areaButtons}

      <div class="btn-area">
        <button class="sub" onclick="showStats()">成績を見る</button>
      </div>
    </div>
  `;
}

function startBattle(areaId) {
  const area = AREAS.find(function(item) {
    return item.id === areaId;
  });

  if (!area) {
    alert("エリア情報が見つかりませんでした。");
    showAreaSelect();
    return;
  }

  const finalArea = area.final === true;

  if (finalArea && !isFinalAreaUnlocked()) {
    alert("マヨイの塔は、6つのエリアをすべてクリアすると解放されます。");
    showAreaSelect();
    return;
  }

  const areaQuestions = QUESTIONS.filter(function(question) {
    return question.area === areaId;
  });

  if (areaQuestions.length === 0) {
    alert("このエリアの問題が見つかりませんでした。data.jsを確認してください。");
    showAreaSelect();
    return;
  }

  battle = {
    area: area,
    playerHp: PLAYER_MAX_HP,
    enemyHp: area.hp,
    questions: shuffleArray(areaQuestions),
    index: 0,
    currentQuestion: null,
    answered: false,
    selected: null,
    message: `${escapeHtml(area.boss)}「${escapeHtml(area.bossLine)}」`
  };

  nextQuestion();
}

function renderBattle() {
  if (!battle || !battle.currentQuestion) {
    showAreaSelect();
    return;
  }

  const question = battle.currentQuestion;
  const enemyPercent = Math.max(0, Math.round((battle.enemyHp / battle.area.hp) * 100));
  const playerPercent = Math.max(0, Math.round((battle.playerHp / PLAYER_MAX_HP) * 100));

  let choicesHtml = "";

  question.choices.forEach(function(choice, index) {
    let buttonClass = "choice";

    if (battle.answered) {
      if (index === question.answer) {
        buttonClass += " correct";
      } else if (index === battle.selected) {
        buttonClass += " wrong";
      }
    }

    choicesHtml += `
      <button
        class="${buttonClass}"
        ${battle.answered ? "disabled" : ""}
        onclick="answerQuestion(${index})"
      >
        ${escapeHtml(choice)}
      </button>
    `;
  });

  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <strong>${escapeHtml(battle.area.name)}</strong>
        <button onclick="showAreaSelect()">にげる</button>
      </div>

      <div class="box">
        <h3>${escapeHtml(battle.area.theme)}</h3>
        <p class="small">${escapeHtml(battle.area.intro)}</p>
      </div>

      <div class="battle-field">
        <div class="status enemy-status">
          <strong>${escapeHtml(battle.area.boss)}</strong>
          <div class="hp-wrap">
            <div class="hp" style="width:${enemyPercent}%"></div>
          </div>
          <span class="small">HP ${battle.enemyHp} / ${battle.area.hp}</span>
        </div>

        <div class="sprite-row">
          <div class="buddy">🍀</div>
          <div class="monster ${battle.area.final ? "final" : ""}">${escapeHtml(battle.area.mark)}</div>
        </div>

        <div class="status player-status">
          <strong>クローバード</strong>
          <div class="hp-wrap">
            <div class="hp" style="width:${playerPercent}%"></div>
          </div>
          <span class="small">HP ${battle.playerHp} / ${PLAYER_MAX_HP}</span>
        </div>
      </div>

      <div class="question-box">
        <span class="tag">第${battle.index}問</span>
        <p class="question">${escapeHtml(question.question)}</p>
      </div>

      <div class="choices">
        ${choicesHtml}
      </div>

      <div class="message">
        ${battle.message}
      </div>

      <div class="btn-area">
        ${battle.answered ? `<button onclick="nextQuestion()">次へ</button>` : ""}
      </div>
    </div>
  `;
}

function answerQuestion(choiceIndex) {
  if (!battle || battle.answered || !battle.currentQuestion) return;

  const question = battle.currentQuestion;
  const correct = choiceIndex === question.answer;

  battle.answered = true;
  battle.selected = choiceIndex;

  state.totalAnswers++;

  if (correct) {
    state.totalCorrect++;
    battle.enemyHp -= CORRECT_DAMAGE;

    if (battle.enemyHp < 0) {
      battle.enemyHp = 0;
    }

    removeWrongQuestion(question.id);

    battle.message = `
      <strong>正解！</strong><br>
      クローバード「${escapeHtml(pickLine("correct"))}」<br>
      ${escapeHtml(battle.area.boss)}に${CORRECT_DAMAGE}ダメージ！<br>
      <span class="small">${escapeHtml(question.explanation)}</span>
    `;
  } else {
    battle.playerHp -= WRONG_DAMAGE;

    if (battle.playerHp < 0) {
      battle.playerHp = 0;
    }

    addWrongQuestion(question.id);

    const correctChoice = question.choices[question.answer];

    battle.message = `
      <strong>不正解…！</strong><br>
      正解は「${escapeHtml(correctChoice)}」です。<br>
      クローバード「${escapeHtml(pickLine("wrong"))}」<br>
      <span class="small">${escapeHtml(question.explanation)}</span>
    `;
  }

  saveGame();
  renderBattle();
}

function nextQuestion() {
  if (!battle) {
    showAreaSelect();
    return;
  }

  if (battle.enemyHp <= 0) {
    showVictory();
    return;
  }

  if (battle.playerHp <= 0) {
    showDefeat();
    return;
  }

  if (battle.index >= battle.questions.length) {
    battle.questions = shuffleArray(battle.questions);
    battle.index = 0;
  }

  battle.currentQuestion = battle.questions[battle.index];
  battle.index++;
  battle.answered = false;
  battle.selected = null;

  if (battle.index === 1) {
    battle.message = `${escapeHtml(battle.area.boss)}「${escapeHtml(battle.area.bossLine)}」`;
  } else {
    battle.message = `クローバード「${escapeHtml(pickLine("start"))}」`;
  }

  renderBattle();
}

function showVictory() {
  if (!battle) {
    showAreaSelect();
    return;
  }

  if (!state.clearedAreas.includes(battle.area.id)) {
    state.clearedAreas.push(battle.area.id);
  }

  saveGame();

  if (battle.area.final) {
    showEnding();
    return;
  }

  let learnHtml = "";

  battle.area.learn.forEach(function(item) {
    learnHtml += `<li>${escapeHtml(item)}</li>`;
  });

  app.innerHTML = `
    <div class="screen">
      <div class="title-box">
        <div class="title-inner">
          <div class="crest">✨</div>
          <h1>勝利！</h1>
          <p class="subtitle">${escapeHtml(battle.area.boss)}を倒しました</p>
        </div>
      </div>

      <div class="box">
        <p>クローバード「${escapeHtml(pickLine("victory"))}」</p>
        <p>${escapeHtml(battle.area.name)}の迷いが、少し晴れていきます。</p>
      </div>

      <div class="box">
        <h2>今回学んだこと</h2>
        <ul class="learn-list">
          ${learnHtml}
        </ul>
      </div>

      <div class="btn-area">
        <button onclick="showAreaSelect()">エリア選択へ</button>
        <button class="sub" onclick="showStats()">成績を見る</button>
      </div>
    </div>
  `;
}

function showDefeat() {
  if (!battle) {
    showAreaSelect();
    return;
  }

  app.innerHTML = `
    <div class="screen">
      <div class="title-box">
        <div class="title-inner">
          <div class="crest">🌙</div>
          <h1>敗北…</h1>
          <p class="subtitle">クローバードは力尽きました</p>
        </div>
      </div>

      <div class="box">
        <p>クローバード「${escapeHtml(pickLine("defeat"))}」</p>
        <p>迷いは何度でも現れます。でも、何度でも挑戦できます。</p>
      </div>

      <div class="btn-area">
        <button onclick="startBattle('${escapeAttr(battle.area.id)}')">もう一度挑戦</button>
        <button class="sub" onclick="showAreaSelect()">エリア選択へ</button>
      </div>
    </div>
  `;
}

function showStats() {
  loadGame();

  const rate = state.totalAnswers === 0
    ? 0
    : Math.round((state.totalCorrect / state.totalAnswers) * 100);

  const clearedNames = state.clearedAreas
    .map(function(id) {
      const area = AREAS.find(function(item) {
        return item.id === id;
      });

      return area ? area.name : "";
    })
    .filter(function(name) {
      return name !== "";
    });

  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <strong>簡易成績</strong>
        <button onclick="showTitle()">タイトル</button>
      </div>

      <div class="box">
        <h2>${escapeHtml(getTitleName())}</h2>
        <p>ユウキとクローバードの冒険記録です。</p>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <span class="small">総回答数</span>
          <strong>${state.totalAnswers}</strong>
        </div>
        <div class="stat-card">
          <span class="small">総正解数</span>
          <strong>${state.totalCorrect}</strong>
        </div>
        <div class="stat-card">
          <span class="small">正答率</span>
          <strong>${rate}%</strong>
        </div>
        <div class="stat-card">
          <span class="small">間違えた問題</span>
          <strong>${state.wrongQuestionIds.length}</strong>
        </div>
      </div>

      <div class="box">
        <h3>クリア済みエリア</h3>
        <p>${clearedNames.length ? escapeHtml(clearedNames.join("、")) : "まだありません"}</p>
      </div>

      <div class="btn-area">
        <button onclick="showAreaSelect()">エリア選択へ</button>
        <button class="danger" onclick="resetGame()">保存データを消す</button>
      </div>
    </div>
  `;
}

function showEnding() {
  saveGame();

  app.innerHTML = `
    <div class="screen ending-glow">
      <div class="title-box">
        <div class="title-inner">
          <div class="crest">🌈</div>
          <h1>完全クリア！</h1>
          <p class="subtitle">第六天の魔王を倒しました</p>
        </div>
      </div>

      <div class="box">
        <h2>迷いの塔に、光が差した</h2>
        <p>第六天の魔王は消え、世界を覆っていた迷いの霧は晴れていった。</p>
        <p>けれど、迷いはまた心のどこかに現れるかもしれない。</p>
      </div>

      <div class="box">
        <p>クローバード<br>
        「迷いは何度でも現れるけれど、学び、励まし、行動する心があれば、また立ち上がれます。」</p>
        <p>「教学は、人を責めるためじゃなくて、人を励ますための知恵なんです…！」</p>
      </div>

      <div class="box">
        <h2>称号</h2>
        <p><strong>${escapeHtml(getTitleName())}</strong></p>
        <p class="small">希望の教学を胸に、これからも小さな一歩を。</p>
      </div>

      <div class="btn-area">
        <button onclick="showStats()">成績を見る</button>
        <button class="sub" onclick="showAreaSelect()">エリア選択へ</button>
        <button class="sub" onclick="showTitle()">タイトルへ</button>
      </div>
    </div>
  `;
}

function getTitleName() {
  const clearCount = state.clearedAreas.length;
  const rate = state.totalAnswers === 0 ? 0 : state.totalCorrect / state.totalAnswers;

  if (Array.isArray(TITLE_RULES)) {
    for (let i = 0; i < TITLE_RULES.length; i++) {
      const rule = TITLE_RULES[i];
      const minCleared = Number(rule.minCleared) || 0;
      const minRate = Number(rule.minRate) || 0;

      if (clearCount >= minCleared && rate >= minRate) {
        return rule.title;
      }
    }
  }

  if (state.clearedAreas.includes("tower")) return "ミョウホウ・チャンピオン";
  if (clearCount >= 5) return "広布の勇者";
  if (clearCount >= 3) return "迷いを晴らす冒険者";
  if (clearCount >= 1 && rate >= 0.7) return "希望を学ぶ者";

  return "教学の旅人";
}

function addWrongQuestion(id) {
  if (!state.wrongQuestionIds.includes(id)) {
    state.wrongQuestionIds.push(id);
  }
}

function removeWrongQuestion(id) {
  state.wrongQuestionIds = state.wrongQuestionIds.filter(function(wrongId) {
    return wrongId !== id;
  });
}

function shuffleArray(array) {
  const copied = array.slice();

  for (let i = copied.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copied[i];
    copied[i] = copied[j];
    copied[j] = temp;
  }

  return copied;
}

function pickLine(category) {
  if (
    typeof CLOVERBIRD_LINES === "object" &&
    CLOVERBIRD_LINES !== null &&
    Array.isArray(CLOVERBIRD_LINES[category]) &&
    CLOVERBIRD_LINES[category].length > 0
  ) {
    const lines = CLOVERBIRD_LINES[category];
    const index = Math.floor(Math.random() * lines.length);
    return lines[index];
  }

  if (category === "correct") return "その通りです…！";
  if (category === "wrong") return "大丈夫です。今覚えれば、それが前進です…！";
  if (category === "victory") return "すごいです…！ また一つ、教学の力が増えましたね。";
  if (category === "defeat") return "えっと…大丈夫です。何度でも挑戦できます。";

  return "少しずつ覚えていきましょう。";
}

function isFinalAreaUnlocked() {
  const normalAreas = AREAS.filter(function(area) {
    return !area.final;
  });

  return normalAreas.every(function(area) {
    return state.clearedAreas.includes(area.id);
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

window.initGame = initGame;
window.defaultState = defaultState;
window.loadGame = loadGame;
window.saveGame = saveGame;
window.hasSave = hasSave;
window.resetGame = resetGame;
window.showTitle = showTitle;
window.continueGame = continueGame;
window.showPrologue = showPrologue;
window.showAreaSelect = showAreaSelect;
window.startBattle = startBattle;
window.renderBattle = renderBattle;
window.answerQuestion = answerQuestion;
window.nextQuestion = nextQuestion;
window.showVictory = showVictory;
window.showDefeat = showDefeat;
window.showStats = showStats;
window.showEnding = showEnding;
window.getTitleName = getTitleName;
window.addWrongQuestion = addWrongQuestion;
window.removeWrongQuestion = removeWrongQuestion;
window.shuffleArray = shuffleArray;
window.pickLine = pickLine;

document.addEventListener("DOMContentLoaded", function() {
  initGame();
});
