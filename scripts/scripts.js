/* WRITE YOUR JS HERE... YOU MAY REQUIRE MORE THAN ONE JS FILE. IF SO SAVE IT SEPARATELY IN THE SCRIPTS DIRECTORY */
// ===== PAGE TRANSITIONS =====

// The browser skips a page transition when the tab is hidden or the
// page reloads partway through. The page still loads normally, so a
// skipped transition is expected and should not show as an error.
function ignoreSkippedTransition(event) {
  event.viewTransition?.ready.catch(() => {});
}

window.addEventListener("pageswap", ignoreSkippedTransition);
window.addEventListener("pagereveal", ignoreSkippedTransition);

// ===== PHONE MENU =====

const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");

if (siteHeader && navToggle) {
  // The CSS only folds the links away once this class is on, so the
  // links stay visible if this script never runs.
  siteHeader.classList.add("has-menu");

  function setMenuOpen(isOpen) {
    navToggle.setAttribute("aria-expanded", String(isOpen));
  }

  navToggle.addEventListener("click", () => {
    setMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
  });

  // Escape closes the menu and returns focus to the button.
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      navToggle.getAttribute("aria-expanded") === "true"
    ) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  // A tap anywhere outside the header closes it.
  document.addEventListener("click", (event) => {
    if (!siteHeader.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  // Coming back with the browser's Back button shows the page closed.
  window.addEventListener("pageshow", () => setMenuOpen(false));
}

// ===== ART BACKDROPS =====

// Every page shows blurred game art behind its top (styles.css), and
// the art narrows as you go: one game per vibe on Home, How it works
// and About; the chosen vibe's games in the quiz; your top pick on
// results; and the game itself on its details page. Screenshots, not
// cover art, so the wash shows each game's world instead of its logo.
const steamArt =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps";

const vibeArt = {
  relaxing: [
    `${steamArt}/413150/ss_b887651a93b0525739049eb4194f633de2df75be.600x338.jpg?t=1786554168`, // Stardew Valley
    `${steamArt}/433340/ss_5339a74c4563d40a1d8a5638db2a9ed59c5b883b.600x338.jpg?t=1758651509`, // Slime Rancher
    `${steamArt}/1055540/ss_f2123fea859e299736a3e99d130238c784d53e75.600x338.jpg?t=1777758958` // A Short Hike
  ],
  energetic: [
    `${steamArt}/1145360/ss_c0fed447426b69981cf1721756acf75369801b31.600x338.jpg?t=1758127023`, // Hades
    `${steamArt}/632360/ss_2bb49071317f7b241a527cf6e7aabd2cb6af055b.600x338.jpg?t=1791475448`, // Risk of Rain 2
    `${steamArt}/548430/5ffa803484da48da16db9006d7f4313db8999c2a/ss_5ffa803484da48da16db9006d7f4313db8999c2a.600x338.jpg?t=1794917410` // Deep Rock Galactic
  ],
  immersive: [
    `${steamArt}/1086940/ss_cf936d31061b58e98e0c646aee00e6030c410cda.600x338.jpg?t=1777363040`, // Baldur's Gate 3
    `${steamArt}/383870/ss_80432f2d4f4192017115c23e7dff090df95b204a.600x338.jpg?t=1755789801`, // Firewatch
    `${steamArt}/892970/ss_a600a7d4ca954543e22f571a9629521a13f82143.600x338.jpg?t=1791544831` // Valheim
  ],
  competitive: [
    `${steamArt}/730/ss_13bb35638c0267759276f511ee97064773b37a51.600x338.jpg?t=1793054556`, // Counter-Strike 2
    `${steamArt}/570/ss_ad8eee787704745ccdecdfde3a5cd2733704898d.600x338.jpg?t=1791407503`, // Dota 2
    `${steamArt}/291550/9edbf5f29fec4c254cb6edd29e90d532fe5af415/ss_9edbf5f29fec4c254cb6edd29e90d532fe5af415.600x338.jpg?t=1795011072` // Brawlhalla
  ]
};

// One game from each vibe, in quiz order.
const collectionArt = Object.values(vibeArt).map(([firstGame]) => firstGame);

const pageBackdrop = document.querySelector(".page-backdrop");
const isQuizPage = document.querySelector(".quiz-page") !== null;

// variant "vibes" tints the four columns in the four vibe colors.
function paintBackdrop(sources, variant) {
  if (!pageBackdrop || sources.length === 0) {
    return;
  }

  const artKey = [variant, ...sources].join(" ");

  if (pageBackdrop.dataset.art === artKey) {
    return;
  }

  pageBackdrop.dataset.art = artKey;

  const layer = document.createElement("div");
  layer.className = "backdrop-art";

  if (variant) {
    layer.classList.add(`backdrop-art--${variant}`);
  }

  const images = sources.map((source) => {
    const image = document.createElement("img");
    image.alt = "";
    image.src = source;
    layer.append(image);
    return image;
  });

  // Wait until every picture is ready, so a set never fades in half
  // drawn. One that fails leaves its column empty, so the rest (and
  // their vibe colors) stay in place.
  Promise.allSettled(images.map((image) => image.decode())).then(
    (results) => {
      // A newer set was asked for while these loaded.
      if (pageBackdrop.dataset.art !== artKey) {
        return;
      }

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          images[index].style.visibility = "hidden";
        }
      });

      if (results.every((result) => result.status === "rejected")) {
        return;
      }

      let stack = pageBackdrop.querySelector(".backdrop-stack");

      // First art on the page: the whole stack fades in.
      if (!stack) {
        stack = document.createElement("div");
        stack.className = "backdrop-stack";
        layer.classList.add("is-shown");
        stack.append(layer);
        pageBackdrop.append(stack);
        void stack.offsetWidth;
        stack.classList.add("is-shown");
        return;
      }

      // A new set fades in over the old one, which then goes.
      const oldLayers = stack.querySelectorAll(".backdrop-art");
      stack.append(layer);
      void layer.offsetWidth;
      layer.classList.add("is-shown");

      setTimeout(() => {
        oldLayers.forEach((oldLayer) => oldLayer.remove());
      }, 400);
    }
  );
}

// A game's first screenshot (small size), or its cover if it has none.
function getBackdropArt(game) {
  return game?.screenshots?.[0]?.thumbnail ?? game?.headerImage;
}

if (document.querySelector(".home-page, .content-page")) {
  paintBackdrop(collectionArt, "vibes");
}

// ===== MOOD COLORS =====

// The vibe from the last finished quiz is remembered in sessionStorage
// for the rest of the visit (a new visit starts amber again, since the
// quiz is about the mood you are in right now),
// so pages without answers in their URL (Home, How it works, About)
// keep that color. Pages with answers in the URL use those instead.
const moodStorageKey = "gamematch-mood";
const knownMoods = ["relaxing", "energetic", "immersive", "competitive"];

// Earlier versions kept the vibe in localStorage; clear any copy left
// behind so it does not sit in the browser for good.
try {
  localStorage.removeItem(moodStorageKey);
} catch {
  // Storage can be blocked; there is nothing to clear then.
}

function getSavedMood() {
  try {
    const mood = sessionStorage.getItem(moodStorageKey);
    return knownMoods.includes(mood) ? mood : null;
  } catch {
    // Storage can be blocked (for example in some private modes).
    return null;
  }
}

function saveMood(mood) {
  try {
    if (knownMoods.includes(mood)) {
      sessionStorage.setItem(moodStorageKey, mood);
    } else {
      sessionStorage.removeItem(moodStorageKey);
    }
  } catch {
    // Without storage the color simply resets on the next page.
  }
}

// The tab icon's dot follows the vibe too. It is redrawn from the page's
// --accent color, so the colors live only in styles.css. Without
// JavaScript the amber images/favicon.svg stays in place.
const tabIcon = document.querySelector('link[rel="icon"]');

function updateTabIcon() {
  if (!tabIcon) {
    return;
  }

  const colors = getComputedStyle(document.documentElement);
  const accent = colors.getPropertyValue("--accent").trim();
  const background = colors.getPropertyValue("--background").trim();

  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    `<rect width="32" height="32" rx="7" fill="${background}"/>` +
    `<circle cx="16" cy="16" r="8" fill="${accent}"/></svg>`;

  tabIcon.href = `data:image/svg+xml,${encodeURIComponent(icon)}`;
}

// Appearance persists across visits, independently of the current quiz.
const themeToggle = document.querySelector(".theme-toggle");
const themeStorageKey = "gamematch-theme";

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const nextMode = theme === "light" ? "Dark" : "Light";
  themeToggle.querySelector("span").textContent = nextMode;
  themeToggle.title = `Switch to ${nextMode.toLowerCase()} mode`;
  themeToggle.setAttribute("aria-label", themeToggle.title);
  updateTabIcon();
}

function restoreTheme() {
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    setTheme(savedTheme === "light" ? "light" : "dark");
  } catch {
    // Keep the current page's theme when storage is unavailable.
  }
}

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "light" ? "dark" : "light";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (document.startViewTransition && !reduceMotion) {
    root.classList.add("switching-theme");
    const transition = document.startViewTransition(() => setTheme(theme));
    transition.ready.catch(() => {});
    transition.finished.then(() => root.classList.remove("switching-theme"));
  } else {
    setTheme(theme);
  }

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The switch still works on this page.
  }
}

