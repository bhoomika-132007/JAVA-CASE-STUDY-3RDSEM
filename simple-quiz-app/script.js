/**
 * ============================================================================
 * QUESTION BANK (Data Layer)
 * Easily add, remove, or edit questions in this array.
 * `answer` corresponds to the 0-based index in the `options` array.
 * ============================================================================
 */
const QUESTION_BANK = [
  {
    id: 1,
    difficulty: "easy",
    question: "What is the time complexity of accessing an element in an array by its index?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    answer: 0
  },
  {
    id: 2,
    difficulty: "easy",
    question: "Which data structure operates on a Last-In, First-Out (LIFO) principle?",
    options: ["Queue", "Linked List", "Stack", "Binary Tree"],
    answer: 2
  },
  {
    id: 3,
    difficulty: "easy",
    question: "In HTTP, which status code indicates that a requested resource was not found?",
    options: ["200 OK", "301 Moved Permanently", "403 Forbidden", "404 Not Found"],
    answer: 3
  },
  {
    id: 4,
    difficulty: "medium",
    question: "Which Git command creates a new branch and immediately switches to it?",
    options: [
      "git branch -m new-branch",
      "git checkout -b new-branch",
      "git merge new-branch",
      "git init new-branch"
    ],
    answer: 1
  },
  {
    id: 5,
    difficulty: "medium",
    question: "In relational databases, what does the 'A' in ACID stand for?",
    options: ["Asynchronous", "Authentication", "Atomicity", "Aggregation"],
    answer: 2
  },
  {
    id: 6,
    difficulty: "medium",
    question: "What is the worst-case time complexity of QuickSort?",
    options: ["O(n log n)", "O(n²)", "O(log n)", "O(n)"],
    answer: 1
  },
  {
    id: 7,
    difficulty: "medium",
    question: "In JavaScript, which array method creates a new array with elements that pass a test implemented by a provided function?",
    options: ["map()", "forEach()", "reduce()", "filter()"],
    answer: 3
  },
  {
    id: 8,
    difficulty: "hard",
    question: "Which SOLID principle states that objects of a superclass should be replaceable with objects of a subclass without breaking the application?",
    options: [
      "Single Responsibility Principle",
      "Open/Closed Principle",
      "Liskov Substitution Principle",
      "Dependency Inversion Principle"
    ],
    answer: 2
  },
  {
    id: 9,
    difficulty: "hard",
    question: "Which algorithm is commonly used to find the shortest path between nodes in a weighted graph with non-negative edge weights?",
    options: [
      "Dijkstra's Algorithm",
      "Depth-First Search (DFS)",
      "Kruskal's Algorithm",
      "Bubble Sort"
    ],
    answer: 0
  },
  {
    id: 10,
    difficulty: "hard",
    question: "In operating systems, what condition occurs when two or more processes are blocked forever, each waiting for a resource held by another?",
    options: ["Race Condition", "Deadlock", "Thrashing", "Context Switching"],
    answer: 1
  }
];

/**
 * ============================================================================
 * APPLICATION STATE & CONFIGURATION
 * ============================================================================
 */
const TIME_PER_QUESTION = 15; // seconds
const OPTION_LABELS = ["A", "B", "C", "D"];

let activeQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let timerInterval = null;
let timeRemaining = TIME_PER_QUESTION;
let isAnswered = false;
let userAnswers = []; // Stores review history for each question

/**
 * ============================================================================
 * DOM ELEMENT REFERENCES
 * ============================================================================
 */
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");

const difficultySelect = document.getElementById("difficulty-select");
const startBtn = document.getElementById("start-btn");
const nextBtn = document.getElementById("next-btn");
const restartBtn = document.getElementById("restart-btn");

const questionCounter = document.getElementById("question-counter");
const timerBadge = document.getElementById("timer-badge");
const timeLeftEl = document.getElementById("time-left");
const progressBar = document.getElementById("progress-bar");
const questionDifficulty = document.getElementById("question-difficulty");
const questionText = document.getElementById("question-text");
const optionsContainer = document.getElementById("options-container");
const feedbackMessage = document.getElementById("feedback-message");

const performanceMessage = document.getElementById("performance-message");
const finalScoreEl = document.getElementById("final-score");
const finalPercentageEl = document.getElementById("final-percentage");
const statCorrectEl = document.getElementById("stat-correct");
const statIncorrectEl = document.getElementById("stat-incorrect");
const statUnansweredEl = document.getElementById("stat-unanswered");
const reviewList = document.getElementById("review-list");

/**
 * ============================================================================
 * EVENT LISTENERS
 * ============================================================================
 */
startBtn.addEventListener("click", initQuiz);
nextBtn.addEventListener("click", handleNextQuestion);
restartBtn.addEventListener("click", resetToStart);

/**
 * ============================================================================
 * CORE QUIZ FUNCTIONS
 * ============================================================================
 */
function switchScreen(targetScreen) {
  [startScreen, quizScreen, resultScreen].forEach((screen) => {
    screen.classList.remove("active");
  });
  targetScreen.classList.add("active");
}

function initQuiz() {
  const selectedDifficulty = difficultySelect.value;

  // Filter questions by difficulty or use all
  activeQuestions =
    selectedDifficulty === "all"
      ? [...QUESTION_BANK]
      : QUESTION_BANK.filter((q) => q.difficulty === selectedDifficulty);

  // Reset state variables
  currentQuestionIndex = 0;
  score = 0;
  userAnswers = [];

  switchScreen(quizScreen);
  renderQuestion();
}

