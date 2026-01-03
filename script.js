let quizData = [];
let currentIdx = 0;
let score = 0;


const setupArea = document.getElementById('setup-area');
const quizArea = document.getElementById('quiz-area');
const resultArea = document.getElementById('result-area');
const generateBtn = document.getElementById('generate-btn');
const statusMsg = document.getElementById('status');


generateBtn.onclick = async () => {
    const file = document.getElementById('file-input').files[0];
    const apiKey = document.getElementById('api-key').value.trim();

    if (!file || !apiKey) {
        alert("Vui lòng nhập đủ API Key và chọn file tài liệu!");
        return;
    }

    statusMsg.innerText = "⏳ Đang kết nối AI để tạo bộ đề... Vui lòng đợi.";
    
    try {
        const text = await file.text();
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `Bạn là giáo viên. Đọc văn bản này: "${text}". 
                        Hãy tạo 5 câu hỏi trắc nghiệm. Trả về duy nhất JSON array dạng: 
                        [{"question": "...", "options": ["A","B","C","D"], "answer": 0, "explanation": "..."}]`
                    }]
                }]
            })
        });

        const data = await response.json();
        const aiText = data.candidates[0].content.parts[0].text;
        
        // Trích xuất JSON từ chuỗi AI trả về
        const jsonMatch = aiText.match(/\[.*\]/s);
        quizData = JSON.parse(jsonMatch[0]);

        startQuiz();
    } catch (e) {
        statusMsg.innerText = "❌ Lỗi: Không thể tạo câu hỏi. Hãy kiểm tra API Key.";
        console.error(e);
    }
};


function startQuiz() {
    setupArea.classList.add('hidden');
    quizArea.classList.remove('hidden');
    showQuestion();
}

function showQuestion() {
    const q = quizData[currentIdx];
    document.getElementById('progress').innerText = `Câu hỏi ${currentIdx + 1}/${quizData.length}`;
    document.getElementById('question-text').innerText = q.question;
    
    const container = document.getElementById('options-container');
    container.innerHTML = '';
    document.getElementById('explanation-container').classList.add('hidden');
    document.getElementById('next-btn').classList.add('hidden');

    q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.innerText = opt;
        btn.classList.add('option-btn');
        btn.onclick = () => selectOption(btn, i, q.answer, q.explanation);
        container.appendChild(btn);
    });
}


function selectOption(btn, selected, correct, exp) {
    const allBtns = document.querySelectorAll('.option-btn');
    allBtns.forEach(b => b.style.pointerEvents = 'none');

    if (selected === correct) {
        btn.classList.add('correct');
        score++;
    } else {
        btn.classList.add('wrong');
        allBtns[correct].classList.add('correct');
    }

    document.getElementById('explanation-text').innerText = exp;
    document.getElementById('explanation-container').classList.remove('hidden');
    document.getElementById('next-btn').classList.remove('hidden');
}


document.getElementById('next-btn').onclick = () => {
    currentIdx++;
    if (currentIdx < quizData.length) {
        showQuestion();
    } else {
        showFinalResult();
    }
};

function showFinalResult() {
    quizArea.classList.add('hidden');
    resultArea.classList.remove('hidden');
    document.getElementById('final-score').innerText = `${score}/${quizData.length}`;
    document.getElementById('result-message').innerText = 
        score >= quizData.length / 2 ? "Quá tuyệt vời! Bạn đã nắm vững kiến thức." : "Đừng buồn, hãy ôn lại tài liệu và thử lại nhé!";
}