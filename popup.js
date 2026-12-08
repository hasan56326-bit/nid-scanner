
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

  const title = document.createElement("p");
  title.textContent = label;

  const input = document.createElement("input");
  input.id = id;
  input.placeholder = label;

  const copy = document.createElement("button");
  copy.textContent = "Copy";

  copy.addEventListener("click", async () => {
    const value = input.value.trim();
    if (!value) {
      alert("আগে তথ্য লিখুন");
      return;
    }
    await navigator.clipboard.writeText(value);
    copy.textContent = "Copied!";
    setTimeout(() => copy.textContent = "Copy", 1200);
  });

  div.append(title, input, copy);
  container.appendChild(div);
});

document.getElementById("photo").addEventListener("change", () => {
  alert("ছবি নির্বাচন হয়েছে। OCR স্ক্যান ইঞ্জিন পরের ধাপে যুক্ত করা হবে।");
});