function renderQuestion() {
  clearInterval(timerInterval);
  isAnswered = false;
  timeRemaining = TIME_PER_QUESTION;

  const currentQ = activeQuestions[currentQuestionIndex];
  const totalQ = activeQuestions.length;

  // Update header metadata & progress bar
  questionCounter.textContent = `Question ${currentQuestionIndex + 1} of ${totalQ}`;
  const progressPercent = (currentQuestionIndex / totalQ) * 100;
  progressBar.style.width = `${progressPercent}%`;

  // Update question text & difficulty badge
  questionDifficulty.textContent = currentQ.difficulty;
  questionText.textContent = currentQ.question;

  // Reset footer UI
  feedbackMessage.textContent = "";
  feedbackMessage.className = "feedback-text";
  nextBtn.classList.add("hidden");
  nextBtn.textContent =
    currentQuestionIndex === totalQ - 1 ? "View Results" : "Next Question →";

  // Render multiple-choice option buttons
  optionsContainer.innerHTML = "";
  currentQ.options.forEach((optionText, index) => {
    const button = document.createElement("button");
    button.className = "option-btn";
    button.type = "button";
    button.innerHTML = `
      <span class="option-prefix">${OPTION_LABELS[index]}</span>
      <span>${escapeHTML(optionText)}</span>
    `;
    button.addEventListener("click", () => handleOptionSelect(index));
    optionsContainer.appendChild(button);
  });

  startTimer();
}

function startTimer() {
  updateTimerUI();

  timerInterval = setInterval(() => {
    timeRemaining--;
    updateTimerUI();

    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      handleTimeOut();
    }
  }, 1000);
}

function updateTimerUI() {
  timeLeftEl.textContent = timeRemaining;
  timerBadge.classList.remove("warning", "danger");

  if (timeRemaining <= 5) {
    timerBadge.classList.add("danger");
  } else if (timeRemaining <= 10) {
    timerBadge.classList.add("warning");
  }
}

function handleOptionSelect(selectedIndex) {
  if (isAnswered) return;
  isAnswered = true;
  clearInterval(timerInterval);

  const currentQ = activeQuestions[currentQuestionIndex];
  const correctIndex = currentQ.answer;
  const optionButtons = optionsContainer.querySelectorAll(".option-btn");

  // Disable all buttons and highlight correct/incorrect choices
  optionButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIndex) {
      btn.classList.add("correct");
    } else if (idx === selectedIndex) {
      btn.classList.add("incorrect");
    }
  });

  const isCorrect = selectedIndex === correctIndex;
  if (isCorrect) {
    score++;
    feedbackMessage.textContent = "Correct! Well done.";
    feedbackMessage.classList.add("text-success");
  } else {
    feedbackMessage.textContent = `Incorrect. The right answer is ${OPTION_LABELS[correctIndex]}.`;
    feedbackMessage.classList.add("text-danger");
  }

  // Record response for review screen
  userAnswers.push({
    question: currentQ.question,
    selectedText: currentQ.options[selectedIndex],
    correctText: currentQ.options[correctIndex],
    status: isCorrect ? "correct" : "incorrect"
  });

  nextBtn.classList.remove("hidden");
}

function handleTimeOut() {
  if (isAnswered) return;
  isAnswered = true;

  const currentQ = activeQuestions[currentQuestionIndex];
  const correctIndex = currentQ.answer;
  const optionButtons = optionsContainer.querySelectorAll(".option-btn");

  // Lock options and highlight the correct answer
  optionButtons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIndex) {
      btn.classList.add("correct");
    }
  });

  feedbackMessage.textContent = "Time's up! Moving to the next question...";
  feedbackMessage.classList.add("text-danger");

  userAnswers.push({
    question: currentQ.question,
    selectedText: "No answer (Timed out)",
    correctText: currentQ.options[correctIndex],
    status: "unanswered"
  });

  // Automatically advance after a brief 1.5s pause so the user sees the correct answer
  setTimeout(() => {
    handleNextQuestion();
  }, 1500);
}

function handleNextQuestion() {
  currentQuestionIndex++;

  if (currentQuestionIndex < activeQuestions.length) {
    renderQuestion();
  } else {
    progressBar.style.width = "100%";
    showResults();
  }
}

function showResults() {
  clearInterval(timerInterval);
  switchScreen(resultScreen);

  const totalQ = activeQuestions.length;
  const percentage = Math.round((score / totalQ) * 100);

  const incorrectCount = userAnswers.filter((a) => a.status === "incorrect").length;
  const unansweredCount = userAnswers.filter((a) => a.status === "unanswered").length;

  finalScoreEl.textContent = `${score} / ${totalQ}`;
  finalPercentageEl.textContent = `${percentage}%`;
  statCorrectEl.textContent = score;
  statIncorrectEl.textContent = incorrectCount;
  statUnansweredEl.textContent = unansweredCount;

  // Performance message tiers
  if (percentage >= 80) {
    performanceMessage.textContent = "Excellent! Strong command of CS fundamentals.";
  } else if (percentage >= 50) {
    performanceMessage.textContent = "Good Job! Solid foundation with room to grow.";
  } else {
    performanceMessage.textContent = "Keep Practicing! Review the breakdown below.";
  }

  // Render detailed Answer Review list
  reviewList.innerHTML = "";
  userAnswers.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = `review-item ${item.status}`;
    div.innerHTML = `
      <div class="review-q">${index + 1}. ${escapeHTML(item.question)}</div>
      <div class="review-meta">
        <span><strong>Your Answer:</strong> ${escapeHTML(item.selectedText)}</span>
        <span><strong>Correct Answer:</strong> ${escapeHTML(item.correctText)}</span>
      </div>
    `;
    reviewList.appendChild(div);
  });
}

function resetToStart() {
  clearInterval(timerInterval);
  switchScreen(startScreen);
}

/**
 * Utility to prevent HTML injection when rendering code-related option strings
 */
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}