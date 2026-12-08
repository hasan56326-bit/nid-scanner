
const $ = id => document.getElementById(id);

const fields = [
  ["name", ["নাম", "name"]],
  ["father", ["পিতা", "পিতার নাম", "father", "father's name"]],
  ["mother", ["মাতা", "মাতার নাম", "mother", "mother's name"]],
  ["dob", ["জন্ম তারিখ", "জন্মতারিখ", "date of birth", "dob"]],
  ["nid", ["nid no", "nid number", "national id", "জাতীয় পরিচয়পত্র নম্বর"]]
];

const input = $("imageInput");
const status = $("status");

input.addEventListener("change", () => {
  const file = input.files[0];
  if (!file) return;

  $("preview").src = URL.createObjectURL(file);
  $("preview").style.display = "block";
  status.textContent = "ছবি প্রস্তুত। Scan চাপুন।";
});

function englishDigits(text) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return text.replace(/[০-৯]/g, c => bn.indexOf(c));
}

function clean(text) {
  return text.replace(/^[\s:：\-]+|[\s:：\-]+$/g, "").trim();
}

function findValue(lines, labels) {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    for (const label of labels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp("^\\s*" + escaped + "\\s*[:：\\-]?\\s*(.*)$", "i");
      const match = line.match(regex);

      if (match) {
        const sameLine = clean(match[1]);
        if (sameLine.length > 1) return sameLine;

        if (lines[i + 1]) return clean(lines[i + 1]);
      }
    }
  }
  return "";
}

function extractData(text) {
  const lines = englishDigits(text)
    .split(/\r?\n/)
    .map(clean)
    .filter(Boolean);

  const values = {
    name: findValue(lines, ["নাম", "Name"]),
    father: findValue(lines, ["পিতা", "পিতার নাম", "Father", "Father's Name"]),
    mother: findValue(lines, ["মাতা", "মাতার নাম", "Mother", "Mother's Name"]),
    dob: findValue(lines, ["জন্ম তারিখ", "জন্মতারিখ", "Date of Birth", "DOB"]),
    nid: ""
  };

  const nidLine = lines.find(line =>
    /NID|ID NO|জাতীয় পরিচয়পত্র নম্বর/i.test(line)
  );

  if (nidLine) {
    const match = nidLine.match(/\d[\d\s-]{8,20}/);
    if (match) values.nid = match[0].replace(/\D/g, "");
  }

  if (!values.nid) {
    const match = englishDigits(text).match(/\b\d{10,17}\b/);
    if (match) values.nid = match[0];
  }

  if (!values.dob) {
    const match = englishDigits(text).match(
      /\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}\b/
    );
    if (match) values.dob = match[0];
  }

  Object.entries(values).forEach(([id, value]) => {
    if (value) $(id).value = value;
  });

  const found = Object.values(values).filter(Boolean).length;
  status.textContent =
    found + " টি তথ্য পাওয়া গেছে। সব তথ্য মিলিয়ে দেখুন।";
}

async function startOCR() {
  const file = input.files[0];

  if (!file) {
    status.textContent = "আগে ছবি Upload করুন।";
    return;
  }

  if (!window.Tesseract) {
    status.textContent = "OCR লোড হয়নি। ইন্টারনেট পরীক্ষা করুন।";
    return;
  }

  try {
    status.textContent = "ছবি স্ক্যান হচ্ছে...";

    const worker = await Tesseract.createWorker("ben+eng", 1, {
      logger: message => {
        if (message.status === "recognizing text") {
          status.textContent =
            "স্ক্যান হচ্ছে: " +
            Math.round(message.progress * 100) + "%";
        }
      }
    });

    const result = await worker.recognize(file);
    $("rawText").value = result.data.text;

    extractData(result.data.text);
    await worker.terminate();

  } catch (error) {
    console.error(error);
    status.textContent = "স্ক্যান ব্যর্থ হয়েছে। আবার চেষ্টা করুন।";
  }
}

async function copyField(id) {
  const value = $(id).value.trim();

  if (!value) {
    status.textContent = "এই ঘরে কোনো তথ্য পাওয়া যায়নি।";
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    status.textContent = "তথ্য Copy হয়েছে!";
  } catch {
    status.textContent = "Copy করা যায়নি।";
  }
}

async function copyAll() {
  const data = [
    ["ব্যক্তির নাম", "name"],
    ["বাবার নাম", "father"],
    ["মায়ের নাম", "mother"],
    ["জন্ম তারিখ", "dob"],
    ["NID নম্বর", "nid"]
  ];

  const result = data
    .map(([label, id]) => label + ": " + $(id).value)
    .join("\n");

  if (!data.some(([, id]) => $(id).value.trim())) {
    status.textContent = "কপি করার মতো তথ্য নেই।";
    return;
  }

  try {
    await navigator.clipboard.writeText(result);
    status.textContent = "সব তথ্য একসঙ্গে Copy হয়েছে!";
  } catch {
    status.textContent = "Copy করা যায়নি।";
  }
}
