import express from "express";
import cors from "cors";
import { Connection, clusterApiUrl, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import fs from "fs";

// === НАСТРОЙКИ ===
const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

// Загружаем кошелек
const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync("./test_wallet.json", "utf-8")));
const payer = Keypair.fromSecretKey(secretKey);

// === РОУТЫ ===

// Тестовый эндпоинт
app.get("/api/test", (req, res) => {
  res.json({ success: true, data: "Backend работает ✅" });
});

// Баланс кошелька
app.get("/api/balance", async (req, res) => {
  try {
    const balance = await connection.getBalance(payer.publicKey);
    res.json({
      success: true,
      address: payer.publicKey.toBase58(),
      balance: balance / LAMPORTS_PER_SOL,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Отправка SOL
app.post("/api/transfer", async (req, res) => {
  try {
    const { receiver, amount } = req.body;

    if (!receiver || !amount) {
      return res.status(400).json({ success: false, error: "Нужно указать receiver и amount" });
    }

    const toPublicKey = new PublicKey(receiver);
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: toPublicKey,
        lamports: amount * LAMPORTS_PER_SOL,
      })
    );

    const signature = await sendAndConfirmTransaction(connection, transaction, [payer]);

    res.json({
      success: true,
      txHash: signature,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// === СТАРТ СЕРВЕРА ===
app.listen(PORT, () => {
  console.log(`🚀 Backend запущен на http://localhost:${PORT}`);
});
