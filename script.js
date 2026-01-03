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

    statusMsg.innerHTML = "⏳ Đang kết nối AI... (Quá trình này có thể mất 15 giây)";
    
    try {
        const text = await file.text();
        
        // Sử dụng endpoint chuẩn nhất hiện tại
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `Dựa vào văn bản sau: "${text.substring(0, 10000)}". 
                        Hãy soạn 5 câu hỏi trắc nghiệm. 
                        Trả về duy nhất định dạng mảng JSON (không có markdown, không có chữ thừa), cấu trúc:
                        [{"question": "câu hỏi?", "options": ["A","B","C","D"], "answer": 0, "explanation": "vì sao đúng"}]`
                    }]
                }]
            })
        });

        const data = await response.json();

        // 1. Kiểm tra nếu phản hồi từ Google có lỗi
        if (data.error) {
            throw new Error(`Google API báo lỗi: ${data.error.message} (Mã: ${data.error.status})`);
        }

        // 2. Kiểm tra nếu không có câu hỏi nào được tạo
        if (!data.candidates || !data.candidates[0].content) {
            throw new Error("AI không thể đọc hiểu tài liệu này. Hãy thử file ngắn gọn hơn.");
        }

        const aiText = data.candidates[0].content.parts[0].text;
        
        // 3. Trích xuất JSON bằng RegExp để tránh các đoạn chữ thừa của AI
        const jsonMatch = aiText.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            throw new Error("Dữ liệu AI trả về không đúng định dạng trắc nghiệm.");
        }

        quizData = JSON.parse(jsonMatch[0]);
        
        if (quizData.length === 0) throw new Error("Mảng câu hỏi bị trống.");

        startQuiz();

    } catch (e) {
        // Hiển thị lỗi ngay trên màn hình để bạn dễ đọc
        statusMsg.innerHTML = `<div style="background: #450a0a; border: 1px solid #ef4444; padding: 10px; border-radius: 8px; margin-top: 10px; color: #fca5a5;">
            <b>❌ Lỗi:</b> ${e.message}<br>
            <small>Gợi ý: Kiểm tra lại API Key hoặc dán tài liệu vào file .txt mới.</small>
        </div>`;
        console.error("Lỗi chi tiết:", e);
    }
};

function startQuiz() {
    setupArea.classList.add('hidden');
    quizArea.classList.remove('hidden');
    currentIdx = 0;
    score = 0;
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
    document.getElementById('result-message').innerText = score >= quizData.length / 2 ? "Rất tốt!" : "Hãy cố gắng ôn tập thêm nhé!";
}
