// 학습 시스템 메인 스크립트

const chapters = [
    { id: 1, title: '01. 이산확률변수와 확률분포', file: '01_데이터의_정리와_해석.md', quiz: '문제_01_이산확률변수와_확률분포.md' },
    { id: 2, title: '02. 연속확률변수와 확률밀도함수', file: '02_연속확률변수와_확률밀도함수.md', quiz: '문제_02_연속확률변수와_확률밀도함수.md' },
    { id: 3, title: '03. 이항분포', file: '03_이항분포.md', quiz: '문제_03_이항분포.md' },
    { id: 4, title: '04. 정규분포', file: '04_정규분포.md', quiz: '문제_04_정규분포.md' },
    { id: 5, title: '05. 이항분포와 정규분포의 관계', file: '05_이항분포와_정규분포의_관계.md', quiz: '문제_05_이항분포와_정규분포의_관계.md' },
    { id: 6, title: '06. 통계적 추정', file: '06_통계적_추정.md', quiz: '문제_06_통계적_추정.md' },
    { id: 7, title: '07. 모비율의 추정', file: '07_모비율의_추정.md', quiz: '문제_07_모비율의_추정.md' }
];

let currentChapter = 0;
let completedChapters = new Set();
let quizData = null;
let userAnswers = {};

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadProgress();
    renderChapterList();
    loadChapter(0);
    setupEventListeners();
});

// 진행상황 로드
function loadProgress() {
    const saved = localStorage.getItem('statistics-progress');
    if (saved) {
        completedChapters = new Set(JSON.parse(saved));
    }
}

// 진행상황 저장
function saveProgress() {
    localStorage.setItem('statistics-progress', JSON.stringify([...completedChapters]));
    updateProgressBar();
}

// 진행률 업데이트
function updateProgressBar() {
    const percentage = (completedChapters.size / chapters.length) * 100;
    document.getElementById('progressFill').style.width = percentage + '%';
    document.getElementById('progressText').textContent = Math.round(percentage) + '%';
}

// 챕터 목록 렌더링
function renderChapterList() {
    const list = document.getElementById('chapterList');
    list.innerHTML = '';
    
    chapters.forEach((chapter, index) => {
        const li = document.createElement('li');
        li.className = 'chapter-item';
        
        const btn = document.createElement('button');
        btn.className = 'chapter-btn';
        if (index === currentChapter) btn.classList.add('active');
        if (completedChapters.has(chapter.id)) btn.classList.add('completed');
        
        const num = document.createElement('span');
        num.textContent = String(index + 1).padStart(2, '0');
        num.style.fontWeight = 'bold';
        num.style.marginRight = '8px';
        
        btn.appendChild(num);
        btn.appendChild(document.createTextNode(chapter.title.replace(/^\d+\.\s*/, '')));
        btn.onclick = () => loadChapter(index);
        
        li.appendChild(btn);
        list.appendChild(li);
    });
    
    updateProgressBar();
}

// 챕터 로드
async function loadChapter(index) {
    if (index < 0 || index >= chapters.length) return;
    
    currentChapter = index;
    const chapter = chapters[index];
    
    // UI 업데이트
    renderChapterList();
    document.getElementById('contentArea').innerHTML = '<div class="loading">학습 자료를 불러오는 중입니다...</div>';
    document.getElementById('quizSection').style.display = 'none';
    
    try {
        // 마크다운 로드
        const response = await fetch(chapter.file);
        const markdown = await response.text();
        
        // 마크다운을 HTML로 변환
        const html = marked.parse(markdown);
        document.getElementById('contentArea').innerHTML = html;
        
        // MathJax로 수식 렌더링
        if (window.MathJax) {
            MathJax.typesetPromise([document.getElementById('contentArea')]);
        }
        
        // 문제 로드
        await loadQuiz(chapter.quiz);
        
        // 네비게이션 업데이트
        updateNavigation();
        
        // 상단으로 스크롤
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
    } catch (error) {
        console.error('챕터 로드 실패:', error);
        document.getElementById('contentArea').innerHTML = '<p style="color: red;">학습 자료를 불러오는데 실패했습니다.</p>';
    }
}

// 퀴즈 로드
async function loadQuiz(quizFile) {
    try {
        const response = await fetch(quizFile);
        const markdown = await response.text();
        
        quizData = parseQuiz(markdown);
        userAnswers = {};
        
        if (quizData.shortAnswer.length > 0 || quizData.multipleChoice.length > 0) {
            document.getElementById('quizSection').style.display = 'block';
            renderQuiz();
        }
        
    } catch (error) {
        console.error('퀴즈 로드 실패:', error);
    }
}

