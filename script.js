// ---------------- GLOBAL STATE ----------------
let currentEncodingType = 'base64';
let currentFile = null;
let currentTab = 'text';
let currentFileType = 'image';

let usersData = {};
try {
    // keep user credentials in sessionStorage (do not persist passwords long-term)
    const stored = sessionStorage.getItem('appUsers');
    if (stored) usersData = JSON.parse(stored);
} catch (e) {
    console.error(e);
}

// Color schemes array
const colorSchemes = [
    { header: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
    { header: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
    { header: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
    { header: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
    { header: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', bg: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
    { header: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)', bg: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' }
];

let currentLoginPageColorIndex = 0;

// Feature stages per user:
// 0 = Text only
// 1 = Text + Image
// 2 = Text + Image + Audio
// 3 = Text + Image + Audio + Video
const MAX_FEATURE_STAGE = 3;

function featureKeyFor(email) {
    return `featureStage_${email}`;
}

function getFeatureStage(email) {
    if (!email) return 0;
    const v = localStorage.getItem(featureKeyFor(email));
    return v === null ? 0 : parseInt(v, 10);
}

function setFeatureStage(email, stage) {
    if (!email) return;
    localStorage.setItem(featureKeyFor(email), String(stage));
}

function incrementFeatureStageForUser(email) {
    if (!email) return;
    let stage = getFeatureStage(email);
    if (stage < MAX_FEATURE_STAGE) {
        stage = stage + 1;
        setFeatureStage(email, stage);
    }
    return stage;
}

// Initialize color on page load (for login page)
function initializePageColor() {
    let colorIndex = localStorage.getItem('loginColorIndex');
    colorIndex = colorIndex === null ? 0 : parseInt(colorIndex);
    
    // Move to next color
    colorIndex = (colorIndex + 1) % colorSchemes.length;
    localStorage.setItem('loginColorIndex', colorIndex);
    currentLoginPageColorIndex = colorIndex;
    
    applyColorScheme(colorIndex);
}

function applyColorScheme(index) {
    const scheme = colorSchemes[index];
    document.body.style.background = scheme.bg;
    document.querySelector('.header').style.background = scheme.header;
}

// Apply different color when user logs in
function applyAppPageColor() {
    let appColorIndex = (currentLoginPageColorIndex + 1) % colorSchemes.length;
    applyColorScheme(appColorIndex);
}


// ---------------- PAGE NAVIGATION ----------------
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
}

function showLogin() {
    showPage('loginPage');
    applyColorScheme(currentLoginPageColorIndex);
    clearMessage('signupMessage');
    // If a user is remembered (name+email), show a message and prefill the email
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberedName = localStorage.getItem('rememberedName');
    if (rememberedEmail) {
        const name = rememberedName || rememberedEmail;
        showMessage('loginMessage', `You are already logged in as ${name} (${rememberedEmail})`, 'success');
        const emailEl = document.getElementById('loginEmail');
        if (emailEl) emailEl.value = rememberedEmail;
    } else {
        clearMessage('loginMessage');
        const emailEl = document.getElementById('loginEmail');
        if (emailEl) emailEl.value = '';
    }
}

function showSignup() {
    showPage('signupPage');
    clearMessage('loginMessage');
    clearMessage('signupMessage');
}

function showApp(name) {
    showPage('appPage');
    applyAppPageColor();
    document.getElementById('userName').textContent = name;
    // ensure available features are rendered for current user
    const email = localStorage.getItem('loggedInUser') || localStorage.getItem('rememberedEmail');
    if (email) renderAvailableFeaturesForUser(email);
}

// Render UI features (tabs/options) based on user's feature stage
function renderAvailableFeaturesForUser(email) {
    const stage = getFeatureStage(email);

    // File tab visibility: only show file tab if stage >= 1
    const fileTabElement = document.querySelector('.tab[onclick*="file"]');
    const fileTabContent = document.getElementById('fileTab');
    if (fileTabElement && fileTabContent) {
        if (stage >= 1) {
            fileTabElement.style.display = '';
        } else {
            fileTabElement.style.display = 'none';
            // ensure text tab active if file tab hidden
            switchTab('text');
        }

        // file type buttons
        const imageBtn = document.querySelector('.file-type-btn[onclick*="image"]');
        const audioBtn = document.querySelector('.file-type-btn[onclick*="audio"]');
        const videoBtn = document.querySelector('.file-type-btn[onclick*="video"]');
        if (imageBtn) imageBtn.style.display = stage >= 1 ? '' : 'none';
        if (audioBtn) audioBtn.style.display = stage >= 2 ? '' : 'none';
        if (videoBtn) videoBtn.style.display = stage >= 3 ? '' : 'none';
    }
}


// ---------------- TAB SWITCH ----------------
function switchTab(tab) {
    currentTab = tab;

    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    if (tab === 'text') {
        document.querySelector('.tab:nth-child(1)').classList.add('active');
        document.getElementById('textTab').classList.add('active');
    } else {
        document.querySelector('.tab:nth-child(2)').classList.add('active');
        document.getElementById('fileTab').classList.add('active');
    }
}


// ---------------- MESSAGES ----------------
function showMessage(id, msg, type) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.className = 'message show ' + type;
}

function clearMessage(id) {
    const el = document.getElementById(id);
    el.className = 'message';
    el.textContent = '';
}


// ---------------- SIGNUP ----------------
function handleSignup() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    if (!name) return showMessage('signupMessage', 'Enter name', 'error');
    if (!email) return showMessage('signupMessage', 'Enter email', 'error');
    if (!password || password.length < 6)
        return showMessage('signupMessage', 'Password too short', 'error');

    if (usersData[email])
        return showMessage('signupMessage', 'Email already exists!', 'error');

    usersData[email] = { name, password };
    // persist users in sessionStorage only (so passwords are not long-lived)
    sessionStorage.setItem('appUsers', JSON.stringify(usersData));

    // remember only name/email in localStorage so next runs can auto-open the app
    localStorage.setItem('rememberedEmail', email);
    localStorage.setItem('rememberedName', name);
    localStorage.setItem('loggedInUser', email);

    showMessage('signupMessage', 'Signup successful! You are logged in.', 'success');
    setTimeout(() => showApp(name), 800);
}


// ---------------- LOGIN ----------------
function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email) return showMessage('loginMessage', 'Enter email', 'error');
    if (!password) return showMessage('loginMessage', 'Enter password', 'error');

    if (!usersData[email])
        return showMessage('loginMessage', 'Account not found', 'error');

    if (usersData[email].password !== password)
        return showMessage('loginMessage', 'Incorrect password', 'error');

    // remember the logged-in user across visits
    // remember only name/email for auto-login next runs
    localStorage.setItem('rememberedEmail', email);
    localStorage.setItem('rememberedName', usersData[email].name || '');
    localStorage.setItem('loggedInUser', email);

    // also persist current users map in sessionStorage (so app can validate while browser session lasts)
    sessionStorage.setItem('appUsers', JSON.stringify(usersData));

    showApp(usersData[email].name);
}