if (themeToggle) {
  restoreTheme();
  themeToggle.hidden = false;
  themeToggle.addEventListener("click", toggleTheme);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restoreTheme();
  });
}

function showMood(mood) {
  if (knownMoods.includes(mood)) {
    document.documentElement.dataset.mood = mood;
  } else {
    delete document.documentElement.dataset.mood;
  }

  updateTabIcon();
}

const moodInputs = document.querySelectorAll('input[name="mood"]');
const urlMood = new URLSearchParams(window.location.search).get("mood");
const isSurprisePage =
  new URLSearchParams(window.location.search).get("surprise") === "1";

function updateMoodColor() {
  const selectedMood = document.querySelector(
    'input[name="mood"]:checked'
  );

  // A vibe picked on the quiz, then one in the URL, then the saved one.
  // Surprise picks are random, not a vibe, so they stay amber.
  const savedMood = isSurprisePage ? null : getSavedMood();

  showMood(selectedMood?.value ?? urlMood ?? savedMood);

  // In the quiz, the art behind the page turns into games of the
  // vibe being picked.
  if (isQuizPage) {
    const pickedVibe = selectedMood?.value;

    if (vibeArt[pickedVibe]) {
      paintBackdrop(vibeArt[pickedVibe]);
    } else {
      paintBackdrop(collectionArt, "vibes");
    }
  }
}

moodInputs.forEach((input) => {
  input.addEventListener("change", updateMoodColor);
});

// In the quiz, start fetching a vibe's art as soon as someone points
// at or tabs to it, so the art is usually ready by the time they pick.
if (isQuizPage) {
  const warmedVibes = new Set();

  moodInputs.forEach((input) => {
    const warmVibeArt = () => {
      if (warmedVibes.has(input.value)) {
        return;
      }

      warmedVibes.add(input.value);
      (vibeArt[input.value] ?? []).forEach((source) => {
        new Image().src = source;
      });
    };

    input.closest("label")?.addEventListener("pointerenter", warmVibeArt);
    input.addEventListener("focus", warmVibeArt);
  });
}

window.addEventListener("pageshow", () => {
  // Allow the browser to finish restoring form selections, and pick up
  // a vibe saved on another page when this one comes back from history.
  setTimeout(updateMoodColor, 0);
});

updateMoodColor();

// ===== HOW IT WORKS: THE JOURNEY LIGHTS UP ON SCROLL =====

// The page reads as one journey: the four quiz stages, then Results,
// Details and Steam. As the reader scrolls, each step lights in order
// in the vibe's color, so reaching the end of the page means the whole
// path from question to game has been walked.
const journeySteps = [
  ...document.querySelectorAll(".stage-guide li, .next-steps li")
];

if (journeySteps.length > 0) {
  let stageFrame = null;

  // Step 1 is always lit, and the rest light evenly across the page's
  // scroll, the last one just before the end. Tying it to scroll
  // progress, not to where each step sits, means only step 1 is lit
  // when the page opens on phones and desktops alike. A step also has
  // to be on screen, so none lights while it is still out of view.
  // Checking on every scroll (once per frame) catches big jumps too,
  // such as the Home and End keys.
  function lightReachedStages() {
    stageFrame = null;
    const scrollRange =
      document.documentElement.scrollHeight - window.innerHeight;

    // A page too short to scroll shows the whole journey lit.
    const progress = scrollRange < 40 ? 1 : window.scrollY / scrollRange;
    const stepShare = 0.95 / (journeySteps.length - 1);

    journeySteps.forEach((step, index) => {
      const isOnScreen =
        step.getBoundingClientRect().top < window.innerHeight;

      step.classList.toggle(
        "is-reached",
        index === 0 || (isOnScreen && progress >= index * stepShare)
      );
    });
  }

  function queueStageCheck() {
    stageFrame ??= requestAnimationFrame(lightReachedStages);
  }

  window.addEventListener("scroll", queueStageCheck, { passive: true });
  window.addEventListener("resize", queueStageCheck);
  lightReachedStages();
}

// ===== QUIZ NAVIGATION =====

// Budgets are inclusive US dollar limits. Missing prices only qualify
// when the player has left the price unrestricted.
const requestedBudget = new URLSearchParams(window.location.search).get("budget");
let budget = ["0", "10", "20", "30", "40"].includes(requestedBudget)
  ? requestedBudget
  : "";

function hasUSPrice(game) {
  return typeof game.isFree === "boolean" &&
    Number.isInteger(game.priceCents) &&
    game.priceCents >= 0 &&
    game.priceCurrency === "USD" &&
    game.priceCountry === "US" &&
    typeof game.priceCheckedAt === "string" &&
    game.priceCheckedAt !== "";
}

function fitsBudget(game) {
  if (!budget) return true;
  if (!hasUSPrice(game)) return false;
  return budget === "0" ? game.isFree : game.priceCents <= Number(budget) * 100;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function formatPrice(game) {
  return game.isFree ? "Free to play" : usd.format(game.priceCents / 100);
}

const quizForm = document.querySelector("#game-quiz");

if (quizForm) {
  const questions = [...quizForm.querySelectorAll(".quiz-question")];
  const progressLinks = document.querySelectorAll(".quiz-progress a");
  const progressStatus = document.querySelector("#quiz-progress-status");

  // ===== ANSWERED QUESTION STATES =====

  function updateQuizProgress() {
    let answeredCount = 0;

    progressLinks.forEach((link, index) => {
      const isAnswered =
        questions[index].querySelector("input:checked") !== null;

      link.classList.toggle("is-complete", isAnswered);

      if (isAnswered) {
        answeredCount += 1;
      }

      const label = link.textContent.trim();
      const answerState = isAnswered ? "answered" : "not answered";

      link.setAttribute("aria-label", `${label}, ${answerState}`);
    });

    const message =
      `${answeredCount} of ${questions.length} stages cleared.`;

    if (progressStatus.textContent !== message) {
      progressStatus.textContent = message;
    }
  }

  const homeLink = document.querySelector("#quiz-home");
  const backButton = document.querySelector("#previous-question");
  const nextButton = document.querySelector("#next-question");
  const resultsButton = document.querySelector("#show-results");

  let currentQuestion = 0;

  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function stopQuestionAnimation() {
    questions.forEach((question) => {
      question.classList.remove("is-entering");
    });
  }

  motionPreference.addEventListener("change", stopQuestionAnimation);
  quizForm.addEventListener("keydown", stopQuestionAnimation);
  quizForm.addEventListener("change", stopQuestionAnimation);
  window.addEventListener("pagehide", stopQuestionAnimation);

  quizForm.addEventListener("animationend", (event) => {
    if (event.animationName === "quiz-options-enter") {
      event.target.closest(".quiz-question").classList.remove("is-entering");
    }

    if (event.animationName === "quiz-option-lock-in") {
      event.target.classList.remove("is-locking-in");
    }
  });

  // ===== LOCK-IN FEEDBACK =====
  // Bump the card only when someone picks it, not when answers are
  // restored from the URL or a question is shown again.

  quizForm.addEventListener("change", (event) => {
    const option = event.target.closest(".quiz-option");

    if (!option || motionPreference.matches) {
      return;
    }

    option.classList.remove("is-locking-in");
    // Read layout so the animation restarts on a repeat pick.
    void option.offsetWidth;
    option.classList.add("is-locking-in");
  });

  // ===== RESTORE ANSWERS FROM THE URL =====

  const savedAnswers = new URLSearchParams(window.location.search);

  if (savedAnswers.get("fresh") === "1") {
    // Starting over forgets the remembered vibe, back to amber.
    saveMood(null);
    quizForm.reset();

    window.addEventListener("pageshow", () => {
      setTimeout(() => {
        quizForm.reset();
        showQuestion(0, false);
        updateMoodColor();
        updateQuizProgress();

        const cleanUrl = new URL("quiz.html", window.location.href);
        window.history.replaceState(null, "", cleanUrl.href);
      }, 0);
    }, { once: true });
  } else {
    if (budget) {
      const limit = document.createElement("input");
      limit.type = "hidden";
      limit.name = "budget";
      limit.value = budget;
      quizForm.append(limit);
    }
    quizForm.querySelectorAll('input[type="radio"]').forEach((input) => {
      const savedValue = savedAnswers.get(input.name);

      if (savedValue === input.value) {
        input.checked = true;
      }
    });
  }

  updateMoodColor();
  function showQuestion(index, moveFocus = true, animate = false) {
    const questionChanged = index !== currentQuestion;

    stopQuestionAnimation();
    currentQuestion = index;

    questions.forEach((question, questionIndex) => {
      question.hidden = questionIndex !== currentQuestion;
    });

    progressLinks.forEach((link, linkIndex) => {
      if (linkIndex === currentQuestion) {
        link.setAttribute("aria-current", "step");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    const isLastQuestion = currentQuestion === questions.length - 1;

    homeLink.hidden = currentQuestion !== 0;
    backButton.hidden = currentQuestion === 0;
    nextButton.hidden = isLastQuestion;
    resultsButton.hidden = !isLastQuestion;

    if (moveFocus) {
      const legend = questions[currentQuestion].querySelector("legend");
      legend.tabIndex = -1;
      legend.focus();
    }

    if (animate && questionChanged && !motionPreference.matches) {
      questions[currentQuestion].classList.add("is-entering");
    }
  }

  // ===== UNANSWERED QUESTION PROMPT =====
  // In place of the browser's "Please select one of these options"
  // bubble: a line under the answers, in the site's own type and
  // accent, that names what's missing. It goes once an answer is
  // picked.

  const answerPrompts = {
    mood: "Pick a vibe to continue.",
    time: "Pick how long you can play to continue.",
    company: "Pick who’s playing to continue.",
    effort: "Pick a difficulty to see your games."
  };

  questions.forEach((question) => {
    const name = question.querySelector('input[type="radio"]').name;
    const prompt = document.createElement("p");

    prompt.className = "quiz-prompt";
    prompt.id = `${name}-prompt`;
    prompt.setAttribute("role", "alert");
    prompt.hidden = true;
    prompt.innerHTML =
      '<svg class="icon icon-alert" aria-hidden="true" viewBox="0 0 24 24">' +
      '<circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.25M12 16.5v.01" />' +
      "</svg>";
    prompt.append(answerPrompts[name] || "Pick an answer to continue.");
    question.querySelector(".quiz-options").after(prompt);
  });

  function showAnswerPrompt(question) {
    const prompt = question.querySelector(".quiz-prompt");
    const firstAnswer = question.querySelector('input[type="radio"]');

    question.classList.remove("is-unanswered");
    // Read layout so the nudge replays on a repeat press.
    void question.offsetWidth;
    question.classList.add("is-unanswered");
    question.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.setAttribute("aria-invalid", "true");
    });

    prompt.hidden = false;
    firstAnswer.focus({ preventScroll: true });
    prompt.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function clearAnswerPrompt(question) {
    question.classList.remove("is-unanswered");
    question.querySelector(".quiz-prompt").hidden = true;
    question.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  }

  quizForm.addEventListener("change", (event) => {
    const question = event.target.closest(".quiz-question");

    if (question) {
      clearAnswerPrompt(question);
    }
  });

  function nextQuestion(event) {
    const invalidInput =
      questions[currentQuestion].querySelector("input:invalid");

    if (invalidInput) {
      stopQuestionAnimation();
      showAnswerPrompt(questions[currentQuestion]);
      return;
    }

    showQuestion(currentQuestion + 1, true, event?.detail > 0);
  }

  nextButton.addEventListener("click", nextQuestion);

  backButton.addEventListener("click", (event) => {
    showQuestion(currentQuestion - 1, true, event.detail > 0);
  });

  progressLinks.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showQuestion(index, true, event.detail > 0);
    });
  });

  quizForm.addEventListener("submit", (event) => {
    // Treat form submission before the final question as Next.
    if (currentQuestion < questions.length - 1) {
      event.preventDefault();
      nextQuestion();
      return;
    }

    const unansweredQuestion = questions.findIndex((question) => {
      return question.querySelector("input:invalid") !== null;
    });

    if (unansweredQuestion !== -1) {
      event.preventDefault();
      showQuestion(unansweredQuestion);
      showAnswerPrompt(questions[unansweredQuestion]);
    }
  });

  // Reveal unanswered questions before showing validation messages.
  quizForm.noValidate = true;

  quizForm.addEventListener("change", updateQuizProgress);

  window.addEventListener("pageshow", () => {
    setTimeout(updateQuizProgress, 0);
  });

  showQuestion(0, false);
  updateQuizProgress();
}

