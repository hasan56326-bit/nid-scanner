
const fields = [
  ["name", "ব্যক্তির নাম"],
  ["father", "বাবার নাম"],
  ["mother", "মায়ের নাম"],
  ["birth", "জন্ম তারিখ"],
  ["nid", "NID নম্বর"]
];

const container = document.getElementById("fields");

fields.forEach(([id, label]) => {
  const div = document.createElement("div");
  div.className = "field";

  const title = document.createElement("label");
  title.textContent = label;

  const row = document.createElement("div");
  row.className = "copyrow";

  const input = document.createElement("input");
  input.id = id;
  input.placeholder = label;

  const btn = document.createElement("button");
  btn.textContent = "Copy";

  btn.addEventListener("click", async () => {
    if (!input.value.trim()) {
      document.getElementById("status").textContent =
        "আগে তথ্য লিখুন";
      return;
    }

    await navigator.clipboard.writeText(input.value.trim());
    btn.textContent = "Copied";
    setTimeout(() => btn.textContent = "Copy", 1200);
  });

  row.append(input, btn);
  div.append(title, row);
  container.append(div);
});

document.getElementById("copyAll").addEventListener("click", async () => {
  const result = fields.map(([id, label]) => {
    return label + ": " + document.getElementById(id).value;
  }).join("\n");

  if (!fields.some(([id]) =>
    document.getElementById(id).value.trim())) {
    document.getElementById("status").textContent =
      "কপি করার মতো তথ্য নেই";
    return;
  }

  await navigator.clipboard.writeText(result);
  document.getElementById("status").textContent =
    "সব তথ্য Copy হয়েছে!";
});

const photo = document.getElementById("photo");
const preview = document.getElementById("preview");

function showImage(file) {
  if (!file || !file.type.startsWith("image/")) return;

  preview.src = URL.createObjectURL(file);
  preview.style.display = "block";

  document.getElementById("status").textContent =
    "ছবি নির্বাচন হয়েছে। OCR যুক্ত করা বাকি।";
}

photo.addEventListener("change", () => {
  showImage(photo.files[0]);
});

let stream;

document.getElementById("cameraBtn").addEventListener("click", async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" }
    });

    const video = document.getElementById("video");
    video.srcObject = stream;
    video.style.display = "block";
    document.getElementById("captureBtn").style.display = "inline-block";

    document.getElementById("status").textContent =
      "ক্যামেরা চালু হয়েছে";
  } catch (error) {
    document.getElementById("status").textContent =
      "ক্যামেরা চালু করা যায়নি। অনুমতি পরীক্ষা করুন।";
  }
});

document.getElementById("captureBtn").addEventListener("click", () => {
  const video = document.getElementById("video");
  const canvas = document.getElementById("canvas");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  canvas.getContext("2d").drawImage(video, 0, 0);

  canvas.toBlob(blob => {
    showImage(blob);
    if (stream) stream.getTracks().forEach(track => track.stop());
    video.style.display = "none";
    document.getElementById("captureBtn").style.display = "none";
  }, "image/jpeg");
});
