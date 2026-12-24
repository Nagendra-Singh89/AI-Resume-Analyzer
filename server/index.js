import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "node:dns";
import multer from "multer";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { findSkills, findSections } from "./utils/skills.js";
import { calculateATS } from "./utils/ats.js";
import Analysis from "./models/Analysis.js";

import { getAITips } from "./utils/ai.js";

dotenv.config();
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

app.get("/", (req, res) => res.send("API is running"));
app.delete("/api/history/:id", async (req, res) => {
  try {
    await Analysis.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } 
     catch (err) {
    console.log("UPLOAD ERROR:", err.message, "| file:", req.file?.originalname, req.file?.size);
    res.status(500).json({ error: "Could not read file: " + err.message });
  }
  });

app.post("/api/upload", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const name = req.file.originalname.toLowerCase();
    let text = "";

      if (name.endsWith(".pdf")) {
      const pdfDoc = await getDocumentProxy(new Uint8Array(req.file.buffer));
      const { text: pdfText } = await extractText(pdfDoc, { mergePages: true });
      text = pdfText;
    
    } else if (name.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer: req.file.buffer });
      text = result.value;
    } else {
      return res.status(400).json({ error: "Only PDF or DOCX allowed" });
    }

    const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] || null;
    const phone = text.match(/\+?\d[\d\s-]{8,13}\d/)?.[0] || null;

    const resumeSkills = findSkills(text);
    const sections = findSections(text);

    const jobDescription = req.body.jobDescription || "";
    let matched = [];
    let missing = [];
    let matchPercent = 0;

    if (jobDescription.trim()) {
      const jdSkills = findSkills(jobDescription);
      matched = jdSkills.filter((s) => resumeSkills.includes(s));
      missing = jdSkills.filter((s) => !resumeSkills.includes(s));
      matchPercent = jdSkills.length
        ? Math.round((matched.length / jdSkills.length) * 100)
        : 0;
    }

    const ats = calculateATS({
      text,
      email,
      phone,
      sections,
      resumeSkills,
      matchPercent,
      hasJD: jobDescription.trim() !== "",
    });

        const tips = await getAITips({ text, missing, jobDescription });

    await Analysis.create({
      fileName: req.file.originalname,
      email,
      phone,
      resumeSkills,
      sections,
      matched,
      missing,
      matchPercent,
      atsScore: ats.total,
      jobDescription,
    });

    res.json({
      email,
      phone,
      resumeSkills,
      sections,
      matched,
      missing,
      matchPercent,
      ats,
      tips,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Could not read file" });
  }
});

app.get("/api/history", async (req, res) => {
  const items = await Analysis.find().sort({ createdAt: -1 }).limit(20);
  res.json(items);
});

app.use((err, req, res, next) => {
  console.log(err);
  res.status(500).json({ error: err.message });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(process.env.PORT, () =>
      console.log("Server running on port " + process.env.PORT)
    );
  })
  .catch((err) => console.log(err));