// ---------------- LOGOUT ----------------
function handleLogout() {
    document.getElementById('inputText').value = '';
    document.getElementById('outputText').value = '';
    clearFile();
    // clear persisted login mark
    localStorage.removeItem('loggedInUser');
    // also remove remembered name/email so next runs show the login page
    localStorage.removeItem('rememberedEmail');
    localStorage.removeItem('rememberedName');
    showLogin();
}


// ---------------- TEXT ENCODING ----------------
function selectEncoding(type) {
    currentEncodingType = type;

    document.querySelectorAll('.encoding-options button').forEach(btn =>
        btn.classList.remove('active')
    );

    event.target.classList.add('active');
}

// File Type Selection
function selectFileType(type) {
    currentFileType = type;

    document.querySelectorAll('.file-type-btn').forEach(btn =>
        btn.classList.remove('active')
    );

    event.target.classList.add('active');
}

// Validate file type
function isValidFileType(file, selectedType) {
    const mimeType = file.type;
    
    switch(selectedType) {
        case 'image':
            return mimeType.startsWith('image/');
        case 'audio':
            return mimeType.startsWith('audio/');
        case 'video':
            return mimeType.startsWith('video/');
        default:
            return false;
    }
}

function getFileTypeLabel(selectedType) {
    const labels = {
        'image': 'Image',
        'audio': 'Audio',
        'video': 'Video'
    };
    return labels[selectedType] || selectedType;
}

// ---------------- Helpers: text/bytes ----------------
function utf8ToBytes(str) {
    return new TextEncoder().encode(str);
}

function bytesToUtf8(bytes) {
    return new TextDecoder().decode(bytes);
}

function concatUint8Arrays(a, b) {
    const out = new Uint8Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
}

