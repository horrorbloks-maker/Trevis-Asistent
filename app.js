const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const status = document.getElementById('status');
const infoPanel = document.getElementById('infoPanel');
const infoTitle = document.getElementById('infoTitle');
const infoText = document.getElementById('infoText');
const wikiLink = document.getElementById('wikiLink');
const closeInfo = document.getElementById('closeInfo');

let model = null;
let lastPredictions = [];

// Helper: try to start environment camera, fallback to any camera
async function startCameraEnv() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: "environment" } } });
    return stream;
  } catch (err) {
    // fallback: request any camera (works if environment exact not supported)
    return await navigator.mediaDevices.getUserMedia({ video: true });
  }
}

async function startCamera() {
  try {
    status.textContent = 'Status: spouštím kameru...';
    const stream = await startCameraEnv();
    video.srcObject = stream;
    await new Promise(r => video.onloadedmetadata = r);

    // size canvas to video native resolution for correct bbox coordinates
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // but keep CSS display size centered by existing CSS
    status.textContent = 'Status: kamera běží';
    // load model if not loaded
    if (!model) {
      status.textContent = 'Status: načítám model...';
      model = await cocoSsd.load();
      status.textContent = 'Status: model načten';
      detectFrame();
    }
  } catch (err) {
    status.textContent = 'Status: chyba při přístupu ke kameře: ' + err.message;
    console.error(err);
  }
}

startBtn.addEventListener('click', startCamera);

// Detection loop
async function detectFrame() {
  if (!model) return;
  const predictions = await model.detect(video);
  lastPredictions = predictions;
  // clear canvas
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // draw boxes
  predictions.forEach(p => {
    const [x,y,w,h] = p.bbox;
    // blue box
    ctx.strokeStyle = 'rgba(0,120,255,0.9)';
    ctx.lineWidth = Math.max(2, Math.round(canvas.width/300));
    ctx.strokeRect(x,y,w,h);
    // translucent fill to indicate clickable
    ctx.fillStyle = 'rgba(0,120,255,0.15)';
    ctx.fillRect(x,y,w,h);
    // label background
    ctx.fillStyle = 'rgba(0,120,255,0.9)';
    const fontSize = Math.max(12, Math.round(canvas.width/80));
    ctx.font = `${fontSize}px Orbitron, sans-serif`;
    const txt = p.class + ' (' + Math.round(p.score*100) + '%)';
    const textWidth = ctx.measureText(txt).width;
    ctx.fillRect(x, Math.max(0,y- (fontSize+6)), textWidth+8, fontSize+6);
    ctx.fillStyle = '#001';
    ctx.fillText(txt, x+4, Math.max(fontSize, y-4));
  });

  requestAnimationFrame(detectFrame);
}

// Map click coordinates from client to canvas (accounting CSS scaling)
function clientToCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;
  const x = (clientX - rect.left) / scaleX;
  const y = (clientY - rect.top) / scaleY;
  return {x, y};
}

// Click handler
canvas.addEventListener('click', async (ev) => {
  const {x,y} = clientToCanvasCoords(ev.clientX, ev.clientY);
  // find top-most prediction containing the point (highest score)
  let picked = null;
  for (const p of lastPredictions) {
    const [px,py,pw,ph] = p.bbox;
    if (x >= px && x <= px+pw && y >= py && y <= py+ph) {
      if (!picked || p.score > picked.score) picked = p;
    }
  }
  if (picked) {
    // fetch wikipedia summary (try cs, then en)
    const query = encodeURIComponent(picked.class);
    status.textContent = 'Status: hledám info o ' + picked.class + '...';
    let summary = null;
    let wikiUrl = null;
    try {
      // try Czech wiki
      let res = await fetch('https://cs.wikipedia.org/api/rest_v1/page/summary/' + query);
      if (res.ok) {
        const j = await res.json();
        summary = j.extract;
        wikiUrl = 'https://cs.wikipedia.org/wiki/' + encodeURIComponent(j.title);
      } else {
        // try English wiki
        res = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + query);
        if (res.ok) {
          const j = await res.json();
          summary = j.extract;
          wikiUrl = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(j.title);
        }
      }
    } catch (err) {
      console.error('Wiki fetch error', err);
    }
    if (!summary) summary = 'Žádná odpověď';
    // show in panel
    infoTitle.textContent = picked.class.toUpperCase();
    infoText.textContent = summary;
    wikiLink.href = wikiUrl || ('https://www.google.com/search?q=' + encodeURIComponent(picked.class));
    infoPanel.classList.remove('hidden');
    status.textContent = 'Status: nalezeno info';
  }
});

closeInfo.addEventListener('click', () => {
  infoPanel.classList.add('hidden');
});
