
/* =====================================
   MIZAN NOVA
   Main Application Controller
   ===================================== */

import { initializeDatabase } from "./db.js";
import { initializeRouter } from "./router.js";

const MN = {
  name: "MIZAN NOVA",
  version: "0.1.0",
  initialized: false
};

async function startApplication() {
  try {
    await initializeDatabase();

    initializeRouter();

    MN.initialized = true;

    console.info(
      `${MN.name} v${MN.version} started successfully.`
    );

    registerOfflineSupport();

  } catch (error) {
    console.error("Application startup failed:", error);

    document.body.innerHTML = `
      <main style="
        background:#080808;
        color:white;
        min-height:100vh;
        display:flex;
        align-items:center;
        justify-content:center;
        text-align:center;
        padding:25px;
        font-family:Arial,Tahoma,sans-serif;
        direction:rtl;
      ">
        <div>
          <h2 style="color:#d5ad43">MIZAN NOVA</h2>
          <p>حدث خطأ أثناء تشغيل التطبيق.</p>
          <p>يرجى إعادة تحميل الصفحة.</p>
        </div>
      </main>
    `;
  }
}

function registerOfflineSupport() {
  if (!("serviceWorker" in navigator)) {
    console.warn("Service Worker is not supported.");
    return;
  }

  navigator.serviceWorker.register("./sw.js")
    .then(() => {
      console.info("Offline support registered.");
    })
    .catch(error => {
      console.error(
        "Offline registration failed:",
        error
      );
    });
}

startApplication();
