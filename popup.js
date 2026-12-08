
const cameraBtn = document.getElementById("cameraBtn");
const galleryBtn = document.getElementById("galleryBtn");
const cameraInput = document.getElementById("cameraInput");
const galleryInput = document.getElementById("galleryInput");
const preview = document.getElementById("preview");
const scanBtn = document.getElementById("scanBtn");
const statusBox = document.getElementById("status");

const fields = {
  name: document.getElementById("name"),
  father: document.getElementById("father"),
  mother: document.getElementById("mother"),
  dob: document.getElementById("dob"),
  nid: document.getElementById("nid")
};

let selectedFile = null;

// Camera
cameraBtn.addEventListener("click", () => {
  cameraInput.click();
});

// Gallery
galleryBtn.addEventListener("click", () => {
  galleryInput.click();
});

// Image selection
function handleImage(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    statusBox.textContent = "সঠিক ছবি নির্বাচন করুন।";
    return;
  }

  selectedFile = file;

  const url = URL.createObjectURL(file);
  preview.src = url;
  preview.style.display = "block";

  // Clear previous result
  Object.values(fields).forEach(field => field.value = "");
  document.getElementById("rawText").value = "";

  statusBox.textContent = "ছবি সফলভাবে নেওয়া হয়েছে। এখন Scan করুন।";
}

cameraInput.addEventListener("change", function() {
  handleImage(this.files[0]);
});

galleryInput.addEventListener("change", function() {
  handleImage(this.files[0]);
});

// OCR Scanner
scanBtn.addEventListener("click", async () => {

  if (!selectedFile) {
    statusBox.textContent = "আগে Camera অথবা Gallery থেকে ছবি নিন।";
    return;
  }

  if (!window.Tesseract) {
    statusBox.textContent = "OCR Library পাওয়া যায়নি।";
    return;
  }

  scanBtn.disabled = true;
  scanBtn.textContent = "SCANNING...";

  try {

    const result = await Tesseract.recognize(
      selectedFile,
      "eng+ben",
      {
        logger: info => {
          if (info.status === "recognizing text") {
            statusBox.textContent =
              "Scanning: " + Math.round(info.progress * 100) + "%";
          }
        }
      }
    );

    const text = result.data.text;

    document.getElementById("rawText").value = text;

    extractInformation(text);

    statusBox.textContent =
      "Scan সম্পন্ন হয়েছে। সব তথ্য মূল ছবির সঙ্গে মিলিয়ে যাচাই করুন।";

  } catch (error) {

    console.error(error);
    statusBox.textContent = "OCR Error: " + error.message;

  } finally {

    scanBtn.disabled = false;
    scanBtn.textContent = "🔍 SCAN NID INFORMATION";

  }
});

// Information extraction
function extractInformation(text) {

  const lines = text.split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);

  const patterns = {
    name: /(?:নাম|Name)\s*[:：]?\s*(.+)/i,
    father: /(?:পিতা|বাবার নাম|Father'?s?\s*Name)\s*[:：]?\s*(.+)/i,
    mother: /(?:মাতা|মায়ের নাম|মায়ের নাম|Mother'?s?\s*Name)\s*[:：]?\s*(.+)/i,
    dob: /(?:জন্ম তারিখ|Date of Birth|Birth Date|DOB)\s*[:：]?\s*(.+)/i,
    nid: /(?:NID No\.?|NID Number|ID No\.?|জাতীয় পরিচয়পত্র নম্বর)\s*[:：]?\s*([0-9০-৯ -]+)/i
  };

  for (const line of lines) {

    for (const [key, regex] of Object.entries(patterns)) {

      const match = line.match(regex);

      if (match && match[1] && !fields[key].value) {
        fields[key].value = match[1].trim();
      }

    }
  }

  // DOB fallback
  if (!fields.dob.value) {
    const match = text.match(
      /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}\b/
    );

    if (match) fields.dob.value = match[0];
  }

  // NID fallback
  if (!fields.nid.value) {
    const match = text.match(
      /(?:^|\D)(\d{10}|\d{13}|\d{17})(?!\d)/
    );

    if (match) fields.nid.value = match[1];
  }
}

// Copy helper
async function copyText(value) {

  if (!value.trim()) {
    statusBox.textContent = "কপি করার মতো তথ্য নেই।";
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    statusBox.textContent = "Copy Successful!";
  } catch (error) {
    statusBox.textContent = "Copy করা যায়নি।";
  }
}

// Individual copy
document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", () => {
    const id = button.dataset.copy;
    copyText(fields[id].value);
  });
});

// Copy all
document.getElementById("copyAllBtn").addEventListener("click", () => {

  const allText =
    "Name: " + fields.name.value + "\n" +
    "Father: " + fields.father.value + "\n" +
    "Mother: " + fields.mother.value + "\n" +
    "DOB: " + fields.dob.value + "\n" +
    "NID: " + fields.nid.value;

  copyText(allText);
});

// Copy OCR text
document.getElementById("copyRawBtn").addEventListener("click", () => {
  copyText(document.getElementById("rawText").value);
});