function uint32ToBytesBE(n) {
    const arr = new Uint8Array(4);
    arr[0] = (n >>> 24) & 0xff;
    arr[1] = (n >>> 16) & 0xff;
    arr[2] = (n >>> 8) & 0xff;
    arr[3] = n & 0xff;
    return arr;
}

function bytesToBase64(bytes) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function base64ToBytes(b64) {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

// ---------------- Crypto: AES-GCM with PBKDF2 ----------------
async function deriveKey(password, salt) {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256'
    }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function encryptMessageBytes(plaintext, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const enc = new TextEncoder();
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext));
    const ctBytes = new Uint8Array(ct);
    // return salt + iv + ciphertext
    return concatUint8Arrays(concatUint8Arrays(salt, iv), ctBytes);
}

async function decryptMessageBytes(payloadBytes, password) {
    if (payloadBytes.length < 28) throw new Error('Payload too small');
    const salt = payloadBytes.slice(0, 16);
    const iv = payloadBytes.slice(16, 28);
    const ct = payloadBytes.slice(28);
    const key = await deriveKey(password, salt);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return bytesToUtf8(new Uint8Array(plain));
}

// ---------------- Steganography: LSB (R,G,B channels) ----------------
function embedPayloadInImageData(imageData, payloadBytes) {
    const data = imageData.data;
    const pixels = data.length / 4;
    const capacityBits = pixels * 3; // using R,G,B LSB
    const payloadBits = payloadBytes.length * 8;
    const headerBits = 8 * 8; // 8 bytes header (4 magic + 4 length)
    if (payloadBits + headerBits > capacityBits) return { success: false, reason: 'Payload too large for image' };

    // build full payload: magic 'STEG' + 4-byte length + payload
    const magic = new Uint8Array([0x53, 0x54, 0x45, 0x47]);
    const lenBytes = uint32ToBytesBE(payloadBytes.length);
    let full = concatUint8Arrays(magic, lenBytes);
    full = concatUint8Arrays(full, payloadBytes);

    // write bits
    let bitIndex = 0;
    for (let i = 0; i < pixels && bitIndex < full.length * 8; i++) {
        const baseIdx = i * 4;
        for (let channel = 0; channel < 3 && bitIndex < full.length * 8; channel++) {
            const byteIndex = Math.floor(bitIndex / 8);
            const bitInByte = 7 - (bitIndex % 8);
            const bit = (full[byteIndex] >> bitInByte) & 1;
            // set LSB of data[baseIdx + channel]
            data[baseIdx + channel] = (data[baseIdx + channel] & 0xFE) | bit;
            bitIndex++;
        }
    }

    return { success: true };
}

function extractPayloadFromImageData(imageData) {
    const data = imageData.data;
    const pixels = data.length / 4;
    const bits = [];
    for (let i = 0; i < pixels; i++) {
        const baseIdx = i * 4;
        for (let channel = 0; channel < 3; channel++) {
            bits.push(data[baseIdx + channel] & 1);
        }
    }

    // helper to read n bits starting at offset
    function readBitsAsBytes(offset, byteCount) {
        const out = new Uint8Array(byteCount);
        for (let b = 0; b < byteCount; b++) {
            let val = 0;
            for (let bit = 0; bit < 8; bit++) {
                const bitVal = bits[offset + b * 8 + bit];
                val = (val << 1) | (bitVal || 0);
            }
            out[b] = val;
        }
        return out;
    }

    // read magic (4 bytes)
    const magicBytes = readBitsAsBytes(0, 4);
    if (magicBytes[0] !== 0x53 || magicBytes[1] !== 0x54 || magicBytes[2] !== 0x45 || magicBytes[3] !== 0x47) {
        return null; // no payload
    }
    // next 4 bytes length
    const lenBytes = readBitsAsBytes(32, 4);
    const length = (lenBytes[0] << 24) | (lenBytes[1] << 16) | (lenBytes[2] << 8) | lenBytes[3];
    if (length <= 0) return null;

    const startBit = 64; // after magic(32) + len(32)
    const totalBits = length * 8;
    const endBit = startBit + totalBits;
    if (endBit > bits.length) return null; // not enough data

    // read payload bytes
    const payload = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
        let val = 0;
        for (let bit = 0; bit < 8; bit++) {
            val = (val << 1) | (bits[startBit + i * 8 + bit] || 0);
        }
        payload[i] = val;
    }
    return payload;
}

