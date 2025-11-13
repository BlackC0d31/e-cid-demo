// ============================================
// E-CID Demo - Frontend Application
// Con supporto multi-modalità per Conducente B
// ============================================

const API_BASE = window.location.origin;

// Stato applicazione
let currentStep = 1;
let sinistroId = null;
let userData = null;
let uploadedFiles = [];
let mediaRecorder = null;
let audioChunks = [];
let inputModeB = 'manual'; // manual, nfc, qr, link

// Signature pads
let signaturePadA, signaturePadB;

// ============================================
// INIZIALIZZAZIONE
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    setupSignaturePads();
});

async function initializeApp() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
        await loadUserData(token);
    } else {
        showInfo('Avvicina la card NFC per iniziare', 'info');
    }
    
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('dataOra').value = now.toISOString().slice(0, 16);
}

async function loadUserData(token) {
    try {
        showInfo('Caricamento dati da NFC...', 'info');
        
        const response = await fetch(API_BASE + '/api/user/' + token);
        const result = await response.json();
        
        if (result.success) {
            userData = result.data;
            populateUserA(userData);
            hideInfo();
            showSuccess('Dati caricati con successo!');
        } else {
            showInfo('Token non valido', 'error');
        }
    } catch (error) {
        console.error('Errore caricamento dati:', error);
        showInfo('Errore durante il caricamento dei dati', 'error');
    }
}

function populateUserA(data) {
    document.getElementById('nomeA').value = data.nome;
    document.getElementById('cognomeA').value = data.cognome;
    document.getElementById('targaA').value = data.targa;
    document.getElementById('veicoloA').value = data.marca + ' ' + data.modello;
    document.getElementById('polizzaA').value = data.numeroPolizza;
    document.getElementById('compagniaA').value = data.compagnia;
    document.getElementById('telefonoA').value = data.telefono;
    document.getElementById('emailA').value = data.email;
}

// ============================================
// GESTIONE CONDUCENTE B - MULTI MODALITÀ
// ============================================

function setInputMode(mode) {
    inputModeB = mode;
    
    // Update active button
    document.querySelectorAll('.btn-mode').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Hide all scan areas
    document.getElementById('nfc-scan-area').style.display = 'none';
    document.getElementById('qr-scan-area').style.display = 'none';
    document.getElementById('link-input-area').style.display = 'none';
    
    // Show selected mode area
    if (mode === 'nfc') {
        startNfcScanB();
    } else if (mode === 'qr') {
        document.getElementById('qr-scan-area').style.display = 'block';
        startQrScanB();
    } else if (mode === 'link') {
        document.getElementById('link-input-area').style.display = 'block';
    }
}

// ============================================
// MODALITÀ 1: NFC SCAN CONDUCENTE B
// ============================================

async function startNfcScanB() {
    const scanArea = document.getElementById('nfc-scan-area');
    scanArea.style.display = 'block';
    
    if ('NDEFReader' in window) {
        try {
            const ndef = new NDEFReader();
            await ndef.scan();
            
            showSuccess('Pronto a leggere NFC...');
            
            ndef.addEventListener('reading', async ({ message }) => {
                const record = message.records[0];
                const textDecoder = new TextDecoder();
                const url = textDecoder.decode(record.data);
                
                // Estrai token dall'URL
                const urlObj = new URL(url);
                const token = urlObj.searchParams.get('token');
                
                if (token) {
                    await loadUserDataB(token);
                    scanArea.style.display = 'none';
                }
            });
            
        } catch (error) {
            console.error('NFC Error:', error);
            showError('NFC non disponibile. Il dispositivo potrebbe non supportare NFC o i permessi non sono stati concessi.');
            // Fallback a modalità manuale
            setInputMode('manual');
        }
    } else {
        showError('NFC non supportato su questo browser. Usa Chrome su Android.');
        setInputMode('manual');
    }
}

async function loadUserDataB(token) {
    try {
        showInfo('Caricamento dati Conducente B...', 'info');
        
        const response = await fetch(API_BASE + '/api/user/' + token);
        const result = await response.json();
        
        if (result.success) {
            populateUserB(result.data);
            hideInfo();
            showSuccess('Dati Conducente B caricati da NFC!');
        }
    } catch (error) {
        showError('Errore caricamento dati B');
    }
}

