
/* =========================================
   MIZAN NOVA
   Application Router
   ========================================= */

const ROOM_NAMES = {
  simulator: "ACCOUNTING SIMULATOR",
  knowledge: "KNOWLEDGE CENTER",
  saved: "SAVED PROBLEMS",
  guide: "APPLICATION GUIDE",
  rex: "COMING SOON"
};

let routerInitialized = false;

export function initializeRouter() {

  if (routerInitialized) return;

  const homeScreen = document.getElementById("home-screen");
  const roomScreen = document.getElementById("room-screen");
  const roomContent = document.getElementById("room-content");
  const homeButton = document.getElementById("home-button");

  if (!homeScreen || !roomScreen || !roomContent || !homeButton) {
    throw new Error("Router: required screen elements were not found.");
  }

  document.querySelectorAll("[data-room]").forEach(button => {
    button.addEventListener("click", () => {
      openRoom(button.dataset.room);
    });
  });

  homeButton.addEventListener("click", showHome);

  routerInitialized = true;
}

export function openRoom(roomId) {

  if (!Object.prototype.hasOwnProperty.call(ROOM_NAMES, roomId)) {
    console.warn("Unknown room:", roomId);
    return;
  }

  const homeScreen = document.getElementById("home-screen");
  const roomScreen = document.getElementById("room-screen");
  const roomContent = document.getElementById("room-content");

  if (!homeScreen || !roomScreen || !roomContent) return;

  homeScreen.classList.remove("active");
  roomScreen.classList.add("active");

  roomContent.replaceChildren();

  if (roomId === "rex") {
    renderRexRoom(roomContent);
  } else {
    renderPlaceholder(roomContent, roomId);
  }

  document.dispatchEvent(
    new CustomEvent("mn:room-open", {
      detail: { roomId }
    })
  );

  window.scrollTo(0, 0);
}

export function showHome() {

  const homeScreen = document.getElementById("home-screen");
  const roomScreen = document.getElementById("room-screen");

  if (!homeScreen || !roomScreen) return;

  roomScreen.classList.remove("active");
  homeScreen.classList.add("active");

  document.dispatchEvent(
    new CustomEvent("mn:home-open")
  );

  window.scrollTo(0, 0);
}

function renderPlaceholder(container, roomId) {

  const heading = document.createElement("h2");
  heading.textContent = ROOM_NAMES[roomId];

  const message = document.createElement("p");
  message.textContent = "هذه الغرفة قيد التجهيز.";

  container.append(heading, message);
}

function renderRexRoom(container) {

  const section = document.createElement("section");
  section.className = "rex-coming-soon";

  const heading = document.createElement("h2");
  heading.textContent = "COMING SOON";

  const arabic = document.createElement("p");
  arabic.textContent = "قريباً";

  const logoPlaceholder = document.createElement("div");
  logoPlaceholder.className = "rex-logo-placeholder";
  logoPlaceholder.textContent = " ";

  const rex = document.createElement("p");
  rex.className = "rex-wordmark";
  rex.textContent = "REX";

  section.append(heading, arabic, logoPlaceholder, rex);
  container.appendChild(section);
}