// ===== MATCHING (SHARED BY RESULTS AND DETAILS) =====
// The results page ranks and explains every pick, and the details page
// repeats the same fit, so the reason travels with the game.

// ===== TIME FIT =====
// Time is a ceiling, not a label: a game fits when its shortest
// good session fits in the time you have. More time never hides a
// game; games built for exactly your session length rank first.

const sessionLengths = ["quick", "hour", "long"];

function getTimeMatches(game, answers) {
  if (answers.time === "any") {
    return true;
  }

  const shortestSession = Math.min(
    ...game.time.map((length) => sessionLengths.indexOf(length))
  );

  return shortestSession <= sessionLengths.indexOf(answers.time);
}

function isIdealSessionLength(game, answers) {
  return answers.time === "any" || game.time.includes(answers.time);
}

function getEffortMatches(game, answers) {
  return (
    answers.effort === "any" ||
    game.effort.includes(answers.effort)
  );
}

// ===== REVIEW STRENGTH (TIE-BREAKS) =====

const reviewRanks = {
  "Overwhelmingly Positive": 4,
  "Very Positive": 3,
  "Mostly Positive": 2,
  Positive: 1
};

function getReviewRank(game) {
  return reviewRanks[game.reviewLabel] ?? 0;
}

// ===== MATCH EXPLANATIONS =====
// Each reason starts from your answers ("fits in 30 minutes", "plays
// solo"), then says what sets the game apart: its genre and anything it
// offers beyond your answers ("A farming sim with co-op too."), so two
// 4/4 games still read differently. Where an answer was "any", the
// game's own range stands in. A 3/4 game says exactly what doesn't fit.

// The game's own range, for answers left open.
const sessionPhrases = {
  quick: "sessions under 30 minutes",
  hour: "about an hour a session",
  long: "long sessions",
  "quick hour": "sessions up to an hour",
  "hour long": "sessions of an hour or more",
  "quick hour long": "any session length"
};

const partyPhrases = {
  solo: "single-player",
  duo: "made for two",
  group: "made for a squad",
  "solo duo": "solo or with a friend",
  "duo group": "co-op for two or more",
  "solo duo group": "solo or with friends"
};

const effortPhrases = {
  low: "easy to pick up",
  medium: "normal difficulty",
  high: "demanding",
  "low medium": "easy to normal difficulty",
  "medium high": "normal to hard difficulty",
  "low medium high": "any difficulty"
};

// Your answers, when the game is built for them.
const timeFitPhrases = {
  quick: "fits in 30 minutes",
  hour: "fits in 90 minutes",
  long: "made for long sessions"
};

const companyFitPhrases = {
  solo: "plays solo",
  duo: "plays with a friend",
  group: "plays with your group"
};

const effortFitPhrases = {
  low: "easy to pick up",
  medium: "normal difficulty",
  high: "a real challenge"
};

const companyOrder = ["solo", "duo", "group"];
const effortLevels = ["low", "medium", "high"];
const effortNames = { low: "Easy", medium: "Normal", high: "Hard" };
const timeLimits = { quick: "30 minutes", hour: "90 minutes" };

// Tags in a fixed order, so ["hour", "quick"] reads like ["quick", "hour"].
function getTagKey(tags, order) {
  return order.filter((tag) => tags.includes(tag)).join(" ");
}

// What the game offers beyond your answers, such as co-op for a solo
// player, or nothing when it is built for exactly that.
function getExtraRange(game, answers) {
  const { company, time } = answers;
  const extras = [];

  if (company === "solo" && game.company.length > 1) {
    extras.push("co-op");
  } else if (company !== "any" && company !== "solo") {
    if (game.company.includes("solo")) {
      extras.push("solo play");
    } else if (company === "duo" && game.company.includes("group")) {
      extras.push("room for bigger groups");
    }
  }

  if (time !== "any" && time !== "long") {
    const longest = Math.max(
      ...game.time.map((length) => sessionLengths.indexOf(length))
    );

    if (longest > sessionLengths.indexOf(time)) {
      extras.push("longer sessions");
    }
  }

  return extras;
}

// The game's main genre as a noun: "a farming sim", "an FPS",
// "a puzzle game".
const genreNouns = [
  "sim", "builder", "shooter", "rpg", "fps", "moba", "adventure",
  "royale", "battler", "heaven", "up", "platformer", "game"
];
const genreAcronyms = ["FPS", "MOBA", "RPG"];

function getGenreNoun(game) {
  const genre = game.genres?.[0];

  if (!genre) {
    return "";
  }

  const words = genre
    .split(" ")
    .map((word) => (genreAcronyms.includes(word) ? word : word.toLowerCase()));
  const lastWord = words.at(-1).split("-").at(-1).toLowerCase();

  if (!genreNouns.includes(lastWord)) {
    words.push("game");
  }

  const phrase = words.join(" ");
  const article = /^([aeiou]|FPS|RPG)/i.test(phrase) ? "an" : "a";

  return `${article} ${phrase}`;
}