function encodeText() {
    const input = document.getElementById('inputText').value;
    if (!input) return document.getElementById('outputText').value = "Enter text.";

    let result = "";
    switch (currentEncodingType) {
        case 'base64':
            result = btoa(unescape(encodeURIComponent(input)));
            break;
        case 'hex':
            result = Array.from(input)
                .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
                .join('');
            break;
        case 'rot13':
            result = input.replace(/[a-zA-Z]/g, char => {
                const base = char <= 'Z' ? 65 : 97;
                return String.fromCharCode(base + (char.charCodeAt(0) - base + 13) % 26);
            });
            break;
    }
    document.getElementById('outputText').value = result;
}

function decodeText() {
    const input = document.getElementById('inputText').value;
    if (!input) return document.getElementById('outputText').value = "Enter text.";

    let result = "";
    switch (currentEncodingType) {
        case 'base64':
            result = decodeURIComponent(escape(atob(input)));
            break;
        case 'hex':
            result = input.match(/.{1,2}/g)
                .map(b => String.fromCharCode(parseInt(b, 16)))
                .join('');
            break;
        case 'rot13':
            return encodeText(); // ROT13 decode = encode
    }
    document.getElementById('outputText').value = result;
}


// ---------------- FILE ENCODING ----------------
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Clear previous error message
    clearFileErrorMessage();

    // Validate file type
    if (!isValidFileType(file, currentFileType)) {
        const expectedType = getFileTypeLabel(currentFileType);
        showFileErrorMessage(`❌ Error: Expected ${expectedType} file, but got ${file.type || 'unknown type'}`);
        clearFile();
        return;
    }

    currentFile = file;

    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileSize').textContent = (file.size / 1024).toFixed(2) + " KB";
    document.getElementById('fileType').textContent = file.type;

    document.getElementById('fileInfo').classList.add('show');
    document.getElementById('encodeFileBtn').style.display = 'block';
    document.getElementById('clearFileBtn').style.display = 'block';
}

function encodeFile() {
    if (!currentFile) return;

    // If image and hidden message present, encrypt and embed before returning dataURL
    if (currentFileType === 'image') {
        const hidden = document.getElementById('hiddenMessage').value || '';
        const password = document.getElementById('embedPassword').value || '';
        const reader = new FileReader();
        reader.onload = async e => {
            const dataURL = e.target.result;
            if (hidden && password) {
                try {
                    const payloadBytes = await encryptMessageBytes(hidden, password);
                    const img = await new Promise((res, rej) => {
                        const i = new Image();
                        i.onload = () => res(i);
                        i.onerror = rej;
                        i.src = dataURL;
                    });
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const resEmbed = embedPayloadInImageData(imageData, payloadBytes);
                    if (!resEmbed.success) return showFileErrorMessage(resEmbed.reason || 'Embed failed');
                    ctx.putImageData(imageData, 0, 0);
                    const outDataURL = canvas.toDataURL('image/png');
                    document.getElementById('encodedOutput').value = outDataURL;
                    document.getElementById('encodedOutputGroup').style.display = 'block';
                    showMessage('fileErrorMsg', '✅ Hidden message embedded and image encoded', 'success');
                } catch (err) {
                    showFileErrorMessage('Embed error: ' + (err && err.message));
                }
            } else {
                // no hidden message, just return original dataURL
                document.getElementById('encodedOutput').value = dataURL;
                document.getElementById('encodedOutputGroup').style.display = 'block';
            }
        };
        reader.readAsDataURL(currentFile);
        return;
    }

    // default: just return data URL
    const reader = new FileReader();
    reader.onload = e => {
        document.getElementById('encodedOutput').value = e.target.result;
        document.getElementById('encodedOutputGroup').style.display = 'block';
    };
    reader.readAsDataURL(currentFile);
}

function clearFile() {
    currentFile = null;
    document.getElementById('fileInput').value = "";
    document.getElementById('fileInfo').classList.remove('show');
    document.getElementById('encodeFileBtn').style.display = 'none';
    document.getElementById('clearFileBtn').style.display = 'none';
    document.getElementById('encodedOutputGroup').style.display = 'none';
    clearFileErrorMessage();
}

function showFileErrorMessage(msg) {
    const el = document.getElementById('fileErrorMsg');
    el.textContent = msg;
    el.className = 'message show error';
}