function populateUserB(data) {
    document.getElementById('nomeB').value = data.nome;
    document.getElementById('cognomeB').value = data.cognome;
    document.getElementById('targaB').value = data.targa;
    document.getElementById('veicoloB').value = data.marca + ' ' + data.modello;
    document.getElementById('polizzaB').value = data.numeroPolizza;
    document.getElementById('compagniaB').value = data.compagnia;
    document.getElementById('telefonoB').value = data.telefono;
    document.getElementById('emailB').value = data.email;
    
    // Rendi i campi readonly
    document.querySelectorAll('#section-b input').forEach(input => {
        input.readOnly = true;
        input.style.background = '#f5f5f5';
    });
}

function cancelScan() {
    document.getElementById('nfc-scan-area').style.display = 'none';
    document.getElementById('qr-scan-area').style.display = 'none';
    setInputMode('manual');
}

// ============================================
// MODALITÀ 2: QR CODE SCAN
// ============================================

function startQrScanB() {
    // Simulazione scan QR (in produzione usare html5-qrcode o jsQR)
    showInfo('Funzionalità QR Code in sviluppo. Per la demo, usa il pulsante "Carica dati demo" o inserisci manualmente.', 'info');
    
    // Aggiungi pulsante demo
    const demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = 'btn btn-secondary';
    demoBtn.textContent = 'Carica dati demo Conducente B';
    demoBtn.onclick = loadDemoUserB;
    
    const qrArea = document.getElementById('qr-scan-area');
    qrArea.innerHTML = '';
    qrArea.appendChild(demoBtn);
}

function loadDemoUserB() {
    // Carica utente demo 002
    loadUserDataB('demo_user_002');
}

// ============================================
// MODALITÀ 3: LINK CONDIVISIONE
// ============================================

async function importFromLink() {
    const linkInput = document.getElementById('shareLink');
    const link = linkInput.value.trim();
    
    if (!link) {
        showError('Inserisci un link valido');
        return;
    }
    
    try {
        showInfo('Importazione dati...', 'info');
        
        const response = await fetch(link);
        const result = await response.json();
        
        if (result.success) {
            populateUserB(result.data);
            hideInfo();
            showSuccess('Dati importati con successo!');
            document.getElementById('link-input-area').style.display = 'none';
        }
    } catch (error) {
        showError('Link non valido o scaduto');
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    document.getElementById('btnNext').addEventListener('click', nextStep);
    document.getElementById('btnPrev').addEventListener('click', prevStep);
    document.getElementById('btnSubmit').addEventListener('click', submitForm);
    
    document.getElementById('btnRecord').addEventListener('click', toggleRecording);
    
    document.getElementById('btnUpload').addEventListener('click', () => {
        document.getElementById('fileInput').click();
    });
    document.getElementById('fileInput').addEventListener('change', handleFileUpload);
}

// ============================================
// SIGNATURE PADS
// ============================================

function setupSignaturePads() {
    const canvasA = document.getElementById('signatureA');
    const canvasB = document.getElementById('signatureB');
    
    canvasA.width = canvasA.offsetWidth;
    canvasA.height = 200;
    canvasB.width = canvasB.offsetWidth;
    canvasB.height = 200;
    
    signaturePadA = canvasA.getContext('2d');
    signaturePadB = canvasB.getContext('2d');
    
    setupCanvas(canvasA, signaturePadA, 'A');
    setupCanvas(canvasB, signaturePadB, 'B');
}

function setupCanvas(canvas, ctx, type) {
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    canvas.addEventListener('touchstart', handleTouch);
    canvas.addEventListener('touchmove', handleTouch);
    canvas.addEventListener('touchend', stopDrawing);
    
    function startDrawing(e) {
        isDrawing = true;
        const rect = canvas.getBoundingClientRect();
        lastX = e.clientX - rect.left;
        lastY = e.clientY - rect.top;
    }
    
    function draw(e) {
        if (!isDrawing) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
        ctx.stroke();
        lastX = x;
        lastY = y;
        
        updateSignatureStatus(type, true);
    }
    
    function stopDrawing() {
        isDrawing = false;
    }
    
    function handleTouch(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        
        if (e.type === 'touchstart') {
            isDrawing = true;
            lastX = x;
            lastY = y;
        } else if (e.type === 'touchmove' && isDrawing) {
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            lastX = x;
            lastY = y;
            updateSignatureStatus(type, true);
        }
    }
}

function clearSignature(type) {
    const canvas = document.getElementById('signature' + type);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateSignatureStatus(type, false);
}

function updateSignatureStatus(type, signed) {
    const statusEl = document.getElementById('statusFirma' + type);
    if (signed) {
        statusEl.innerHTML = '<span class="status-signed">✓ Firmato</span>';
    } else {
        statusEl.innerHTML = '<span class="status-pending">⏳ In attesa di firma</span>';
    }
}

// ============================================
// NAVIGATION
// ============================================

function nextStep() {
    if (currentStep === 1) {
        if (!document.getElementById('nomeA').value) {
            showError('Avvicina la card NFC per caricare i dati');
            return;
        }
        showSection('section-b');
        currentStep = 2;
    } else if (currentStep === 2) {
        if (!validateSectionB()) {
            showError('Compila tutti i campi obbligatori del Conducente B');
            return;
        }
        showSection('section-details');
        currentStep = 3;
    } else if (currentStep === 3) {
        if (!validateDetails()) {
            showError('Compila tutti i campi obbligatori dei dettagli');
            return;
        }
        showSection('section-sign');
        currentStep = 4;
    }
    
    updateProgress();
    updateButtons();
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        const sections = ['section-a', 'section-b', 'section-details', 'section-sign'];
        showSection(sections[currentStep - 1]);
        updateProgress();
        updateButtons();
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.form-section').forEach(section => {
        section.style.display = 'none';
    });
    document.getElementById(sectionId).style.display = 'block';
}