function getMatchExplanation(game, answers) {
  const fits = [];
  const misses = [];

  if (answers.time === "any" || !isIdealSessionLength(game, answers)) {
    // Shorter sessions than you have still fit; say how short.
    if (getTimeMatches(game, answers)) {
      fits.push(sessionPhrases[getTagKey(game.time, sessionLengths)]);
    } else {
      misses.push(`sessions run past ${timeLimits[answers.time]}`);
    }
  } else {
    fits.push(timeFitPhrases[answers.time]);
  }

  fits.push(
    answers.company === "any"
      ? partyPhrases[getTagKey(game.company, companyOrder)]
      : companyFitPhrases[answers.company]
  );

  if (answers.effort === "any") {
    fits.push(effortPhrases[getTagKey(game.effort, effortLevels)]);
  } else if (getEffortMatches(game, answers)) {
    fits.push(effortFitPhrases[answers.effort]);
  } else {
    const easiest = Math.min(
      ...game.effort.map((level) => effortLevels.indexOf(level))
    );
    const comparison =
      easiest > effortLevels.indexOf(answers.effort) ? "harder" : "easier";

    misses.push(`it’s ${comparison} than ${effortNames[answers.effort]}`);
  }

  // Leave out any phrase the data has no wording for.
  const sentence = fits.filter(Boolean).join(", ");

  const fit = misses.length
    ? `${sentence}, but ${misses.join(" and ")}`
    : sentence;
  const reason = `${fit.charAt(0).toUpperCase()}${fit.slice(1)}.`;

  // Then what sets this game apart: its genre, and (for a full match)
  // anything it offers beyond your answers.
  const genre = getGenreNoun(game);
  const extras = misses.length ? [] : getExtraRange(game, answers);

  if (!genre) {
    return reason;
  }

  const detail = extras.length
    ? `${genre} with ${extras.join(" and ")} too`
    : genre;

  return `${reason} ${detail.charAt(0).toUpperCase()}${detail.slice(1)}.`;
}

// ===== MATCH SCORING =====

function getMatchScore(game, answers) {
  let score = 0;

  const moodMatches =
    game.mood.includes(answers.mood);

  const companyMatches =
    answers.company === "any" ||
    game.company.includes(answers.company);

  const timeMatches = getTimeMatches(game, answers);
  const effortMatches = getEffortMatches(game, answers);

  if (moodMatches) {
    score += 1;
  }

  if (companyMatches) {
    score += 1;
  }

  if (timeMatches) {
    score += 1;
  }

  if (effortMatches) {
    score += 1;
  }

  return score;
}

// ===== LOAD GAME CARDS =====

const resultsList = document.querySelector("#game-results");

