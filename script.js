const chatMessages = document.getElementById("chatMessages");
const userInput = document.getElementById("userInput");

// 👇 this checks if you're running from VS Code (file:// or localhost)
const isLocal = location.protocol === "file:" || location.hostname === "localhost";

function addMessage(text, sender) {
  const msg = document.createElement("div");
  msg.classList.add("message", sender);
  msg.textContent = text;
  chatMessages.appendChild(msg);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function sendMessage() {
  const msg = userInput.value.trim();
  if (!msg) return;
  addMessage(msg, "user");
  userInput.value = "";

  if (isLocal) {
    // 🧩 Offline fake replies (for VS Code testing)
    setTimeout(() => {
      let reply;
      if (msg.toLowerCase().includes("ciaz"))
        reply = "🚗 Maruti Suzuki Ciaz — 20 km/l mileage, 1462cc engine, premium sedan vibes.";
      else if (msg.toLowerCase().includes("city"))
        reply = "🚘 Honda City — 18 km/l, 1498cc i-VTEC engine, classy design.";
      else if (msg.toLowerCase().includes("verna"))
        reply = "🏎️ Hyundai Verna — 185 km/h top speed, 1600cc turbo engine, sporty looks.";
      else
        reply = "I can tell you about Indian cars like Ciaz, City, Verna, and more!";
      addMessage(reply, "bot");
    }, 600);
  } else {
    // 🌐 Real AI mode (for Netlify or live server)
    try {
      const res = await fetch("/.netlify/functions/openai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });

      const data = await res.json();
      if (data.reply) addMessage(data.reply, "bot");
      else addMessage("⚠️ Error: No reply received.", "bot");
    } catch (err) {
      addMessage("⚠️ Error: Could not reach AI server.", "bot");
    }
  }
}