// 퀴즈 파싱
function parseQuiz(markdown) {
    const quiz = {
        shortAnswer: [],
        multipleChoice: []
    };
    
    const lines = markdown.split('\n');
    let currentSection = null;
    let currentQuestion = null;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.includes('단답형 문제')) {
            currentSection = 'short';
        } else if (line.includes('객관식 문제')) {
            currentSection = 'multiple';
        } else if (line.startsWith('### 문제')) {
            if (currentQuestion) {
                if (currentSection === 'short') {
                    quiz.shortAnswer.push(currentQuestion);
                } else if (currentSection === 'multiple') {
                    quiz.multipleChoice.push(currentQuestion);
                }
            }
            
            const questionNum = line.match(/\d+/)[0];
            currentQuestion = {
                id: questionNum,
                question: '',
                choices: [],
                answer: ''
            };
        } else if (currentQuestion) {
            if (line.startsWith('**정답:**')) {
                currentQuestion.answer = line.replace('**정답:**', '').trim();
            } else if (line.match(/^[①②③④]/)) {
                currentQuestion.choices.push(line);
            } else if (line && !line.startsWith('---') && !line.startsWith('#')) {
                if (!currentQuestion.question) {
                    currentQuestion.question = line;
                } else {
                    currentQuestion.question += ' ' + line;
                }
            }
        }
    }
    
    // 마지막 문제 추가
    if (currentQuestion) {
        if (currentSection === 'short') {
            quiz.shortAnswer.push(currentQuestion);
        } else if (currentSection === 'multiple') {
            quiz.multipleChoice.push(currentQuestion);
        }
    }
    
    return quiz;
}

// 퀴즈 렌더링
function renderQuiz() {
    const content = document.getElementById('quizContent');
    content.innerHTML = '';
    
    if (!quizData) return;
    
    // 단답형
    if (quizData.shortAnswer.length > 0) {
        const shortSection = document.createElement('div');
        shortSection.innerHTML = '<h3 style="color: #667eea; margin-bottom: 20px;">단답형 문제</h3>';
        
        quizData.shortAnswer.forEach((q, idx) => {
            const qDiv = document.createElement('div');
            qDiv.className = 'question-item';
            qDiv.innerHTML = `
                <div class="question-text">문제 ${q.id}. ${q.question}</div>
                <input type="text" class="answer-input" id="short-${idx}" placeholder="답을 입력하세요">
                <button class="check-answer-btn" onclick="checkShortAnswer(${idx})">정답 확인</button>
                <div id="feedback-short-${idx}"></div>
            `;
            shortSection.appendChild(qDiv);
        });
        
        content.appendChild(shortSection);
    }
    
    // 객관식
    if (quizData.multipleChoice.length > 0) {
        const multiSection = document.createElement('div');
        multiSection.innerHTML = '<h3 style="color: #667eea; margin: 30px 0 20px;">객관식 문제</h3>';
        
        quizData.multipleChoice.forEach((q, idx) => {
            const qDiv = document.createElement('div');
            qDiv.className = 'question-item';
            
            let choicesHtml = '';
            q.choices.forEach((choice, cIdx) => {
                choicesHtml += `<button class="choice-btn" onclick="selectChoice(${idx}, ${cIdx}, '${choice[0]}')">${choice}</button>`;
            });
            
            qDiv.innerHTML = `
                <div class="question-text">문제 ${q.id}. ${q.question}</div>
                <div id="choices-${idx}">${choicesHtml}</div>
                <button class="check-answer-btn" onclick="checkMultipleChoice(${idx})" style="display: none;" id="check-multi-${idx}">정답 확인</button>
                <div id="feedback-multi-${idx}"></div>
            `;
            multiSection.appendChild(qDiv);
        });
        
        content.appendChild(multiSection);
    }
    
    // 점수 표시
    const scoreDiv = document.createElement('div');
    scoreDiv.className = 'score-display';
    scoreDiv.id = 'scoreDisplay';
    scoreDiv.style.display = 'none';
    content.appendChild(scoreDiv);
}

