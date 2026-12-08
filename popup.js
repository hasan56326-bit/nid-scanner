
const imageInput = document.getElementById("imageInput");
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

// Image selection and preview
imageInput.addEventListener("change", function () {
  selectedFile = this.files[0];

  if (!selectedFile) return;

  if (!selectedFile.type.startsWith("image/")) {
    statusBox.textContent = "সঠিক ছবি নির্বাচন করুন।";
    return;
  }

  const imageURL = URL.createObjectURL(selectedFile);

  preview.src = imageURL;
  preview.style.display = "block";

  statusBox.textContent = "ছবি নির্বাচন সফল হয়েছে।";
});

// OCR start
scanBtn.addEventListener("click", async function () {

  if (!selectedFile) {
    statusBox.textContent = "আগে একটি ছবি নির্বাচন করুন।";
    return;
  }

  if (!window.Tesseract) {
    statusBox.textContent = "OCR Library পাওয়া যায়নি।";
    return;
  }

  scanBtn.disabled = true;
  scanBtn.textContent = "Scanning...";

  statusBox.textContent = "ছবি থেকে লেখা পড়া হচ্ছে...";

  try {

    const result = await Tesseract.recognize(
      selectedFile,
      "eng+ben",
      {
        logger: function (info) {
          if (info.status === "recognizing text") {
            statusBox.textContent =
              "Scanning: " +
              Math.round(info.progress * 100) + "%";
          }
        }
      }
    );

    const text = result.data.text;

    document.getElementById("rawText").value = text;

    extractInformation(text);

    statusBox.textContent =
      "OCR সম্পন্ন হয়েছে। তথ্যগুলো যাচাই করুন।";

  } catch (error) {

    console.error(error);

    statusBox.textContent =
      "OCR Error: " + error.message;

  } finally {

    scanBtn.disabled = false;
    scanBtn.textContent = "ছবি থেকে তথ্য বের করুন";

  }

});

// Extract information
function extractInformation(text) {

  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  const patterns = {
    name: /(?:নাম|Name)\s*[:：]?\s*(.+)/i,
    father: /(?:পিতা|বাবার নাম|Father'?s?\s*Name)\s*[:：]?\s*(.+)/i,
    mother: /(?:মাতা|মায়ের নাম|Mother'?s?\s*Name)\s*[:：]?\s*(.+)/i,
    dob: /(?:জন্ম তারিখ|Date of Birth|Birth Date|DOB)\s*[:：]?\s*(.+)/i,
    nid: /(?:জাতীয় পরিচয়পত্র নম্বর|NID No\.?|NID Number|ID No\.?)\s*[:：]?\s*([0-9০-৯ -]+)/i
  };

  for (const line of lines) {

    for (const [key, regex] of Object.entries(patterns)) {

      const match = line.match(regex);

      if (match && match[1]) {

        const value = match[1]
          .trim()
          .replace(/\s+/g, " ");

        if (!fields[key].value) {
          fields[key].value = value;
        }

      }

    }

  }

  // DOB fallback
  if (!fields.dob.value) {

    const dobMatch = text.match(
      /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}\b/
    );

    if (dobMatch) {
      fields.dob.value = dobMatch[0];
    }

  }

  // NID fallback: only a possible candidate
  if (!fields.nid.value) {

    const nidMatch = text.match(
      /(?:^|\D)(\d{10}|\d{13}|\d{17})(?!\d)/
    );

    if (nidMatch) {
      fields.nid.value = nidMatch[1];
    }

  }

}

// Copy one field
async function copyText(value) {

  if (!value.trim()) {
    statusBox.textContent = "কপি করার মতো তথ্য নেই।";
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    statusBox.textContent = "Copy সফল হয়েছে!";
  } catch (error) {
    statusBox.textContent = "Copy করা যায়নি।";
  }

}

document.querySelectorAll("[data-copy]").forEach(button => {

  button.addEventListener("click", function () {

    const id = this.dataset.copy;

    copyText(fields[id].value);

  });

});

// Copy all fields
document.getElementById("copyAllBtn")
  .addEventListener("click", function () {

    const allText =
      "Name: " + fields.name.value + "\n" +
      "Father: " + fields.father.value + "\n" +
      "Mother: " + fields.mother.value + "\n" +
      "DOB: " + fields.dob.value + "\n" +
      "NID: " + fields.nid.value;

    copyText(allText);

  });

// Copy complete OCR text
document.getElementById("copyRawBtn")
  .addEventListener("click", function () {

    const rawText =
      document.getElementById("rawText").value;

    copyText(rawText);

  });
