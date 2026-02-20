// ==========================================
// 1. CONFIGURATION & SETUP
// ==========================================
const apiKey = ""; // Paste your Gemini API Key here
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

let topics = JSON.parse(localStorage.getItem('memorEase_topics')) || [];
const currentUser = localStorage.getItem('memorEase_user');
const path = window.location.pathname.toLowerCase();

if (localStorage.getItem('memorEase_theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

// Add this to your script.js file
window.handleLogin = (e) => {
    e.preventDefault(); // Stop the page from refreshing

    const emailInput = document.getElementById('login-email');
    if (emailInput && emailInput.value) {
        // Create a username from the email address
        const username = emailInput.value.split('@')[0];

        // Save the session to LocalStorage
        localStorage.setItem('memorEase_user', username);

        // Redirect to the dashboard
        window.location.href = "dashboard.html";
    }
};

// Updated Auth Guard at the top of script.js
const isAuthPage = path.includes('login.html') || path.includes('signup.html') || path === '/' || path === '';

if (!currentUser && !isAuthPage) {
    // If no user and not on an auth page, send to login.html
    window.location.href = 'login.html';
}

// ==========================================
// 2. SM-2 ALGORITHM & GAMIFICATION
// ==========================================

function calculateSM2(quality, repetitions, easeFactor, interval) {
    let nextInterval, nextRepetitions, nextEaseFactor;
    if (quality >= 3) {
        if (repetitions === 0) nextInterval = 1;
        else if (repetitions === 1) nextInterval = 6;
        else nextInterval = Math.round(interval * easeFactor);
        nextRepetitions = repetitions + 1;
    } else {
        nextRepetitions = 0;
        nextInterval = 1;
    }
    nextEaseFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (nextEaseFactor < 1.3) nextEaseFactor = 1.3;
    return { repetitions: nextRepetitions, easeFactor: nextEaseFactor, interval: nextInterval };
}
// --- REVISION CALENDAR GENERATOR ---
if (path.includes('calendar.html')) {
    const grid = document.getElementById('cal-grid');
    if (grid) {
        const today = new Date();
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

        // Clear existing grid
        grid.innerHTML = '';

        for (let i = 1; i <= daysInMonth; i++) {
            // Check how many topics are due on this specific day
            const dueCount = topics.filter(t => {
                const nextDate = new Date(t.next);
                return nextDate.getDate() === i &&
                    nextDate.getMonth() === today.getMonth() &&
                    nextDate.getFullYear() === today.getFullYear();
            }).length;

            // Generate dots for load visualization
            let dots = '';
            if (dueCount > 0) {
                const dotColor = dueCount > 3 ? 'var(--danger)' : 'var(--warning)';
                dots = `<span class="cal-dot" style="background:${dotColor}; width:8px; height:8px; border-radius:50%; display:inline-block; margin-top:5px;"></span>`;
            }

            const isToday = i === today.getDate() ? 'today' : '';
            grid.innerHTML += `
                <div class="cal-day ${isToday}" style="padding:1rem; border:1px solid var(--border); min-height:80px; display:flex; flex-direction:column; align-items:center;">
                    <span style="font-weight:bold; margin-bottom:auto;">${i}</span>
                    <div>${dots}</div>
                </div>`;
        }
    }
}

// --- THEME SWITCHER LOGIC ---
window.toggleTheme = () => {
    // Toggle the class on the body element
    document.body.classList.toggle('dark-mode');

    // Save the preference so it stays when you refresh the page
    const theme = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
    localStorage.setItem('memorEase_theme', theme);
};

window.addXP = (amount) => {
    let xp = parseInt(localStorage.getItem('memorEase_xp')) || 0;
    xp += amount;
    localStorage.setItem('memorEase_xp', xp);
    return xp;
};

window.getRankData = (xp) => {
    const ranks = [
        { name: "Novice", min: 0 },
        { name: "Apprentice", min: 50 },
        { name: "Scholar", min: 150 },
        { name: "Adept", min: 300 },
        { name: "Expert", min: 600 },
        { name: "Grandmaster", min: 1000 }
    ];
    let current = ranks[0];
    let next = ranks[1];
    for (let i = 0; i < ranks.length; i++) {
        if (xp >= ranks[i].min) {
            current = ranks[i];
            next = ranks[i + 1] || { name: "Max Level", min: xp };
        }
    }
    return { current, next };
};

function getStatus(t) {
    const today = new Date();
    const revisionDate = new Date(t.next);
    const diffDays = Math.ceil((revisionDate - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'Weak';
    if (diffDays <= 2) return 'Fading';
    return 'Strong';
}

// ==========================================
// 3. DASHBOARD LOADER
// ==========================================

if (path.includes('dashboard.html')) {
    document.getElementById('user-name-display').innerText = currentUser || "Student";

    let s=0, f=0, w=0;
    const subjectStats = {};

    topics.forEach(t => {
        const status = getStatus(t);
        if(status==='Strong') s++;
        if(status==='Fading') f++;
        if(status==='Weak') w++;

        // Calculate Subject Stats
        if(!subjectStats[t.subject]) subjectStats[t.subject] = { total: 0, strong: 0 };
        subjectStats[t.subject].total++;
        if(status === 'Strong') subjectStats[t.subject].strong++;
    });

    document.getElementById('stat-total').innerText = topics.length;
    document.getElementById('stat-strong').innerText = s;
    document.getElementById('stat-fading').innerText = f;
    document.getElementById('stat-weak').innerText = w;

    // Rank & XP logic
    let xp = parseInt(localStorage.getItem('memorEase_xp')) || 0;
    const rankData = window.getRankData(xp);
    document.getElementById('xp-count').innerText = xp;
    document.getElementById('rank-display').innerText = rankData.current.name;
    document.getElementById('streak-count').innerText = (parseInt(localStorage.getItem('memorEase_streak')) || 0);

    // Render Subject Mastery (Fills Space)
    const masteryList = document.getElementById('subject-mastery-list');
    if(masteryList && Object.keys(subjectStats).length > 0) {
        masteryList.innerHTML = '';
        Object.keys(subjectStats).forEach(subj => {
            const percentage = Math.round((subjectStats[subj].strong / subjectStats[subj].total) * 100);
            masteryList.innerHTML += `
                <div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem; font-size:0.85rem; font-weight:600;">
                        <span>${subj}</span>
                        <span>${percentage}% Mastered</span>
                    </div>
                    <div style="height:8px; background:var(--border); border-radius:10px; overflow:hidden;">
                        <div style="width:${percentage}%; height:100%; background:var(--success); transition: width 1s;"></div>
                    </div>
                </div>`;
        });
    }

    // Render Activity Feed (Fills Space)
    const activityFeed = document.getElementById('activity-feed');
    if(activityFeed) {
        const recentTopics = [...topics].sort((a,b) => b.id - a.id).slice(0, 4);
        if(recentTopics.length > 0) {
            activityFeed.innerHTML = '';
            recentTopics.forEach(t => {
                activityFeed.innerHTML += `
                    <div style="display:flex; align-items:center; gap:0.75rem; padding:0.5rem; border-radius:var(--radius); background:var(--bg-body);">
                        <div style="width:10px; height:10px; border-radius:50%; background:${getStatus(t)==='Strong' ? 'var(--success)' : 'var(--danger)'}"></div>
                        <div style="flex:1;">
                            <div style="font-size:0.85rem; font-weight:600;">${t.name}</div>
                            <div style="font-size:0.75rem; color:var(--secondary)">Logged: ${t.lastStudied}</div>
                        </div>
                        <div style="font-size:0.75rem; font-weight:bold; color:var(--ai-accent)">+10 XP</div>
                    </div>`;
            });
        }
    }

    // Memory Health Chart with Centered Text
    if(document.getElementById('progressChart')) {
        const isDark = document.body.classList.contains('dark-mode');
        const centerTextPlugin = {
            id: 'centerText',
            beforeDraw: function(chart) {
                const { width, height, ctx } = chart;
                ctx.restore();
                const total = s + f + w;
                const score = total === 0 ? 0 : Math.round(((s * 1.0) + (f * 0.5) + (w * 0.1)) / total * 100);
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = "bold 2.2rem 'Inter', sans-serif";
                ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
                ctx.fillText(score + "%", width / 2, height / 2 - 12);
                ctx.font = "600 0.75rem 'Inter', sans-serif";
                ctx.fillStyle = '#64748b';
                ctx.fillText("HEALTH SCORE", width / 2, height / 2 + 25);
                ctx.save();
            }
        };
        new Chart(document.getElementById('progressChart'), {
            type: 'doughnut',
            plugins: [centerTextPlugin],
            data: {
                labels: ['Strong', 'Fading', 'Weak'],
                datasets: [{
                    data: [s, f, w],
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 0,
                    borderRadius: 6,
                    spacing: 5
                }]
            },
            options: { cutout: '82%', responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 30 } } } }
        });
    }

    // --- RESTORED FORGETTING CURVE ---
    if(document.getElementById('forgettingCurveChart')) {
        const ctxCurve = document.getElementById('forgettingCurveChart').getContext('2d');
        const isDark = document.body.classList.contains('dark-mode');

        const generateCurve = (start, decayRate, days) => {
            return Array.from({length: days}, (_, i) => Math.max(0, start * Math.exp(-decayRate * i)));
        };

        new Chart(ctxCurve, {
            type: 'line',
            data: {
                labels: ['Day 0', 'Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
                datasets: [
                    {
                        label: 'Strong (Optimal)',
                        data: generateCurve(100, 0.03, 8),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 0
                    },
                    {
                        label: 'Fading',
                        data: generateCurve(100, 0.15, 8),
                        borderColor: '#f59e0b',
                        borderWidth: 3,
                        borderDash: [5, 5],
                        tension: 0.4,
                        pointRadius: 0
                    },
                    {
                        label: 'Weak',
                        data: generateCurve(100, 0.4, 8),
                        borderColor: '#ef4444',
                        borderWidth: 3,
                        borderDash: [2, 4],
                        tension: 0.4,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        display: true, // Re-enables Day labels
                        grid: { display: false },
                        ticks: { color: isDark ? '#94a3b8' : '#64748b' }
                    },
                    y: {
                        display: true, // Re-enables % labels
                        min: 0, max: 100,
                        grid: { color: isDark ? '#334155' : '#e2e8f0', borderDash: [5, 5] },
                        ticks: {
                            color: isDark ? '#94a3b8' : '#64748b',
                            callback: (value) => value + '%'
                        }
                    }
                }
            }
        });
    }
}

// ==========================================
// 4. TOPIC MANAGEMENT & DETAILS
// ==========================================

window.saveTopic = (e) => {
    e.preventDefault();
    const name = document.getElementById('topic-name').value;
    const dateInput = document.getElementById('date-studied').value;
    const confidence = document.getElementById('confidence').value;
    const notes = document.getElementById('topic-context') ? document.getElementById('topic-context').value : "";

    const studyDate = dateInput ? new Date(dateInput) : new Date();
    const newTopic = {
        id: Date.now(),
        name,
        subject: document.getElementById('subject').value,
        confidence,
        contextNotes: notes,
        lastStudied: studyDate.toLocaleDateString(),
        next: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString(),
        repetitions: 0,
        easeFactor: 2.5,
        interval: 0
    };

    topics.push(newTopic);
    localStorage.setItem('memorEase_topics', JSON.stringify(topics));
    window.addXP(10);
    window.location.href = "topics.html";
};

if (path.includes('topics.html')) {
    const list = document.getElementById('all-topics-list');
    const render = () => {
        if(!list) return;
        list.innerHTML = '';
        topics.forEach(t => {
            const status = getStatus(t);
            list.innerHTML += `
            <div class="topic-item">
                <div style="flex: 1;">
                    <h4>${t.name} <span class="badge ${status.toLowerCase()}">${status}</span></h4>
                    <small style="color:var(--secondary)">${t.subject}</small>
                </div>
                <div style="display:flex; gap:0.5rem;">
                    <button onclick="localStorage.setItem('currentTopicId', ${t.id}); window.location.href='topic-detail.html'" class="btn btn-outline">Details</button> 
                    <button onclick="deleteTopic(${t.id})" class="btn btn-outline" style="color:var(--danger);">Delete</button>
                </div>
            </div>`;
        });
    };
    render();
}

if (path.includes('topic-detail.html')) {
    const tId = localStorage.getItem('currentTopicId');
    const t = topics.find(i => i.id == tId);
    if (t) {
        document.getElementById('det-name').innerText = t.name;
        document.getElementById('det-notes').innerText = t.contextNotes || "No notes added for this topic.";
    }
}

window.deleteTopic = (id) => {
    if(confirm("Delete this topic?")) {
        topics = topics.filter(t => t.id !== id);
        localStorage.setItem('memorEase_topics', JSON.stringify(topics));
        location.reload();
    }
};

window.logout = () => {
    localStorage.removeItem('memorEase_user');
    window.location.href = "index.html";
};