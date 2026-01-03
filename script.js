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

    statusMsg.innerText = "⏳ Đang kết nối AI... Vui lòng đợi trong giây lát.";
    
    try {
        const text = await file.text();
        
        const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `Bạn là giáo viên. Đọc văn bản này: "${text}". 
                        Hãy tạo 5 câu hỏi trắc nghiệm khách quan. Trả về duy nhất một mảng JSON (không kèm văn bản giải thích ngoài lề), cấu trúc: 
                        [{"question": "Nội dung câu hỏi?", "options": ["A","B","C","D"], "answer": 0, "explanation": "Giải thích tại sao chọn đáp án này"}]`
                    }]
                }]
            })
        });

        const data = await response.json();

        if (!response.ok || data.error) {
            const errorMsg = data.error ? data.error.message : "Lỗi kết nối API (404/500)";
            throw new Error(errorMsg);
        }

        if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
            const aiText = data.candidates[0].content.parts[0].text;
            const jsonMatch = aiText.match(/\[[\s\S]*\]/);
            
            if (jsonMatch) {
                quizData = JSON.parse(jsonMatch[0]);
                startQuiz();
            } else {
                throw new Error("AI trả về dữ liệu không đúng định dạng JSON.");
            }
        } else {
            throw new Error("Không nhận được phản hồi từ AI.");
        }

    } catch (e) {
        statusMsg.innerHTML = `<span style="color: #ef4444;">❌ Lỗi: ${e.message}</span>`;
        console.error("Chi tiết lỗi:", e);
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
    if (currentIdx < quizData.length) showQuestion();
    else showFinalResult();
};

function showFinalResult() {
    quizArea.classList.add('hidden');
    resultArea.classList.remove('hidden');
    document.getElementById('final-score').innerText = `${score}/${quizData.length}`;
    document.getElementById('result-message').innerText = score >= quizData.length / 2 ? "Tuyệt vời!" : "Cố gắng hơn nhé!";
}