function updateProgress() {
    const progress = (currentStep / 4) * 100;
    document.getElementById('progress-bar').style.width = progress + '%';
    
    document.querySelectorAll('.step').forEach((step, index) => {
        if (index < currentStep) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    });
}

function updateButtons() {
    const btnPrev = document.getElementById('btnPrev');
    const btnNext = document.getElementById('btnNext');
    const btnSubmit = document.getElementById('btnSubmit');
    
    btnPrev.style.display = currentStep > 1 ? 'block' : 'none';
    btnNext.style.display = currentStep < 4 ? 'block' : 'none';
    btnSubmit.style.display = currentStep === 4 ? 'block' : 'none';
}

function validateSectionB() {
    const required = ['nomeB', 'cognomeB', 'targaB', 'polizzaB', 'compagniaB', 'telefonoB'];
    return required.every(id => document.getElementById(id).value.trim() !== '');
}

function validateDetails() {
    return document.getElementById('dataOra').value && 
           document.getElementById('luogo').value.trim() !== '';
}

// ============================================
// VOICE RECORDING
// ============================================

async function toggleRecording() {
    const btn = document.getElementById('btnRecord');
    const status = document.getElementById('recording-status');
    
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            
            mediaRecorder.ondataavailable = (event) => {
                audioChunks.push(event.data);
            };
            
            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
                await transcribeAudio(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };
            
            mediaRecorder.start();
            btn.textContent = '⏹️ Stop Registrazione';
            btn.style.background = 'linear-gradient(135deg, #f44336, #d32f2f)';
            status.style.display = 'block';
        } catch (error) {
            showError('Impossibile accedere al microfono');
            console.error('Error accessing microphone:', error);
        }
    } else {
        mediaRecorder.stop();
        btn.textContent = '🎤 Registra Descrizione Vocale';
        btn.style.background = 'linear-gradient(135deg, #ff6b6b, #ff5252)';
        status.style.display = 'none';
    }
}

async function transcribeAudio(audioBlob) {
    try {
        showInfo('Trascrizione in corso...', 'info');
        
        const response = await fetch(API_BASE + '/api/audio/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioData: 'base64_audio_data' })
        });
        
        const result = await response.json();
        
        if (result.success) {
            document.getElementById('descrizione').value = result.trascrizione;
            hideInfo();
            showSuccess('Trascrizione completata!');
        }
    } catch (error) {
        console.error('Transcription error:', error);
        showError('Errore durante la trascrizione');
    }
}

// ============================================
// FILE UPLOAD
// ============================================

