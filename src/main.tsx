import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";

const root = createRoot(document.getElementById("root")!);
async function start() {
  try {
    const response = await fetch(import.meta.env.BASE_URL + "data/study.json");
    if (!response.ok) throw Error("Dataset belum tersedia.");
    root.render(<App study={await response.json()} />);
  } catch {
    root.render(
      <p role="alert">
        Data studi gagal dimuat. Jalankan aplikasi melalui server lokal dan muat
        ulang.
      </p>,
    );
  }
}
void start();
