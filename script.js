let connectionMode = null;
let device = null;
let server = null;
let characteristic = null;
let robotIP = "192.168.1.50";

function updateStatus(msg) {
  document.getElementById("status").textContent = "Status: " + msg;
}

// Connect
async function connect() {
  connectionMode = document.getElementById("mode").value;
  if (connectionMode === "wifi") {
    updateStatus("Wi-Fi mode ready (IP: " + robotIP + ")");
  } else if (connectionMode === "bluetooth") {
    try {
      updateStatus("Connecting to Bluetooth...");
      device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['00001101-0000-1000-8000-00805F9B34FB']
      });
      server = await device.gatt.connect();
      updateStatus("Bluetooth connected: " + device.name);
    } catch (error) {
      updateStatus("Bluetooth connection failed");
      console.error(error);
    }
  }
}

// Send command
function sendCommand(cmd) {
  if (connectionMode === "wifi") {
    fetch(`http://${robotIP}/${cmd}`)
      .then(() => updateStatus("Sent via Wi-Fi: " + cmd))
      .catch(() => updateStatus("Wi-Fi Error"));
  } else if (connectionMode === "bluetooth") {
    if (!server) return updateStatus("Bluetooth not connected");
    try {
      characteristic.writeValue(new TextEncoder().encode(cmd));
      updateStatus("Sent via Bluetooth: " + cmd);
    } catch (e) {
      console.error(e);
      updateStatus("Bluetooth send failed");
    }
  } else updateStatus("Not connected");
}

/* === Joystick Logic === */
const joystick = document.getElementById("joystick");
const stick = document.getElementById("stick");
let dragging = false;
let centerX, centerY;
const maxDistance = 40;

function getPosition(event) {
  if (event.touches && event.touches.length) {
    return { x: event.touches[0].clientX, y: event.touches[0].clientY };
  } else {
    return { x: event.clientX, y: event.clientY };
  }
}

function startDrag(event) {
  dragging = true;
  const rect = joystick.getBoundingClientRect();
  centerX = rect.left + rect.width / 2;
  centerY = rect.top + rect.height / 2;
}

function moveStick(event) {
  if (!dragging) return;
  event.preventDefault();

  const pos = getPosition(event);
  const dx = pos.x - centerX;
  const dy = pos.y - centerY;
  const distance = Math.min(Math.sqrt(dx * dx + dy * dy), maxDistance);
  const angle = Math.atan2(dy, dx);

  const x = distance * Math.cos(angle);
  const y = distance * Math.sin(angle);

  stick.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;

  if (dy < -20 && Math.abs(dx) < 15) sendCommand('F');
  else if (dy > 20 && Math.abs(dx) < 15) sendCommand('B');
  else if (dx < -20 && Math.abs(dy) < 15) sendCommand('L');
  else if (dx > 20 && Math.abs(dy) < 15) sendCommand('R');
}

function endDrag() {
  dragging = false;
  stick.style.transform = `translate(-50%, -50%)`; // ✅ recenter perfectly
  sendCommand('S');
}

joystick.addEventListener("touchstart", startDrag);
joystick.addEventListener("touchmove", moveStick);
joystick.addEventListener("touchend", endDrag);
joystick.addEventListener("mousedown", startDrag);
window.addEventListener("mousemove", moveStick);
window.addEventListener("mouseup", endDrag);

/* === Toggle Joystick === */
function toggleJoystick() {
  const slider = document.querySelector(".slider-toggle");
  const joystickContainer = document.getElementById("joystick-container");
  const dpad = document.getElementById("dpad");
  const modeLabel = document.getElementById("mode-label");

  const isActive = slider.classList.toggle("active");

  if (isActive) {
    joystickContainer.style.display = "block";
    dpad.style.display = "none";
    modeLabel.textContent = "Joystick";
  } else {
    joystickContainer.style.display = "none";
    dpad.style.display = "grid";
    modeLabel.textContent = "D-Pad";
  }
}