async function handleFileUpload(e) {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    const formData = new FormData();
    files.forEach(file => {
        formData.append('foto', file);
    });
    
    try {
        showInfo('Caricamento foto...', 'info');
        
        const response = await fetch(API_BASE + '/api/upload', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            uploadedFiles = uploadedFiles.concat(result.files);
            displayPreviews();
            hideInfo();
            showSuccess(files.length + ' foto caricate!');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showError('Errore durante il caricamento');
    }
}

function displayPreviews() {
    const container = document.getElementById('preview-container');
    container.innerHTML = '';
    
    uploadedFiles.forEach((file, index) => {
        const div = document.createElement('div');
        div.className = 'preview-item';
        div.innerHTML = '<img src="' + API_BASE + file.url + '" alt="Foto ' + (index + 1) + '">' +
            '<button class="remove-btn" onclick="removeFile(' + index + ')">×</button>';
        container.appendChild(div);
    });
}

function removeFile(index) {
    uploadedFiles.splice(index, 1);
    displayPreviews();
}

// ============================================
// SUBMIT FORM
// ============================================

async function submitForm() {
    const canvasA = document.getElementById('signatureA');
    const canvasB = document.getElementById('signatureB');
    
    if (isCanvasBlank(canvasA) || isCanvasBlank(canvasB)) {
        showError('Entrambi i conducenti devono firmare');
        return;
    }
    
    try {
        showInfo('Invio modulo CAI...', 'info');
        
        const formData = {
            conducenteA: {
                nome: document.getElementById('nomeA').value,
                cognome: document.getElementById('cognomeA').value,
                targa: document.getElementById('targaA').value,
                veicolo: document.getElementById('veicoloA').value,
                polizza: document.getElementById('polizzaA').value,
                compagnia: document.getElementById('compagniaA').value,
                telefono: document.getElementById('telefonoA').value,
                email: document.getElementById('emailA').value
            },
            conducenteB: {
                nome: document.getElementById('nomeB').value,
                cognome: document.getElementById('cognomeB').value,
                targa: document.getElementById('targaB').value,
                veicolo: document.getElementById('veicoloB').value,
                polizza: document.getElementById('polizzaB').value,
                compagnia: document.getElementById('compagniaB').value,
                telefono: document.getElementById('telefonoB').value,
                email: document.getElementById('emailB').value
            },
            dettagli: {
                dataOra: document.getElementById('dataOra').value,
                luogo: document.getElementById('luogo').value,
                descrizione: document.getElementById('descrizione').value,
                danniA: getSelectedCheckboxes('danniA'),
                danniB: getSelectedCheckboxes('danniB')
            },
            foto: uploadedFiles,
            firme: {
                firmaA: canvasA.toDataURL(),
                firmaB: canvasB.toDataURL()
            }
        };
        
        const response = await fetch(API_BASE + '/api/sinistri', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            sinistroId = result.sinistroId;
            await signDocument('A');
            await signDocument('B');
            await finalizeSinistro();
        }
    } catch (error) {
        console.error('Submit error:', error);
        showError('Errore durante invio del modulo');
    }
}

async function signDocument(type) {
    const nome = type === 'A' ? 
        document.getElementById('nomeA').value + ' ' + document.getElementById('cognomeA').value :
        document.getElementById('nomeB').value + ' ' + document.getElementById('cognomeB').value;
    
    const response = await fetch(API_BASE + '/api/firma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            sinistroId: sinistroId,
            firmatario: nome,
            tipo: 'firma_elettronica_semplice'
        })
    });
    
    return response.json();
}

async function finalizeSinistro() {
    const response = await fetch(API_BASE + '/api/sinistri/' + sinistroId + '/finalizza', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    });
    
    const result = await response.json();
    
    if (result.success) {
        hideInfo();
        showSuccessModal(result.numeroProtocollo);
    }
}

function getSelectedCheckboxes(name) {
    const checkboxes = document.querySelectorAll('input[name="' + name + '"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

function isCanvasBlank(canvas) {
    const ctx = canvas.getContext('2d');
    const pixelBuffer = new Uint32Array(
        ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer
    );
    return !pixelBuffer.some(color => color !== 0);
}

// ============================================
// UI HELPERS
// ============================================

function showInfo(message, type) {
    const infoBox = document.getElementById('nfc-info');
    infoBox.style.background = type === 'error' ? '#ffebee' : '#e3f2fd';
    infoBox.style.borderColor = type === 'error' ? '#f44336' : '#2196f3';
    infoBox.querySelector('.info-content h3').textContent = message;
    infoBox.querySelector('.info-content p').textContent = '';
    infoBox.style.display = 'flex';
}

function hideInfo() {
    document.getElementById('nfc-info').style.display = 'none';
}

function showSuccess(message) {
    console.log('✓', message);
    const toast = document.createElement('div');
    toast.className = 'toast-success';
    toast.textContent = message;
    toast.style.cssText = 'position:fixed;top:20px;right:20px;background:#4CAF50;color:white;padding:15px 25px;border-radius:10px;z-index:9999;animation:slideIn 0.3s;';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showError(message) {
    alert('⚠️ ' + message);
}

function showSuccessModal(protocollo) {
    document.getElementById('protocollo').textContent = protocollo;
    document.getElementById('successModal').classList.add('show');
}

