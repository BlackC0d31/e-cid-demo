const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const uuid = require('uuid');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const users = {
  "demo_user_001": {
    nome: "Mario",
    cognome: "Rossi",
    dataNascita: "1985-03-15",
    codiceFiscale: "RSSMRA85C15H501Z",
    indirizzo: "Via Roma 123",
    citta: "Milano",
    cap: "20100",
    telefono: "+39 345 1234567",
    email: "mario.rossi@email.com",
    targa: "AB123CD",
    marca: "Fiat",
    modello: "500",
    numeroPolizza: "POL-2025-001",
    compagnia: "Generali Demo",
    validitaPolizza: "2026-12-31",
    numeroPatente: "MI1234567A",
    categoriaPatente: "B"
  },
  "demo_user_002": {
    nome: "Giulia",
    cognome: "Bianchi",
    dataNascita: "1990-07-22",
    codiceFiscale: "BNCGLI90L62F205K",
    indirizzo: "Corso Italia 45",
    citta: "Roma",
    cap: "00100",
    telefono: "+39 348 7654321",
    email: "giulia.bianchi@email.com",
    targa: "XY789ZW",
    marca: "Volkswagen",
    modello: "Golf",
    numeroPolizza: "POL-2025-002",
    compagnia: "UnipolSai Demo",
    validitaPolizza: "2026-06-30",
    numeroPatente: "RM7654321B",
    categoriaPatente: "B"
  }
};

let sinistri = {};
const temporaryShares = {};

// Route principale CAI (da NFC)
app.get('/cai', (req, res) => {
  const token = req.query.token || '';
  res.redirect('/?token=' + token);
});

// API: Get user data by token
app.get('/api/user/:token', (req, res) => {
  const token = req.params.token;
  const user = users[token];
  
  if (!user) {
    return res.status(404).json({ error: 'Utente non trovato' });
  }
  
  res.json({
    success: true,
    data: user,
    timestamp: new Date().toISOString()
  });
});

// API: Create new claim
app.post('/api/sinistri', (req, res) => {
  const sinistroId = uuid.v4();
  const sinistro = {
    id: sinistroId,
    data: req.body,
    dataCreazione: new Date().toISOString(),
    stato: 'bozza'
  };
  
  sinistri[sinistroId] = sinistro;
  
  res.json({
    success: true,
    sinistroId: sinistroId,
    data: sinistro
  });
});

// API: Upload foto
app.post('/api/upload', upload.array('foto', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Nessun file caricato' });
  }
  
  const fileUrls = req.files.map(file => ({
    filename: file.filename,
    url: '/uploads/' + file.filename,
    size: file.size
  }));
  
  res.json({
    success: true,
    files: fileUrls
  });
});

// API: Salva registrazione vocale (simulata)
app.post('/api/audio/transcribe', (req, res) => {
  const trascrizione = "Il veicolo con targa AB123CD procedeva su Via Roma in direzione Nord. All'altezza del civico 45, il veicolo con targa XY789ZW ha svoltato a sinistra senza dare la precedenza, causando un impatto sul lato anteriore destro del primo veicolo.";
  
  res.json({
    success: true,
    trascrizione: trascrizione,
    timestamp: new Date().toISOString()
  });
});

// API: Firma digitale (simulata)
app.post('/api/firma', (req, res) => {
  const body = req.body;
  
  const firma = {
    firmatario: body.firmatario,
    tipo: body.tipo,
    timestamp: new Date().toISOString(),
    hash: 'SHA256:' + Math.random().toString(36).substring(2, 15),
    certificato: "DEMO-CERT-" + Math.random().toString(36).substring(2, 10).toUpperCase()
  };
  
  res.json({
    success: true,
    firma: firma
  });
});

// API: Finalizza e genera PDF (simulato)
app.post('/api/sinistri/:id/finalizza', (req, res) => {
  const id = req.params.id;
  const sinistro = sinistri[id];
  
  if (!sinistro) {
    return res.status(404).json({ error: 'Sinistro non trovato' });
  }
  
  sinistro.stato = 'completato';
  sinistro.dataCompletamento = new Date().toISOString();
  sinistro.pdfUrl = '/pdf/CAI_' + id + '.pdf';
  
  res.json({
    success: true,
    message: 'Modulo CAI completato con successo',
    pdfUrl: sinistro.pdfUrl,
    numeroProtocollo: 'CAI-' + Date.now()
  });
});

// API: Genera link condivisione dati
app.post('/api/share/generate', (req, res) => {
  const token = req.body.token;
  const user = users[token];
  
  if (!user) {
    return res.status(404).json({ error: 'Utente non trovato' });
  }
  
  const shareId = uuid.v4();
  const shareLink = 'http://' + req.get('host') + '/share/' + shareId;
  
  temporaryShares[shareId] = {
    data: user,
    expires: Date.now() + 600000,
    used: false
  };
  
  res.json({
    success: true,
    shareLink: shareLink,
    shareId: shareId,
    expiresIn: 600
  });
});

// API: Importa dati da link condiviso
app.get('/share/:shareId', (req, res) => {
  const share = temporaryShares[req.params.shareId];
  
  if (!share || share.expires < Date.now() || share.used) {
    return res.status(410).json({ 
      success: false,
      error: 'Link scaduto o già utilizzato' 
    });
  }
  
  share.used = true;
  
  res.json({
    success: true,
    data: share.data
  });
});

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Get IP locale
const networkInterfaces = os.networkInterfaces();
let localIP = 'localhost';

Object.keys(networkInterfaces).forEach((interfaceName) => {
  networkInterfaces[interfaceName].forEach((iface) => {
    if (iface.family === 'IPv4' && !iface.internal) {
      localIP = iface.address;
    }
  });
});

// Start server con auto-detect porta disponibile
function startServer(port) {
  const server = app.listen(port, '0.0.0.0', () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 E-CID Demo Server Avviato!');
    console.log('='.repeat(60));
    console.log('\n📡 Server in ascolto su:');
    console.log('   - Locale:  http://localhost:' + port);
    console.log('   - Network: http://' + localIP + ':' + port);
    console.log('\n📱 Programma il tag NFC con:');
    console.log('   User A: http://' + localIP + ':' + port + '/cai?token=demo_user_001');
    console.log('   User B: http://' + localIP + ':' + port + '/cai?token=demo_user_002');
    console.log('\n🌐 Test nel browser:');
    console.log('   http://localhost:' + port);
    console.log('\n' + '='.repeat(60) + '\n');
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log('⚠️  Porta ' + port + ' già in uso, provo ' + (port + 1) + '...');
      startServer(port + 1);
    } else {
      console.error('❌ Errore server:', err);
    }
  });
}

startServer(PORT);

