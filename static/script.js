document.addEventListener("DOMContentLoaded", () => {
    
    // --- Theme Toggling ---
    const themeToggleBtn = document.getElementById("themeToggle");
    const body = document.body;
    
    if(localStorage.getItem('theme') === 'dark') {
        body.classList.replace("light-mode", "dark-mode");
    }

    themeToggleBtn?.addEventListener("click", () => {
        if(body.classList.contains("light-mode")) {
            body.classList.replace("light-mode", "dark-mode");
            localStorage.setItem("theme", "dark");
        } else {
            body.classList.replace("dark-mode", "light-mode");
            localStorage.setItem("theme", "light");
        }
    });

    // --- Core Chat Elements ---
    const chatForm = document.getElementById("chatForm");
    const userInput = document.getElementById("userInput");
    const chatHistory = document.getElementById("chatHistory");
    const sendBtn = document.getElementById("sendBtn");
    
    let isQuizActive = true;
    let quizState = 0;
    let answers = {};
    let toolkitShown = false;

    // The Premium 8-Step Quiz Config
    const questions = [
        { 
            q: "Over the last few days, how would you describe your emotional state most often?", 
            key: "emotion", icon: "fa-heart", 
            opts: [{t:"Mostly positive", type:"positive"}, {t:"Mixed / fluctuating", type:"neutral"}, {t:"Often low", type:"negative"}, {t:"Frequently anxious", type:"severe"}, {t:"Emotionally numb", type:"severe"}] 
        },
        { 
            q: "How manageable have your responsibilities felt recently?", 
            key: "stress", icon: "fa-cloud", 
            opts: [{t:"Very manageable", type:"positive"}, {t:"Some pressure", type:"neutral"}, {t:"Quite stressful", type:"negative"}, {t:"Hard to cope with", type:"severe"}] 
        },
        { 
            q: "How has your mental and physical energy been lately?", 
            key: "energy", icon: "fa-bolt", 
            opts: [{t:"Strong and steady", type:"positive"}, {t:"Average", type:"neutral"}, {t:"Low", type:"negative"}, {t:"Severely drained", type:"severe"}] 
        },
        { 
            q: "How restorative has your sleep felt recently?", 
            key: "sleep", icon: "fa-moon", 
            opts: [{t:"Restful", type:"positive"}, {t:"Inconsistent", type:"neutral"}, {t:"Poor quality", type:"negative"}, {t:"Very poor / barely resting", type:"severe"}] 
        },
        { 
            q: "How easy has it been to concentrate lately?", 
            key: "focus", icon: "fa-bullseye", 
            opts: [{t:"Clear focus", type:"positive"}, {t:"Mild distraction", type:"neutral"}, {t:"Frequently distracted", type:"negative"}, {t:"Very difficult to focus", type:"severe"}] 
        },
        { 
            q: "How supported do you feel right now?", 
            key: "support", icon: "fa-user-group", 
            opts: [{t:"Well supported", type:"positive"}, {t:"Some support", type:"neutral"}, {t:"Limited support", type:"negative"}, {t:"Very alone", type:"severe"}] 
        },
        { 
            q: "What feels most challenging right now?", 
            key: "challenge", icon: "fa-mountain", 
            opts: [{t:"Academic / work pressure", type:"negative"}, {t:"Family stress", type:"negative"}, {t:"Relationship concerns", type:"negative"}, {t:"Overthinking", type:"negative"}, {t:"Burnout", type:"severe"}, {t:"Loneliness", type:"severe"}, {t:"Hard to identify", type:"neutral"}] 
        },
        { 
            q: "What would help most right now?", 
            key: "need", icon: "fa-hand-holding-heart", 
            opts: [{t:"Calmness", type:"neutral"}, {t:"Structure / focus", type:"neutral"}, {t:"Motivation", type:"neutral"}, {t:"Emotional support", type:"negative"}, {t:"Better rest", type:"neutral"}, {t:"Someone to listen", type:"negative"}] 
        }
    ];

    const contextAcknowledgments = {
        positive: ["That's great to hear 💙", "I'm so glad to hear that 💙", "That's wonderful 💙"],
        neutral: ["Thanks for sharing.", "Got it. Thank you.", "I appreciate you sharing that."],
        negative: ["I hear you. That can be draining.", "That makes sense. Thank you for telling me.", "I understand. That sounds heavy."],
        severe: ["Thank you for being honest. That sounds difficult.", "I hear you, and it's okay to feel that way.", "Thank you for trusting me with that. It sounds exhausting."]
    };

    function appendMessage(sender, text, htmlAddon = "") {
        const empty = document.getElementById("chatEmptyState");
        if(empty) empty.classList.add("hidden");

        const msgDiv = document.createElement("div");
        msgDiv.className = `message ${sender}-message`;
        
        if (sender === 'bot') {
            const avatarHtml = `<div class="bot-avatar"><i class="fa-solid fa-seedling"></i></div>`;
            const emojis = ['🤍', '✨', '🌿', '☁️', '🌸', '🍵'];
            const e = emojis[Math.floor(Math.random() * emojis.length)];
            const reactionHtml = `<div class="message-reaction">${e}</div>`;
            msgDiv.innerHTML = `${avatarHtml}<div class="msg-bubble">${text}${htmlAddon}${reactionHtml}</div>`;
        } else {
            msgDiv.innerHTML = `<div class="msg-bubble">${text}${htmlAddon}</div>`;
        }
        
        chatHistory.appendChild(msgDiv);
        scrollToBottom();
        return msgDiv;
    }

    function scrollToBottom() {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    function showTyping(id = "typingIndicator") {
        const msgDiv = document.createElement("div");
        msgDiv.className = `message bot-message typing-indicator-msg`;
        msgDiv.id = id;
        msgDiv.innerHTML = `<div class="bot-avatar"><i class="fa-solid fa-seedling"></i></div><div class="msg-bubble"><div class="typing-indicator"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div></div>`;
        chatHistory.appendChild(msgDiv);
        scrollToBottom();
    }

    function removeTyping(id = "typingIndicator") {
        const ind = document.getElementById(id);
        if(ind) ind.remove();
    }

    function getOptionsHtml(questionData, questionIndex) {
        let html = '<div class="chat-options-container">';
        questionData.opts.forEach(opt => {
            html += `<button class="chat-option-btn quiz-btn" data-qidx="${questionIndex}" data-val="${opt.t}" data-type="${opt.type}">
                <i class="fa-solid ${questionData.icon}"></i> <span>${opt.t}</span>
            </button>`;
        });
        html += '</div>';
        return html;
    }

    // --- Initiation ---
    setTimeout(() => {
        showTyping("q-welcome");
        setTimeout(() => {
            removeTyping("q-welcome");
            appendMessage("bot", "Hi, I'm SereniMind AI 💙 I'm here to support you. Before we begin, I'd like to understand how you're feeling today.");
            setTimeout(() => askQuestion(0), 1200);
        }, 1500);
    }, 800);

    function askQuestion(idx) {
        showTyping("q-type");
        setTimeout(() => {
            removeTyping("q-type");
            const q = questions[idx];
            appendMessage("bot", q.q, getOptionsHtml(q, idx));
        }, 1200);
    }

    // --- Event Listeners ---
    chatHistory.addEventListener("click", (e) => {
        if(e.target.closest(".quiz-btn") && isQuizActive) {
            const btn = e.target.closest(".quiz-btn");
            const qIdx = parseInt(btn.getAttribute("data-qidx"));
            const val = btn.getAttribute("data-val");

            if(qIdx !== quizState) return; 
            
            const allBtns = btn.closest(".chat-options-container").querySelectorAll(".quiz-btn");
            allBtns.forEach(b => { 
                b.disabled = true; 
                if(b !== btn) b.style.opacity = "0.5"; 
            });
            btn.classList.add("selected");

            answers[questions[qIdx].key] = val;
            const optType = btn.getAttribute("data-type");
            quizState++;
            
            appendMessage("user", val);
            
            if(quizState < questions.length) {
                showTyping("ack-type");
                setTimeout(() => {
                    removeTyping("ack-type");
                    const acks = contextAcknowledgments[optType] || contextAcknowledgments["neutral"];
                    const ack = acks[Math.floor(Math.random() * acks.length)];
                    appendMessage("bot", ack);
                    setTimeout(() => askQuestion(quizState), 800);
                }, 1000);
            } else {
                isQuizActive = false;
                finishQuizAndAnalyze();
            }
        }
        
        // Handle Toolkit Pill Clicks
        if(e.target.closest('.toolkit-pill')) {
            let pill = e.target.closest('.toolkit-pill');
            if (pill.disabled) return;
            
            const action = pill.getAttribute("data-action");
            if (action === "sleep-support") {
                document.getElementById("sleepOverlay").classList.remove("hidden");
                return;
            }

            const msg = pill.getAttribute("data-msg");
            if(msg) sendChatRequest(msg);
        }
    });

    function getToolkitHtml() {
        const pills = [
            { id: 'talk', label: 'Just Talk To Me', icon: 'fa-comments', msg: 'I just want someone to listen to me right now.', score: 0 },
            { id: 'breathe', label: 'Calm Me Down', icon: 'fa-seedling', msg: 'I need help calming down.', score: 0 },
            { id: 'journal', label: 'Journaling', icon: 'fa-book-open', msg: 'I want to write down my thoughts.', score: 0 },
            { id: 'meditate', label: 'Quiet My Thoughts', icon: 'fa-brain', msg: "I can't stop overthinking things.", score: 0 },
            { id: 'mood', label: 'Mood Boost', icon: 'fa-sun', msg: 'I need a mood boost today.', score: 0 },
            { id: 'relax', label: 'Relaxation Tips', icon: 'fa-mug-hot', msg: 'How can I relax right now?', score: 0 },
            { id: 'motivate', label: 'Motivation Boost', icon: 'fa-bolt', msg: 'I need a motivation boost right now.', score: 0 },
            { id: 'sleep', label: 'Sleep Support', icon: 'fa-moon', action: 'sleep-support', score: 0 }
        ];

        if(answers.sleep === 'Poor quality' || answers.sleep === 'Very poor / barely resting') { pills.find(p=>p.id==='sleep').score += 3; pills.find(p=>p.id==='relax').score += 1; }
        if(answers.stress === 'Quite stressful' || answers.stress === 'Hard to cope with') { pills.find(p=>p.id==='breathe').score += 3; pills.find(p=>p.id==='relax').score += 2; pills.find(p=>p.id==='meditate').score += 1; }
        if(answers.energy === 'Low' || answers.energy === 'Severely drained') { pills.find(p=>p.id==='motivate').score += 3; pills.find(p=>p.id==='mood').score += 2; }
        if(answers.emotion === 'Often low' || answers.emotion === 'Frequently anxious' || answers.emotion === 'Emotionally numb') { pills.find(p=>p.id==='talk').score += 2; pills.find(p=>p.id==='mood').score += 2; pills.find(p=>p.id==='journal').score += 1; }
        if(answers.focus === 'Frequently distracted' || answers.focus === 'Very difficult to focus') { pills.find(p=>p.id==='meditate').score += 2; }
        if(answers.support === 'Very alone' || answers.support === 'Limited support') { pills.find(p=>p.id==='talk').score += 3; }
        if(answers.need === 'Calmness') { pills.find(p=>p.id==='breathe').score += 2; pills.find(p=>p.id==='relax').score += 2; }

        pills.sort((a,b) => (b.score - a.score) || (Math.random() - 0.5));

        let html = '<div class="toolkit-grid">';
        pills.slice(0, 4).forEach(p => {
            if(p.action) {
                html += `<button class="toolkit-pill" data-action="${p.action}"><i class="fa-solid ${p.icon} tk-icon"></i> ${p.label}</button>`;
            } else {
                html += `<button class="toolkit-pill" data-msg="${p.msg}"><i class="fa-solid ${p.icon} tk-icon"></i> ${p.label}</button>`;
            }
        });
        html += '</div>';
        return html;
    }

    async function finishQuizAndAnalyze() {
        showTyping("analyze-type");
        
        // We construct a specific system constraint to ensure the bot returns the correct formatted persona answer.
        const systemPrompt = `[System Context: I have completed the therapist-inspired check-in. Answers: Emotion: ${answers.emotion}, Stress: ${answers.stress}, Energy: ${answers.energy}, Sleep: ${answers.sleep}, Focus: ${answers.focus}, Support: ${answers.support}, Main Challenge: ${answers.challenge}, Immediate Need: ${answers.need}. Please provide a deeply human, professional wellness summary based on this. Tone: Wise, validating friend. Keep it to 2 short paragraphs. Do NOT mention that this is an automated summary or a system prompt.]`;

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ message: systemPrompt })
            });
            const data = await res.json();
            removeTyping("analyze-type");
            
            const formattedResponse = data.response.replace(/\n/g, '<br>');
            
            // Show response + Toolkit options immediately below it
            appendMessage("bot", formattedResponse, `<br><br><span style="font-size:0.9rem; color:var(--text-secondary);">Here are some ways we can move forward:</span>` + getToolkitHtml());
            toolkitShown = true;
            
            userInput.disabled = false;
            sendBtn.disabled = false;
            userInput.focus();

        } catch(err) {
            console.error(err);
            removeTyping("analyze-type");
            appendMessage("bot", "Thank you for completing that check-in 💙 Your responses suggest you might be carrying a lot right now. Let's see how I can support you moving forward.", getToolkitHtml());
            toolkitShown = true;
            userInput.disabled = false;
            sendBtn.disabled = false;
        }
    }

    userInput.addEventListener("input", () => {
        sendBtn.disabled = userInput.value.trim().length === 0;
    });

    async function sendChatRequest(text) {
        if(!text) return;
        if(isQuizActive) return;

        appendMessage("user", text);
        userInput.value = "";
        sendBtn.disabled = true;
        showTyping("free-chat-type");

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ message: text })
            });
            const data = await res.json();
            removeTyping("free-chat-type");
            const formattedResponse = data.response.replace(/\n/g, '<br>');
            
            appendMessage("bot", formattedResponse);
        } catch(err) {
            console.error(err);
            removeTyping("free-chat-type");
            appendMessage("bot", "I am having trouble connecting right now. Please try again in a moment. 💙");
        }
    }

    chatForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = userInput.value.trim();
        sendChatRequest(text);
    });

    // --- Breathing Exercise Overlay ---
    const breatheBtn = document.getElementById("breatheBtn");
    const breatheOverlay = document.getElementById("breatheOverlay");
    const closeBreatheBtn = document.getElementById("closeBreathe");
    const startBreatheBtn = document.getElementById("startBreatheBtn");
    const breatheCircle = document.getElementById("breatheCircle");
    const breatheText = document.getElementById("breatheText");

    breatheBtn?.addEventListener("click", () => breatheOverlay.classList.remove("hidden"));
    closeBreatheBtn?.addEventListener("click", () => { breatheOverlay.classList.add("hidden"); resetBreathing(); });

    let breatheInterval;
    let isBreathing = false;

    function resetBreathing() {
        clearInterval(breatheInterval); isBreathing = false;
        breatheCircle.style.transform = "scale(1)"; breatheText.innerText = "Ready";
        startBreatheBtn.innerText = "START EXERCISE";
    }

    startBreatheBtn?.addEventListener("click", () => {
        if(isBreathing) { resetBreathing(); return; }

        isBreathing = true; startBreatheBtn.innerText = "STOP EXERCISE";
        
        const breatheRoutine = () => {
            breatheText.innerText = "Breathe In..."; breatheCircle.style.transform = "scale(1.8)";
            setTimeout(() => {
                breatheText.innerText = "Hold...";
                setTimeout(() => {
                    breatheText.innerText = "Breathe Out..."; breatheCircle.style.transform = "scale(1)";
                }, 4000); 
            }, 4000); 
        };
        breatheRoutine(); 
        breatheInterval = setInterval(breatheRoutine, 10000); 
    });

    // --- Sleep Overlay Logic ---
    const sleepOverlay = document.getElementById("sleepOverlay");
    const closeSleepBtn = document.getElementById("closeSleep");
    const sleepAudio = document.getElementById("sleepAudio");
    const soundBtns = document.querySelectorAll(".sound-btn");
    
    // Sleep breathing elements
    const startSleepBreatheBtn = document.getElementById("startSleepBreatheBtn");
    const sleepBreatheCircle = document.getElementById("sleepBreatheCircle");
    const sleepBreatheText = document.getElementById("sleepBreatheText");
    let sleepBreatheInterval;
    let isSleepBreathing = false;

    function resetSleepBreathing() {
        clearInterval(sleepBreatheInterval); isSleepBreathing = false;
        sleepBreatheCircle.style.transform = "scale(1)"; sleepBreatheText.innerText = "Rest";
        startSleepBreatheBtn.innerText = "Start Breathing";
    }

    closeSleepBtn?.addEventListener("click", () => {
        sleepOverlay?.classList.add("hidden");
        if(sleepAudio) {
            sleepAudio.pause();
            sleepAudio.src = "";
        }
        soundBtns.forEach(btn => btn.classList.remove("active"));
        resetSleepBreathing();
    });

    startSleepBreatheBtn?.addEventListener("click", () => {
        if(isSleepBreathing) { resetSleepBreathing(); return; }
        isSleepBreathing = true; startSleepBreatheBtn.innerText = "Stop Breathing";
        
        // 4-7-8 method simulation for sleep
        const breatheRoutine = () => {
            sleepBreatheText.innerText = "Breathe In..."; sleepBreatheCircle.style.transform = "scale(1.8)";
            setTimeout(() => {
                sleepBreatheText.innerText = "Hold...";
                setTimeout(() => {
                    sleepBreatheText.innerText = "Exhale slowly..."; sleepBreatheCircle.style.transform = "scale(1)";
                }, 4000); // Hold 4s (approximated for visual flow)
            }, 4000); // Inhale 4s
        };
        breatheRoutine(); 
        sleepBreatheInterval = setInterval(breatheRoutine, 16000); // Exhale 8s -> 16s cycle
    });

    soundBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const isActive = btn.classList.contains("active");
            
            // Turn off all
            soundBtns.forEach(b => b.classList.remove("active"));
            
            if(isActive) {
                if(sleepAudio) sleepAudio.pause();
            } else {
                btn.classList.add("active");
                if(sleepAudio) {
                    sleepAudio.src = btn.getAttribute("data-sound");
                    sleepAudio.play().catch(e => console.log('Audio playback prevented', e));
                    sleepAudio.volume = 0.5;
                }
            }
        });
    });

    // --- Floating Nature Visuals ---
    function spawnNatureVisual() {
        if(!chatHistory) return;
        const icons = ['fa-leaf', 'fa-cloud', 'fa-star', 'fa-sun', 'fa-water'];
        const icon = icons[Math.floor(Math.random() * icons.length)];
        const el = document.createElement('i');
        el.className = `fa-solid ${icon} nature-visual`;
        el.style.left = (10 + Math.random() * 80) + '%';
        el.style.top = (chatHistory.scrollTop + chatHistory.clientHeight - 20) + 'px';
        chatHistory.appendChild(el);
        setTimeout(() => el.remove(), 8000);
    }
    
    // Spawn a visual occasionally
    setInterval(spawnNatureVisual, 4500);

});
