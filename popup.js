
const imageInput = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const statusBox = document.getElementById("status");

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (!file) return;
  preview.src = URL.createObjectURL(file);
  preview.style.display = "block";
  statusBox.textContent = "ছবি প্রস্তুত। এখন ছবি থেকে তথ্য বের করুন চাপুন।";
});

async function startOCR() {
  const file = imageInput.files[0];
  if (!file) {
    statusBox.textContent = "আগে NID কার্ডের ছবি নির্বাচন করুন।";
    return;
  }

  if (!window.Tesseract) {
    statusBox.textContent = "OCR লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।";
    return;
  }

  try {
    statusBox.textContent = "OCR চালু হচ্ছে... অপেক্ষা করুন।";

    const worker = await Tesseract.createWorker("ben+eng", 1, {
      logger: message => {
        if (message.status === "recognizing text") {
          statusBox.textContent =
            "ছবি পড়া হচ্ছে: " + Math.round(message.progress * 100) + "%";
        }
      }
    });

    const result = await worker.recognize(file);
    const text = result.data.text || "";
    document.getElementById("rawText").value = text;

    extractFields(text);
    await worker.terminate();

    statusBox.textContent =
      "কাজ শেষ। পাওয়া তথ্যগুলো যাচাই করে নিন।";
  } catch (error) {
    console.error(error);
    statusBox.textContent = "OCR করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।";
  }
}

function extractFields(text) {
  const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);

  function findAfter(labels) {
    const line = lines.find(x =>
      labels.some(label => x.toLowerCase().includes(label.toLowerCase()))
    );
    if (!line) return "";

    let value = line;
    labels.forEach(label => {
      value = value.replace(new RegExp(label, "ig"), "");
    });
    return value.replace(/[:：\-]/g, "").trim();
  }

  const name = findAfter(["নাম", "Name"]);
  const father = findAfter(["পিতা", "Father"]);
  const mother = findAfter(["মাতা", "Mother"]);
  const dob = findAfter(["জন্ম তারিখ", "Date of Birth", "DOB"]);

  if (name) document.getElementById("name").value = name;
  if (father) document.getElementById("father").value = father;
  if (mother) document.getElementById("mother").value = mother;
  if (dob) document.getElementById("dob").value = dob;

  const nidMatch = text.match(/\b\d{10,17}\b/);
  if (nidMatch) {
    document.getElementById("nid").value = nidMatch[0];
  }
}

function copyField(id) {
  const value = document.getElementById(id).value;
  navigator.clipboard.writeText(value)
    .then(() => statusBox.textContent = "কপি হয়েছে।")
    .catch(() => statusBox.textContent = "কপি করা যায়নি।");
}

function copyAll() {
  const result =
    "নাম: " + document.getElementById("name").value + "\n" +
    "বাবার নাম: " + document.getElementById("father").value + "\n" +
    "মায়ের নাম: " + document.getElementById("mother").value + "\n" +
    "জন্ম তারিখ: " + document.getElementById("dob").value + "\n" +
    "NID: " + document.getElementById("nid").value;

  navigator.clipboard.writeText(result)
    .then(() => statusBox.textContent = "সব তথ্য কপি হয়েছে।")
    .catch(() => statusBox.textContent = "কপি করা যায়নি।");
}
