const URL = "https://teachablemachine.withgoogle.com/models/tLTLOET3T/";

const emojiMap = {
  "Feliz": "😄",
  "Triste": "😢",
  "Neutral": "😐",
  "Sorprendido": "😲",
  "Enojado": "😠",
  "Confundido": "😕",
  "Disgustado": "🤢",
  "Tímido": "😳",
  "Miedo": "😨"
};

let model = null;
let stream = null;
let facingMode = "user";
let running = false;
let animationId = null;

const video = document.getElementById("webcam");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const uploaded = document.getElementById("uploaded-image");
const placeholder = document.getElementById("placeholder");
const result = document.getElementById("result");
const emojiEl = document.getElementById("emoji");
const emotionEl = document.getElementById("emotion");
const confidenceEl = document.getElementById("confidence");

const btnStart = document.getElementById("btn-start");
const btnStop = document.getElementById("btn-stop");
const btnSwitch = document.getElementById("btn-switch");
const fileInput = document.getElementById("file-input");

async function loadModel() {
  model = await tmImage.load(URL + "model.json", URL + "metadata.json");
}
loadModel();

btnStart.onclick = startCamera;
btnStop.onclick = stopCamera;
btnSwitch.onclick = switchCamera;
fileInput.onchange = handleUpload;

async function startCamera() {
  if (!model) return alert("Espera, el modelo todavía carga...");

  stopCamera();

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facingMode },
      audio: false
    });
    video.srcObject = stream;
    await video.play();

    video.classList.add("active");
    uploaded.classList.remove("active");
    placeholder.style.opacity = "0";
    result.classList.remove("hidden");

    btnStart.disabled = true;
    btnStop.disabled = false;
    btnSwitch.disabled = false;

    running = true;
    loop();
  } catch (e) {
    alert("No se pudo abrir la cámara");
  }
}

function stopCamera() {
  running = false;
  if (animationId) cancelAnimationFrame(animationId);

  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }

  video.srcObject = null;
  video.classList.remove("active");
  uploaded.classList.remove("active");
  placeholder.style.opacity = "1";
  result.classList.add("hidden");

  btnStart.disabled = false;
  btnStop.disabled = true;
  btnSwitch.disabled = true;
}

async function switchCamera() {
  facingMode = facingMode === "user" ? "environment" : "user";
  await startCamera();
}

async function loop() {
  if (!running) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);

  await predict(canvas);
  animationId = requestAnimationFrame(loop);
}

function handleUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  stopCamera();

  const reader = new FileReader();
  reader.onload = () => {
    uploaded.src = reader.result;
    uploaded.onload = async () => {
      uploaded.classList.add("active");
      placeholder.style.opacity = "0";
      result.classList.remove("hidden");
      await predict(uploaded);
    };
  };
  reader.readAsDataURL(file);
}

async function predict(input) {
  if (!model) return;

  const prediction = await model.predict(input);
  prediction.sort((a, b) => b.probability - a.probability);

  const top = prediction[0];
  emojiEl.textContent = emojiMap[top.className] || "🙂";
  emotionEl.textContent = top.className;
  confidenceEl.textContent = (top.probability * 100).toFixed(1) + "% de confianza";
}