if (resultsList) {
  const quizParams = new URLSearchParams(window.location.search);
  const backToQuiz = document.querySelector("#back-to-quiz");

  // "Surprise me" on the homepage skips the quiz: the page then shows
  // three random games, says plainly that nothing was matched, and
  // points back to the quiz for picks that fit.
  const isSurprise = quizParams.get("surprise") === "1";

  if (backToQuiz && isSurprise) {
    backToQuiz.href = "quiz.html?fresh=1";
    // A step forward, not back, so the back chevron goes.
    backToQuiz.querySelector(".icon").remove();
    backToQuiz.querySelector(".control-label").textContent =
      "Take the quiz for picks that fit";
  } else if (backToQuiz) {
    const quizUrl = new URL("quiz.html", window.location.href);

    quizUrl.search = quizParams.toString();
    ["show", "close", "exact", "set"].forEach((name) => {
      quizUrl.searchParams.delete(name);
    });

    backToQuiz.href = quizUrl.href;
  }

  const quizAnswers = {
    time: quizParams.get("time"),
    company: quizParams.get("company"),
    mood: quizParams.get("mood"),
    effort: quizParams.get("effort")
  };

  const resultsStatus = document.querySelector("#results-status");
  const cardTemplate = document.querySelector("#game-card-template");
  const budgetPicker = document.querySelector(".budget-picker");
  const budgetButton = document.querySelector("#budget");
  const budgetList = document.querySelector("#budget-options");
  const budgetOptions = [...budgetList.querySelectorAll('[role="option"]')];
  const filters = document.querySelector(".results-filters");

  function displayBudget() {
    for (const option of budgetOptions) {
      const selected = option.value === budget;
      option.setAttribute("aria-selected", String(selected));
      if (selected) {
        document.querySelector("#budget-value").textContent = option.textContent;
      }
    }
  }
  displayBudget();

  // Picks come in sets of three: every game that fits all four answers
  // first, then the close matches (one answer off). A set never mixes
  // the two, and the close-match sets carry their own label.
  const groupLabel = document.querySelector("#results-group");
  const setNavigation = document.querySelector("#results-pagination");
  const previousSetButton = document.querySelector("#previous-set");
  const nextSetButton = document.querySelector("#next-set");
  const setCount = document.querySelector("#results-set-count");

  const endOfResults = document.querySelector("#results-end");

  const gamesPerSet = 3;
  const requestedSet = Number(quizParams.get("set"));

  // The set lives in the URL, so the way back from a game's details
  // shows the same three.
  let currentSet =
    Number.isInteger(requestedSet) && requestedSet > 0 ? requestedSet : 1;

  let exactGames = [];
  let closeGames = [];
  let resultSets = [];
  let cachedGames = null;

  // Display existing answer state; this does not change matching or scoring.
  const answerSummary = document.querySelector("#answer-summary");
  const answerLabels = {
    mood: {
      relaxing: "Relaxing",
      energetic: "Energetic",
      immersive: "Immersive",
      competitive: "Competitive"
    },
    time: {
      quick: "Up to 30 minutes",
      hour: "31–90 minutes",
      long: "More than 90 minutes",
      any: "No time limit"
    },
    company: {
      solo: "Solo",
      duo: "Duo",
      group: "Squad of 3+",
      any: "Any party size"
    },
    effort: {
      low: "Easy",
      medium: "Normal",
      high: "Hard",
      any: "Any difficulty"
    }
  };
  const answerNames = {
    time: "Session", company: "Party", mood: "Vibe", effort: "Difficulty"
  };

  if (
    answerSummary &&
    Object.keys(answerLabels).every((key) => answerLabels[key][quizAnswers[key]])
  ) {
    Object.keys(answerLabels).forEach((key) => {
      const group = document.createElement("div");
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = answerNames[key];
      value.textContent = answerLabels[key][quizAnswers[key]];
      group.append(label, value);
      answerSummary.append(group);
    });
    answerSummary.hidden = false;
  }

  // ===== RESULTS URL AND FOCUS =====

  function updateResultsUrl() {
    const resultsUrl = new URL(window.location.href);

    // Older links may still carry settings from before.
    ["exact", "show", "close"].forEach((name) => {
      resultsUrl.searchParams.delete(name);
    });

    if (currentSet > 1) {
      resultsUrl.searchParams.set("set", currentSet);
    } else {
      resultsUrl.searchParams.delete("set");
    }

    window.history.replaceState(null, "", resultsUrl.href);

    // Every details link carries this address back with it.
    document.querySelectorAll(".game-details-link").forEach((link) => {
      const detailsUrl = new URL(link.href);

      detailsUrl.search = resultsUrl.search;
      detailsUrl.searchParams.set("id", link.dataset.gameId);
      link.href = detailsUrl.href;
    });
  }

  function focusFirstResult() {
    const firstTitle = resultsList.querySelector(".game-title");

    if (firstTitle) {
      firstTitle.tabIndex = -1;
      // Focus without the browser's own scroll, so the page stays put
      // under the set buttons. Only if the first title is above the
      // screen does the set's heading come back into view.
      firstTitle.focus({ preventScroll: true });

      if (firstTitle.getBoundingClientRect().top < 0) {
        groupLabel.scrollIntoView({ block: "start" });
      }
    }
  }

  // ===== STEADY SET BUTTONS =====
  // At three across, every set is a single row, but its height follows
  // the longest title, summary and reason in it. The grid holds the
  // height of the tallest set, so the buttons below stay in place from
  // set to set. Each set is laid out once, out of sight, to measure it,
  // without its images, so none of them download.
  const oneRow = window.matchMedia("(min-width: 980px)");

  function holdGridHeight() {
    resultsList.style.minHeight = "";

    if (!oneRow.matches || resultSets.length <= 1) {
      return;
    }

    const probe = document.createElement("ul");

    probe.className = resultsList.className;
    probe.setAttribute("aria-hidden", "true");
    probe.inert = true;
    Object.assign(probe.style, {
      position: "absolute",
      top: "-100000px",
      left: "0",
      width: `${resultsList.offsetWidth}px`,
      visibility: "hidden"
    });
    resultsList.after(probe);

    let tallest = 0;

    resultSets.forEach((set) => {
      probe.replaceChildren(
        ...set.games.map((game, index) => buildCard(game, index, false, 3, true))
      );
      tallest = Math.max(tallest, probe.offsetHeight);
    });

    probe.remove();
    resultsList.style.minHeight = `${tallest}px`;
  }

  let resizeTimer;

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(holdGridHeight, 150);
  });

  // ===== GAME DATA AND CARDS =====

  async function getGames() {
    if (cachedGames === null) {
      const response = await fetch("data/games.json");

      if (!response.ok) {
        throw new Error(`Game data request failed: ${response.status}`);
      }

      const games = await response.json();

      if (!Array.isArray(games)) {
        throw new Error("Game data must be an array.");
      }

      cachedGames = games;
    }

    return cachedGames;
  }

  // isLead marks the first card of all: the best fit. Close matches sit
  // under their own "Close matches" heading, so their titles step down
  // a level.
  function buildCard(
    game,
    index,
    isLead = false,
    headingLevel = 2,
    isMeasuring = false
  ) {
    const card = cardTemplate.content.cloneNode(true);
    const image = card.querySelector(".game-image");

    if (headingLevel === 3) {
      const title = document.createElement("h3");

      title.className = "game-title";
      card.querySelector(".game-title").replaceWith(title);
    }

    // Each card's place in the hand sets when it deals in (styles.css).
    card.querySelector("li").style.setProperty("--deal-index", index);

    image.addEventListener("error", () => {
      image.hidden = true;
    });

    // Only three cards show per set, so none load lazily; the first
    // card's image is the largest thing on screen, so it goes first.
    if (index === 0) {
      image.fetchPriority = "high";
    }

    // Cards laid out only to be measured never fetch their image: the
    // empty image box keeps its size from its aspect ratio (styles.css).
    if (!game.headerImage) {
      image.hidden = true;
    } else if (!isMeasuring) {
      image.src = game.headerImage;
    }

    card.querySelector(".game-title").textContent = game.name;

    // A badge on the cover art. It follows the title in reading order,
    // so screen readers hear the game's name first.
    if (isLead) {
      const badge = document.createElement("span");
      badge.className = "game-top-pick";
      badge.textContent = "Top pick";
      card.querySelector("li").classList.add("is-lead");
      card.querySelector(".game-title").after(badge);
    }
    card.querySelector(".game-summary").textContent = game.summary;

    // Random picks were never matched, so they carry no score.
    if (isSurprise) {
      card.querySelector(".game-match").remove();
    } else {
      card.querySelector(".game-match-score").textContent =
        `${getMatchScore(game, quizAnswers)}/4`;
      card.querySelector(".game-match-reason").textContent =
        getMatchExplanation(game, quizAnswers);
    }

    const price = card.querySelector(".card-price");
    if (hasUSPrice(game)) {
      const amount = document.createElement("strong");
      amount.textContent = formatPrice(game);
      price.append(amount, ` · US price checked ${game.priceCheckedAt}`);
    } else {
      price.textContent = "Check price on Steam";
    }

    // Rating and count on their own lines, so every card's review
    // rows line up instead of wrapping at different words.
    card.querySelector(".game-review-rating").textContent = game.reviewLabel;
    card.querySelector(".game-review-total").textContent =
      `${game.reviewCount.toLocaleString()} reviews`;

    const detailsLink = card.querySelector(".game-details-link");
    const detailsUrl = new URL("game-details.html", window.location.href);

    detailsUrl.search = window.location.search;
    detailsUrl.searchParams.set("id", game.id);

    detailsLink.href = detailsUrl.href;
    detailsLink.dataset.gameId = game.id;
    detailsLink.setAttribute("aria-label", `View game details: ${game.name}`);

    return card;
  }

  // ===== LOAD AND DISPLAY MATCHES =====

  function compareMatches(firstGame, secondGame) {
    const scoreDifference =
      getMatchScore(secondGame, quizAnswers) -
      getMatchScore(firstGame, quizAnswers);

    if (scoreDifference !== 0) {
      return scoreDifference;
    }

    // Prefer games built for the session length you picked.
    const sessionDifference =
      Number(isIdealSessionLength(secondGame, quizAnswers)) -
      Number(isIdealSessionLength(firstGame, quizAnswers));

    if (sessionDifference !== 0) {
      return sessionDifference;
    }

    // Then the best-reviewed games: review rating first, then how
    // many players reviewed it, so the top pick is a sure thing.
    const ratingDifference =
      getReviewRank(secondGame) - getReviewRank(firstGame);

    if (ratingDifference !== 0) {
      return ratingDifference;
    }

    const reviewDifference = secondGame.reviewCount - firstGame.reviewCount;

    if (reviewDifference !== 0) {
      return reviewDifference;
    }

    const nameDifference = firstGame.name.localeCompare(secondGame.name);

    if (nameDifference !== 0) {
      return nameDifference;
    }

    return firstGame.id - secondGame.id;
  }

  // Split a list into sets of three, each knowing its place in its own
  // kind ("Close matches · set 2 of 3").
  function toSets(games, kind) {
    const sets = [];

    for (let start = 0; start < games.length; start += gamesPerSet) {
      sets.push({ kind, start, games: games.slice(start, start + gamesPerSet) });
    }

    return sets.map((set, index) => ({
      ...set,
      number: index + 1,
      total: sets.length
    }));
  }

  function showSet() {
    const set = resultSets[currentSet - 1];

    if (!set) {
      groupLabel.hidden = true;
      setNavigation.hidden = true;
      endOfResults.hidden = true;
      resultsList.replaceChildren();
      resultsStatus.textContent = budget
        ? "No matches within this budget. Raise the limit or choose Any price."
        : "No suitable games found in our current collection. Try changing your answers.";
      updateResultsUrl();
      return;
    }

    const isClose = set.kind === "close";
    const nextSet = resultSets[currentSet];

    groupLabel.hidden = false;
    document.querySelector("#results-group-title").textContent = isClose
      ? "Close matches"
      : "Full matches";
    document.querySelector("#results-group-note").textContent = isClose
      ? "One answer doesn’t fit. Each card says which."
      : "Closest fits and best reviews come first.";

    resultsList.replaceChildren(
      ...set.games.map((game, index) => {
        return buildCard(
          game,
          index,
          currentSet === 1 && !isClose && index === 0,
          3
        );
      })
    );

    setNavigation.hidden = resultSets.length <= 1;
    previousSetButton.disabled = currentSet === 1;
    nextSetButton.disabled = !nextSet;
    // The step from the last full-match set into the close matches says
    // where it goes.
    nextSetButton.querySelector(".control-label").textContent =
      !isClose && nextSet?.kind === "close" ? "Close matches" : "Next set";
    setCount.textContent =
      `${isClose ? "Close matches" : "Full matches"} · set ${set.number} of ${set.total}`;

    const range =
      set.games.length === 1
        ? `${set.start + 1}`
        : `${set.start + 1}–${set.start + set.games.length}`;

    if (!isClose) {
      const closeNote =
        nextSet?.kind === "close" ? " Close matches are next." : "";

      resultsStatus.textContent =
        `Showing ${range} of ${exactGames.length} games that fit all four answers.${closeNote}`;
    } else {
      const noExact = exactGames.length
        ? ""
        : "No game fits all four answers. ";

      resultsStatus.textContent =
        `${noExact}Showing ${range} of ${closeGames.length} close matches.`;
    }

    // The last set says the list is done.
    endOfResults.hidden = Boolean(nextSet);

    updateResultsUrl();

    // The first game of each set sets the art behind the page.
    const setArt = getBackdropArt(set.games[0]);

    if (setArt) {
      paintBackdrop([setArt]);
    }
  }

  // Your vibe and party size must fit. A game that misses on
  // session length or difficulty (one, not both) is a close match.
  function findMatches(answers) {
    const candidates = cachedGames
      .filter((game) => {
        const moodMatches = game.mood.includes(answers.mood);

        const companyMatches =
          answers.company === "any" || game.company.includes(answers.company);

        const enoughReviews = game.reviewCount >= 5000;

        return moodMatches && companyMatches && enoughReviews && fitsBudget(game);
      })
      .sort(compareMatches);

    return {
      exact: candidates.filter((game) => getMatchScore(game, answers) === 4),
      close: candidates.filter((game) => getMatchScore(game, answers) === 3)
    };
  }

  // ===== END OF RESULTS =====
  // Under the last set: how many games there were, and the other vibes
  // with the same three answers, each with how many games it has, so
  // the next step is one click instead of a trip back to the quiz.
  function fillEndOfResults() {
    const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "es"}`;

    document.querySelector("#results-end-note").textContent = closeGames.length
      ? exactGames.length
        ? `You’ve seen all ${plural(exactGames.length, "full match")} and ${plural(closeGames.length, "close match")}.`
        : `You’ve seen all ${plural(closeGames.length, "close match")}.`
      : `You’ve seen all ${exactGames.length} ${exactGames.length === 1 ? "game" : "games"} that fit your answers. None are one answer off, so there are no close matches.`;

    const vibeLinks = knownMoods
      .filter((mood) => mood !== quizAnswers.mood)
      .map((mood) => {
        const { exact, close } = findMatches({ ...quizAnswers, mood });
        return { mood, count: exact.length + close.length };
      })
      .filter(({ count }) => count > 0)
      .map(({ mood, count }) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const name = document.createElement("span");
        const total = document.createElement("span");
        const vibeUrl = new URL(window.location.href);

        vibeUrl.searchParams.set("mood", mood);
        vibeUrl.searchParams.delete("set");

        link.className = `secondary-link vibe-link vibe-link--${mood}`;
        link.href = vibeUrl.href;
        name.className = "vibe-link-name";
        name.textContent = answerLabels.mood[mood];
        total.className = "vibe-link-count";
        total.textContent = `${count} ${count === 1 ? "game" : "games"}`;

        link.append(name, total);
        item.append(link);
        return item;
      });

    document.querySelector(".results-end-list").replaceChildren(...vibeLinks);
    document.querySelector("#results-end-vibes").hidden = !vibeLinks.length;
  }

  function refreshMatches() {
    ({ exact: exactGames, close: closeGames } = findMatches(quizAnswers));

    resultSets = [
      ...toSets(exactGames, "exact"),
      ...toSets(closeGames, "close")
    ];
    currentSet = Math.max(1, Math.min(currentSet, resultSets.length));
    fillEndOfResults();
    showSet();
    holdGridHeight();
  }

  async function loadGames() {
    if (
      !quizAnswers.time ||
      !quizAnswers.company ||
      !quizAnswers.mood ||
      !quizAnswers.effort
    ) {
      // An unfinished quiz: say how far it got, and offer one clear way
      // forward. The button keeps any answers already given, so the
      // quiz picks up where it stopped. The filter and the edit links
      // have nothing to act on yet, so they step aside.
      const answeredCount = [
        quizAnswers.time,
        quizAnswers.company,
        quizAnswers.mood,
        quizAnswers.effort
      ].filter(Boolean).length;
      const finishQuiz = document.querySelector("#finish-quiz");

      resultsStatus.textContent =
        answeredCount === 0
          ? "Clear the four quiz stages to see your picks."
          : `Your quiz has ${answeredCount} of 4 stages cleared. Finish it to see your picks.`;

      // Nothing to show yet, so the heading says so.
      document.querySelector("#results-title").textContent = "No picks yet";
      document.title = "No picks yet | GameMatch";

      finishQuiz.href = backToQuiz.href;
      finishQuiz.textContent =
        answeredCount === 0 ? "Take the quiz" : "Finish the quiz";

      document.querySelector("#results-empty").hidden = false;
      document.querySelector(".results-filters").hidden = true;
      document.querySelector(".results-actions").hidden = true;

      resultsList.removeAttribute("aria-busy");
      return;
    }

    // A finished quiz: remember its vibe for the other pages.
    saveMood(quizAnswers.mood);
    showMood(quizAnswers.mood);
    resultsStatus.textContent = "Loading game information…";

    try {
      await getGames();

      filters.hidden = false;
      refreshMatches();
      // Measure again once the web fonts are in: they set the wrapping.
      document.fonts?.ready.then(holdGridHeight);
    } catch (error) {
      resultsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load games:", error);
    } finally {
      resultsList.removeAttribute("aria-busy");
    }
  }

  // ===== SURPRISE PICKS =====

  const shuffleButton = document.querySelector("#shuffle-picks");
  const picksPerSurprise = 3;

  // Fisher–Yates: every game in the pool is equally likely.
  function pickRandomGames(pool, count) {
    const shuffled = [...pool];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] =
        [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled.slice(0, count);
  }

  // The picks live in the URL, so coming back from a game's details
  // shows the same three instead of a fresh draw.
  async function showSurprise(reshuffle = false) {
    resultsStatus.textContent = "Picking three games…";

    try {
      const pool = (await getGames()).filter((game) => {
        return game.reviewCount >= 5000 && fitsBudget(game);
      });
      filters.hidden = false;
      shuffleButton.disabled = pool.length <= picksPerSurprise;
      document.querySelector("#results-title").textContent =
        pool.length >= picksPerSurprise ? "Three random games to try" : "Surprise picks";

      const savedIds = (quizParams.get("picks") || "")
        .split(",")
        .map(Number);
      const savedPicks = savedIds
        .map((id) => pool.find((game) => game.id === id))
        .filter(Boolean);

      let picks = savedPicks;

      if (reshuffle || picks.length !== picksPerSurprise) {
        // A new draw avoids the games already on screen when it can.
        const fresh = pool.filter((game) => !savedIds.includes(game.id));
        picks = pickRandomGames(
          fresh.length >= picksPerSurprise ? fresh : pool,
          picksPerSurprise
        );
      }

      quizParams.set("picks", picks.map((game) => game.id).join(","));
      const surpriseUrl = new URL(window.location.href);
      surpriseUrl.search = quizParams.toString();
      window.history.replaceState(null, "", surpriseUrl.href);

      resultsList.replaceChildren(
        ...picks.map((game, index) => buildCard(game, index))
      );

      if (!picks.length) {
        resultsStatus.textContent = "No games within this budget. Try a higher limit.";
        return;
      }

      const topPickArt = getBackdropArt(picks[0]);

      if (topPickArt) {
        paintBackdrop([topPickArt]);
      }

      // The names repeat the cards, so they are for screen readers
      // only: each shuffle is announced with what changed.
      const pickedNames = document.createElement("span");
      pickedNames.className = "visually-hidden";
      pickedNames.textContent =
        ` Now showing ${picks.map((game) => game.name).join(", ")}.`;

      resultsStatus.replaceChildren(
        `Picked at random from ${pool.length} games, not matched to you.`,
        pickedNames
      );
    } catch (error) {
      resultsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load games:", error);
    } finally {
      resultsList.removeAttribute("aria-busy");
    }
  }

  // ===== RESULTS CONTROLS =====

  function setBudgetOpen(open) {
    budgetButton.setAttribute("aria-expanded", String(open));
    budgetList.hidden = !open;
    if (open) {
      budgetList.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
      budgetList.scrollIntoView({ block: "nearest" });
    }
  }

  budgetButton.addEventListener("click", () => setBudgetOpen(budgetList.hidden));
  budgetPicker.addEventListener("keydown", (event) => {
    if ((event.key === "Escape" || event.key === "Tab") && !budgetList.hidden) {
      setBudgetOpen(false);
      budgetButton.focus({ preventScroll: true });
      return;
    }

    const index = budgetOptions.indexOf(event.target);
    const last = budgetOptions.length - 1;
    const destinations = {
      ArrowDown: Math.min(index + 1, last),
      ArrowUp: Math.max(index - 1, 0),
      Home: 0,
      End: last
    };
    if (!Object.hasOwn(destinations, event.key)) return;

    event.preventDefault();
    if (budgetList.hidden) {
      setBudgetOpen(true);
    } else {
      budgetOptions[destinations[event.key]].focus();
    }
  });

  function closeOutsideBudget(event) {
    if (!budgetList.hidden && !budgetPicker.contains(event.target)) {
      setBudgetOpen(false);
    }
  }
  document.addEventListener("pointerdown", closeOutsideBudget);
  document.addEventListener("focusin", closeOutsideBudget);

  budgetList.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    if (!option) return;

    setBudgetOpen(false);
    budgetButton.focus({ preventScroll: true });
    if (option.value === budget) return;

    budget = option.value;
    displayBudget();
    currentSet = 1;
    quizParams.delete("set");
    if (budget) {
      quizParams.set("budget", budget);
    } else {
      quizParams.delete("budget");
    }

    const url = new URL(window.location.href);
    url.search = quizParams.toString();
    window.history.replaceState(null, "", url.href);
    if (isSurprise) {
      showSurprise(true);
    } else {
      const editUrl = new URL(backToQuiz.href);
      editUrl.search = url.search;
      backToQuiz.href = editUrl.href;
      refreshMatches();
    }
  });

  if (isSurprise) {
    document.querySelector("#results-title").textContent =
      "Three random games to try";
    document.title = "Surprise picks | GameMatch";
    document.querySelector(".results-reset-link").hidden = true;
    shuffleButton.hidden = false;


    // Focus stays on the button so a keyboard player can keep
    // shuffling; the status line announces the new names.
    shuffleButton.addEventListener("click", () => {
      showSurprise(true);
    });

    showSurprise();
  } else {
    nextSetButton.addEventListener("click", () => {
      currentSet += 1;
      showSet();
      focusFirstResult();
    });

    previousSetButton.addEventListener("click", () => {
      currentSet -= 1;
      showSet();
      focusFirstResult();
    });

    loadGames();
  }
}

// ===== MORE LIKE THIS =====
// Three games close to the one on screen. With quiz answers, they
// must fit the player's vibe and party size (the same rule as the
// results), so the suggestions never drift from what was asked for.
// Then games sharing the most genres come first, then the most vibe,
// party, session and difficulty tags, then the best-reviewed.

function countShared(first = [], second = []) {
  return first.filter((tag) => second.includes(tag)).length;
}

function findSimilarGames(game, games, answers, count = 3) {
  const hasAnswers = Boolean(answers.mood && answers.company);

  const sharedGenres = (other) => countShared(game.genres, other.genres);
  const sharedTags = (other) =>
    countShared(game.mood, other.mood) +
    countShared(game.company, other.company) +
    countShared(game.time, other.time) +
    countShared(game.effort, other.effort);

  function compareSimilar(first, second) {
    return (
      sharedGenres(second) - sharedGenres(first) ||
      sharedTags(second) - sharedTags(first) ||
      getReviewRank(second) - getReviewRank(first) ||
      second.reviewCount - first.reviewCount ||
      first.name.localeCompare(second.name)
    );
  }

  const others = games.filter((other) => {
    return other.id !== game.id && other.reviewCount >= 5000 && fitsBudget(other);
  });

  const fitsAnswers = (other) =>
    other.mood.includes(answers.mood) &&
    (answers.company === "any" || other.company.includes(answers.company));

  const sharesVibe = (other) => countShared(game.mood, other.mood) > 0;

  // First choice: games that fit the answers (or, without answers,
  // share this game's vibe). If that leaves fewer than three, the
  // rest come from games sharing this game's vibe.
  const preferred = others
    .filter(hasAnswers ? fitsAnswers : sharesVibe)
    .sort(compareSimilar);

  const backup = others
    .filter((other) => sharesVibe(other) && !preferred.includes(other))
    .sort(compareSimilar);

  return [...preferred, ...backup].slice(0, count);
}

function showSimilarGames(game, games, answers) {
  const section = document.querySelector("#similar-games");

  if (!section) {
    return;
  }

  const list = section.querySelector(".similar-games-list");
  const similarGames = findSimilarGames(game, games, answers);

  // Each link keeps the quiz answers (and where the player came
  // from), so "Back to results" and the fit line still work there.
  const linkParams = new URLSearchParams(window.location.search);

  list.replaceChildren(
    ...similarGames.map((other) => {
      const item = document.createElement("li");
      const card = document.createElement("article");
      const image = document.createElement("img");
      const copy = document.createElement("div");
      const title = document.createElement("h3");
      const link = document.createElement("a");
      const summary = document.createElement("p");

      card.className = "similar-card";

      image.src = other.headerImage;
      image.alt = "";
      image.width = 460;
      image.height = 215;
      image.loading = "lazy";

      linkParams.set("id", other.id);
      link.className = "similar-link";
      link.href = `game-details.html?${linkParams}`;
      link.textContent = other.name;

      copy.className = "similar-copy";
      summary.textContent = other.summary;

      title.append(link);
      copy.append(title, summary);
      card.append(image, copy);
      item.append(card);
      return item;
    })
  );

  section.hidden = similarGames.length === 0;
}

// ===== GAME DETAILS =====

const detailsContainer = document.querySelector("#game-details");

if (detailsContainer) {
  const detailsStatus = document.querySelector("#game-details-status");
  const detailsTemplate = document.querySelector("#game-details-template");
  const backLink = document.querySelector("#back-to-results");
  const backLabel = backLink.querySelector(".control-label");
  const detailsTitle = document.querySelector("#game-details-title");
  const detailsParams = new URLSearchParams(window.location.search);
  const gameId = Number(detailsParams.get("id"));

  // Return to the same quiz answers without keeping the game ID.
  detailsParams.delete("id");

  const fromHome = detailsParams.get("from") === "home";
  detailsParams.delete("from");

  const resultsUrl = new URL("results.html", window.location.href);
  resultsUrl.search = detailsParams.toString();
  backLink.href = resultsUrl.href;

  // From the homepage collection, the way back is the homepage.
  // From "Surprise me", it is the same three random picks.
  if (fromHome) {
    backLink.href = "index.html";
    backLabel.textContent = "Back to home";
  } else if (detailsParams.get("surprise") === "1") {
    backLabel.textContent = "Back to surprise picks";
  } else if (!detailsParams.get("mood")) {
    // No quiz answers came along, so there are no results to go back
    // to (they would be empty); home is the honest way back.
    backLink.href = "index.html";
    backLabel.textContent = "Back to home";
  }

  // The end of the page offers the same way back, and when the player
  // came from their own results, a way to change the answers too (the
  // same quiz link the results page gives).
  const endActions = document.querySelector(".details-end-actions");
  const endBackLink = document.querySelector("#back-to-results-end");
  const editAnswersLink = document.querySelector("#details-edit-answers");

  endBackLink.href = backLink.href;
  endBackLink.querySelector(".control-label").textContent =
    backLabel.textContent;

  if (
    !fromHome &&
    detailsParams.get("surprise") !== "1" &&
    detailsParams.get("mood")
  ) {
    const quizUrl = new URL("quiz.html", window.location.href);

    quizUrl.search = detailsParams.toString();
    ["show", "close", "exact", "set"].forEach((name) => {
      quizUrl.searchParams.delete(name);
    });
    editAnswersLink.href = quizUrl.href;
    editAnswersLink.hidden = false;
  }

  // A link that leads to no game: a real heading, a plain reason, and
  // a way to find one.
  function showMissingGame(heading, message) {
    detailsTitle.textContent = heading;
    document.title = `${heading} | GameMatch`;
    detailsStatus.textContent = message;
    document.querySelector("#details-missing").hidden = false;
  }

  async function loadGameDetails() {
    if (!gameId) {
      showMissingGame(
        "No game chosen",
        "This page shows one game at a time. Pick one from your results, or find one now."
      );
      detailsContainer.removeAttribute("aria-busy");
      return;
    }

    detailsStatus.textContent = "Loading game information…";

    try {
      const response = await fetch("data/games.json");

      if (!response.ok) {
        throw new Error(`Game data request failed: ${response.status}`);
      }

      const games = await response.json();
      const game = games.find((item) => item.id === gameId);

      if (!game) {
        showMissingGame(
          "Game not found",
          "This link doesn’t match a game in the collection. It may be mistyped or out of date."
        );
        return;
      }

      const content = detailsTemplate.content.cloneNode(true);

      detailsTitle.textContent = game.name;

      // Repeat the fit from the results card when the quiz answers came
      // along and the game is one the results could have shown.
      const answers = {
        time: detailsParams.get("time"),
        company: detailsParams.get("company"),
        mood: detailsParams.get("mood"),
        effort: detailsParams.get("effort")
      };
      const detailsFit = content.querySelector(".details-fit");
      const canExplainFit =
        Object.values(answers).every(Boolean) &&
        game.mood.includes(answers.mood) &&
        (answers.company === "any" || game.company.includes(answers.company));

      if (canExplainFit) {
        detailsFit.querySelector(".game-match-score").textContent =
          `${getMatchScore(game, answers)}/4`;
        detailsFit.querySelector(".details-fit-reason").textContent =
          getMatchExplanation(game, answers);
        detailsFit.hidden = false;
      }
      content.querySelector(".game-description").textContent =
        game.description;
      const developers = Array.isArray(game.developers)
        ? game.developers.filter((name) => {
          return typeof name === "string" && name.trim() !== "";
        })
        : [];

      content.querySelector(".game-developer-row").hidden =
        developers.length === 0;

      content.querySelector(".game-developers").textContent =
        developers.join(", ");

      const genreValue = content.querySelector(".game-genres");
      const excludedGenres = ["indie", "free to play", "early access"];

      const sourceGenres =
        Array.isArray(game.genres) && game.genres.length > 0
          ? game.genres
          : Array.isArray(game.steamGenres)
            ? game.steamGenres
            : [];

      const genres = [...new Set(
        sourceGenres
          .filter((name) => {
            return (
              typeof name === "string" &&
              name.trim() !== "" &&
              !excludedGenres.includes(name.trim().toLowerCase())
            );
          })
          .map((name) => name.trim())
      )].slice(0, 3);

      // Genres read as plain facts beside the developer, not as pills,
      // so nothing on the page looks like a filter that can be tapped.
      content.querySelector(".game-genre-row").hidden = genres.length === 0;
      genreValue.textContent = genres.join(", ");

      const priceValue = content.querySelector(".game-price");

      const hasPrice = hasUSPrice(game);
      priceValue.textContent = hasPrice ? formatPrice(game) : "Check price on Steam";

      content.querySelector(".game-review-label").textContent =
        game.reviewLabel;
      content.querySelector(".game-review-count").textContent =
        `${game.reviewCount.toLocaleString()} reviews`;

      // Price and reviews are a snapshot, not live data. When both were
      // checked the same day the date is stated once; otherwise each
      // keeps its own.
      const snapshot = content.querySelector(".game-snapshot");

      function checkedOn(date) {
        const time = document.createElement("time");
        time.dateTime = date;
        time.textContent = date;
        return time;
      }

      if (hasPrice && game.priceCheckedAt === game.reviewsCheckedAt) {
        snapshot.append(
          "US price (USD) and reviews checked ",
          checkedOn(game.reviewsCheckedAt),
          "."
        );
      } else if (hasPrice) {
        snapshot.append(
          "US price (USD) checked ",
          checkedOn(game.priceCheckedAt),
          ". Reviews checked ",
          checkedOn(game.reviewsCheckedAt),
          "."
        );
      } else {
        snapshot.append("Reviews checked ", checkedOn(game.reviewsCheckedAt), ".");
      }

      // ===== PRICE HISTORY (BEYOND STEAM) =====
      // Steam shows today's price only. For paid games, CheapShark's
      // records add the lowest price ever seen across major PC stores.
      // It changes rarely, so a dated snapshot stays accurate.
      const history = game.priceHistory;

      const hasHistory =
        game.isFree === false &&
        history &&
        Number.isInteger(history.lowestCents) &&
        typeof history.lowestDate === "string";

      if (hasHistory) {
        const usd = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD"
        });

        const lowestMonth = new Date(
          `${history.lowestDate}T00:00:00Z`
        ).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
          timeZone: "UTC"
        });

        // A second line under the Steam price, so the four facts stay
        // a 2 × 2 sheet: "All-time low $5.99 · Dec 2019".
        const lowestNote = content.querySelector(".game-lowest-note");

        lowestNote.textContent =
          `All-time low ${usd.format(history.lowestCents / 100)} · ${lowestMonth}`;
        lowestNote.hidden = false;

        const source = document.createElement("a");
        source.href = "https://www.cheapshark.com/";
        source.textContent = "CheapShark";

        if (history.checkedAt === game.priceCheckedAt) {
          snapshot.append(" Lowest price from ", source, ".");
        } else {
          snapshot.append(
            " Lowest price from ",
            source,
            ", checked ",
            checkedOn(history.checkedAt),
            "."
          );
        }
      }

      const gallery = content.querySelector(".game-gallery");
      const image = content.querySelector(".gallery-main-image");
      const thumbnails = content.querySelector(".gallery-thumbnails");
      const galleryStatus = content.querySelector(".gallery-status");
      const galleryPosition = content.querySelector(".gallery-position");
      const previousImageButton = content.querySelector(
        ".gallery-arrow--previous"
      );
      const nextImageButton = content.querySelector(".gallery-arrow--next");
      const galleryDots = content.querySelector(".gallery-dots");

      const galleryImages = [];

      // Gameplay leads: screenshots fill the 16:9 frame exactly, while
      // the wider cover art would sit between dark bands. The cover
      // stays available as the last thumbnail.
      if (Array.isArray(game.screenshots)) {
        galleryImages.push(...game.screenshots);
      }

      if (game.headerImage) {
        galleryImages.push({
          thumbnail: game.headerImage,
          full: game.headerImage,
          alt: `${game.name} cover artwork`
        });
      }

      // The first image is what people see first: fetch it ahead of the
      // thumbnails.
      image.fetchPriority = "high";

      let requestedImage = 0;

      // Each screenshot comes in three Steam sizes: 116px (about 6 KB),
      // 600px (about 85 KB) and 1920px (about 470 KB). The strip uses
      // the 116px file, and the large frame fetches only the one size it
      // can show.
      function getStripVersion(galleryImage) {
        return galleryImage.thumbnail.replace(".600x338.", ".116x65.");
      }

      // The 600px file stays sharp until the frame is wider than it can
      // fill. Pixel density is capped at 1.5, so phones keep the 600px
      // file instead of downloading the 1920px one.
      function getFrameVersion(galleryImage) {
        const neededWidth =
          image.clientWidth * Math.min(window.devicePixelRatio, 1.5);

        return neededWidth > 600 ? galleryImage.full : galleryImage.thumbnail;
      }

      function showImage(index) {
        const selectedImage = galleryImages[index];

        requestedImage = index;
        image.hidden = false;
        image.alt = selectedImage.alt;
        galleryStatus.textContent = "";

        if (selectedImage.thumbnail === selectedImage.full) {
          image.src = selectedImage.full;
        } else {
          // Answer at once with the strip's copy, already downloaded,
          // then swap in the sharp version once it has decoded.
          const sharpSource = getFrameVersion(selectedImage);
          image.src = getStripVersion(selectedImage);

          const sharpImage = new Image();
          sharpImage.src = sharpSource;
          sharpImage.decode().then(() => {
            if (requestedImage === index) {
              image.src = sharpSource;
            }
          }).catch(() => {
            // Keep the small copy if the larger image fails.
          });
        }

        thumbnails.querySelectorAll("button").forEach((button, buttonIndex) => {
          button.setAttribute("aria-pressed", String(buttonIndex === index));
        });
        galleryDots.querySelectorAll(".gallery-dot").forEach((dot, dotIndex) => {
          dot.classList.toggle("is-current", dotIndex === index);
        });

        keepThumbnailInView(index);
      }

      // On narrow screens the strip scrolls sideways: bring the current
      // thumbnail into it without scrolling the page itself.
      function keepThumbnailInView(index) {
        const button = thumbnails.querySelectorAll("button")[index];

        if (!button || thumbnails.hidden) {
          return;
        }

        const strip = thumbnails.getBoundingClientRect();
        const thumb = button.getBoundingClientRect();

        if (thumb.left < strip.left || thumb.right > strip.right) {
          thumbnails.scrollBy({
            left: thumb.left - strip.left - (strip.width - thumb.width) / 2,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth"
          });
        }
      }

      // Previous and next wrap around, so neither is ever a dead end.
      function stepImage(direction, from = requestedImage) {
        const count = galleryImages.length;
        const index = (from + direction + count) % count;

        showImage(index);
        galleryPosition.textContent =
          `Image ${index + 1} of ${count}: ${galleryImages[index].alt}`;

        return index;
      }

      previousImageButton.addEventListener("click", () => stepImage(-1));
      nextImageButton.addEventListener("click", () => stepImage(1));

      // Left and right arrow keys step through the images while focus is
      // on the arrows or the thumbnails; on a thumbnail, focus follows.
      gallery.addEventListener("keydown", (event) => {
        if (
          galleryImages.length < 2 ||
          (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
          !event.target.closest(".gallery-arrow, .gallery-thumbnail")
        ) {
          return;
        }

        event.preventDefault();
        const thumbnailButtons = [...thumbnails.querySelectorAll("button")];
        const focusedThumbnail = thumbnailButtons.indexOf(
          event.target.closest(".gallery-thumbnail")
        );
        const index = stepImage(
          event.key === "ArrowLeft" ? -1 : 1,
          focusedThumbnail === -1 ? requestedImage : focusedThumbnail
        );

        if (focusedThumbnail !== -1) {
          thumbnailButtons[index].focus();
        }
      });

      // A sideways swipe on the image does the same on touch screens.
      // Vertical drags still scroll the page (touch-action: pan-y).
      let swipeStart = null;

      image.addEventListener("pointerdown", (event) => {
        swipeStart =
          event.pointerType === "touch"
            ? { x: event.clientX, y: event.clientY }
            : null;
      });

      image.addEventListener("pointerup", (event) => {
        if (!swipeStart || galleryImages.length < 2) {
          return;
        }

        const deltaX = event.clientX - swipeStart.x;
        const deltaY = event.clientY - swipeStart.y;
        swipeStart = null;

        if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
          stepImage(deltaX < 0 ? 1 : -1);
        }
      });

      image.addEventListener("pointercancel", () => {
        swipeStart = null;
      });

      image.addEventListener("error", () => {
        image.hidden = true;
        galleryStatus.textContent =
          "This image could not be loaded. Choose another thumbnail if available.";
      });

      galleryImages.forEach((galleryImage, index) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        const thumbnail = document.createElement("img");

        button.type = "button";
        button.className = "gallery-thumbnail";
        button.setAttribute("aria-label", `Show ${galleryImage.alt}`);

        thumbnail.src = getStripVersion(galleryImage);
        thumbnail.alt = "";
        thumbnail.width = 116;
        thumbnail.height = 65;

        button.addEventListener("click", () => {
          showImage(index);
        });

        button.append(thumbnail);
        item.append(button);
        thumbnails.append(item);

        const dot = document.createElement("button");

        dot.type = "button";
        dot.className = "gallery-dot";
        dot.tabIndex = -1;
        dot.addEventListener("click", () => {
          showImage(index);
        });
        galleryDots.append(dot);
      });

      thumbnails.hidden = galleryImages.length < 2;
      galleryDots.hidden = galleryImages.length < 2;
      previousImageButton.hidden = galleryImages.length < 2;
      nextImageButton.hidden = galleryImages.length < 2;

      const steamLink = content.querySelector(".game-steam-link");
      steamLink.href = game.steamUrl;

      detailsContainer.replaceChildren(content);

      // Pick the first image only once the frame is on the page, so its
      // width can decide which size to download.
      if (galleryImages.length > 0) {
        showImage(0);
      } else {
        image.hidden = true;
        galleryStatus.textContent = "No images are available for this game.";
      }
      detailsStatus.textContent = "";
      document.title = `${game.name} | GameMatch`;
      endActions.hidden = false;

      // The first screenshot, at the size the gallery frame already
      // downloads (so it costs nothing extra), becomes a soft wash of
      // the game's world behind the top of the page. Games without
      // screenshots fall back to their cover art.
      const backdropSource =
        galleryImages[0] && galleryImages[0].thumbnail !== galleryImages[0].full
          ? getFrameVersion(galleryImages[0])
          : game.headerImage;

      if (backdropSource) {
        paintBackdrop([backdropSource]);
      }

      showSimilarGames(game, games, answers);
    } catch (error) {
      detailsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load game details:", error);
    } finally {
      detailsContainer.removeAttribute("aria-busy");
    }
  }

  loadGameDetails();
}