function clearFileErrorMessage() {
    const el = document.getElementById('fileErrorMsg');
    el.className = 'message';
    el.textContent = '';
}

function downloadEncodedFile() {
    const text = document.getElementById('encodedOutput').value;
    const blob = new Blob([text], { type: 'text/plain' });
    const link = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = link;
    a.download = "encoded_file.txt";
    a.click();
}

function decodeFile() {
    const base64 = document.getElementById('decodeInput').value.trim();
    if (!base64) return alert("Paste Base64 code");

    const media = document.getElementById('mediaPreview');
    media.innerHTML = "";

    const mimeMatch = base64.match(/data:([^;]+);base64,/);
    if (!mimeMatch) return alert("Invalid Base64 format");

    const mime = mimeMatch[1];

    let element;
    if (mime.startsWith("image")) {
        element = document.createElement("img");
    } else if (mime.startsWith("audio")) {
        element = document.createElement("audio");
        element.controls = true;
    } else if (mime.startsWith("video")) {
        element = document.createElement("video");
        element.controls = true;
    }

    if (element) {
        element.src = base64;
        element.style.maxWidth = "100%";
        media.appendChild(element);
    }

    const btn = document.createElement("button");
    btn.className = "btn download-btn";
    btn.textContent = "Download File";
    btn.onclick = () => {
        const a = document.createElement('a');
        a.href = base64;
        a.download = "decoded." + mime.split("/")[1];
        a.click();
    };
    media.appendChild(btn);

    // show area for extracted hidden message (if any)
    const extractArea = document.getElementById('extractedHidden');
    if (extractArea) {
        extractArea.style.display = 'none';
        extractArea.textContent = '';
    }
}

// Try extracting hidden message from either the decodeInput (dataURL) or preview image
async function extractHiddenFromData() {
    const decodeInput = document.getElementById('decodeInput').value.trim();
    const media = document.getElementById('mediaPreview');
    let dataURL = '';
    if (decodeInput) dataURL = decodeInput;
    else {
        const img = media.querySelector('img');
        if (img && img.src) dataURL = img.src;
    }

    if (!dataURL) return showFileErrorMessage('No image available to extract from');
    const password = document.getElementById('decodeHiddenPassword').value || '';

    try {
        const img = await new Promise((res, rej) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = rej;
            i.src = dataURL;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const payload = extractPayloadFromImageData(imageData);
        if (!payload) return showFileErrorMessage('No hidden payload found');
        if (!password) return showFileErrorMessage('Enter password to decrypt hidden message');
        const plain = await decryptMessageBytes(payload, password);
        const el = document.getElementById('extractedHidden');
        el.className = 'message show success';
        el.style.display = 'block';
        el.textContent = '🔓 Hidden message: ' + plain;
    } catch (err) {
        showFileErrorMessage('Extract/decrypt error: ' + (err && err.message));
    }
}

// Helper used by UI: embed into currently selected image file (if any)
function embedHiddenIntoSelectedImage() {
    if (!currentFile) return showFileErrorMessage('Select an image first');
    if (currentFileType !== 'image') return showFileErrorMessage('Select Image file type before embedding');
    const hidden = document.getElementById('hiddenMessage').value || '';
    const password = document.getElementById('embedPassword').value || '';
    if (!hidden) return showFileErrorMessage('Enter hidden message to embed');
    if (!password) return showFileErrorMessage('Enter password to encrypt hidden message');
    // call encodeFile which handles embedding when hidden+password present
    encodeFile();
}




// ---------------- ENTER KEY ----------------
document.getElementById('loginPassword')
    .addEventListener('keydown', e => e.key === "Enter" && handleLogin());

document.getElementById('signupPassword')
    .addEventListener('keydown', e => e.key === "Enter" && handleSignup());


// ---------------- INITIALIZE COLOR ON PAGE LOAD ----------------
document.addEventListener('DOMContentLoaded', () => {
    // initialize colors for login page
    initializePageColor();

    // If a user is remembered (name+email), auto-increment their feature stage (capped)
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberedName = localStorage.getItem('rememberedName');
    if (rememberedEmail) {
        // increment stage for each new page open (cap at MAX_FEATURE_STAGE)
        incrementFeatureStageForUser(rememberedEmail);

        // render features according to updated stage and directly open app
        renderAvailableFeaturesForUser(rememberedEmail);
        showApp(rememberedName || rememberedEmail);
    } else {
        // not remembered: just render login page normally
        showLogin();
    }
});