// 단답형 답안 확인
function checkShortAnswer(idx) {
    const input = document.getElementById(`short-${idx}`);
    const feedback = document.getElementById(`feedback-short-${idx}`);
    const userAnswer = input.value.trim();
    const correctAnswer = quizData.shortAnswer[idx].answer;
    
    if (!userAnswer) {
        feedback.innerHTML = '<div class="feedback wrong">답을 입력해주세요.</div>';
        return;
    }
    
    userAnswers[`short-${idx}`] = userAnswer;
    
    // 정답 비교 (공백, 대소문자 무시)
    const isCorrect = userAnswer.replace(/\s/g, '').toLowerCase() === 
                     correctAnswer.replace(/\s/g, '').toLowerCase() ||
                     userAnswer === correctAnswer;
    
    if (isCorrect) {
        feedback.innerHTML = '<div class="feedback correct">✓ 정답입니다!</div>';
        input.disabled = true;
    } else {
        feedback.innerHTML = `<div class="feedback wrong">✗ 오답입니다. 정답: ${correctAnswer}</div>`;
    }
}

// 객관식 선택
function selectChoice(qIdx, cIdx, symbol) {
    userAnswers[`multi-${qIdx}`] = symbol;
    
    // 모든 선택 초기화
    const choices = document.querySelectorAll(`#choices-${qIdx} .choice-btn`);
    choices.forEach(btn => btn.classList.remove('selected'));
    
    // 선택한 버튼 강조
    choices[cIdx].classList.add('selected');
    
    // 확인 버튼 표시
    document.getElementById(`check-multi-${qIdx}`).style.display = 'inline-block';
}

// 객관식 답안 확인
function checkMultipleChoice(idx) {
    const feedback = document.getElementById(`feedback-multi-${idx}`);
    const userAnswer = userAnswers[`multi-${idx}`];
    const correctAnswer = quizData.multipleChoice[idx].answer;
    
    if (!userAnswer) {
        feedback.innerHTML = '<div class="feedback wrong">답을 선택해주세요.</div>';
        return;
    }
    
    const choices = document.querySelectorAll(`#choices-${idx} .choice-btn`);
    choices.forEach(btn => {
        btn.disabled = true;
        if (btn.textContent.startsWith(correctAnswer)) {
            btn.classList.add('correct');
        } else if (btn.textContent.startsWith(userAnswer) && userAnswer !== correctAnswer) {
            btn.classList.add('wrong');
        }
    });
    
    if (userAnswer === correctAnswer) {
        feedback.innerHTML = '<div class="feedback correct">✓ 정답입니다!</div>';
    } else {
        feedback.innerHTML = `<div class="feedback wrong">✗ 오답입니다. 정답: ${correctAnswer}</div>`;
    }
    
    document.getElementById(`check-multi-${idx}`).style.display = 'none';
}

// 네비게이션 업데이트
function updateNavigation() {
    const nav = document.getElementById('navigation');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    nav.style.display = 'flex';
    
    prevBtn.disabled = currentChapter === 0;
    nextBtn.disabled = currentChapter === chapters.length - 1;
    
    if (currentChapter === chapters.length - 1) {
        nextBtn.textContent = '학습 완료';
    } else {
        nextBtn.textContent = '다음 단원 →';
    }
}

// 이벤트 리스너 설정
function setupEventListeners() {
    document.getElementById('prevBtn').addEventListener('click', () => {
        if (currentChapter > 0) {
            markChapterComplete();
            loadChapter(currentChapter - 1);
        }
    });
    
    document.getElementById('nextBtn').addEventListener('click', () => {
        if (currentChapter < chapters.length - 1) {
            markChapterComplete();
            loadChapter(currentChapter + 1);
        } else {
            markChapterComplete();
            alert('모든 단원을 완료했습니다! 🎉');
        }
    });
    
    document.getElementById('quizToggle').addEventListener('click', (e) => {
        const content = document.getElementById('quizContent');
        const btn = e.target;
        
        if (content.classList.contains('active')) {
            content.classList.remove('active');
            btn.textContent = '문제 펼치기';
        } else {
            content.classList.add('active');
            btn.textContent = '문제 접기';
        }
    });
}

// 챕터 완료 표시
function markChapterComplete() {
    completedChapters.add(chapters[currentChapter].id);
    saveProgress();
    renderChapterList();
}

// 전역 함수로 노출 (HTML onclick에서 사용)
window.checkShortAnswer = checkShortAnswer;
window.selectChoice = selectChoice;
window.checkMultipleChoice = checkMultipleChoice;
