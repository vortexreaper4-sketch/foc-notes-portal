const firebaseConfig = {
  apiKey: "AIzaSyC6rHiHz9p-0wsJhy-JWlkeRVf5yF-DFcY",
  authDomain: "mysecretportal-8d846.firebaseapp.com",
  databaseURL: "https://mysecretportal-8d846-default-rtdb.firebaseio.com",
  projectId: "mysecretportal-8d846",
  messagingSenderId: "179583577516",
  appId: "1:179583577516:web:c0ec76c451c8a686e89e09"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();
let isRoseActive = true;

// --- ENTRANCE ---
let clickCount = 0;
window.handleSecretClick = () => {
    clickCount++;
    if (clickCount >= 5) {
        document.getElementById('mask-ui').style.display = 'none';
        document.getElementById('secret-ui').style.display = 'flex';
    }
};

// --- LOGIN ---
document.getElementById('login-trigger-btn').onclick = () => {
    let email = prompt("Enter Email:");
    let pass = prompt("Enter Password:");
    if (email && pass) {
        auth.signInWithEmailAndPassword(email.trim().toLowerCase(), pass.trim())
            .catch(e => alert("Error: " + e.message));
    }
};

// --- IMAGE TO TEXT (FREE) ---
function uploadAsText(file, path) {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
        db.ref(path).push({
            user: auth.currentUser.email,
            imageCode: reader.result,
            time: Date.now()
        });
    };
    reader.readAsDataURL(file);
}

document.getElementById('camera-input').onchange = (e) => uploadAsText(e.target.files[0], 'chats');
document.getElementById('file-input').onchange = (e) => uploadAsText(e.target.files[0], 'chats');
document.getElementById('vault-input').onchange = (e) => uploadAsText(e.target.files[0], 'vault');

// --- AUTH & CHAT ---
auth.onAuthStateChanged(user => {
    if (user) {
        isRoseActive = false;
        document.getElementById('login-box').style.display = 'none';
        document.getElementById('chat-box').style.display = 'flex';
        
        const container = document.getElementById('messages');
        db.ref('chats').on('child_added', snap => {
            const data = snap.val();
            const isMe = data.user === auth.currentUser.email;
            const div = document.createElement('div');
            div.className = `msg ${isMe ? 'sent' : 'received'}`;
            div.id = `msg-${snap.key}`;

            // Mobile Delete (1s Hold)
            let timer;
            div.ontouchstart = () => timer = setTimeout(() => {
                if(confirm("Delete message?")) db.ref('chats').child(snap.key).remove();
            }, 1000);
            div.ontouchend = () => clearTimeout(timer);

            if (data.imageCode) {
                div.innerHTML = `<img src="${data.imageCode}" style="width:100%; border-radius:10px;">`;
            } else {
                div.innerHTML = `<span>${data.text || ""}</span>`;
            }
            container.appendChild(div);
            container.scrollTop = container.scrollHeight;
        });

        db.ref('chats').on('child_removed', snap => {
            const el = document.getElementById(`msg-${snap.key}`);
            if (el) el.remove();
        });
    }
});

// --- BUTTONS ---
document.getElementById('send-btn').onclick = (e) => {
    e.preventDefault();
    const input = document.getElementById('msg-input');
    if (input.value.trim()) {
        db.ref('chats').push({ user: auth.currentUser.email, text: input.value.trim(), time: Date.now() });
        input.value = "";
        input.focus();
    }
};

document.getElementById('open-vault-btn').onclick = () => {
    document.getElementById('vault-modal').style.display = 'flex';
    db.ref('vault').on('value', snap => {
        const grid = document.getElementById('vault-grid');
        grid.innerHTML = "";
        snap.forEach(c => {
            const img = document.createElement('img');
            img.src = c.val().imageCode;
            img.ontouchstart = () => { if(confirm("Delete?")) db.ref('vault').child(c.key).remove(); };
            grid.appendChild(img);
        });
    });
};

document.getElementById('close-vault-btn').onclick = () => document.getElementById('vault-modal').style.display = 'none';
document.getElementById('logout-btn').onclick = () => auth.signOut().then(() => location.reload());

// --- ROSES ---
const canvas = document.getElementById('petal-canvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth; canvas.height = window.innerHeight;
let petals = [];
for(let i=0; i<20; i++) petals.push({x:Math.random()*canvas.width, y:Math.random()*canvas.height, s:Math.random()*2+1});
function draw() {
    if (!isRoseActive) { ctx.clearRect(0,0,canvas.width,canvas.height); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255, 182, 193, 0.6)";
    petals.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI*2); ctx.fill();
        p.y += p.s; if(p.y > canvas.height) p.y = -10;
    });
    requestAnimationFrame(draw);
}
draw();